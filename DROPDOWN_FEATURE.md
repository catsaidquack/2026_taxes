# Reward/Unreward Dropdown Feature

## What It Does

Added a **Training Rewards** dropdown on the homepage that lets you control whether stars/points are shown during training blocks, WITHOUT editing config.js manually.

## How to Use

### Homepage
1. **Participant ID:** Enter number (1, 2, 3...)
2. **Training Rewards Dropdown:**
   - **Rewarded (show stars/points)** - Shows ⭐ and +1 during training blocks
   - **Unrewarded (no stars/points)** - No visual rewards during training
3. **Mode Buttons:** Click one:
   - Practice Mode
   - Final Testing
   - Full Experiment

### What This Changes

The dropdown controls the **condition** used during ALL training blocks:

| Dropdown Setting | What Happens During Training |
|-----------------|------------------------------|
| **Rewarded** | Shows stars, +1 points, "Faster than your goal" |
| **Unrewarded** | Shows "Correct", "Incorrect", but NO stars/points |

**Important:** Test blocks NEVER show stars/points regardless of this setting.

## Examples

### Example 1: Practice with Rewards
- Participant: 1
- Dropdown: **Rewarded**
- Button: **Practice Mode**
- Result: Shortened practice session with stars/points shown

### Example 2: Full Experiment without Rewards
- Participant: 2
- Dropdown: **Unrewarded**
- Button: **Full Experiment**
- Result: Full session with both conditions, but NO stars/points in either

### Example 3: Final Testing with Rewards
- Participant: 3
- Dropdown: **Rewarded**
- Button: **Final Testing**
- Result: Test phase only, but training would show stars if there was training

## Technical Details

### URL Parameter
Adds `&reward=rewarded` or `&reward=unrewarded` to URL:
- `?mode=practice&participant=1&reward=rewarded`
- `?mode=experiment&participant=2&reward=unrewarded`

### Code Changes

**index.html:**
- Lines 148-154: Dropdown select element
- Lines 188-191: Read dropdown value and add to URL

**experiment.js:**
- Line 11: Added `rewardOverride` parameter
- Lines 383-425: Use `rewardOverride` to force condition if provided

### Behavior

| Mode | Default (no dropdown) | With Dropdown |
|------|----------------------|---------------|
| Practice | rewarded | Uses dropdown value |
| Test | unrewarded | Uses dropdown value |
| Experiment | Both conditions | Uses dropdown for BOTH |

**Note:** In Full Experiment mode, if you select "Rewarded", BOTH conditions will show rewards (not typical, but possible).

## Clarification

**"Rewarded" means:** Stars and points shown during TRAINING blocks
**NOT:** Which word list is used (that's still based on participant ID)
**NOT:** Whether test blocks show feedback (test blocks NEVER show stars/points)

Both rewarded and unrewarded participants go through the full experiment including test phase.
