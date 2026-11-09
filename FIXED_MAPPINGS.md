# Fixed Key Mappings

## Summary

Word-key pairs are now **FIXED** and **IDENTICAL** for all participants. Keys no longer randomize.

## Complete Mapping Table

### L1 (Practice List 1)
| Word | Key |
|------|-----|
| lamp | J |
| book | F |
| tree | K |
| moon | J |
| star | D |
| rain | F |

### L2 (Practice List 2)
| Word | Key |
|------|-----|
| fish | J |
| rock | F |
| wave | J |
| snow | F |
| fire | K |
| leaf | D |

### L3 (Test List 1)
| Word | Key |
|------|-----|
| door | F |
| coat | J |
| wind | K |
| sand | F |
| bird | J |
| gold | D |

### L4 (Test List 2)
| Word | Key |
|------|-----|
| boat | F |
| road | J |
| ring | K |
| coin | D |
| town | J |
| lake | F |

## User-Specified Mappings (Verified ✓)

- leaf = D ✓
- snow = F ✓
- wave = J ✓
- fire = K ✓
- book = F ✓
- lamp = J ✓
- rock = F ✓
- fish = J ✓

## Key Changes

### What Changed
**Before:** Keys were randomized per session using `makeKeyMapping()` from randomize.js
**After:** Keys are fixed using `FIXED_KEY_MAPPINGS` constant in words.js

### Files Modified
1. **[words.js:24-57](words.js#L24-L57)** - Added `FIXED_KEY_MAPPINGS` constant
2. **[words.js:121-130](words.js#L121-L130)** - Added `makeFixedKeyMapping()` function
3. **[experiment.js:31-32](src/experiment.js#L31-L32)** - Changed to use `makeFixedKeyMapping()`

### Benefits
✓ **Consistency:** All participants see the same word-key pairs
✓ **Reproducibility:** Results comparable across participants
✓ **No randomness:** Same mapping every time you run the experiment
✓ **Verified:** Tested across 8 participants, all identical

## Testing

Run verification scripts:
```bash
node verify_fixed_mappings.js    # Verify user-specified + consistency
node test_cross_participant.js   # Verify across participants
```

Both show ✓ all checks passed!

## Example

**Participant 1:**
- lamp → J, book → F, fish → J, rock → F

**Participant 100:**
- lamp → J, book → F, fish → J, rock → F

**Same for everyone!**
