// Data recording and column definitions
// Manages session data and prepares it for CSV export

/**
 * Session state object that persists across the experiment
 */
function createSessionData(participantId, versionInfo, mode = 'experiment', rewardOverride = null) {
  return {
    participantId: participantId,
    version: versionInfo.version,
    listRewarded: versionInfo.R,
    listUnrewarded: versionInfo.U,
    conditionOrder: versionInfo.order,
    mode: mode, // 'practice', 'test', or 'experiment'
    rewardOverride: rewardOverride, // 'rewarded', 'unrewarded', or null
    sessionStart: new Date().toISOString(),
    totalPoints: 0,
    trials: [], // All word-response trials for main CSV

    // Speed bars (separate for each condition × set_size)
    bars: {
      rewarded_2: null,
      rewarded_4: null,
      unrewarded_2: null,
      unrewarded_4: null
    }
  };
}

/**
 * Scores a trial and returns data object with all required columns
 */
function scoreTrial(trialData, sessionData, blockContext, jsPsychInstance) {
  const {
    phase,           // "learning", "test"
    condition,       // "rewarded", "unrewarded", "none"
    conditionPosition, // 1 or 2
    blockType,       // "baseline", "training", "test"
    blockNumber,     // 1, 2, 3, ... (per condition and set size)
    setSize,         // 2 or 4
    trialInBlock,    // 1, 2, 3, ...
    word,
    correctKey,
    bar,             // speed bar for this block (null for non-training)
    previousWord     // for is_repeat check
  } = blockContext;

  // Extract response data from jsPsych trial
  const keyPressed = trialData.response || "";
  const rt = trialData.rt !== null ? trialData.rt : "";
  const timedOut = trialData.response === null ? 1 : 0;

  // Score correctness
  const correct = (keyPressed && jsPsychInstance.pluginAPI.compareKeys(keyPressed, correctKey)) ? 1 : 0;

  // Check RT validity (must have response and rt >= RT_MIN_VALID_MS)
  const rtValid = (keyPressed && rt !== "" && rt >= config.RT_MIN_VALID_MS) ? 1 : 0;

  // Check if repeat of previous word
  const isRepeat = (word === previousWord) ? 1 : 0;

  // Compute fast (only in training blocks)
  let fast = "";
  if (blockType === "training" && bar !== null) {
    fast = isFast({ correct, rt_valid: rtValid, rt }, bar);
  }

  // Get rewardOverride from blockContext
  const rewardOverride = blockContext.rewardOverride;

  // Points (only in rewarded training blocks AND not suppressed by rewardOverride)
  let pointsEarned = 0;
  if (condition === "rewarded" && blockType === "training" && fast === 1 && rewardOverride !== "unrewarded") {
    pointsEarned = config.POINTS_PER_FAST_CORRECT;
  }

  // Update total points
  sessionData.totalPoints += pointsEarned;

  // Block bonus is added to last trial of block (set by timeline builder)
  const blockBonus = blockContext.blockBonus || 0;
  if (blockBonus > 0) {
    sessionData.totalPoints += blockBonus;
  }

  // Build trial record with all columns in spec order
  const trialRecord = {
    participant_id: sessionData.participantId,
    version: sessionData.version,
    list_rewarded: sessionData.listRewarded,
    list_unrewarded: sessionData.listUnrewarded,
    condition_order: sessionData.conditionOrder,
    phase: phase,
    condition: condition,
    condition_position: conditionPosition !== null ? conditionPosition : "",
    block_type: blockType,
    block_number: blockNumber,
    set_size: setSize,
    trial_in_block: trialInBlock,
    word: word,
    correct_key: correctKey,
    key_pressed: keyPressed,
    correct: correct,
    rt: rt,
    rt_valid: rtValid,
    timed_out: timedOut,
    prev_word: previousWord || "",
    is_repeat: isRepeat,
    bar_ms: (blockType === "training" && bar !== null) ? bar : "",
    fast: fast,
    points_earned: pointsEarned,
    block_bonus: blockBonus,
    total_points: sessionData.totalPoints,
    session_start: sessionData.sessionStart
  };

  // Add to session trials
  sessionData.trials.push(trialRecord);

  return trialRecord;
}

