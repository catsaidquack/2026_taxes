# What separates big, no, and negative learning effects

2027-01-01 · 45 participants (P1–P46, P44 excluded)

## Summary

No questionnaire answer separates the big-learning group from the negative-learning group. Instead, both extreme groups differ from the no-effect group in the same way: they were more stressed, more bored, and rated their own performance lower.

Most extreme scores come from one unusual baseline block, where 4-choice trials were no slower than 2-choice trials. Big-effect participants tend to have an odd first baseline; negative-effect participants tend to have an odd second baseline. So the extreme groups look more like noisy measurements than real differences in learning.

End-of-session stress is the strongest result: it correlates ρ = 0.55 with the size of the effect, ignoring direction (p = 0.0004), and passes a strict correction for the number of tests. Boredom follows (ρ = 0.46, p = 0.003). Nothing measured before the task, and not the rewarded vs. unrewarded condition, clearly separates the groups.

## Data and groups

Each participant's score is the `practice effect` value from their `Results/*_plot_*.csv` file, in ms/bit. The sample is 45 participants: 21 rewarded and 24 unrewarded.

P44 is excluded. Their plot file has no practice effect because no correct 4-choice trials were usable (20.8% accuracy), and their post-questionnaire says they "did not try" and "mashed the keys".

The practice effect is built from four Hick slopes, one per block:

```
practice effect = (slope_practice_test − slope_1st_baseline) − (slope_final_test − slope_2nd_baseline)
```

Groups use a cut-off of ±300 ms/bit, picked from natural gaps in the scores:

| Group | Rule | n | Rewarded / unrewarded | Participants |
| --- | --- | --- | --- | --- |
| Negative effect | ≤ −300 | 9 | 4 / 5 | P2, P6, P8, P10, P13, P20, P26, P33, P37 |
| No effect | between | 27 | 15 / 12 | P1, P4, P5, P7, P9, P11, P12, P14, P15, P16, P17, P19, P21, P22, P24, P25, P29, P30, P31, P34, P36, P38, P39, P40, P42, P45, P46 |
| Big effect | ≥ +300 | 9 | 2 / 7 | P3, P18, P23, P27, P28, P32, P35, P41, P43 |

## Method

About 65 properties were tested: every pre- and post-questionnaire item, plus accuracy, reaction time, points, condition (rewarded or unrewarded) and version. Answer choices were turned into ordered numbers, for example below = 0, average = 1, above = 2.

Each property got three tests:

1. **Spearman correlation** with the practice effect, to check whether it rises or falls with the score.
2. **Kruskal–Wallis test** across the three groups, to check whether any group differs.
3. **Extreme vs. middle**: correlation with the size of the effect, ignoring its sign, plus a comparison of both extreme groups together against the no-effect group.

All p-values come from permutation tests with 4,000 shuffles (40,000 for the top two results), so they make no assumption about normal distributions. As a robustness check, the analysis was repeated with groups split into equal thirds instead of ±300.

## Finding 1: extreme groups were more stressed, bored, and less confident

On seven measures, both extreme groups differed from the no-effect group in the same direction:

| Measure | Negative | No effect | Big | p (extreme vs. none) |
| --- | --- | --- | --- | --- |
| Stressed at the end (1–5) | 2.7 | **1.7** | 3.4 | 0.002 |
| "I was bored by the end" (1–5) | 3.1 | **1.7** | 2.6 | 0.004 |
| Self-rating of how well they did (0 = below, 2 = above) | 0.78 | **1.27** | 0.71 | 0.011 |
| Change in stress, post minus pre | +0.8 | **0.0** | +1.5 | 0.013 |
| Final-test focus (−2 = mostly accuracy, +2 = mostly speed) | +0.9 | **−0.3** | +0.1 | 0.030 |
| "I tried my hardest during the final test" (1–5) | 4.0 | **4.5** | 4.3 | 0.039 |
| Accuracy on 2-choice trials (%) | 88.3 | **91.4** | 82.9 | 0.041 |

In the no-effect group, 19 of 25 people who answered rated boredom 1 or 2. In the extreme groups, 9 of 16 rated it 3 or higher.

With about 65 tests, a strict correction needs p below about 0.0008. Stress passes it (p = 0.0004 for its correlation with effect size); the other items do not on their own, but they all point the same way. Stress also holds with groups split into equal thirds (p = 0.001), while boredom is borderline there (p = 0.061).

## Finding 2: an odd baseline block produces most extreme scores

A normal Hick slope is positive, because 4-choice trials take longer than 2-choice trials. A slope under 50 ms/bit means 4-choice was barely slower, or even faster, which suggests a noisy block. The formula subtracts the first baseline and adds the second, so a flat first baseline pushes the score up and a flat second baseline pushes it down.

| Group | n | 1st baseline slope < 50 | 2nd baseline slope < 50 |
| --- | --- | --- | --- |
| Negative effect | 9 | 0 | **6** |
| No effect | 27 | 2 | 2 |
| Big effect | 9 | **6** | 2 |

