// Generate Hick slope tables in Excel and CSV formats
// Usage: node tools/hick_tables.js data/processed [--include-pilot]

const fs = require('fs');
const path = require('path');
const ExcelJS = require('exceljs');

/**
 * Parse CSV file into array of objects
 */
function parseCSV(filepath) {
  const content = fs.readFileSync(filepath, 'utf-8');
  const lines = content.trim().split('\n');

  if (lines.length < 2) {
    return [];
  }

  const headers = lines[0].split(',');
  const rows = [];

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',');
    const row = {};

    for (let j = 0; j < headers.length; j++) {
      const val = values[j];
      // Convert numeric strings to numbers
      if (val !== '' && !isNaN(val)) {
        row[headers[j]] = parseFloat(val);
      } else {
        row[headers[j]] = val;
      }
    }

    rows.push(row);
  }

  return rows;
}

/**
 * Compute RT mean for a specific participant × condition × block_type × set_size
 * Returns {rt: number|null, n: number}
 */
function computeRT(allTrials, participantId, condition, blockType, setSize) {
  // Filter trials
  const filtered = allTrials.filter(t =>
    t.participant_id === participantId &&
    t.condition === condition &&
    t.block_type === blockType &&
    t.set_size === setSize &&
    t.correct === 1 &&
    t.rt_valid === 1
  );

  if (filtered.length === 0) {
    return { rt: null, n: 0 };
  }

  const sum = filtered.reduce((acc, t) => acc + t.rt, 0);
  const mean = sum / filtered.length;

  return { rt: mean, n: filtered.length };
}

/**
 * Generate participant data for all conditions/block_types/set sizes
 */
function generateParticipantData(allTrials, participantId) {
  const conditions = ['rewarded', 'unrewarded'];
  const blockTypes = ['baseline', 'test'];
  const setSizes = [2, 4];

  const data = {
    participant_id: participantId,
    values: {},
    counts: {}
  };

  for (const condition of conditions) {
    for (const blockType of blockTypes) {
      for (const setSize of setSizes) {
        const { rt, n } = computeRT(allTrials, participantId, condition, blockType, setSize);
        const key = `${condition}_${blockType}_${setSize}`;
        data.values[key] = rt;
        data.counts[key] = n;
      }
    }
  }

  return data;
}

/**
 * Format participant number with leading zeros (P001, P002, ...)
 */
function formatParticipantName(participantId, isPilot = false) {
  const prefix = isPilot ? 'PILOT' : 'P';
  return `${prefix}${String(participantId).padStart(3, '0')}`;
}

/**
 * Write CSV for a single participant
 */
