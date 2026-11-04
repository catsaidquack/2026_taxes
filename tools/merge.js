#!/usr/bin/env node
// Merges individual participant data files and computes summary statistics
// Generates participant_summary.csv with all measures from ANALYSIS_PLAN §2-4

const fs = require('fs');
const path = require('path');

// ============================================================================
// INCLUSION CRITERIA (ANALYSIS_PLAN §3)
// ============================================================================

// Minimum valid correct trials per cell for RT analysis
const MIN_CV_PER_CELL = 5;

// Whole-participant exclusion thresholds
const MIN_OVERALL_ACCURACY = 0.70;  // 70%
const MAX_TIMEOUT_RATE = 0.20;      // 20%

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Parse CSV file into array of objects
 */
function parseCSV(filepath) {
  const content = fs.readFileSync(filepath, 'utf-8');
  const lines = content.trim().split('\n');
  const headers = lines[0].split(',');

  return lines.slice(1).map(line => {
    const values = parseCSVLine(line);
    const obj = {};
    headers.forEach((header, i) => {
      const val = values[i];
      // Convert numeric-looking values
      if (val === '') {
        obj[header] = '';
      } else if (!isNaN(val) && val !== '') {
        obj[header] = Number(val);
      } else {
        obj[header] = val;
      }
    });
    return obj;
  });
}

/**
 * Parse a CSV line handling quoted fields
 */
function parseCSVLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    const next = line[i + 1];

    if (char === '"' && inQuotes && next === '"') {
      current += '"';
      i++; // Skip next quote
    } else if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current);
  return result;
}

/**
 * Filter trials for a specific cell (condition × block group × set size)
 */
function filterCell(trials, condition, blockGroup, setSize) {
  return trials.filter(t => {
    // Condition filter
    if (t.condition !== condition) return false;

    // Block group filter
    if (blockGroup === 'base') {
      return t.block_type === 'baseline';
    } else if (blockGroup === 'test') {
      return t.block_type === 'test';
    } else if (blockGroup === 'train') {
      // Last training block (highest block_number for training blocks)
      return t.block_type === 'training';
    }

    return false;
  }).filter(t => t.set_size === setSize);
}

/**
 * Get last training block for a condition and set size
 */
function getLastTrainingBlock(trials, condition, setSize) {
  const trainingTrials = trials.filter(t =>
    t.condition === condition &&
    t.block_type === 'training' &&
    t.set_size === setSize
  );

  if (trainingTrials.length === 0) return [];

  const maxBlock = Math.max(...trainingTrials.map(t => t.block_number));
  return trainingTrials.filter(t => t.block_number === maxBlock);
}

/**
 * Compute cell measures (ANALYSIS_PLAN §2)
 */
function computeCellMeasures(trials) {
  const n_trials = trials.length;

  // Filter for correct and valid trials
  const cvTrials = trials.filter(t => t.correct === 1 && t.rt_valid === 1);
  const n_cv = cvTrials.length;

  // RT mean and median (only from CV trials)
  let rtmean = '';
  let rtmed = '';

  if (n_cv > 0) {
    const rts = cvTrials.map(t => t.rt).sort((a, b) => a - b);
    rtmean = rts.reduce((sum, rt) => sum + rt, 0) / rts.length;

    // Median
    const mid = Math.floor(rts.length / 2);
    if (rts.length % 2 === 0) {
      rtmed = (rts[mid - 1] + rts[mid]) / 2;
    } else {
      rtmed = rts[mid];
    }
  }

  // Accuracy: mean of correct over all trials
  const acc = n_trials > 0 ?
    trials.reduce((sum, t) => sum + t.correct, 0) / n_trials : '';

  // IES: rtmean / acc (inverse efficiency score)
  let ies = '';
  if (rtmean !== '' && acc > 0) {
    ies = rtmean / acc;
  }

  return { n_trials, n_cv, rtmean, rtmed, acc, ies };
}

/**
 * Compute slope and related measures for a block group (ANALYSIS_PLAN §2)
 */
