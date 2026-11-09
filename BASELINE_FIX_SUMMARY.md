# Baseline Fix Summary

## Problem
The "Unrewarded Baseline" column in the Hick table was empty because unrewarded baseline blocks were not being created.

## Root Cause
In full experiment mode with `rewardOverride` set, the code was applying the override to the **condition label** instead of just controlling whether rewards are shown. This caused both learning sections to be labeled with the same condition (e.g., both "rewarded"), so the second section's baseline blocks were mislabeled.

### CSV Evidence (Before Fix)
From `P6767676767_v2_experiment_rewarded_RLL2_ULL1_data_2026-11-07-23.csv`:
```
rewarded,baseline,2    = 32 trials ✓
rewarded,baseline,4    = 32 trials ✓
unrewarded,baseline,2  = 0 trials  ✗
unrewarded,baseline,4  = 0 trials  ✗
unrewarded,test,2      = 16 trials ✓
unrewarded,test,4      = 16 trials ✓
```

The unrewarded baseline blocks existed but were mislabeled as "rewarded".

## Fix Applied

### File: src/experiment.js (lines 435-460)

**Before:**
```javascript
const firstCondition = rewardOverride || (versionInfo.order === "rewarded_first" ? "rewarded" : "unrewarded");
const secondCondition = rewardOverride || (versionInfo.order === "rewarded_first" ? "unrewarded" : "rewarded");
```

**After:**
```javascript
// IMPORTANT: Always use "rewarded" and "unrewarded" labels for data recording
// The rewardOverride only affects whether stars/points are SHOWN, not the condition label
const firstCondition = versionInfo.order === "rewarded_first" ? "rewarded" : "unrewarded";
const secondCondition = versionInfo.order === "rewarded_first" ? "unrewarded" : "rewarded";
```

## Verification

Tested all 4 versions (participants 1-4) using `test_all_versions.js`:

### Version 0 (rewarded_first, R=L1, U=L2)
✓ rewarded,baseline,2: 16
✓ rewarded,baseline,4: 16
✓ unrewarded,baseline,2: 16
✓ unrewarded,baseline,4: 16

### Version 1 (unrewarded_first, R=L1, U=L2)
✓ rewarded,baseline,2: 16
✓ rewarded,baseline,4: 16
✓ unrewarded,baseline,2: 16
✓ unrewarded,baseline,4: 16

### Version 2 (rewarded_first, R=L2, U=L1)
✓ rewarded,baseline,2: 16
✓ rewarded,baseline,4: 16
✓ unrewarded,baseline,2: 16
✓ unrewarded,baseline,4: 16

### Version 3 (unrewarded_first, R=L2, U=L1)
✓ rewarded,baseline,2: 16
✓ rewarded,baseline,4: 16
✓ unrewarded,baseline,2: 16
✓ unrewarded,baseline,4: 16

**All 4 versions PASSED!**

## Expected Behavior (Full Experiment)

### Baseline Structure
Each condition gets:
- One 2-choice baseline block (16 trials)
- One 4-choice baseline block (16 trials)
- Total: 32 baseline trials per condition

### Total Baseline Trials
- Rewarded baseline: 32 trials (16×2 + 16×4)
- Unrewarded baseline: 32 trials (16×2 + 16×4)
- **Grand total: 64 baseline trials**

### Hick Table Columns (After Fix)
All 4 columns will now be filled:
1. **Rewarded Practice Baseline** ✓
2. **Final Test** ✓
3. **Final Baseline** (Unrewarded) ✓
4. **Final Test** ✓

## Additional Fix: Total Points in Plot Table

Added total points earned to the plot CSV (row 13):
```
total points earned,{points},,,,
```

### File: src/data.js (lines 300-301, 371)
- Line 300-301: Extract totalPoints from sessionData
- Line 371: Add row to CSV output

## Impact of RewardOverride Change

**Important:** The `rewardOverride` dropdown functionality has been modified:

### Before
- Dropdown changed the **condition label** in data
- Could cause mislabeling of trials

### After
- Dropdown does NOT affect condition labels in full experiment mode
- Condition labels are always based on order (rewarded_first vs unrewarded_first)
- For practice/test modes, override still works as expected

### Recommendation
If you want to control whether rewards are shown in full experiment mode, you may need to add additional logic to check both the condition label AND the rewardOverride when displaying feedback. Currently, only the condition label determines reward display.

## Files Changed
1. **src/experiment.js** - Fixed condition labels (lines 435-460)
2. **src/data.js** - Added total points to plot (lines 300-301, 371)
3. **test_all_versions.js** - New test script

## Run Tests
```bash
node test_all_versions.js
```