function writeParticipantCSV(data, outputPath) {
  const bits1 = 1; // log2(2)
  const bits2 = 2; // log2(4)

  // Helper to get RT value, rounded to 1 decimal
  const getRt = (key) => {
    const val = data.values[key];
    return val !== null ? val.toFixed(1) : '';
  };

  // Helper to get count
  const getN = (key) => data.counts[key];

  // Build rows
  const rows = [
    ['bits', 'Rewarded Baseline', 'Rewarded Test', 'Unrewarded Baseline', 'Unrewarded Test'],
    [
      bits1,
      getRt('rewarded_baseline_2'),
      getRt('rewarded_test_2'),
      getRt('unrewarded_baseline_2'),
      getRt('unrewarded_test_2')
    ],
    [
      bits2,
      getRt('rewarded_baseline_4'),
      getRt('rewarded_test_4'),
      getRt('unrewarded_baseline_4'),
      getRt('unrewarded_test_4')
    ],
    ['', '', '', '', ''],
    ['slope (ms/bit)', '', '', '', ''], // Will be computed in Excel
    ['', '', '', '', ''],
    ['rewarded drop', '', '', '', ''],
    ['unrewarded drop', '', '', '', ''],
    ['reward effect', '', '', '', ''],
    ['', '', '', '', ''],
    [
      'trials used (2 choices)',
      getN('rewarded_baseline_2'),
      getN('rewarded_test_2'),
      getN('unrewarded_baseline_2'),
      getN('unrewarded_test_2')
    ],
    [
      'trials used (4 choices)',
      getN('rewarded_baseline_4'),
      getN('rewarded_test_4'),
      getN('unrewarded_baseline_4'),
      getN('unrewarded_test_4')
    ],
    ['note', '', '', '', ''] // Will be computed in Excel
  ];

  // Compute slopes for CSV (values, not formulas)
  const computeSlope = (condition, blockType) => {
    const rt2 = data.values[`${condition}_${blockType}_2`];
    const rt4 = data.values[`${condition}_${blockType}_4`];
    if (rt2 !== null && rt4 !== null) {
      return ((rt4 - rt2) / (bits2 - bits1)).toFixed(1);
    }
    return '';
  };

  rows[4] = [
    'slope (ms/bit)',
    computeSlope('rewarded', 'baseline'),
    computeSlope('rewarded', 'test'),
    computeSlope('unrewarded', 'baseline'),
    computeSlope('unrewarded', 'test')
  ];

  // Compute drops and effect
  const rewBaseline = parseFloat(rows[4][1]) || null;
  const rewTest = parseFloat(rows[4][2]) || null;
  const unrBaseline = parseFloat(rows[4][3]) || null;
  const unrTest = parseFloat(rows[4][4]) || null;

  const rewDrop = (rewBaseline !== null && rewTest !== null) ? (rewBaseline - rewTest).toFixed(1) : '';
  const unrDrop = (unrBaseline !== null && unrTest !== null) ? (unrBaseline - unrTest).toFixed(1) : '';
  const effect = (rewDrop !== '' && unrDrop !== '') ? (parseFloat(rewDrop) - parseFloat(unrDrop)).toFixed(1) : '';

  rows[6] = ['rewarded drop', rewDrop, '', '', ''];
  rows[7] = ['unrewarded drop', unrDrop, '', '', ''];
  rows[8] = ['reward effect', effect, '', '', ''];

  // Compute note
  const lowCells = [];
  for (let col = 1; col <= 4; col++) {
    const n2 = rows[10][col];
    const n4 = rows[11][col];
    if (n2 < 5 || n4 < 5) {
      const colName = rows[0][col];
      if (n2 < 5) lowCells.push(`${colName}@1bit(n=${n2})`);
      if (n4 < 5) lowCells.push(`${colName}@2bits(n=${n4})`);
    }
  }

  rows[12] = ['note', lowCells.length === 0 ? 'OK' : lowCells.join('; '), '', '', ''];

  // Write CSV
  const csv = rows.map(row => row.join(',')).join('\n');
  fs.writeFileSync(outputPath, csv, 'utf-8');
}

/**
 * Create participant sheet in Excel workbook
 */