function computeSlopeMeasures(cell2, cell4) {
  const slopes = {};

  // RT mean slope
  if (cell2.rtmean !== '' && cell4.rtmean !== '') {
    slopes.slope_rtmean = cell4.rtmean - cell2.rtmean;
  } else {
    slopes.slope_rtmean = '';
  }

  // RT median slope
  if (cell2.rtmed !== '' && cell4.rtmed !== '') {
    slopes.slope_rtmed = cell4.rtmed - cell2.rtmed;
  } else {
    slopes.slope_rtmed = '';
  }

  // IES slope
  if (cell2.ies !== '' && cell4.ies !== '') {
    slopes.slope_ies = cell4.ies - cell2.ies;
  } else {
    slopes.slope_ies = '';
  }

  // Accuracy cost (acc2 - acc4; positive means more errors with 4 choices)
  if (cell2.acc !== '' && cell4.acc !== '') {
    slopes.acc_cost = cell2.acc - cell4.acc;
  } else {
    slopes.acc_cost = '';
  }

  // Accuracy overall (mean correct across both set sizes)
  const allTrials = cell2.n_trials + cell4.n_trials;
  if (allTrials > 0 && cell2.acc !== '' && cell4.acc !== '') {
    slopes.acc_all = (cell2.acc * cell2.n_trials + cell4.acc * cell4.n_trials) / allTrials;
  } else {
    slopes.acc_all = '';
  }

  return slopes;
}

/**
 * Check whole-participant exclusion criteria
 */
function checkExclusion(trials) {
  const scoredTrials = trials.filter(t =>
    (t.phase === 'learning' || t.phase === 'test') &&
    (t.block_type === 'baseline' || t.block_type === 'training' || t.block_type === 'test')
  );

  if (scoredTrials.length === 0) {
    return { excluded: 1, reason: 'Session not completed (no scored trials)' };
  }

  // Overall accuracy
  const totalCorrect = scoredTrials.reduce((sum, t) => sum + t.correct, 0);
  const overallAcc = totalCorrect / scoredTrials.length;

  if (overallAcc < MIN_OVERALL_ACCURACY) {
    return {
      excluded: 1,
      reason: `Overall accuracy ${(overallAcc * 100).toFixed(1)}% < 70%`
    };
  }

  // Timeout rate
  const totalTimeouts = scoredTrials.reduce((sum, t) => sum + t.timed_out, 0);
  const timeoutRate = totalTimeouts / scoredTrials.length;

  if (timeoutRate > MAX_TIMEOUT_RATE) {
    return {
      excluded: 1,
      reason: `Timeout rate ${(timeoutRate * 100).toFixed(1)}% > 20%`
    };
  }

  return { excluded: 0, reason: '' };
}

/**
 * Check RT usability (MIN_CV_PER_CELL in main cells)
 */
function checkRTUsable(participantData) {
  const mainCells = [
    ['rewarded', 'base', 2],
    ['rewarded', 'base', 4],
    ['rewarded', 'test', 2],
    ['rewarded', 'test', 4],
    ['unrewarded', 'base', 2],
    ['unrewarded', 'base', 4],
    ['unrewarded', 'test', 2],
    ['unrewarded', 'test', 4]
  ];

  const lowCells = [];

  for (const [cond, group, size] of mainCells) {
    const condShort = cond === 'rewarded' ? 'rew' : 'unrew';
    const key = `${condShort}_${group}_n_cv${size}`;
    const nCV = participantData[key];

    if (nCV < MIN_CV_PER_CELL) {
      lowCells.push(`${condShort}_${group}_${size}`);
    }
  }

  return {
    rt_usable: lowCells.length === 0 ? 1 : 0,
    low_cells: lowCells.join('; ')
  };
}

/**
 * Process a single participant file
 */
