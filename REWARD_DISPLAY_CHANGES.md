# Reward Display Control Implementation

## Summary of Changes

This document tracks all changes made to implement reward display control in the experiment.

## Key Changes

### 1. Homepage Reward Mode Dropdown

**Location:** `index.html` lines 150-154

**Description:** Added a dropdown menu on the homepage to control training reward display:
- **Rewarded:** Shows stars, points, and point explanations during training
- **Unrewarded:** Suppresses all reward displays globally

**URL Parameter:** `&reward=rewarded` or `&reward=unrewarded` passed to experiment

### 2. Reward Display Logic

**Core Principle:** All reward-related displays now check TWO conditions:
1. `condition === "rewarded"` (the experimental condition)
2. `rewardOverride !== "unrewarded"` (the global display setting)

Both must be true for rewards to display.

### 3. Updated Files and Functions

#### A. `src/experiment.js`

**Lines 254-255:** Training points introduction screen
```javascript
const showPointsIntro = (condition === 'rewarded') && (rewardOverride !== 'unrewarded');
```
- Only shows "Time to Earn Points!" explanation when both conditions met

**Lines 305:** Goal screen point explanation
```javascript
if (condition === 'rewarded' && rewardOverride !== 'unrewarded')
```
- Shows "How to earn points" reminder box before each training block

**Lines 404:** Training block summary
```javascript
if (condition === 'rewarded' && rewardOverride !== 'unrewarded')
```
- Shows "Stars this round", "Bonus", and "Total points" after training blocks

**Lines 213, 342, 548:** Block context objects
- Added `rewardOverride: rewardOverride` to all blockContext objects
- Passes reward setting to timeline functions

**Lines 487-488:** Test phase instructions
```javascript
const sawRewards = (mode === 'practice' || mode === 'experiment' || rewardOverride === 'rewarded')
                   && rewardOverride !== 'unrewarded';
```
- Only shows "no stars or points" message if participant actually saw rewards

**Lines 578:** End screen
```javascript
const hasRewardedBlocks = (mode === 'practice' || mode === 'experiment') && rewardOverride !== 'unrewarded';
```
- Only shows "Total points earned" if rewards were displayed

#### B. `src/timeline.js`

**Lines 74, 89-91:** Feedback generation
```javascript
const { blockType, condition, rewardOverride } = blockContext;
const showRewards = ((blockType === "training") || (blockType === "test" && config.TEST_REWARDS))
                     && condition === "rewarded"
                     && rewardOverride !== "unrewarded";
```
- Stars (⭐) and "+1" only show when all three conditions met

**Lines 296:** Block summary function signature
```javascript
function makeBlockSummary(blockTrials, blockType, condition, bar, rewardOverride)
```
- Added `rewardOverride` parameter

**Lines 332:** Training block summary
```javascript
if (condition === "rewarded" && rewardOverride !== "unrewarded")
```
- Point displays in summary screens

**Lines 345:** Test block summary
```javascript
if (config.TEST_REWARDS && condition === "rewarded" && rewardOverride !== "unrewarded")
```
- Point displays in test summaries (if TEST_REWARDS enabled)

## What Gets Suppressed in Unrewarded Mode

When `rewardOverride === "unrewarded"`, the following are hidden:

1. **Training intro screen** - "Time to Earn Points!" detailed explanation
2. **Goal screen reminders** - "How to earn points" box before each training block
3. **Trial feedback** - Gold star ⭐ and "+1" on fast correct responses
4. **Block summaries** - "Stars this round", "Bonus", "Total points"
5. **Test intro message** - "During this final test, there will be no stars or points"
6. **End screen** - "Total points earned"

## What Still Happens (Data Recording)

**Important:** Points are ALWAYS calculated and recorded in the data files, regardless of display setting:
- `points_earned` column: always populated
- `total_points` column: always calculated
- `fast` flag: always determined
- `block_bonus`: always computed

The `rewardOverride` parameter only controls DISPLAY, not data recording.

## Implementation Notes

### Variable Scope
- `rewardOverride` is passed from `buildExperiment()` function scope
- Stored in `blockContext` objects to reach timeline functions
- Available via closure in dynamic stimulus functions

### Backwards Compatibility
- All existing condition labels unchanged ("rewarded" vs "unrewarded")
- Data file format unchanged
- Version counterbalancing unchanged
- Only affects display layer

### Testing Modes

**Full Experiment Mode:**
- `rewardOverride` globally controls display
- Both rewarded/unrewarded conditions run
- Data labels remain accurate

**Practice/Test Modes:**
- `rewardOverride` used to set condition in practice/test modes
- Only one condition runs

## User Experience

### Rewarded Mode Selected:
- Participant in rewarded condition sees: stars, points, explanations
- Participant in unrewarded condition sees: no rewards (as designed)

### Unrewarded Mode Selected:
- All participants see no rewards anywhere
- Useful for testing experiment flow without reward complexity
- Data still records which condition each block belongs to

## Code Review Checklist

✅ Stars only show when: training/test block + rewarded + override allows
✅ Point explanations only show when: rewarded + override allows
✅ Block summaries check both conditions
✅ Test intro message conditional on seeing rewards
✅ End screen points conditional on display mode
✅ All blockContext objects include rewardOverride
✅ generateFeedback receives and uses rewardOverride
✅ makeBlockSummary receives and uses rewardOverride
✅ Data recording unchanged (always calculates points)
