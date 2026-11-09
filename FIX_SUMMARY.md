# Test Phase Fix Summary

## Problem
In the final test, only 3-7 of 16 trials were counted as valid and correct, even when pressing the correct keys.

## Root Cause
**The word-key solutions were NOT being displayed before test blocks**, so participants had to guess the new word-key mappings without seeing them first.

## Solution
Added word-key study screens before each test block in [src/experiment.js:503](src/experiment.js#L503):

```javascript
// Show word-key study screen before test block
timeline.push(...makeStudyPhase(words, keyMapping, keys));
```

## How It Works Now

### Practice Phase
- **Rewarded:** Learn L1 words (lamp, book, tree, moon, star, rain)
- **Unrewarded:** Learn L2 words (fish, rock, wave, snow, fire, leaf)
- Solutions shown via `makeStudyPhase()` + guided practice

### Test Phase (FIXED)
- **Rewarded:** Test on L3 words (door, coat, wind, sand, bird, gold) - **NEW words!**
- **Unrewarded:** Test on L4 words (boat, road, ring, coin, wing, lake) - **NEW words!**
- **Solutions NOW SHOWN** via `makeStudyPhase()` before each block ✓

### Before Each Test Block
1. **Study screen (10 seconds minimum):** Shows word-key pairs visually
   ```
   Learn These Pairs:
   door → F    coat → J
   ```
2. **Study screen (self-paced):** Same display, press space to continue
3. **Get Ready screen:** Reminds which keys are active
4. **Test block:** 16 trials testing the new words

## Key Changes
- Line 503: `timeline.push(...makeStudyPhase(words, keyMapping, keys));`
- This was already added previously but the test was using the wrong lists
- Now uses `R_test` and `U_test` (L3/L4) with solutions displayed

## Expected Behavior
- **No overlap:** Test words are completely different from practice words ✓
- **Solutions shown:** Word-key pairs displayed before each test block ✓
- **High accuracy possible:** Participants can study the solutions and respond correctly ✓

## Verification
Run `node verify_test_new_words.js` to see:
- Practice uses L1/L2
- Test uses L3/L4 (different words)
- Solutions displayed via makeStudyPhase before blocks
- No word overlap between practice and test