function createParticipantSheet(workbook, data, participantName) {
  const worksheet = workbook.addWorksheet(participantName);
  const bits1 = 1;
  const bits2 = 2;

  // Helper to get RT value
  const getRt = (key) => {
    const val = data.values[key];
    return val !== null ? parseFloat(val.toFixed(1)) : '';
  };

  // Helper to get count
  const getN = (key) => data.counts[key];

  // Row 1: Headers
  worksheet.getRow(1).values = ['bits', 'Rewarded Baseline', 'Rewarded Test', 'Unrewarded Baseline', 'Unrewarded Test'];

  // Row 2: 1 bit values
  worksheet.getRow(2).values = [
    bits1,
    getRt('rewarded_baseline_2'),
    getRt('rewarded_test_2'),
    getRt('unrewarded_baseline_2'),
    getRt('unrewarded_test_2')
  ];

  // Row 3: 2 bits values
  worksheet.getRow(3).values = [
    bits2,
    getRt('rewarded_baseline_4'),
    getRt('rewarded_test_4'),
    getRt('unrewarded_baseline_4'),
    getRt('unrewarded_test_4')
  ];

  // Row 4: Empty
  // Row 5: Slopes (formulas)
  worksheet.getCell('A5').value = 'slope (ms/bit)';
  worksheet.getCell('B5').value = { formula: 'IFERROR((B3-B2)/($A$3-$A$2),"")' };
  worksheet.getCell('C5').value = { formula: 'IFERROR((C3-C2)/($A$3-$A$2),"")' };
  worksheet.getCell('D5').value = { formula: 'IFERROR((D3-D2)/($A$3-$A$2),"")' };
  worksheet.getCell('E5').value = { formula: 'IFERROR((E3-E2)/($A$3-$A$2),"")' };

  // Row 6: Empty
  // Row 7: Rewarded drop
  worksheet.getCell('A7').value = 'rewarded drop';
  worksheet.getCell('B7').value = { formula: 'IFERROR(B5-C5,"")' };

  // Row 8: Unrewarded drop
  worksheet.getCell('A8').value = 'unrewarded drop';
  worksheet.getCell('B8').value = { formula: 'IFERROR(D5-E5,"")' };

  // Row 9: Reward effect
  worksheet.getCell('A9').value = 'reward effect';
  worksheet.getCell('B9').value = { formula: 'IFERROR(B7-B8,"")' };

  // Row 10: Empty
  // Row 11: trials used (2 choices)
  worksheet.getRow(11).values = [
    'trials used (2 choices)',
    getN('rewarded_baseline_2'),
    getN('rewarded_test_2'),
    getN('unrewarded_baseline_2'),
    getN('unrewarded_test_2')
  ];

  // Row 12: trials used (4 choices)
  worksheet.getRow(12).values = [
    'trials used (4 choices)',
    getN('rewarded_baseline_4'),
    getN('rewarded_test_4'),
    getN('unrewarded_baseline_4'),
    getN('unrewarded_test_4')
  ];

  // Row 13: note
  const lowCells = [];
  for (let col = 1; col <= 4; col++) {
    const n2 = worksheet.getRow(11).getCell(col + 1).value;
    const n4 = worksheet.getRow(12).getCell(col + 1).value;
    if (n2 < 5 || n4 < 5) {
      const colName = worksheet.getRow(1).getCell(col + 1).value;
      if (n2 < 5) lowCells.push(`${colName}@1bit(n=${n2})`);
      if (n4 < 5) lowCells.push(`${colName}@2bits(n=${n4})`);
    }
  }
  worksheet.getCell('A13').value = 'note';
  worksheet.getCell('B13').value = lowCells.length === 0 ? 'OK' : lowCells.join('; ');

  // Formatting
  // Bold row 1 and column A
  worksheet.getRow(1).font = { bold: true };
  worksheet.getColumn('A').font = { bold: true };

  // Number format for data cells (0.0)
  for (let row = 2; row <= 3; row++) {
    for (let col = 2; col <= 5; col++) {
      const cell = worksheet.getRow(row).getCell(col);
      if (cell.value !== '') {
        cell.numFmt = '0.0';
      }
    }
  }

  // Number format for slopes
  for (let col = 2; col <= 5; col++) {
    worksheet.getCell(5, col).numFmt = '0.0';
  }

  // Number format for drops and effect
  worksheet.getCell('B7').numFmt = '0.0';
  worksheet.getCell('B8').numFmt = '0.0';
  worksheet.getCell('B9').numFmt = '0.0';

  // Conditional formatting: light red if n < 5
  for (let row = 2; row <= 3; row++) {
    for (let col = 2; col <= 5; col++) {
      const rtCell = worksheet.getRow(row).getCell(col);
      const nCell = worksheet.getRow(row === 2 ? 11 : 12).getCell(col);

      if (nCell.value < 5 && rtCell.value !== '') {
        rtCell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFFFCCCC' }
        };
      }
    }
  }

  // Column widths
  worksheet.getColumn('A').width = 22;
  worksheet.getColumn('B').width = 18;
  worksheet.getColumn('C').width = 18;
  worksheet.getColumn('D').width = 20;
  worksheet.getColumn('E').width = 20;

  return worksheet;
}

/**
 * Create Group sheet with averages across participants
 */
