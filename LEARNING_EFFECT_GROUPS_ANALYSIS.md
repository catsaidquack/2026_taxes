# What separates big, no, and negative learning effects

2026-12-29 · all 41 participants (P1–P41)

## Summary

No questionnaire answer separates the big-learning group from the negative-learning group. Instead, both extreme groups differ from the no-effect group in the same way: they were more stressed, more bored, and tried less hard on the final test.

Most extreme scores come from one unusual baseline block, where 4-choice trials were no slower than 2-choice trials. Big-effect participants tend to have an odd first baseline; negative-effect participants tend to have an odd second baseline. So the extreme groups look more like noisy measurements than real differences in learning.

The strongest results are end-of-session stress (ρ = 0.52 with the size of the effect, ignoring direction, p = 0.001) and boredom (ρ = 0.46, p = 0.003). Nothing measured before the task, and not the rewarded vs. unrewarded condition, clearly separates the groups.

## Data and groups

Each participant's score is the `practice effect` value from their `Results/*_plot_*.csv` file, in ms/bit. The sample is 20 rewarded and 21 unrewarded participants.

The practice effect is built from four Hick slopes, one per block:

```
practice effect = (slope_practice_test − slope_1st_baseline) − (slope_final_test − slope_2nd_baseline)
```

Groups use a cut-off of ±300 ms/bit, picked from natural gaps in the scores:

| Group | Rule | n | Rewarded / unrewarded | Participants |
| --- | --- | --- | --- | --- |
| Negative effect | ≤ −300 | 9 | 4 / 5 | P2, P6, P8, P10, P13, P20, P26, P33, P37 |
| No effect | between | 24 | 14 / 10 | P1, P4, P5, P7, P9, P11, P12, P14, P15, P16, P17, P19, P21, P22, P24, P25, P29, P30, P31, P34, P36, P38, P39, P40 |
| Big effect | ≥ +300 | 8 | 2 / 6 | P3, P18, P23, P27, P28, P32, P35, P41 |

## Method

About 65 properties were tested: every pre- and post-questionnaire item, plus accuracy, reaction time, points, condition (rewarded or unrewarded) and version. Answer choices were turned into ordered numbers, for example below = 0, average = 1, above = 2.

Each property got three tests:

1. **Spearman correlation** with the practice effect, to check whether it rises or falls with the score.
2. **Kruskal–Wallis test** across the three groups, to check whether any group differs.
3. **Extreme vs. middle**: correlation with the size of the effect, ignoring its sign, plus a comparison of both extreme groups together against the no-effect group.

All p-values come from permutation tests with 4,000 shuffles, so they make no assumption about normal distributions. As a robustness check, the analysis was repeated with groups split into equal thirds instead of ±300.

## Finding 1: extreme groups were more stressed, bored, and less effortful

On six measures, both extreme groups differed from the no-effect group in the same direction:

| Measure | Negative | No effect | Big | p (extreme vs. none) |
| --- | --- | --- | --- | --- |
| Stressed at the end (1–5) | 2.7 | **1.6** | 3.3 | 0.003 |
| "I was bored by the end" (1–5) | 3.1 | **1.6** | 2.7 | 0.004 |
| Change in stress, post minus pre | +0.8 | **−0.1** | +1.7 | 0.012 |
| "I tried my hardest during the final test" (1–5) | 4.0 | **4.7** | 4.3 | 0.013 |
| Accuracy on 2-choice trials (%) | 88.3 | **91.7** | 81.5 | 0.023 |
| Self-rating of how well they did (0 = below, 2 = above) | 0.78 | **1.26** | 0.83 | 0.036 |

In the no-effect group, 17 of 22 people who answered rated boredom 1 or 2. In the extreme groups, 9 of 15 rated it 3 or higher.

