#!/usr/bin/env node
/**
 * Extract Hick slope data for plotting
 * Creates a simple CSV that can be plotted in Excel, Google Sheets, or Python
 */

const fs = require('fs');
const path = require('path');

function extractPlotData(summaryCSV, outputCSV, wideFormat = false) {
  // Read participant summary
  const content = fs.readFileSync(summaryCSV, 'utf-8');
  const lines = content.trim().split('\n');
  const headers = lines[0].split(',');

  if (wideFormat) {
    // Wide format: Perfect for Google Sheets charting
    extractPlotDataWide(summaryCSV, outputCSV);
    return;
  }

  // Prepare output data (long format)
  const plotData = [];
  plotData.push(['participant_id', 'condition', 'phase', 'bits', 'rt_ms', 'slope_ms_per_bit']);

  // Process each participant
  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',');
    if (values.length < headers.length) continue;

    const participant = {};
    headers.forEach((h, idx) => {
      const val = values[idx];
      participant[h] = val === '' ? null : (isNaN(val) ? val : Number(val));
    });

    const pid = participant.participant_id;

    // Skip excluded participants
    if (participant.excluded === 1) {
      console.log(`Skipping P${pid} (excluded: ${participant.exclusion_reason})`);
      continue;
    }

    // Extract 4 lines × 2 points each = 8 rows per participant
    const lines_to_extract = [
      {
        condition: 'rewarded',
        phase: 'baseline',
        bits1: participant.rew_base_rtmean2,
        bits2: participant.rew_base_rtmean4,
        slope: participant.rew_base_slope_rtmean
      },
      {
        condition: 'rewarded',
        phase: 'test',
        bits1: participant.rew_test_rtmean2,
        bits2: participant.rew_test_rtmean4,
        slope: participant.rew_test_slope_rtmean
      },
      {
        condition: 'unrewarded',
        phase: 'baseline',
        bits1: participant.unrew_base_rtmean2,
        bits2: participant.unrew_base_rtmean4,
        slope: participant.unrew_base_slope_rtmean
      },
      {
        condition: 'unrewarded',
        phase: 'test',
        bits1: participant.unrew_test_rtmean2,
        bits2: participant.unrew_test_rtmean4,
        slope: participant.unrew_test_slope_rtmean
      }
    ];

    for (const line of lines_to_extract) {
      // Skip if data is missing
      if (line.bits1 === null || line.bits2 === null) {
        console.log(`  Warning: Missing RT data for P${pid} ${line.condition} ${line.phase}`);
        continue;
      }

      // Add two points (1 bit and 2 bits)
      plotData.push([pid, line.condition, line.phase, 1, line.bits1.toFixed(1), line.slope.toFixed(1)]);
      plotData.push([pid, line.condition, line.phase, 2, line.bits2.toFixed(1), line.slope.toFixed(1)]);
    }

    // Print summary for this participant
    console.log(`\nP${pid}:`);
    console.log(`  Rewarded drop: ${participant.rew_drop_rtmean.toFixed(1)} ms/bit`);
    console.log(`  Unrewarded drop: ${participant.unrew_drop_rtmean.toFixed(1)} ms/bit`);
    console.log(`  Effect: ${participant.effect_rtmean.toFixed(1)} ms/bit`);
  }

  // Write output CSV
  const csv = plotData.map(row => row.join(',')).join('\n');
  fs.writeFileSync(outputCSV, csv, 'utf-8');
  console.log(`\nWrote plot data to ${outputCSV}`);
  console.log('\nTo plot in Google Sheets:');
  console.log('1. Import this CSV');
  console.log('2. Create a line chart with:');
  console.log('   - X-axis: bits column');
  console.log('   - Series: One per condition+phase combination');
  console.log('   - Group by: participant_id (if multiple participants)');
}

/**
 * Extract data in WIDE format - perfect for Google Sheets charting
 * Each row is a bits value, each column is a series
 */