function processParticipant(filepath) {
  const trials = parseCSV(filepath);

  if (trials.length === 0) {
    return null;
  }

  const participantId = trials[0].participant_id;
  const version = trials[0].version;
  const conditionOrder = trials[0].condition_order;

  // Check exclusion
  const exclusion = checkExclusion(trials);

  const result = {
    participant_id: participantId,
    version: version,
    condition_order: conditionOrder,
    excluded: exclusion.excluded,
    exclusion_reason: exclusion.reason
  };

  // Compute cell measures for all combinations
  const conditions = ['rewarded', 'unrewarded'];
  const blockGroups = ['base', 'train', 'test'];
  const setSizes = [2, 4];

  for (const cond of conditions) {
    const condShort = cond === 'rewarded' ? 'rew' : 'unrew';

    for (const group of blockGroups) {
      // Get trials for each set size
      let trials2, trials4;

      if (group === 'train') {
        trials2 = getLastTrainingBlock(trials, cond, 2);
        trials4 = getLastTrainingBlock(trials, cond, 4);
      } else {
        trials2 = filterCell(trials, cond, group, 2);
        trials4 = filterCell(trials, cond, group, 4);
      }

      // Compute cell measures
      const cell2 = computeCellMeasures(trials2);
      const cell4 = computeCellMeasures(trials4);

      // Store cell values
      for (const size of setSizes) {
        const cell = size === 2 ? cell2 : cell4;
        result[`${condShort}_${group}_n_trials${size}`] = cell.n_trials;
        result[`${condShort}_${group}_n_cv${size}`] = cell.n_cv;
        result[`${condShort}_${group}_rtmean${size}`] = cell.rtmean;
        result[`${condShort}_${group}_rtmed${size}`] = cell.rtmed;
        result[`${condShort}_${group}_acc${size}`] = cell.acc;
        result[`${condShort}_${group}_ies${size}`] = cell.ies;
      }

      // Compute slopes for this block group
      const slopes = computeSlopeMeasures(cell2, cell4);
      result[`${condShort}_${group}_slope_rtmean`] = slopes.slope_rtmean;
      result[`${condShort}_${group}_slope_rtmed`] = slopes.slope_rtmed;
      result[`${condShort}_${group}_slope_ies`] = slopes.slope_ies;
      result[`${condShort}_${group}_acc_cost`] = slopes.acc_cost;
      result[`${condShort}_${group}_acc_all`] = slopes.acc_all;
    }
  }

  // Compute drops (base - test)
  for (const cond of conditions) {
    const condShort = cond === 'rewarded' ? 'rew' : 'unrew';

    const baseRTMean = result[`${condShort}_base_slope_rtmean`];
    const testRTMean = result[`${condShort}_test_slope_rtmean`];
    result[`${condShort}_drop_rtmean`] =
      (baseRTMean !== '' && testRTMean !== '') ? baseRTMean - testRTMean : '';

    const baseRTMed = result[`${condShort}_base_slope_rtmed`];
    const testRTMed = result[`${condShort}_test_slope_rtmed`];
    result[`${condShort}_drop_rtmed`] =
      (baseRTMed !== '' && testRTMed !== '') ? baseRTMed - testRTMed : '';

    const baseIES = result[`${condShort}_base_slope_ies`];
    const testIES = result[`${condShort}_test_slope_ies`];
    result[`${condShort}_drop_ies`] =
      (baseIES !== '' && testIES !== '') ? baseIES - testIES : '';
  }

  // Compute effects (rewarded - unrewarded)
  const rewDropRTMean = result.rew_drop_rtmean;
  const unrewDropRTMean = result.unrew_drop_rtmean;
  result.effect_rtmean =
    (rewDropRTMean !== '' && unrewDropRTMean !== '') ? rewDropRTMean - unrewDropRTMean : '';

  const rewDropRTMed = result.rew_drop_rtmed;
  const unrewDropRTMed = result.unrew_drop_rtmed;
  result.effect_rtmed =
    (rewDropRTMed !== '' && unrewDropRTMed !== '') ? rewDropRTMed - unrewDropRTMed : '';

  const rewDropIES = result.rew_drop_ies;
  const unrewDropIES = result.unrew_drop_ies;
  result.effect_ies =
    (rewDropIES !== '' && unrewDropIES !== '') ? rewDropIES - unrewDropIES : '';

  const rewTestAcc = result.rew_test_acc_all;
  const unrewTestAcc = result.unrew_test_acc_all;
  result.effect_test_acc =
    (rewTestAcc !== '' && unrewTestAcc !== '') ? rewTestAcc - unrewTestAcc : '';

  // Check RT usability
  const rtCheck = checkRTUsable(result);
  result.rt_usable = rtCheck.rt_usable;
  result.low_cells = rtCheck.low_cells;

  return result;
}

/**
 * Format a value for CSV output with proper rounding
 */
function formatValue(value, columnName) {
  if (value === '' || value === null || value === undefined) {
    return '';
  }

  // Don't round integers or flags
  if (columnName === 'participant_id' ||
      columnName === 'version' ||
      columnName === 'excluded' ||
      columnName === 'rt_usable' ||
      columnName.startsWith('n_')) {
    return value;
  }

  // Round accuracy to 3 decimals
  if (columnName.includes('acc') || columnName === 'effect_test_acc') {
    return Number(value).toFixed(3);
  }

  // Round RT and IES to 1 decimal
  if (columnName.includes('rt') || columnName.includes('ies') ||
      columnName.includes('slope') || columnName.includes('drop') ||
      columnName.includes('effect')) {
    return Number(value).toFixed(1);
  }

  return value;
}

/**
 * Write participants to CSV
 */
