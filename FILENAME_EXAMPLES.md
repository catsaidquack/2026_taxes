# File Download Naming

## Summary
Downloaded CSV files now correctly label rewarded vs unrewarded based on the actual condition used.

## New Filename Format
```
P{id}_v{version}_{mode}_{condition}_RL{list}_UL{list}_{type}_{timestamp}.csv
```

## Examples

### Practice Mode (Rewarded by default)
**Dropdown:** Rewarded
**Filename:** `P1_v0_practice_rewarded_RLL1_ULL2_data_20261106-1430.csv`

**Dropdown:** Unrewarded
**Filename:** `P1_v0_practice_unrewarded_RLL1_ULL2_data_20261106-1430.csv`

### Test Mode (Unrewarded by default)
**Dropdown:** Unrewarded
**Filename:** `P2_v1_test_unrewarded_RLL1_ULL2_data_20261106-1445.csv`

**Dropdown:** Rewarded
**Filename:** `P2_v1_test_rewarded_RLL1_ULL2_data_20261106-1445.csv`

### Full Experiment
**Dropdown:** (none - uses both conditions)
**Filename:** `P3_v2_experiment_rewarded_first_RLL2_ULL1_data_20261106-1500.csv`

**Dropdown:** Rewarded (forces both to be rewarded)
**Filename:** `P3_v2_experiment_rewarded_RLL2_ULL1_data_20261106-1500.csv`

**Dropdown:** Unrewarded (forces both to be unrewarded)
**Filename:** `P3_v2_experiment_unrewarded_RLL2_ULL1_data_20261106-1500.csv`

## Filename Parts Explained

| Part | Example | Meaning |
|------|---------|---------|
| P{id} | P1 | Participant ID |
| v{version} | v0 | Version 0-3 |
| {mode} | practice | practice, test, or experiment |
| {condition} | rewarded | rewarded, unrewarded, or order (rewarded_first/unrewarded_first) |
| RL{list} | RLL1 | Rewarded list (L1, L2, L3, or L4) |
| UL{list} | ULL2 | Unrewarded list |
| {type} | data | data or plot |
| {timestamp} | 20261106-1430 | YYYYMMDD-HHMM |

## How It Works

### Logic:
1. **If dropdown override is set** → Use that (rewarded or unrewarded)
2. **Else if practice mode** → Label as "rewarded" (default)
3. **Else if test mode** → Label as "unrewarded" (default)
4. **Else (full experiment)** → Use order (rewarded_first or unrewarded_first)

### Files Changed:
- **[data.js:7](src/data.js#L7)** - Added mode & rewardOverride to createSessionData
- **[data.js:161-196](src/data.js#L161-L196)** - Updated makeFilename logic
- **[experiment.js:17](src/experiment.js#L17)** - Pass mode & rewardOverride to createSessionData

## Before vs After

### Before (WRONG):
- Practice Unrewarded: `P1_v0_RLL1_ULL2_rewarded_first_data_20261106-1430.csv` ❌
  - Says "rewarded_first" even though unrewarded was selected!

### After (CORRECT):
- Practice Unrewarded: `P1_v0_practice_unrewarded_RLL1_ULL2_data_20261106-1430.csv` ✓
  - Correctly says "unrewarded"!

## Two Files Downloaded
Both files use the same naming:
1. **data file:** Trial-by-trial data
2. **plot file:** Wide-format summary data

Example:
- `P1_v0_practice_rewarded_RLL1_ULL2_data_20261106-1430.csv`
- `P1_v0_practice_rewarded_RLL1_ULL2_plot_20261106-1430.csv`