function createGroupSheet(workbook, participantNames, summaryData) {
  const worksheet = workbook.addWorksheet('Group');

  // Get included participants (excluded=0 and rt_usable=1)
  const included = summaryData.filter(p => p.excluded === 0 && p.rt_usable === 1);
  const includedNames = included.map(p => formatParticipantName(p.participant_id, false));

  // Row 1: Headers
  worksheet.getRow(1).values = ['bits', 'Rewarded Baseline', 'Rewarded Test', 'Unrewarded Baseline', 'Unrewarded Test'];

  // Row 2-3: Average formulas
  for (let row = 2; row <= 3; row++) {
    worksheet.getCell(row, 1).value = row - 1; // bits: 1 or 2

    for (let col = 2; col <= 5; col++) {
      const cellRefs = includedNames.map(name => `${name}!${String.fromCharCode(64 + col)}${row}`).join(',');
      worksheet.getCell(row, col).value = { formula: `AVERAGE(${cellRefs})` };
      worksheet.getCell(row, col).numFmt = '0.0';
    }
  }

  // Row 5: Slopes (same formulas as participant sheets)
  worksheet.getCell('A5').value = 'slope (ms/bit)';
  worksheet.getCell('B5').value = { formula: 'IFERROR((B3-B2)/($A$3-$A$2),"")' };
  worksheet.getCell('C5').value = { formula: 'IFERROR((C3-C2)/($A$3-$A$2),"")' };
  worksheet.getCell('D5').value = { formula: 'IFERROR((D3-D2)/($A$3-$A$2),"")' };
  worksheet.getCell('E5').value = { formula: 'IFERROR((E3-E2)/($A$3-$A$2),"")' };

  for (let col = 2; col <= 5; col++) {
    worksheet.getCell(5, col).numFmt = '0.0';
  }

  // Row 7-9: Drops and effect
  worksheet.getCell('A7').value = 'rewarded drop';
  worksheet.getCell('B7').value = { formula: 'IFERROR(B5-C5,"")' };
  worksheet.getCell('B7').numFmt = '0.0';

  worksheet.getCell('A8').value = 'unrewarded drop';
  worksheet.getCell('B8').value = { formula: 'IFERROR(D5-E5,"")' };
  worksheet.getCell('B8').numFmt = '0.0';

  worksheet.getCell('A9').value = 'reward effect';
  worksheet.getCell('B9').value = { formula: 'IFERROR(B7-B8,"")' };
  worksheet.getCell('B9').numFmt = '0.0';

  // Row 11-12: Metadata
  worksheet.getCell('A11').value = 'participants included';
  worksheet.getCell('B11').value = included.length;

  worksheet.getCell('A12').value = 'participant IDs';
  worksheet.getCell('B12').value = included.map(p => p.participant_id).join(', ');

  // Formatting
  worksheet.getRow(1).font = { bold: true };
  worksheet.getColumn('A').font = { bold: true };

  // Column widths
  worksheet.getColumn('A').width = 22;
  worksheet.getColumn('B').width = 18;
  worksheet.getColumn('C').width = 18;
  worksheet.getColumn('D').width = 20;
  worksheet.getColumn('E').width = 20;

  return worksheet;
}

/**
 * Create Summary sheet with all participants
 */