function writeParticipantSummary(participants, outputPath) {
  // Column order as specified in ANALYSIS_PLAN §4
  const columns = [
    // Participant info and flags
    'participant_id', 'version', 'condition_order',
    'excluded', 'exclusion_reason', 'rt_usable', 'low_cells',

    // Effects
    'effect_rtmean', 'effect_rtmed', 'effect_ies', 'effect_test_acc',

    // Drops
    'rew_drop_rtmean', 'rew_drop_rtmed', 'rew_drop_ies',
    'unrew_drop_rtmean', 'unrew_drop_rtmed', 'unrew_drop_ies',

    // Slopes (for each condition × block group)
    'rew_base_slope_rtmean', 'rew_base_slope_rtmed', 'rew_base_slope_ies',
    'rew_base_acc_cost', 'rew_base_acc_all',
    'rew_train_slope_rtmean', 'rew_train_slope_rtmed', 'rew_train_slope_ies',
    'rew_train_acc_cost', 'rew_train_acc_all',
    'rew_test_slope_rtmean', 'rew_test_slope_rtmed', 'rew_test_slope_ies',
    'rew_test_acc_cost', 'rew_test_acc_all',
    'unrew_base_slope_rtmean', 'unrew_base_slope_rtmed', 'unrew_base_slope_ies',
    'unrew_base_acc_cost', 'unrew_base_acc_all',
    'unrew_train_slope_rtmean', 'unrew_train_slope_rtmed', 'unrew_train_slope_ies',
    'unrew_train_acc_cost', 'unrew_train_acc_all',
    'unrew_test_slope_rtmean', 'unrew_test_slope_rtmed', 'unrew_test_slope_ies',
    'unrew_test_acc_cost', 'unrew_test_acc_all',
  ];

  // Add cell columns
  const conditions = ['rew', 'unrew'];
  const groups = ['base', 'train', 'test'];
  const measures = ['n_trials', 'n_cv', 'rtmean', 'rtmed', 'acc', 'ies'];
  const sizes = [2, 4];

  for (const cond of conditions) {
    for (const group of groups) {
      for (const measure of measures) {
        for (const size of sizes) {
          columns.push(`${cond}_${group}_${measure}${size}`);
        }
      }
    }
  }

  // Write CSV
  let csv = columns.join(',') + '\n';

  for (const p of participants) {
    const row = columns.map(col => {
      const value = p[col] !== undefined ? p[col] : '';
      const formatted = formatValue(value, col);

      // Quote strings with commas or quotes
      if (typeof formatted === 'string' &&
          (formatted.includes(',') || formatted.includes('"') || formatted.includes(';'))) {
        return '"' + formatted.replace(/"/g, '""') + '"';
      }
      return formatted;
    });
    csv += row.join(',') + '\n';
  }

  fs.writeFileSync(outputPath, csv, 'utf-8');
}

// ============================================================================
// MAIN
// ============================================================================

if (require.main === module) {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    console.log('Usage: node merge.js <data_file.csv> [<data_file2.csv> ...]');
    console.log('   or: node merge.js <directory>');
    process.exit(1);
  }

  let files = [];

  // Check if argument is a directory
  if (fs.existsSync(args[0]) && fs.statSync(args[0]).isDirectory()) {
    const dir = args[0];
    files = fs.readdirSync(dir)
      .filter(f => f.endsWith('.csv') && f.includes('_data_'))
      .map(f => path.join(dir, f));
  } else {
    files = args;
  }

  console.log(`Processing ${files.length} file(s)...`);

  const participants = [];
  for (const file of files) {
    const result = processParticipant(file);
    if (result) {
      participants.push(result);
    }
  }

  console.log(`Processed ${participants.length} participant(s)`);
  console.log(`Excluded: ${participants.filter(p => p.excluded).length}`);
  console.log(`RT-usable: ${participants.filter(p => p.rt_usable).length}`);

  // Write output
  const outputPath = 'participant_summary.csv';
  writeParticipantSummary(participants, outputPath);
  console.log(`\nWrote ${outputPath}`);
}

// ============================================================================
// STATISTICAL FUNCTIONS (ANALYSIS_PLAN §5)
// ============================================================================

/**
 * Compute two-tailed p-value from t-statistic using t-distribution
 * No external packages - pure math implementation
 *
 * Uses the relationship: P(|T| > t) = I_x(df/2, 1/2) where x = df/(df + t^2)
 * and I is the regularized incomplete beta function
 */
