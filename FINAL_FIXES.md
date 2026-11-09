# Final Fixes Summary

## All Issues Fixed

### 1. ✅ Practice block order now consistent (2, 4, 2, 4)
**File:** [src/experiment.js](src/experiment.js)
- **Line 194:** Baseline blocks - changed from `shuffle([2, 4])` to `[2, 4]`
- **Line 251:** Training blocks - changed from `shuffle([2, 4])` to `[2, 4]`
- **Result:** Blocks always run in order: 2-choice, then 4-choice

### 2. ✅ Rewarded test blocks no longer show +1/stars
**File:** [config.js](config.js)
- **Line 65:** `TEST_REWARDS: false` (already set)
- **How it works:**
  - `data.js:62` only computes `fast` for `blockType === "training"`
  - `timeline.js:89` only shows rewards when `TEST_REWARDS` is true
  - Test blocks never show stars or +1 points

### 3. ✅ Unrewarded test blocks never show +1/stars
**Already working correctly:**
- `timeline.js:89` checks `condition === "rewarded"`
- Unrewarded blocks never show rewards, regardless of block type

### 4. ✅ Test phase now shows answer feedback
**File:** [config.js](config.js)
- **Line 60:** Changed `TEST_FEEDBACK: false` to `TEST_FEEDBACK: true`
- **Result:** Test blocks now show:
  - "Correct"
  - "Incorrect — [word] is [KEY]"
  - "Too slow — [word] is [KEY]"
- **No rewards shown** (controlled separately by TEST_REWARDS)

### 5. ✅ Replaced "wing" with "town"
**File:** [words.js](words.js)
- **Line 20:** L4 four-word set now: `["ring", "coin", "town", "lake"]`
- **Was:** `["ring", "coin", "wing", "lake"]`

### 6. ✅ End screen points display fixed
**File:** [src/experiment.js](src/experiment.js)
- **Lines 541-564:** End screen now uses function to evaluate points at runtime
- **Behavior:**
  - **Practice mode (rewarded):** Shows "Total points earned: [number]"
  - **Test mode (unrewarded):** No points message shown
  - **Full experiment:** Shows points (includes both conditions, but only rewarded earns points)

## Summary of Changes

| Issue | File | Lines | Change |
|-------|------|-------|--------|
| Block order | experiment.js | 194, 251 | Remove shuffle, use `[2, 4]` |
| Test feedback | config.js | 60 | `TEST_FEEDBACK: true` |
| Word replacement | words.js | 20 | "wing" → "town" |
| End screen | experiment.js | 541-564 | Dynamic points display |

## Expected Behavior Now

### During Practice (Training Blocks)
- Order: 2-choice, 4-choice, 2-choice, 4-choice, ...
- Rewarded: Shows stars/+1 for fast correct responses
- Unrewarded: No stars/+1 shown

### During Test
- Order: Study screen → 2-choice block → Study screen → 4-choice block
- Shows: "Correct", "Incorrect — word is K", etc.
- Never shows: Stars, +1, "Faster than your goal"
- Uses new words (L3/L4) with solutions displayed before each block

### End Screen
- Rewarded mode: "Total points earned: 42"
- Unrewarded mode: No points message
- Full experiment: Points from rewarded condition only