Examples of flat or negative first baselines in the big group: P27 (−964), P35 (−438.5), P28 (−337), P18 (−86), P3 (+34.5), P43 (+38). The average first-baseline slope was −124 ms/bit in the big group and +402 in the negative group.

The two extreme groups therefore usually share one cause: a single unusual baseline block, landing in a different part of the formula. One exception: P41 reached the big group through a very steep second baseline (534.5 ms/bit), not a flat first one. Together with Finding 1, the likely story is that less engaged or more stressed participants produced noisier blocks.

## Rewarded vs. unrewarded groups

The rewarded and unrewarded groups' practice effects do not differ significantly (Mann–Whitney U p = 0.17, Welch's t-test p = 0.43). The small difference runs opposite to the prediction: unrewarded participants improved slightly more.

Each participant was in only one group, so this is a comparison of two independent groups. The Mann–Whitney U test is the main test because the scores have large outliers (for example P35 at +1261 and P26 at −800.5), which pull means far more than ranks. Welch's t-test is reported alongside it.

| | Rewarded | Unrewarded |
| --- | --- | --- |
| n | 21 | 24 |
| Mean practice effect (ms/bit) | −15.4 | +80.2 |
| Median practice effect (ms/bit) | −38.5 | +121.3 |
| Standard deviation (ms/bit) | 413 | 405 |

- **Difference in means:** −95.7 ms/bit, 95% confidence interval −323 to +144 (bootstrap, 20,000 resamples). The interval includes 0.
- **Mann–Whitney U:** p = 0.17 (permutation test, 20,000 shuffles).
- **Welch's t-test:** t = −0.78, df = 42, p = 0.43.
- **Effect size:** Cohen's d = −0.23 (small); rank-biserial r = −0.24.

A non-significant p-value does not show that reward has no effect, only that this study could not detect one. With about 22 people per group, the study has 80% power only for large effects (d ≈ 0.84). Detecting an effect of d = 0.23 reliably would need roughly 300 people per group. The large spread within each group (SD about 410 ms/bit), partly caused by the noisy baseline blocks in Finding 2, makes any group difference harder to see.

Suggested wording for a report: "Rewarded participants' practice effect (median −38.5 ms/bit) did not differ significantly from unrewarded participants' (median 121.3 ms/bit), Mann–Whitney U p = 0.17, with a small effect size (d = −0.23; 95% CI of the mean difference −323 to +144 ms/bit)."

## What did not separate the groups

These properties showed no meaningful difference between the groups:

- **Condition:** rewarded vs. unrewarded, and program version. The big group has more unrewarded participants (7 of 9), but the test was not significant.
- **Most things asked before the task:** age, sleep, caffeine, video-game hours, fast-reaction games, typing without looking, glasses, handedness, prior experiments, points making them try harder, liking competition, nervousness about being timed, expected performance.
- **Task performance:** points earned, average reaction time, 4-choice accuracy.
- **Post-task strategy:** memory strategy, reported changes in speed or accuracy.

Three weak exceptions went slightly with more positive effects: rating vocabulary memory higher (ρ = 0.35, p = 0.022), wanting to do well (ρ = 0.32, p = 0.040), and finding a shortcut or pattern (ρ = 0.31, p = 0.049). Among 65 tests, about three results at p < 0.05 are expected by chance, so these are probably chance.

## Limitations

- **Small extreme groups:** 9 big-effect and 9 negative-effect participants, so single people move the averages a lot.
- **Direction is unclear:** stress and boredom were reported after the task. Disengagement may cause noisy data, or a frustrating session may make people feel bored and stressed.
- **Many tests:** about 65 properties were checked; only stress passes a strict correction for that.
- **Cut-off choice:** ±300 is a judgment call. The stress result holds with an equal-thirds split; boredom is borderline.
- **Missing answers:** some participants skipped items or are missing a questionnaire, so n is 38–44 for many items.

## Data file issues

These problems in the `Questionaires/` folder were handled in the analysis but should be fixed in the originals:

| File | Problem | How it was handled |
| --- | --- | --- |
| p24_post_questionnaire.csv | Exact copy of P23's pre-questionnaire | Ignored; P24 has no post data |
| p32_post_questionnaire.csv | Exact copy of P33's post-questionnaire | Ignored; P32 has no post data |
| p25_pre_questionnaire.csv | Participant ID inside reads 26, but answers differ from P26's | Counted as P25 |
| p44_post_questionnaire.csv | Participant ID inside reads 45, but answers differ from P45's | Counted as P44 (excluded anyway) |
| p31_post_questionnaire (1).csv | Duplicate of P31's post file; P31 has no pre file | Used once; no pre data for P31 |
| P22 | No post-questionnaire file | No post data for P22 |

## Next steps

- [ ] Flag blocks where the Hick slope is flat or negative, and rerun the group comparison with and without them.
- [ ] Report stress and boredom alongside the practice effect, since they predict how extreme a score gets.
- [ ] Treat the big and negative groups as one "unreliable score" group when explaining the results, instead of as real learners and anti-learners.
- [ ] Add P44 to the exclusion list, with the reason.
- [ ] Fix the misnamed questionnaire files listed above.