function tDistribution2Tail(t, df) {
  // Handle special cases
  if (t === 0) return 1.0;
  if (df === 1) {
    // Cauchy distribution: p = 1 - 2/π * atan(|t|)
    return 1 - (2 / Math.PI) * Math.atan(Math.abs(t));
  }

  const tAbs = Math.abs(t);
  const x = df / (df + tAbs * tAbs);

  // Regularized incomplete beta: I_x(a, b)
  const a = df / 2;
  const b = 0.5;

  return incompleteBetaRegularized(x, a, b);
}

/**
 * Regularized incomplete beta function I_x(a,b) = B(x;a,b) / B(a,b)
 */
function incompleteBetaRegularized(x, a, b) {
  if (x === 0) return 0;
  if (x === 1) return 1;
  if (x < 0 || x > 1) throw new Error('x must be in [0,1]');
  if (a <= 0 || b <= 0) throw new Error('a and b must be positive');

  // Use symmetry relation if needed for better convergence
  if (x > (a + 1) / (a + b + 2)) {
    return 1 - incompleteBetaRegularized(1 - x, b, a);
  }

  // Compute log of beta function B(a,b) = Γ(a)Γ(b)/Γ(a+b)
  const logBeta = logGamma(a) + logGamma(b) - logGamma(a + b);

  // Compute incomplete beta using continued fraction
  const logPrefactor = a * Math.log(x) + b * Math.log(1 - x) - logBeta;
  const prefactor = Math.exp(logPrefactor);

  const cf = betaContinuedFraction(x, a, b);

  return prefactor * cf / a;
}

/**
 * Continued fraction for incomplete beta (Lentz's algorithm)
 */
function betaContinuedFraction(x, a, b) {
  const maxIter = 200;
  const epsilon = 3e-12;
  const tiny = 1e-30;

  const qab = a + b;
  const qap = a + 1;
  const qam = a - 1;

  // First iteration
  let c = 1;
  let d = 1 - qab * x / qap;
  if (Math.abs(d) < tiny) d = tiny;
  d = 1 / d;
  let h = d;

  for (let m = 1; m <= maxIter; m++) {
    const m2 = 2 * m;

    // Even step
    let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < tiny) d = tiny;
    c = 1 + aa / c;
    if (Math.abs(c) < tiny) c = tiny;
    d = 1 / d;
    h *= d * c;

    // Odd step
    aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < tiny) d = tiny;
    c = 1 + aa / c;
    if (Math.abs(c) < tiny) c = tiny;
    d = 1 / d;
    const del = d * c;
    h *= del;

    if (Math.abs(del - 1) < epsilon) {
      return h;
    }
  }

  // Didn't converge, return best estimate
  return h;
}


/**
 * Log of gamma function (Lanczos approximation)
 */
function logGamma(z) {
  const g = 7;
  const coef = [
    0.99999999999980993,
    676.5203681218851,
    -1259.1392167224028,
    771.32342877765313,
    -176.61502916214059,
    12.507343278686905,
    -0.13857109526572012,
    9.9843695780195716e-6,
    1.5056327351493116e-7
  ];

  if (z < 0.5) {
    return Math.log(Math.PI) - Math.log(Math.sin(Math.PI * z)) - logGamma(1 - z);
  }

  z -= 1;
  let x = coef[0];
  for (let i = 1; i < g + 2; i++) {
    x += coef[i] / (z + i);
  }

  const t = z + g + 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
}

/**
 * Compute paired t-test statistics
 */
function pairedTTest(values1, values2) {
  // Filter out pairs where either value is blank
  const pairs = [];
  for (let i = 0; i < values1.length; i++) {
    if (values1[i] !== '' && values2[i] !== '' &&
        values1[i] !== null && values2[i] !== null &&
        !isNaN(values1[i]) && !isNaN(values2[i])) {
      pairs.push([values1[i], values2[i]]);
    }
  }

  const n = pairs.length;
  if (n < 2) {
    return {
      n: n,
      mean1: '',
      mean2: '',
      meanDiff: '',
      sdDiff: '',
      t: '',
      df: '',
      p: '',
      cohenDz: ''
    };
  }

  // Compute differences
  const diffs = pairs.map(([v1, v2]) => v1 - v2);

  // Mean difference
  const meanDiff = diffs.reduce((sum, d) => sum + d, 0) / n;

  // SD of differences
  const variance = diffs.reduce((sum, d) => sum + Math.pow(d - meanDiff, 2), 0) / (n - 1);
  const sdDiff = Math.sqrt(variance);

  // t-statistic
  const t = meanDiff / (sdDiff / Math.sqrt(n));
  const df = n - 1;

  // p-value
  const p = tDistribution2Tail(t, df);

  // Cohen's dz
  const cohenDz = meanDiff / sdDiff;

  // Means
  const mean1 = pairs.reduce((sum, [v1]) => sum + v1, 0) / n;
  const mean2 = pairs.reduce((sum, [, v2]) => sum + v2, 0) / n;

  return { n, mean1, mean2, meanDiff, sdDiff, t, df, p, cohenDz };
}