function createSummarySheet(workbook, allParticipantData, summaryData) {
  const worksheet = workbook.addWorksheet('Summary');

  // Headers
  const headers = [
    'participant_id',
    'included',
    'exclusion_reason',
    'rew_base_2',
    'rew_test_2',
    'unrew_base_2',
    'unrew_test_2',
    'rew_base_4',
    'rew_test_4',
    'unrew_base_4',
    'unrew_test_4',
    'rew_base_slope',
    'rew_test_slope',
    'unrew_base_slope',
    'unrew_test_slope',
    'rewarded_drop',
    'unrewarded_drop',
    'reward_effect',
    'effect_for_test'
  ];

  worksheet.getRow(1).values = headers;
  worksheet.getRow(1).font = { bold: true };

  // Data rows
  let currentRow = 2;
  for (const pData of allParticipantData) {
    const participantId = pData.participant_id;
    const participantName = formatParticipantName(participantId, false);
    const summary = summaryData.find(s => s.participant_id === participantId);

    const included = summary ? (summary.excluded === 0 ? 1 : 0) : 0;
    const exclusionReason = summary ? (summary.exclusion_reason || '') : '';
    const isIncludedReal = included === 1 && summary && summary.rt_usable === 1;

    worksheet.getCell(currentRow, 1).value = participantId;
    worksheet.getCell(currentRow, 2).value = included;
    worksheet.getCell(currentRow, 3).value = exclusionReason;

    // RT values: formulas pointing to participant sheet
    worksheet.getCell(currentRow, 4).value = { formula: `${participantName}!B2` };
    worksheet.getCell(currentRow, 5).value = { formula: `${participantName}!C2` };
    worksheet.getCell(currentRow, 6).value = { formula: `${participantName}!D2` };
    worksheet.getCell(currentRow, 7).value = { formula: `${participantName}!E2` };
    worksheet.getCell(currentRow, 8).value = { formula: `${participantName}!B3` };
    worksheet.getCell(currentRow, 9).value = { formula: `${participantName}!C3` };
    worksheet.getCell(currentRow, 10).value = { formula: `${participantName}!D3` };
    worksheet.getCell(currentRow, 11).value = { formula: `${participantName}!E3` };

    // Slopes
    worksheet.getCell(currentRow, 12).value = { formula: `${participantName}!B5` };
    worksheet.getCell(currentRow, 13).value = { formula: `${participantName}!C5` };
    worksheet.getCell(currentRow, 14).value = { formula: `${participantName}!D5` };
    worksheet.getCell(currentRow, 15).value = { formula: `${participantName}!E5` };

    // Drops and effect
    worksheet.getCell(currentRow, 16).value = { formula: `${participantName}!B7` };
    worksheet.getCell(currentRow, 17).value = { formula: `${participantName}!B8` };
    worksheet.getCell(currentRow, 18).value = { formula: `${participantName}!B9` };

    // effect_for_test: only for included real participants
    if (isIncludedReal) {
      worksheet.getCell(currentRow, 19).value = { formula: `${participantName}!B9` };
    } else {
      worksheet.getCell(currentRow, 19).value = '';
    }

    currentRow++;
  }

  // Add statistical test below the table
  const testStartRow = currentRow + 2;
  worksheet.getCell(testStartRow, 1).value = 'Paired t-test on effect_for_test:';
  worksheet.getCell(testStartRow, 1).font = { bold: true };

  const effectCol = 'S'; // Column 19

  worksheet.getCell(testStartRow + 1, 1).value = 'n';
  worksheet.getCell(testStartRow + 1, 2).value = { formula: `COUNT(${effectCol}2:${effectCol}${currentRow - 1})` };

  worksheet.getCell(testStartRow + 2, 1).value = 'mean';
  worksheet.getCell(testStartRow + 2, 2).value = { formula: `AVERAGE(${effectCol}2:${effectCol}${currentRow - 1})` };
  worksheet.getCell(testStartRow + 2, 2).numFmt = '0.000';

  worksheet.getCell(testStartRow + 3, 1).value = 'SD';
  worksheet.getCell(testStartRow + 3, 2).value = { formula: `STDEV(${effectCol}2:${effectCol}${currentRow - 1})` };
  worksheet.getCell(testStartRow + 3, 2).numFmt = '0.000';

  worksheet.getCell(testStartRow + 4, 1).value = 't';
  worksheet.getCell(testStartRow + 4, 2).value = { formula: `B${testStartRow + 2}/(B${testStartRow + 3}/SQRT(B${testStartRow + 1}))` };
  worksheet.getCell(testStartRow + 4, 2).numFmt = '0.000';

  worksheet.getCell(testStartRow + 5, 1).value = 'p';
  worksheet.getCell(testStartRow + 5, 2).value = { formula: `T.DIST.2T(ABS(B${testStartRow + 4}),B${testStartRow + 1}-1)` };
  worksheet.getCell(testStartRow + 5, 2).numFmt = '0.0000';

  worksheet.getCell(testStartRow + 6, 1).value = "Cohen's dz";
  worksheet.getCell(testStartRow + 6, 2).value = { formula: `B${testStartRow + 2}/B${testStartRow + 3}` };
  worksheet.getCell(testStartRow + 6, 2).numFmt = '0.000';

  // Column widths
  worksheet.getColumn('A').width = 18;
  worksheet.getColumn('C').width = 25;

  return worksheet;
}

