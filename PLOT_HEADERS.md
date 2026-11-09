# Plot Data Column Headers

## Summary
Plot CSV column headers now correctly reflect whether the training was rewarded or unrewarded.

## Header Mapping

### Before (WRONG)
All files had the same headers regardless of condition:
```
bits, Rewarded Baseline, Rewarded Test, Unrewarded Baseline, Unrewarded Test
```

### After (CORRECT)

#### Practice Mode + Rewarded Dropdown
```
bits, Rewarded Practice Baseline, Final Test, ,
```
(Only rewarded condition was run)

#### Practice Mode + Unrewarded Dropdown
```
bits, Unrewarded Practice Baseline, Final Test, ,
```
(Rewarded was selected but no stars/points shown)

#### Test Mode + Unrewarded Dropdown
```
bits, , , Final Baseline, Final Test
```
(Only unrewarded condition was run)

#### Test Mode + Rewarded Dropdown
```
bits, , , Unrewarded Practice Baseline, Final Test
```
(Test mode but with stars/points)

#### Full Experiment (No Override)
```
bits, Rewarded Practice Baseline, Final Test, Final Baseline, Final Test
```
(Both conditions: first is rewarded training, second is unrewarded training)

#### Full Experiment + Rewarded Override
```
bits, Rewarded Practice Baseline, Final Test, Unrewarded Practice Baseline, Final Test
```
(Both conditions but both show stars/points)

#### Full Experiment + Unrewarded Override
```
bits, Unrewarded Practice Baseline, Final Test, Final Baseline, Final Test
```
(Both conditions but neither shows stars/points)

## Label Meanings

| Old Label | New Labels | Meaning |
|-----------|------------|---------|
| Rewarded Baseline | Rewarded Practice Baseline | Baseline from condition that showed stars/points |
| Rewarded Baseline | Unrewarded Practice Baseline | Baseline from condition that didn't show stars/points |
| Unrewarded Baseline | Final Baseline | Baseline from unrewarded practice |
| Rewarded Test | Final Test | Test phase (never shows stars/points) |
| Unrewarded Test | Final Test | Test phase (never shows stars/points) |

## Key Changes

### "Baseline" → "Practice Baseline"
- Makes it clear these are from the training/practice phase
- Distinguished from test phase

### "Test" → "Final Test"
- All test blocks are now "Final Test" regardless of which condition
- Test phase NEVER shows stars/points (even if training did)

### "Rewarded/Unrewarded Baseline"
- "Rewarded Practice Baseline" = training showed stars/points
- "Unrewarded Practice Baseline" / "Final Baseline" = training didn't show stars/points

## Logic

The headers are determined by:
1. **Mode** (practice/test/experiment)
2. **Reward Override** (rewarded/unrewarded/null)
3. **Which trials exist** (hasRewarded/hasUnrewarded)

### Files Changed
- **[data.js:203](src/data.js#L203)** - Updated function signature
- **[data.js:300-356](src/data.js#L300-L356)** - Dynamic header logic
- **[index.html:305](index.html#L305)** - Pass sessionData instead of just participantId