/**
 * Generate group results (ANALYSIS_PLAN §5)
 */
function computeGroupResults(participants) {
  const results = [];

  // Filter for included participants
  const included = participants.filter(p => p.excluded === 0);
  const rtUsable = included.filter(p => p.rt_usable === 1);

  // Helper to extract values
  const getValues = (list, field) => list.map(p => p[field]);

  // 1. Main: drop_rtmean (rt_usable only)
  results.push({
    name: '1. Main: drop_rtmean (rewarded vs unrewarded)',
    description: 'Does reward flatten the slope more than practice alone?',
    ...pairedTTest(
      getValues(rtUsable, 'rew_drop_rtmean'),
      getValues(rtUsable, 'unrew_drop_rtmean')
    )
  });

  // 2. Recall: test acc_all
  results.push({
    name: '2. Recall: test acc_all (rewarded vs unrewarded)',
    description: 'Does reward improve test accuracy?',
    ...pairedTTest(
      getValues(included, 'rew_test_acc_all'),
      getValues(included, 'unrew_test_acc_all')
    )
  });

  // 3. Starting-point check: base slope_rtmean
  results.push({
    name: '3. Starting-point check: base slope_rtmean',
    description: 'Baselines should be similar (reward not yet started)',
    ...pairedTTest(
      getValues(rtUsable, 'rew_base_slope_rtmean'),
      getValues(rtUsable, 'unrew_base_slope_rtmean')
    )
  });

  // 4a. Speed-accuracy check: test acc_cost
  results.push({
    name: '4a. Speed-accuracy check: test acc_cost',
    description: 'Does reward affect accuracy cost at test?',
    ...pairedTTest(
      getValues(included, 'rew_test_acc_cost'),
      getValues(included, 'unrew_test_acc_cost')
    )
  });

  // 4b. Speed-accuracy check: test acc at 4 choices
  results.push({
    name: '4b. Speed-accuracy check: test acc4',
    description: 'Does reward affect 4-choice accuracy at test?',
    ...pairedTTest(
      getValues(included, 'rew_test_acc4'),
      getValues(included, 'unrew_test_acc4')
    )
  });

  // 5a. Robustness: drop_rtmed
  results.push({
    name: '5a. Robustness: drop_rtmed',
    description: 'Main result using median RT',
    ...pairedTTest(
      getValues(rtUsable, 'rew_drop_rtmed'),
      getValues(rtUsable, 'unrew_drop_rtmed')
    )
  });

  // 5b. Robustness: drop_ies
  results.push({
    name: '5b. Robustness: drop_ies',
    description: 'Main result using inverse efficiency score',
    ...pairedTTest(
      getValues(rtUsable, 'rew_drop_ies'),
      getValues(rtUsable, 'unrew_drop_ies')
    )
  });

  // 6a. Order check: rewarded_first
  const rewFirst = rtUsable.filter(p => p.condition_order === 'rewarded_first');
  results.push({
    name: '6a. Order check: drop_rtmean (rewarded_first only)',
    description: 'Main result for participants who did rewarded condition first',
    ...pairedTTest(
      getValues(rewFirst, 'rew_drop_rtmean'),
      getValues(rewFirst, 'unrew_drop_rtmean')
    )
  });

  // 6b. Order check: unrewarded_first
  const unrewFirst = rtUsable.filter(p => p.condition_order === 'unrewarded_first');
  results.push({
    name: '6b. Order check: drop_rtmean (unrewarded_first only)',
    description: 'Main result for participants who did unrewarded condition first',
    ...pairedTTest(
      getValues(unrewFirst, 'rew_drop_rtmean'),
      getValues(unrewFirst, 'unrew_drop_rtmean')
    )
  });

  return results;
}

/**
 * Write results.txt in plain English
 */
