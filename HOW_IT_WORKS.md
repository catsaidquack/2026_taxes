# How the Data Processing Works

## The Analysis Pipeline

### Input: Raw Trial Data

Your raw data file (`P1_Full_mia.csv`) contains one row per trial with these key columns:

- `participant_id`: Which person
- `phase`: "learning" or "test"
- `condition`: "rewarded" or "unrewarded"
- `block_type`: "baseline", "training", or "test"
- `set_size`: 2 or 4 (number of choices)
- `correct`: 1 or 0
- `rt`: Reaction time in milliseconds
- `rt_valid`: 1 if rt >= 200ms, else 0

### What `merge.js` Does

#### Step 1: Filter to Correct, Valid Trials

For each "cell" (participant × condition × block_type × set_size), it:

1. Finds all trials matching that combination
2. Filters to only trials where `correct=1` AND `rt_valid=1`
3. Computes:
   - `n_cv`: Number of correct, valid trials
   - `rtmean`: Mean RT of those trials
   - `rtmed`: Median RT of those trials
   - `acc`: Overall accuracy (all trials, including errors)

**Example for P1, rewarded baseline, 2-choice:**

```
From your data file, lines 2-17 (16 trials total):
- 15 trials have correct=1 (93.75% accuracy)
- Of those 15 correct, all have rt_valid=1
- n_cv = 15
- rtmean = (1424+629+629+623+711+583+852+603+852+604+473+593+1003+749+502)/15 = 722.0
- acc = 15/16 = 0.938
```

#### Step 2: Compute Slopes

For each participant × condition × block_type, it computes the **Hick slope**:

$$\text{slope} = \text{rtmean}_4 - \text{rtmean}_2$$

This is in **ms per bit** because:
- 2 choices = 1 bit (log₂(2) = 1)
- 4 choices = 2 bits (log₂(4) = 2)
- Slope = (RT₄ - RT₂) / (2 bits - 1 bit) = RT₄ - RT₂

**Example for P1, rewarded baseline:**
```
rtmean₂ = 722.0 ms
rtmean₄ = 1229.0 ms
slope = 1229.0 - 722.0 = 507.0 ms/bit
```

#### Step 3: Compute Drops

For each participant × condition:

$$\text{drop} = \text{slope}_{\text{baseline}} - \text{slope}_{\text{test}}$$

A positive drop means the slope got flatter (better performance with more choices).

**Example for P1, rewarded:**
```
baseline slope = 507.0 ms/bit
test slope = -230.3 ms/bit
drop = 507.0 - (-230.3) = 737.3 ms/bit
```

#### Step 4: Compute Effect

For each participant:

$$\text{effect} = \text{drop}_{\text{rewarded}} - \text{drop}_{\text{unrewarded}}$$

This is the **main result**: How much more did reward help compared to practice alone?

**Example for P1:**
```
rewarded drop = 737.3 ms/bit
unrewarded drop = 704.1 ms/bit
effect = 737.3 - 704.1 = 33.2 ms/bit
```

### Output: `participant_summary.csv`

One row per participant with all these calculations:

```csv
participant_id,excluded,rt_usable,
rew_base_rtmean2,rew_base_rtmean4,rew_base_slope_rtmean,
rew_test_rtmean2,rew_test_rtmean4,rew_test_slope_rtmean,
rew_drop_rtmean,
unrew_base_rtmean2,unrew_base_rtmean4,unrew_base_slope_rtmean,
unrew_test_rtmean2,unrew_test_rtmean4,unrew_test_slope_rtmean,
unrew_drop_rtmean,
effect_rtmean
```

## Running It Yourself

### For a Single Participant

```bash
node tools/merge.js path/to/P2_data.csv
```

Output:
```
Processing 1 file(s)...
Processed 1 participant(s)
Excluded: 0
RT-usable: 0

Wrote participant_summary.csv
```

### For Multiple Participants

Put all data files in one directory, then:

```bash
node tools/merge.js path/to/data_directory/
```