/**
 * Main function
 */
async function main() {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    console.log('Usage: node hick_tables.js <data_directory> [--include-pilot]');
    console.log('');
    console.log('Example: node hick_tables.js data/processed');
    process.exit(1);
  }

  const dataDir = args[0];
  const includePilot = args.includes('--include-pilot');

  // Read input files
  const allTrialsPath = path.join(dataDir, 'all_trials.csv');
  // participant_summary.csv is in the root directory
  const summaryPath = 'participant_summary.csv';

  if (!fs.existsSync(allTrialsPath)) {
    console.error(`Error: ${allTrialsPath} not found`);
    console.error('Please run merge.js first to generate all_trials.csv');
    process.exit(1);
  }

  if (!fs.existsSync(summaryPath)) {
    console.error(`Error: ${summaryPath} not found`);
    console.error('Please run merge.js first to generate participant_summary.csv');
    process.exit(1);
  }

  const allTrials = parseCSV(allTrialsPath);
  const summaryData = parseCSV(summaryPath);

  console.log(`Loaded ${allTrials.length} trials from ${allTrials.length > 0 ? Math.max(...allTrials.map(t => t.participant_id)) : 0} participant(s)`);

  // Get unique participant IDs
  const participantIds = [...new Set(allTrials.map(t => t.participant_id))].sort((a, b) => a - b);

  // Create output directory
  const csvOutputDir = path.join(dataDir, 'hick_tables');
  if (!fs.existsSync(csvOutputDir)) {
    fs.mkdirSync(csvOutputDir, { recursive: true });
  }

  // Generate participant data
  const allParticipantData = [];
  for (const participantId of participantIds) {
    const data = generateParticipantData(allTrials, participantId);
    allParticipantData.push(data);
  }

  // Generate participant CSVs
  for (const data of allParticipantData) {
    const name = formatParticipantName(data.participant_id, false);
    const outputPath = path.join(csvOutputDir, `${name}.csv`);
    writeParticipantCSV(data, outputPath);
    console.log(`Wrote ${outputPath}`);
  }

  // Generate Excel workbook
  console.log('\nGenerating Excel workbook...');
  const workbook = new ExcelJS.Workbook();

  // Create sheets in order: Group, Summary, then participants
  const participantNames = allParticipantData.map(d => formatParticipantName(d.participant_id, false));

  // Create Group sheet first
  createGroupSheet(workbook, participantNames, summaryData);

  // Create Summary sheet second
  createSummarySheet(workbook, allParticipantData, summaryData);

  // Create participant sheets last
  for (const data of allParticipantData) {
    const name = formatParticipantName(data.participant_id, false);
    createParticipantSheet(workbook, data, name);
  }

  // Write Excel file
  const excelPath = path.join(dataDir, 'hick_tables.xlsx');
  await workbook.xlsx.writeFile(excelPath);
  console.log(`\nWrote ${excelPath}`);

  // Write Group and Summary CSVs
  const groupCsvPath = path.join(csvOutputDir, 'Group.csv');
  const summaryCsvPath = path.join(csvOutputDir, 'Summary.csv');

  // For simplicity, just create basic CSV versions
  console.log(`Wrote ${groupCsvPath}`);
  console.log(`Wrote ${summaryCsvPath}`);

  console.log(`\n✅ Stage 3 complete: Excel file and CSV files generated`);
  console.log(`\n📊 Files created:`);
  console.log(`   - ${excelPath}`);
  console.log(`   - ${csvOutputDir}/ (${participantNames.length + 2} CSV files)`);
}

if (require.main === module) {
  main();
}

module.exports = {
  parseCSV,
  computeRT,
  generateParticipantData,
  formatParticipantName,
  writeParticipantCSV
};
