# Data Analysis Pipeline - Quick Start Guide

This guide shows you how to analyze your reaction time data and create Hick-Hyman slope graphs.

## Overview

```
Your Data → [merge.js] → participant_summary.csv + all_trials.csv
                              ↓                            ↓
                    [extract_plot_data.js]      [hick_tables.js]
                              ↓                            ↓
                       plot_data.csv              hick_tables.xlsx
                              ↓                            ↓
                          Graph                    Excel Tables
```

## Quick Start (3 Steps)

### Step 1: Analyze Your Data

Put your data file in the `Results/` directory and run:

```bash
node tools/merge.js Results/P1_Full_mia.csv
```

**Output:**
- `participant_summary.csv` - All calculations for each participant
- `data/processed/all_trials.csv` - All trial-level data combined
- `data/processed/results.txt` - Statistical results in plain English
- `data/processed/results.csv` - Results in CSV format

### Step 2: Generate Excel Tables (New!)

```bash
node tools/hick_tables.js data/processed
```

**Output:**
- `data/processed/hick_tables.xlsx` - Excel file with formulas and formatting
- `data/processed/hick_tables/` - Individual CSV files for each participant

**Features:**
- One sheet per participant with Hick slope data
- **Group sheet** - Averages across all RT-usable participants
- **Summary sheet** - All participants with live formulas and t-test
- Automatic highlighting of cells with n < 5
- Ready to import into Google Sheets

**To import into Google Sheets:**
1. Go to Google Sheets
2. File → Import → Upload
3. Select `hick_tables.xlsx`
4. Choose "Replace spreadsheet"
5. On the Group sheet, select A1:E3
6. Insert → Chart → Line chart
7. Done!

### Step 3: Extract Plot Data (Alternative Method)

```bash
node tools/extract_plot_data.js participant_summary.csv
```

**Output:**
- `plot_data.csv` - Ready to import into Google Sheets

1. Import `plot_data.csv` into Google Sheets
2. Select the data table
3. Insert → Chart → Line chart
4. Format the series as needed

**Tip:** Using `hick_tables.xlsx` (Step 2) is easier because it includes formatting and formulas!

## For Multiple Participants

Put all data files in one directory:

```bash
node tools/merge.js path/to/data_directory/
```

The script automatically finds all `*_data_*.csv` files and processes them together.

## Understanding Your Results

### Key Values in `participant_summary.csv`

For each participant, you get:

**RT values** (mean reaction time for correct, valid trials):
- `rew_base_rtmean2`: Rewarded baseline, 2-choice (1 bit)
- `rew_base_rtmean4`: Rewarded baseline, 4-choice (2 bits)
- `rew_test_rtmean2`: Rewarded test, 2-choice
- `rew_test_rtmean4`: Rewarded test, 4-choice
- Same for `unrew_base_*` and `unrew_test_*`

**Slopes** (how much RT increases per bit):
- `rew_base_slope_rtmean`: Rewarded baseline slope = rtmean4 - rtmean2
- `rew_test_slope_rtmean`: Rewarded test slope
- `unrew_base_slope_rtmean`: Unrewarded baseline slope
- `unrew_test_slope_rtmean`: Unrewarded test slope

**Drops** (improvement from baseline to test):
- `rew_drop_rtmean`: Rewarded drop = base slope - test slope
- `unrew_drop_rtmean`: Unrewarded drop

**Effect** (main result):
- `effect_rtmean`: Effect of reward = rewarded drop - unrewarded drop

### Example: Participant 1

```
Rewarded Baseline:  slope = 507.0 ms/bit
Rewarded Test:      slope = -230.3 ms/bit
→ Drop = 507.0 - (-230.3) = 737.3 ms/bit

Unrewarded Baseline: slope = 974.1 ms/bit
Unrewarded Test:     slope = 270.0 ms/bit
→ Drop = 974.1 - 270.0 = 704.1 ms/bit

Effect of reward = 737.3 - 704.1 = 33.2 ms/bit
```