It finds all CSV files matching the pattern `*_data_*.csv` and processes them together.

Output:
```
Processing 5 file(s)...
Processed 5 participant(s)
Excluded: 1
RT-usable: 4

Wrote participant_summary.csv
Wrote data/processed/results.txt
Wrote data/processed/results.csv
...
```

### Extract Plot Data

```bash
node tools/extract_plot_data.js participant_summary.csv
```

This creates `plot_data.csv` with 8 rows per participant:
- 4 lines (rew_base, rew_test, unrew_base, unrew_test)
- 2 points per line (1 bit, 2 bits)

## Understanding the Columns

### Participant Summary Columns

**Basic info:**
- `participant_id`: Participant number
- `version`: Counterbalancing version (0-5)
- `condition_order`: "rewarded_first" or "unrewarded_first"
- `excluded`: 1 if excluded (low accuracy or high timeouts)
- `rt_usable`: 1 if all cells have ≥5 correct valid trials

**Cell measures** (for each condition × block_type × set_size):

Format: `{cond}_{block}_{measure}{size}`
- `cond`: `rew` or `unrew`
- `block`: `base` (baseline), `train` (last training), `test`
- `measure`: `n_trials`, `n_cv`, `rtmean`, `rtmed`, `acc`, `ies`
- `size`: `2` or `4`

Examples:
- `rew_base_rtmean2`: Rewarded baseline, mean RT for 2-choice
- `unrew_test_acc4`: Unrewarded test, accuracy for 4-choice

**Slopes** (for each condition × block_type):

Format: `{cond}_{block}_slope_rtmean`
- Example: `rew_base_slope_rtmean` = slope at rewarded baseline

**Drops** (for each condition):

Format: `{cond}_drop_rtmean`
- Example: `rew_drop_rtmean` = baseline slope - test slope for rewarded

**Effects** (overall):

- `effect_rtmean`: Rewarded drop - Unrewarded drop (main result)
- `effect_rtmed`: Same using median RT
- `effect_ies`: Same using inverse efficiency score
- `effect_test_acc`: Difference in test accuracy

## Exclusion Criteria

Participants are excluded if:
- Overall accuracy < 70%
- Timeout rate > 20%
- Session not completed

Even if excluded, they appear in `participant_summary.csv` with `excluded=1`.

Participants are marked `rt_usable=0` if any of the 8 main cells has < 5 correct valid trials.

## File Naming Convention

The script looks for files matching: `*_data_*.csv`

Examples that work:
- `P1_data_2026-10-30.csv`
- `P2_Full_data.csv`
- `participant_3_data_final.csv`

The participant ID is extracted from the `participant_id` column in the CSV, not the filename.

## What If You Want to Customize?

All the settings are at the top of `tools/merge.js`:

```javascript
// Minimum valid correct trials per cell for RT analysis
const MIN_CV_PER_CELL = 5;

// Whole-participant exclusion thresholds
const MIN_OVERALL_ACCURACY = 0.70;  // 70%
const MAX_TIMEOUT_RATE = 0.20;      // 20%
```

You can edit these if you want different thresholds.

## Quick Reference

```bash
# Process one participant
node tools/merge.js P1_Full_mia.csv

# Process all participants in a directory
node tools/merge.js /path/to/data/

# Extract plot data
node tools/extract_plot_data.js participant_summary.csv

# View results
cat data/processed/results.txt
```

## Troubleshooting

**"Processing 0 file(s)"**
- Make sure the file has `_data_` in the name
- Or pass the filename directly: `node tools/merge.js exact_filename.csv`

**"Excluded: 1"**
- Check `participant_summary.csv` for the `exclusion_reason` column
- Common reasons: accuracy < 70%, timeouts > 20%

**"RT-usable: 0"**
- Check `low_cells` column to see which cells have < 5 correct valid trials
- This is common with small test datasets
- Participant is still analyzed, just flagged for RT analyses

**"No files found"**
- Make sure you're in the right directory
- Use absolute paths: `/Users/kirafox/Documents/2026_taxes/Results/`