/**
 * Converts session trials to CSV string
 */
function trialsToCSV(trials) {
  if (trials.length === 0) {
    return "";
  }

  // Column headers (must match spec order)
  const headers = [
    "participant_id", "version", "list_rewarded", "list_unrewarded",
    "condition_order", "phase", "condition", "condition_position", "block_type",
    "block_number", "set_size", "trial_in_block", "word", "correct_key",
    "key_pressed", "correct", "rt", "rt_valid", "timed_out", "prev_word", "is_repeat",
    "bar_ms", "fast", "points_earned", "block_bonus", "total_points", "session_start"
  ];

  let csv = headers.join(",") + "\n";

  // Add each trial
  for (const trial of trials) {
    const row = headers.map(col => {
      const value = trial[col];
      // Handle blank values
      if (value === "" || value === null || value === undefined) {
        return "";
      }
      // Quote strings that might contain commas or special chars
      if (typeof value === "string" && (value.includes(",") || value.includes(";") || value.includes('"'))) {
        return '"' + value.replace(/"/g, '""') + '"';
      }
      return value;
    });
    csv += row.join(",") + "\n";
  }

  return csv;
}

/**
 * Generates a filename with participant info and timestamp
 */
function makeFilename(participantId, type, sessionData = null) {
  const now = new Date();
  const timestamp = now.toISOString()
    .replace(/T/, '-')
    .replace(/:/g, '')
    .replace(/\..+/, '')
    .slice(0, 13); // YYYYMMDD-HHMM

  // Include session info if provided
  if (sessionData) {
    const version = sessionData.version !== undefined ? sessionData.version : '?';
    const mode = sessionData.mode || 'experiment';
    const rewardOverride = sessionData.rewardOverride;

    // Determine condition label based on mode and override
    let conditionLabel;
    if (rewardOverride) {
      // If override is set, use it
      conditionLabel = rewardOverride;
    } else if (mode === 'practice') {
      conditionLabel = 'rewarded';
    } else if (mode === 'test') {
      conditionLabel = 'unrewarded';
    } else {
      // Full experiment - use order
      conditionLabel = sessionData.conditionOrder || 'both';
    }

    const listR = sessionData.listRewarded || '?';
    const listU = sessionData.listUnrewarded || '?';

    return `P${participantId}_v${version}_${mode}_${conditionLabel}_RL${listR}_UL${listU}_${type}_${timestamp}.csv`;
  }

  return `P${participantId}_${type}_${timestamp}.csv`;
}

/**
 * Generates wide-format plot data from trials
 * Returns CSV with bits on X-axis and 4 series as columns
 * Includes slopes, slope changes, effect, trial counts, and notes (13 rows total)
 */
function generatePlotData(trials, sessionData) {
  const participantId = sessionData.participantId;
  // Helper to compute RT median, accuracy, and count for a specific condition × block_type × set_size
  function computeRTAndCount(condition, blockType, setSize) {
    const allTrials = trials.filter(t =>
      t.condition === condition &&
      t.block_type === blockType &&
      t.set_size === setSize
    );

    const correctTrials = allTrials.filter(t => t.correct === 1);
    const validCorrect = correctTrials.filter(t => t.rt_valid === 1);

    const totalCount = allTrials.length;
    const accuracy = totalCount > 0 ? (correctTrials.length / totalCount * 100).toFixed(1) : '';

    if (validCorrect.length === 0) {
      return { rt: '', n: validCorrect.length, accuracy: accuracy };
    }

    // Compute median RT from valid correct trials
    const rts = validCorrect.map(t => t.rt).sort((a, b) => a - b);
    const mid = Math.floor(rts.length / 2);
    const median = rts.length % 2 === 0
      ? (rts[mid - 1] + rts[mid]) / 2
      : rts[mid];

    return { rt: median.toFixed(1), n: validCorrect.length, accuracy: accuracy };
  }

  // Collect all data
  const data = {
    rew_base_2: computeRTAndCount('rewarded', 'baseline', 2),
    rew_base_4: computeRTAndCount('rewarded', 'baseline', 4),
    rew_test_2: computeRTAndCount('rewarded', 'test', 2),
    rew_test_4: computeRTAndCount('rewarded', 'test', 4),
    unrew_base_2: computeRTAndCount('unrewarded', 'baseline', 2),
    unrew_base_4: computeRTAndCount('unrewarded', 'baseline', 4),
    unrew_test_2: computeRTAndCount('unrewarded', 'test', 2),
    unrew_test_4: computeRTAndCount('unrewarded', 'test', 4)
  };

  // Print diagnostic info
  console.log('=== Trial Counts by Condition ===');
  console.log('Rewarded Baseline: 2-choice=' + data.rew_base_2.n + ', 4-choice=' + data.rew_base_4.n);
  console.log('Rewarded Test: 2-choice=' + data.rew_test_2.n + ', 4-choice=' + data.rew_test_4.n);
  console.log('Unrewarded Baseline: 2-choice=' + data.unrew_base_2.n + ', 4-choice=' + data.unrew_base_4.n);
  console.log('Unrewarded Test: 2-choice=' + data.unrew_test_2.n + ', 4-choice=' + data.unrew_test_4.n);

  // Check for missing conditions
  const hasRewarded = data.rew_base_2.n > 0 || data.rew_test_2.n > 0;
  const hasUnrewarded = data.unrew_base_2.n > 0 || data.unrew_test_2.n > 0;

  if (!hasRewarded) {
    console.warn('WARNING: No rewarded trials found!');
  }
  if (!hasUnrewarded) {
    console.warn('WARNING: No unrewarded trials found! (This is expected for Practice/Test modes)');
  }

  // Compute slopes (only if we have both data points)
  function computeSlope(rt2, rt4) {
    if (rt2 === '' || rt4 === '') return '';
    return (parseFloat(rt4) - parseFloat(rt2)).toFixed(1);
  }

  const rew_base_slope = computeSlope(data.rew_base_2.rt, data.rew_base_4.rt);
  const rew_test_slope = computeSlope(data.rew_test_2.rt, data.rew_test_4.rt);
  const unrew_base_slope = computeSlope(data.unrew_base_2.rt, data.unrew_base_4.rt);
  const unrew_test_slope = computeSlope(data.unrew_test_2.rt, data.unrew_test_4.rt);

  // Compute slope changes (positive = slope got steeper)
  const rew_slope_change = (rew_base_slope !== '' && rew_test_slope !== '')
    ? (parseFloat(rew_test_slope) - parseFloat(rew_base_slope)).toFixed(1) : '';
  const unrew_slope_change = (unrew_base_slope !== '' && unrew_test_slope !== '')
    ? (parseFloat(unrew_test_slope) - parseFloat(unrew_base_slope)).toFixed(1) : '';

  // Compute effect
  const effect = (rew_slope_change !== '' && unrew_slope_change !== '')
    ? (parseFloat(rew_slope_change) - parseFloat(unrew_slope_change)).toFixed(1) : '';

  // Check for low cells (n < 5) and build note
  const lowCells = [];
  const warnings = [];

  if (!hasRewarded) warnings.push('No rewarded trials');
  if (!hasUnrewarded) warnings.push('No unrewarded trials');

  const cells = [
    { name: 'Rewarded Baseline@1bit', n: data.rew_base_2.n },
    { name: 'Rewarded Baseline@2bits', n: data.rew_base_4.n },
    { name: 'Rewarded Test@1bit', n: data.rew_test_2.n },
    { name: 'Rewarded Test@2bits', n: data.rew_test_4.n },
    { name: 'Unrewarded Baseline@1bit', n: data.unrew_base_2.n },
    { name: 'Unrewarded Baseline@2bits', n: data.unrew_base_4.n },
    { name: 'Unrewarded Test@1bit', n: data.unrew_test_2.n },
    { name: 'Unrewarded Test@2bits', n: data.unrew_test_4.n }
  ];

  for (const cell of cells) {
    if (cell.n > 0 && cell.n < 5) {
      lowCells.push(cell.name + '(n=' + cell.n + ')');
    }
  }

  const note = warnings.concat(lowCells).join('; ') || 'OK';

  // Get total points from session data
  const totalPoints = sessionData.totalPoints || 0;

  // Determine column headers based on actual conditions used
  const mode = sessionData.mode || 'experiment';
  const rewardOverride = sessionData.rewardOverride;

  // Determine which condition was actually "rewarded" (showed stars/points during training)
  let rewardedConditionUsed = false;
  let unrewardedConditionUsed = false;

  if (rewardOverride) {
    // Override was set - both conditions used same reward setting
    if (rewardOverride === 'rewarded') {
      rewardedConditionUsed = true;
    } else {
      unrewardedConditionUsed = true;
    }
  } else if (mode === 'practice') {
    rewardedConditionUsed = true;
  } else if (mode === 'test') {
    unrewardedConditionUsed = true;
  } else {
    // Full experiment - both conditions
    rewardedConditionUsed = true;
    unrewardedConditionUsed = true;
  }

  // Build column headers
  let col1Base, col1Test, col2Base, col2Test;

  if (hasRewarded && hasUnrewarded) {
    // Full experiment with both conditions
    col1Base = rewardedConditionUsed ? 'Rewarded Practice Baseline' : 'Unrewarded Practice Baseline';
    col1Test = 'Practice Test';
    col2Base = unrewardedConditionUsed ? 'Final Baseline' : 'Unrewarded Practice Baseline';
    col2Test = 'Final Test';
  } else if (hasRewarded) {
    // Only rewarded trials
    col1Base = rewardedConditionUsed ? 'Rewarded Practice Baseline' : 'Unrewarded Practice Baseline';
    col1Test = 'Practice Test';
    col2Base = '';
    col2Test = '';
  } else if (hasUnrewarded) {
    // Only unrewarded trials
    col1Base = '';
    col1Test = '';
    col2Base = unrewardedConditionUsed ? 'Final Baseline' : 'Unrewarded Practice Baseline';
    col2Test = 'Final Test';
  } else {
    // No data - use generic labels
    col1Base = 'Rewarded Practice Baseline';
    col1Test = 'Practice Test';
    col2Base = 'Final Baseline';
    col2Test = 'Final Test';
  }

  // Build CSV with RT data, slopes, slope changes, accuracy, and metadata
  const rows = [
    ['bits', col1Base, col1Test, col2Base, col2Test],
    [1, data.rew_base_2.rt, data.rew_test_2.rt, data.unrew_base_2.rt, data.unrew_test_2.rt],
    [2, data.rew_base_4.rt, data.rew_test_4.rt, data.unrew_base_4.rt, data.unrew_test_4.rt],
    ['', '', '', '', ''],
    ['slope (ms/bit)', rew_base_slope, rew_test_slope, unrew_base_slope, unrew_test_slope],
    ['', '', '', '', ''],
    ['practice slope change', rew_slope_change, '', '', ''],
    ['final stage slope change', unrew_slope_change, '', '', ''],
    ['practice effect', effect, '', '', ''],
    ['', '', '', '', ''],
    ['accuracy % (2 choices)', data.rew_base_2.accuracy, data.rew_test_2.accuracy, data.unrew_base_2.accuracy, data.unrew_test_2.accuracy],
    ['accuracy % (4 choices)', data.rew_base_4.accuracy, data.rew_test_4.accuracy, data.unrew_base_4.accuracy, data.unrew_test_4.accuracy],
    ['', '', '', '', ''],
    ['trials used (2 choices)', data.rew_base_2.n, data.rew_test_2.n, data.unrew_base_2.n, data.unrew_test_2.n],
    ['trials used (4 choices)', data.rew_base_4.n, data.rew_test_4.n, data.unrew_base_4.n, data.unrew_test_4.n],
    ['total points earned', totalPoints, '', '', ''],
    ['note', note, '', '', '']
  ];

  return rows.map(row => row.join(',')).join('\n');
}

// Export for both browser (as globals) and Node (as module)
if (typeof module !== "undefined") {
  module.exports = { createSessionData, scoreTrial, trialsToCSV, makeFilename, generatePlotData };
}