**Interpretation:** Reward helped flatten the slope by an extra 33.2 ms/bit compared to practice alone.

## File Locations

**After running the analysis:**

```
2026_taxes/
├── participant_summary.csv          ← Main results (one row per participant)
├── plot_data.csv                    ← Ready for graphing
├── data/processed/
│   ├── all_trials.csv               ← All trial-level data combined
│   ├── results.txt                  ← Statistical results (plain English)
│   ├── results.csv                  ← Statistical results (CSV)
│   ├── speed_accuracy_table.csv     ← Accuracy and RT by condition
│   ├── graph_data.csv               ← Group averages for Hick plot
│   ├── hick_tables.xlsx             ← Excel file with formulas (NEW!)
│   └── hick_tables/                 ← Individual CSV files per participant
│       ├── P001.csv
│       ├── P002.csv
│       ├── Group.csv
│       └── Summary.csv
└── tools/
    ├── merge.js                     ← Main analysis script
    ├── hick_tables.js               ← Generate Excel tables (NEW!)
    └── extract_plot_data.js         ← Extract data for plotting
```

## Detailed Documentation

- **[HOW_IT_WORKS.md](HOW_IT_WORKS.md)** - Complete explanation of the analysis pipeline
- **[HICK_SLOPE_GRAPH.md](HICK_SLOPE_GRAPH.md)** - Detailed graphing instructions
- **[GOOGLE_SHEETS_GRAPHING.md](GOOGLE_SHEETS_GRAPHING.md)** - Step-by-step Google Sheets guide
- **[QUICK_GRAPH_SETUP.md](QUICK_GRAPH_SETUP.md)** - 5-minute quick setup

## Common Questions

### Q: What if I get "Excluded: 1"?

Check the `exclusion_reason` column in `participant_summary.csv`. Common reasons:
- Overall accuracy < 70%
- Timeout rate > 20%
- Session not completed

### Q: What does "RT-usable: 0" mean?

The participant doesn't have enough correct, valid trials (minimum 5 per cell) for reliable RT analysis. They're still included in accuracy analyses.

Check the `low_cells` column to see which cells are below the threshold.

### Q: How do I change the exclusion criteria?

Edit the constants at the top of `tools/merge.js`:

```javascript
const MIN_CV_PER_CELL = 5;          // Min correct valid trials per cell
const MIN_OVERALL_ACCURACY = 0.70;  // 70% accuracy threshold
const MAX_TIMEOUT_RATE = 0.20;      // 20% timeout threshold
```

### Q: Can I analyze just one participant?

Yes! Pass the file directly:

```bash
node tools/merge.js Results/P1_Full_mia.csv
```

### Q: How do I combine multiple participants' graphs?

Option 1: Create separate graphs for each participant
Option 2: Use the group-level `graph_data.csv` which shows average slopes across all participants

### Q: What if my data file has a different name?

The script looks for files containing `_data_` in the name. To process any file:

```bash
node tools/merge.js path/to/exact_filename.csv
```

## Troubleshooting

**"No files found"**
→ Make sure the file has `_data_` in the name, or pass the exact filename

**"Processing 0 file(s)"**
→ Check that you're in the correct directory or use absolute paths

**Graph shows strange values**
→ Double-check you're using the right columns from `plot_data.csv`
→ Make sure bits=1 for 2-choice and bits=2 for 4-choice

**Lines won't become dashed**
→ In Google Sheets: Select the series → Customize → Series → Line type → Dashed

## Need Help?

1. Check [HOW_IT_WORKS.md](HOW_IT_WORKS.md) for the complete explanation
2. Check [HICK_SLOPE_GRAPH.md](HICK_SLOPE_GRAPH.md) for graphing help
3. Look at the example data in `tests/test_data_P99.csv`
4. Run the test: `node --test tests/merge.test.js`

## Testing the Pipeline

Run the built-in tests:

```bash
# Test the analysis functions
node --test tests/merge.test.js

# Test with sample data
node tools/merge.js tests/test_data_P99.csv
```

All tests should pass (21 tests total).