function writeResultsText(results, outputPath) {
  let text = 'GROUP RESULTS\n';
  text += '=============\n\n';

  for (const r of results) {
    text += `${r.name}\n`;
    text += `${r.description}\n`;
    text += '-'.repeat(60) + '\n';

    if (r.n < 2) {
      text += 'Insufficient data (n < 2)\n\n';
      continue;
    }

    text += `N: ${r.n}\n`;
    text += `Rewarded mean: ${r.mean1.toFixed(3)}\n`;
    text += `Unrewarded mean: ${r.mean2.toFixed(3)}\n`;
    text += `Mean difference: ${r.meanDiff.toFixed(3)}\n`;
    text += `SD of difference: ${r.sdDiff.toFixed(3)}\n`;
    text += `t(${r.df}) = ${r.t.toFixed(3)}, p = ${r.p.toFixed(4)}\n`;
    text += `Cohen's dz = ${r.cohenDz.toFixed(3)}\n`;
    text += '\n';
  }

  fs.writeFileSync(outputPath, text, 'utf-8');
}

/**
 * Write results.csv
 */
function writeResultsCSV(results, outputPath) {
  const headers = [
    'comparison', 'description', 'n',
    'rewarded_mean', 'unrewarded_mean',
    'mean_diff', 'sd_diff', 't', 'df', 'p', 'cohen_dz'
  ];

  let csv = headers.join(',') + '\n';

  for (const r of results) {
    const row = [
      `"${r.name}"`,
      `"${r.description}"`,
      r.n,
      r.mean1 !== '' ? r.mean1.toFixed(3) : '',
      r.mean2 !== '' ? r.mean2.toFixed(3) : '',
      r.meanDiff !== '' ? r.meanDiff.toFixed(3) : '',
      r.sdDiff !== '' ? r.sdDiff.toFixed(3) : '',
      r.t !== '' ? r.t.toFixed(3) : '',
      r.df !== '' ? r.df : '',
      r.p !== '' ? r.p.toFixed(4) : '',
      r.cohenDz !== '' ? r.cohenDz.toFixed(3) : ''
    ];
    csv += row.join(',') + '\n';
  }

  fs.writeFileSync(outputPath, csv, 'utf-8');
}

/**
 * Generate speed-accuracy table (ANALYSIS_PLAN §5)
 */
function writeSpeedAccuracyTable(participants, outputPath) {
  const included = participants.filter(p => p.excluded === 0);
  const rtUsable = included.filter(p => p.rt_usable === 1);

  const headers = ['condition', 'block_group', 'set_size', 'n_participants', 'mean_acc', 'mean_rtmean'];
  let csv = headers.join(',') + '\n';

  const conditions = [
    { cond: 'rewarded', label: 'rew' },
    { cond: 'unrewarded', label: 'unrew' }
  ];
  const groups = ['base', 'train', 'test'];
  const sizes = [2, 4];

  for (const { cond, label } of conditions) {
    for (const group of groups) {
      for (const size of sizes) {
        // Accuracy from all included
        const accField = `${label}_${group}_acc${size}`;
        const accValues = included.map(p => p[accField]).filter(v => v !== '');
        const meanAcc = accValues.length > 0 ?
          accValues.reduce((sum, v) => sum + v, 0) / accValues.length : '';

        // RT from rt_usable only
        const rtField = `${label}_${group}_rtmean${size}`;
        const rtValues = rtUsable.map(p => p[rtField]).filter(v => v !== '');
        const meanRT = rtValues.length > 0 ?
          rtValues.reduce((sum, v) => sum + v, 0) / rtValues.length : '';

        const row = [
          cond,
          group,
          size,
          included.length,
          meanAcc !== '' ? meanAcc.toFixed(3) : '',
          meanRT !== '' ? meanRT.toFixed(1) : ''
        ];
        csv += row.join(',') + '\n';
      }
    }
  }

  fs.writeFileSync(outputPath, csv, 'utf-8');
}

/**
 * Generate graph data for Hick plot (ANALYSIS_PLAN §5)
 */