With about 65 tests, a strict correction needs p below about 0.0008, and no single item reaches that. Stress (p = 0.001) comes closest. Taken together, the six measures point the same way, which makes chance a less likely explanation. With groups split into equal thirds, stress (p = 0.040) holds, and boredom (p = 0.053) is borderline.

## Finding 2: an odd baseline block produces most extreme scores

A normal Hick slope is positive, because 4-choice trials take longer than 2-choice trials. A slope under 50 ms/bit means 4-choice was barely slower, or even faster, which suggests a noisy block. The formula subtracts the first baseline and adds the second, so a flat first baseline pushes the score up and a flat second baseline pushes it down.

| Group | n | 1st baseline slope < 50 | 2nd baseline slope < 50 |
| --- | --- | --- | --- |
| Negative effect | 9 | 0 | **6** |
| No effect | 24 | 2 | 1 |
| Big effect | 8 | **5** | 2 |

Examples of flat or negative first baselines in the big group: P27 (−964), P35 (−438.5), P28 (−337), P18 (−86), P3 (+34.5). The average first-baseline slope was −144 ms/bit in the big group and +402 in the negative group.

The two extreme groups therefore usually share one cause: a single unusual baseline block, landing in a different part of the formula. One exception: P41 reached the big group through a very steep second baseline (534.5 ms/bit), not a flat first one. Together with Finding 1, the likely story is that less engaged or more stressed participants produced noisier blocks.

## What did not separate the groups

These properties showed no meaningful difference between the groups:

- **Condition:** rewarded vs. unrewarded, and program version. The big group has more unrewarded participants (6 of 8), but the test was not significant.
- **Most things asked before the task:** age, sleep, caffeine, video-game hours, fast-reaction games, typing without looking, glasses, handedness, prior experiments, points making them try harder, liking competition, nervousness about being timed, expected performance.
- **Task performance:** points earned, average reaction time, 4-choice accuracy.
- **Post-task strategy:** finding a shortcut, memory strategy, reported changes in speed or accuracy.

Two weak exceptions, both before the task: rating vocabulary memory higher (ρ = 0.35, p = 0.036) and wanting to do well (ρ = 0.35, p = 0.030) went slightly with more positive effects. Among 65 tests, about three results at p < 0.05 are expected by chance, so these are probably chance.

## Limitations

- **Small extreme groups:** 8 big-effect and 9 negative-effect participants, so single people move the averages a lot.
- **Direction is unclear:** stress and boredom were reported after the task. Disengagement may cause noisy data, or a frustrating session may make people feel bored and stressed.
- **Many tests:** about 65 properties were checked, and no single result passes a strict correction for that.
- **Cut-off choice:** ±300 is a judgment call. The stress result holds with an equal-thirds split; boredom is borderline.
- **Missing answers:** some participants skipped items or are missing a questionnaire, so n is 34–40 for many items.

## Data file issues

These problems in the `Questionaires/` folder were handled in the analysis but should be fixed in the originals:

| File | Problem | How it was handled |
| --- | --- | --- |
| p24_post_questionnaire.csv | Exact copy of P23's pre-questionnaire | Ignored; P24 has no post data |
| p32_post_questionnaire.csv | Exact copy of P33's post-questionnaire | Ignored; P32 has no post data |
| p25_pre_questionnaire.csv | Participant ID inside reads 26, but answers differ from P26's | Counted as P25 |
| p31_post_questionnaire (1).csv | Duplicate of P31's post file; P31 has no pre file | Used once; no pre data for P31 |
| P22 | No post-questionnaire file | No post data for P22 |

The files for P38–P41 have no problems.

## Next steps

- [ ] Flag blocks where the Hick slope is flat or negative, and rerun the group comparison with and without them.
- [ ] Report stress and boredom alongside the practice effect, since they predict how extreme a score gets.
- [ ] Treat the big and negative groups as one "unreliable score" group when explaining the results, instead of as real learners and anti-learners.
- [ ] Fix the misnamed questionnaire files listed above.