function extractPlotDataWide(summaryCSV, outputCSV) {
  // Read participant summary
  const content = fs.readFileSync(summaryCSV, 'utf-8');
  const lines = content.trim().split('\n');
  const headers = lines[0].split(',');

  // Process each participant (for now, just one at a time)
  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',');
    if (values.length < headers.length) continue;

    const participant = {};
    headers.forEach((h, idx) => {
      const val = values[idx];
      participant[h] = val === '' ? null : (isNaN(val) ? val : Number(val));
    });

    const pid = participant.participant_id;

    // Skip excluded participants
    if (participant.excluded === 1) {
      console.log(`Skipping P${pid} (excluded: ${participant.exclusion_reason})`);
      continue;
    }

    // Create wide format table
    const wideData = [];

    // Header row
    wideData.push([
      'bits',
      'Rewarded Baseline',
      'Rewarded Test',
      'Unrewarded Baseline',
      'Unrewarded Test'
    ]);

    // Row 1: 1 bit (2 choices)
    wideData.push([
      1,
      participant.rew_base_rtmean2 !== null ? participant.rew_base_rtmean2.toFixed(1) : '',
      participant.rew_test_rtmean2 !== null ? participant.rew_test_rtmean2.toFixed(1) : '',
      participant.unrew_base_rtmean2 !== null ? participant.unrew_base_rtmean2.toFixed(1) : '',
      participant.unrew_test_rtmean2 !== null ? participant.unrew_test_rtmean2.toFixed(1) : ''
    ]);

    // Row 2: 2 bits (4 choices)
    wideData.push([
      2,
      participant.rew_base_rtmean4 !== null ? participant.rew_base_rtmean4.toFixed(1) : '',
      participant.rew_test_rtmean4 !== null ? participant.rew_test_rtmean4.toFixed(1) : '',
      participant.unrew_base_rtmean4 !== null ? participant.unrew_base_rtmean4.toFixed(1) : '',
      participant.unrew_test_rtmean4 !== null ? participant.unrew_test_rtmean4.toFixed(1) : ''
    ]);

    // Write CSV
    const csv = wideData.map(row => row.join(',')).join('\n');

    // For single participant, use the output filename directly
    // For multiple, use P{id}_{outputCSV}
    const filename = lines.length === 2 ? outputCSV :
      path.join(path.dirname(outputCSV), `P${pid}_${path.basename(outputCSV)}`);

    fs.writeFileSync(filename, csv, 'utf-8');

    // Print summary
    console.log(`\n=== P${pid} ===`);
    console.log(`Wrote wide-format plot data to ${filename}`);
    console.log(`\nSlopes (ms/bit):`);
    console.log(`  Rewarded Baseline:  ${participant.rew_base_slope_rtmean.toFixed(1)}`);
    console.log(`  Rewarded Test:      ${participant.rew_test_slope_rtmean.toFixed(1)}`);
    console.log(`  Unrewarded Baseline: ${participant.unrew_base_slope_rtmean.toFixed(1)}`);
    console.log(`  Unrewarded Test:    ${participant.unrew_test_slope_rtmean.toFixed(1)}`);
    console.log(`\nSlope drops (Baseline - Test):`);
    console.log(`  Rewarded:   ${participant.rew_drop_rtmean.toFixed(1)} ms/bit`);
    console.log(`  Unrewarded: ${participant.unrew_drop_rtmean.toFixed(1)} ms/bit`);
    console.log(`  Effect of reward: ${participant.effect_rtmean.toFixed(1)} ms/bit`);
    console.log(`\n📊 To plot in Google Sheets:`);
    console.log(`1. Import ${filename}`);
    console.log(`2. Select all data (3 rows × 5 columns)`);
    console.log(`3. Insert > Chart (Line chart)`);
    console.log(`4. Done! Google Sheets will create 4 lines automatically`);
    console.log(`\n🎨 Formatting:`);
    console.log(`   - Blue solid:  Rewarded Baseline`);
    console.log(`   - Blue dashed: Rewarded Test`);
    console.log(`   - Red solid:   Unrewarded Baseline`);
    console.log(`   - Red dashed:  Unrewarded Test`);
  }
}

// Main
if (require.main === module) {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    console.log('Usage: node extract_plot_data.js <participant_summary.csv> [output.csv] [--wide]');
    console.log('  --wide: Output in wide format (perfect for Google Sheets charting)');
    process.exit(1);
  }

  const summaryCSV = args[0];
  const wideFormat = args.includes('--wide');
  const outputCSV = args.find(arg => arg.endsWith('.csv') && arg !== summaryCSV) ||
                    (wideFormat ? 'plot_data_wide.csv' : 'plot_data.csv');

  if (!fs.existsSync(summaryCSV)) {
    console.error(`Error: File not found: ${summaryCSV}`);
    process.exit(1);
  }

  extractPlotData(summaryCSV, outputCSV, wideFormat);
}

module.exports = { extractPlotData };