function writeGraphData(participants, outputPath) {
  const rtUsable = participants.filter(p => p.excluded === 0 && p.rt_usable === 1);

  if (rtUsable.length === 0) {
    console.warn('Warning: No RT-usable participants for graph data');
    fs.writeFileSync(outputPath, 'bits,rew_base,rew_test,unrew_base,unrew_test\n', 'utf-8');
    return;
  }

  // Helper to compute group mean
  const groupMean = (field) => {
    const values = rtUsable.map(p => p[field]).filter(v => v !== '');
    return values.length > 0 ? values.reduce((sum, v) => sum + v, 0) / values.length : '';
  };

  // Bits = 1 (2-choice) and bits = 2 (4-choice)
  // Note: log2(2) = 1, log2(4) = 2
  const data = [
    {
      bits: 1,
      rew_base: groupMean('rew_base_rtmean2'),
      rew_test: groupMean('rew_test_rtmean2'),
      unrew_base: groupMean('unrew_base_rtmean2'),
      unrew_test: groupMean('unrew_test_rtmean2')
    },
    {
      bits: 2,
      rew_base: groupMean('rew_base_rtmean4'),
      rew_test: groupMean('rew_test_rtmean4'),
      unrew_base: groupMean('unrew_base_rtmean4'),
      unrew_test: groupMean('unrew_test_rtmean4')
    }
  ];

  let csv = 'bits,rew_base,rew_test,unrew_base,unrew_test\n';
  for (const row of data) {
    csv += [
      row.bits,
      row.rew_base !== '' ? row.rew_base.toFixed(1) : '',
      row.rew_test !== '' ? row.rew_test.toFixed(1) : '',
      row.unrew_base !== '' ? row.unrew_base.toFixed(1) : '',
      row.unrew_test !== '' ? row.unrew_test.toFixed(1) : ''
    ].join(',') + '\n';
  }

  fs.writeFileSync(outputPath, csv, 'utf-8');
}

// ============================================================================
// MAIN (updated)
// ============================================================================

if (require.main === module) {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    console.log('Usage: node merge.js <data_file.csv> [<data_file2.csv> ...]');
    console.log('   or: node merge.js <directory>');
    process.exit(1);
  }

  let files = [];

  // Check if argument is a directory
  if (fs.existsSync(args[0]) && fs.statSync(args[0]).isDirectory()) {
    const dir = args[0];
    files = fs.readdirSync(dir)
      .filter(f => f.endsWith('.csv') && f.includes('_data_'))
      .map(f => path.join(dir, f));
  } else {
    files = args;
  }

  console.log(`Processing ${files.length} file(s)...`);

  const participants = [];
  for (const file of files) {
    const result = processParticipant(file);
    if (result) {
      participants.push(result);
    }
  }

  console.log(`Processed ${participants.length} participant(s)`);
  console.log(`Excluded: ${participants.filter(p => p.excluded).length}`);
  console.log(`RT-usable: ${participants.filter(p => p.rt_usable).length}`);

  // Write participant summary
  const outputPath = 'participant_summary.csv';
  writeParticipantSummary(participants, outputPath);
  console.log(`\nWrote ${outputPath}`);

  // Write group results
  console.log('\nComputing group results...');
  const results = computeGroupResults(participants);

  writeResultsText(results, 'data/processed/results.txt');
  console.log('Wrote data/processed/results.txt');

  writeResultsCSV(results, 'data/processed/results.csv');
  console.log('Wrote data/processed/results.csv');

  writeSpeedAccuracyTable(participants, 'data/processed/speed_accuracy_table.csv');
  console.log('Wrote data/processed/speed_accuracy_table.csv');

  writeGraphData(participants, 'data/processed/graph_data.csv');
  console.log('Wrote data/processed/graph_data.csv');

  // Write all_trials.csv
  writeAllTrials(files, 'data/processed/all_trials.csv');
  console.log('Wrote data/processed/all_trials.csv');

  console.log('\n💡 Next step: Run hick_tables.js to generate Excel tables:');
  console.log('   node tools/hick_tables.js data/processed');
}

/**
 * Write all_trials.csv combining all trial-level data
 */
function writeAllTrials(files, outputPath) {
  let allTrials = [];

  for (const file of files) {
    const trials = parseCSV(file);
    allTrials = allTrials.concat(trials);
  }

  if (allTrials.length === 0) {
    console.warn('Warning: No trials to write');
    return;
  }

  // Get headers from first trial
  const headers = Object.keys(allTrials[0]);

  // Build CSV
  let csv = headers.join(',') + '\n';

  for (const trial of allTrials) {
    const row = headers.map(h => {
      const val = trial[h];
      // Quote strings that might contain commas
      if (typeof val === 'string' && (val.includes(',') || val.includes('"'))) {
        return `"${val.replace(/"/g, '""')}"`;
      }
      return val;
    });
    csv += row.join(',') + '\n';
  }

  fs.writeFileSync(outputPath, csv, 'utf-8');
}

// Export for testing
module.exports = {
  parseCSV,
  filterCell,
  getLastTrainingBlock,
  computeCellMeasures,
  computeSlopeMeasures,
  checkExclusion,
  checkRTUsable,
  processParticipant,
  tDistribution2Tail,
  pairedTTest,
  computeGroupResults,
  MIN_CV_PER_CELL,
  MIN_OVERALL_ACCURACY,
  MAX_TIMEOUT_RATE
};
