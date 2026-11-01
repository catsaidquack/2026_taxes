# SPEC: Reaction-time program for "Does rewarded learning affect recall"

## 0. How to work on this project

- Read this whole file before writing any code. Then show me a short plan and wait for my OK.
- Build in the stages listed in §13. After each stage, stop, tell me exactly how to check it, and wait for me before moving on.
- Do not change the experimental design (conditions, counterbalancing, reward rules, timing, randomization, data columns) without asking me first. If anything here is unclear or looks like a mistake, ask instead of guessing. Small wording changes on instruction screens are fine.
- Keep the code simple and well commented. I'm a student, and I need to understand every part well enough to explain it to science fair judges.
- I use a Mac, and sessions will run only in Google Chrome on one laptop with its built-in keyboard.

## 1. What the study is

Research question: does reward during learning flatten the Hick–Hyman slope more than practice alone?

Participants (ages 10 and up) learn word–key pairs and are then tested on them. There are two set sizes:

- 2-choice: 2 words, keys F and J
- 8-choice: 8 words, keys A S D F J K L ;

Design: within-subjects. Every participant learns one word list under a rewarded condition and a different list under an unrewarded condition, then takes an unrewarded test on both lists, then learns a third list of new words. Condition order and which list goes with which condition are counterbalanced across participants (§5).

The main outcome is computed later in Google Sheets, not by this program. It is each participant's Hick slope in ms per bit, from correct trials:

$b = \dfrac{\overline{RT}_8 - \overline{RT}_2}{\log_2 8 - \log_2 2} = \dfrac{\overline{RT}_8 - \overline{RT}_2}{2}$

and the slope drop (baseline slope minus test slope), compared between the rewarded and unrewarded conditions with a paired t-test. Your job is to run the session correctly and save clean data that makes this analysis easy.

## 2. Technical requirements

- Use the current stable jsPsych (v8) and its current API. Check the official docs at jspsych.org when unsure. Do not use old v6 syntax.
- The response trial is `@jspsych/plugin-html-keyboard-response`. You may also use `@jspsych/plugin-browser-check`, `@jspsych/plugin-fullscreen`, `@jspsych/plugin-survey-text` (participant number entry), and `@jspsych/plugin-instructions`. Ask before adding anything else.
- It must run with no internet. I will open `index.html` by double-clicking it (a `file://` URL) in Chrome. Install jsPsych with npm, copy the browser builds (the plugin and core JS files plus `jspsych.css`) into `lib/`, and load them with ordinary `<script>` tags. No server, no build step, and no ES modules at run time (Chrome blocks module scripts on `file://`).
- Reaction times must come from jsPsych's own `rt` value. Do not measure RT any other way.
- No network requests, no analytics, no localStorage. Collect no personal information except the participant number.
- Add a `beforeunload` warning so the page can't be closed by accident during a session.

## 3. Files

```
index.html
config.js          all tunable settings (§4)
words.js           the 30 words (§5); I will paste my real list here
src/randomize.js   pure functions: shuffleMaxRun, makeKeyMapping, getVersion
src/reward.js      pure functions: blockAverage, computeBar, isFast, blockBonus
src/timeline.js    builds the jsPsych timeline
src/data.js        column definitions, CSV export, summary file
tests/             unit tests for the pure functions, run with `node --test`
lib/               vendored jsPsych files
README.md
```

Pure functions must work both in the browser (as globals) and in Node for the tests. For example, end each file with `if (typeof module !== "undefined") module.exports = { ... };`.

## 4. Settings (config.js)

Put every number in config.js with a comment explaining it. Defaults:

| Setting | Default | Meaning |
|---|---|---|
| KEYS_2 | `["f","j"]` | keys for 2-choice blocks |
| KEYS_8 | `["a","s","d","f","j","k","l",";"]` | keys for 8-choice blocks |
| TRIALS_PER_BLOCK | 24 | trials in every block; must be divisible by 8 |
| BASELINE_BLOCKS | 1 | baseline blocks per set size per condition |
| TRAINING_BLOCKS | 3 | training blocks per set size per condition |
| NEW_WORD_BLOCKS | 1 | blocks per set size in the new-word phase |
| MAX_RUN | 3 | most times the same word may appear in a row |
| RESPONSE_TIMEOUT_MS | 4000 | trial ends if no key is pressed by then |
| FIXATION_MIN_MS / FIXATION_MAX_MS | 500 / 800 | random fixation duration range |
| FEEDBACK_MS | 800 | feedback duration, identical on every trial |
| RT_MIN_VALID_MS | 200 | faster responses are flagged as anticipations |
| MIN_TRIALS_FOR_BAR | 3 | fewest valid correct trials needed to update a speed bar |
| STUDY_PAIR_MS | 3000 | how long each word–key pair is shown in study |
| STUDY_REPEATS | 2 | passes through the pairs in study |
| STUDY_REVIEW_MIN_MS | 10000 | minimum time on the study review screen |
| BREAK_SECONDS | 180 | break countdown length |
| POINTS_PER_FAST_CORRECT | 1 | points per fast correct answer (rewarded only) |
| BLOCK_BONUS_POINTS | 3 | bonus for beating the goal on block average (rewarded only) |
| TEST_FEEDBACK | false | whether test trials show Correct/Incorrect |
| KEY_PRACTICE_TRIALS | 16 | key-finding practice trials at the start |

Debug mode (`index.html?debug=1`): 8 trials per block, 1 training block, 1 study pass, 5-second break.

On startup, print the estimated session length (from the settings) to the console.

## 5. Words, counterbalancing, and key mapping

`words.js` holds three lists, each with a 2-word set and an 8-word set (30 words total):

```js
const WORD_LISTS = {
  L1: { two: [/* 2 words */], eight: [/* 8 words */] },
  L2: { two: [], eight: [] },
  L3: { two: [], eight: [] }
};
```

Fill it with clearly marked placeholder words for now; I'll replace them. At startup, validate: exactly 2 and 8 words in each set, 30 unique lowercase words, and no blanks. If validation fails, show an error screen instead of starting.

Each list plays one role per participant: rewarded (R), unrewarded (U), or new (N). There are 6 versions:

| Version | R list | U list | N list | Order |
|---|---|---|---|---|
| 0 | L1 | L2 | L3 | rewarded first |
| 1 | L1 | L2 | L3 | unrewarded first |
| 2 | L2 | L3 | L1 | rewarded first |
| 3 | L2 | L3 | L1 | unrewarded first |
| 4 | L3 | L1 | L2 | rewarded first |
| 5 | L3 | L1 | L2 | unrewarded first |

`version = (participant number − 1) mod 6`. The experimenter types the participant number (a positive integer) at the start. A confirmation screen then shows the number and version so I can check them before handing the laptop to the participant.

Key mapping: for each participant, randomly assign each set's words to its keys, one word per key (2-word sets to F and J, 8-word sets to the 8 keys). Reject and redo any mapping where a word's first letter matches its key's letter (for example, "lamp" on L). Give up with a clear error after 10,000 tries. The mapping stays fixed for the whole session.

## 6. Session flow

1. Browser check (Chrome only), then enter fullscreen.
2. Participant number entry, then the confirmation screen (for the experimenter).
3. Welcome and instructions written for ages 10 and up. Explain finger placement: left hand on A S D F, right hand on J K L ;. Ask them to be fast but accurate. Do not mention the hypothesis.
4. Key practice: KEY_PRACTICE_TRIALS trials. Show a key's label (for example "D" or ";") and the participant presses that key. Use each of the 8 keys twice, shuffled, with Correct/Incorrect feedback. Phase = "practice"; not included in the main data file.
5. First condition's learning section (rewarded or unrewarded, depending on the version):
   1. Condition intro screen (wording in §9).
   2. Study the 2-word set, then the 8-word set (§7).
   3. Baseline: one 2-choice block and one 8-choice block, in random order. Baseline blocks are identical in both conditions: no goals, stars, points, or speed messages.
   4. Training: TRAINING_BLOCKS rounds. Each round is one 2-choice block and one 8-choice block, in random order. Goal and feedback screens follow §8 and §9.
6. Second condition's learning section: same structure, with the other condition and its list.
7. Save the break backup file (§11). Then the break: a countdown of BREAK_SECONDS, then "Press the space bar when the experimenter says to continue."
8. Test: four blocks. First the first condition's 2-word and 8-word sets (random order), then the second condition's 2-word and 8-word sets (random order). Conditions are tested in the same order they were learned. No goals, stars, points, or speed messages, and identical instructions for every test block. If TEST_FEEDBACK is false, show a blank screen for FEEDBACK_MS in place of feedback so the pacing doesn't change.
9. New words: study the new list's 2-word and 8-word sets, then NEW_WORD_BLOCKS rounds (one 2-choice and one 8-choice block each, random order). Normal Correct/Incorrect feedback; no goals, stars, points, or speed messages. condition = "none". This phase is a practice and transfer check.
10. End screen: thank you, total points earned, and "Please get the experimenter." Save the final files and exit fullscreen.

Before every block, show a short "Get ready" screen naming the keys for that block (for example "This round uses 2 keys: F and J"). The participant presses space to start.

## 7. Study phase

For each set, show each pair as the word above its key (for example "lamp" above a large "F" key box) for STUDY_PAIR_MS. No response is allowed. Pairs appear in random order for STUDY_REPEATS passes, never showing the same pair twice in a row across the boundary between passes.

Then show a review screen listing all pairs, ordered by keyboard position from left to right. The space bar only works after STUDY_REVIEW_MIN_MS (for example, chain a no-keys trial and a space-allowed trial with the same display). Study screens are not saved in the main data file.

## 8. Response trials (learning, test, new)

Each trial is three screens:

1. Fixation "+" for a random time between FIXATION_MIN_MS and FIXATION_MAX_MS. No keys.
2. Word: html-keyboard-response showing the word (large, centered, same font and size everywhere). `choices` = only that block's keys, `trial_duration` = RESPONSE_TIMEOUT_MS, `response_ends_trial` = true. No key-mapping hints on screen.
3. Feedback for exactly FEEDBACK_MS. No keys.

Score in the word trial's `on_finish`. The jsPsych instance is passed as a parameter (lowercase `jspsych` to avoid v8 migration guard) and used via closure. Record the fields listed in §11.

Feedback content:

| Situation | Shown |
|---|---|
| Correct | "Correct" |
| Incorrect | "Incorrect — lamp is F" |
| No response | "Too slow — lamp is F" |
| Unrewarded training block, correct and fast | "Correct" + "Faster than your goal" |
| Rewarded training block, correct and fast | "Correct" + "Faster than your goal" + gold star "+1" |

The speed line and the star always appear in the same screen positions, and feedback duration never changes. The only difference between conditions is the star and points. Draw the star as inline SVG (not an emoji) so it looks the same everywhere. Baseline blocks, new-word blocks, and test blocks (if TEST_FEEDBACK is true) show only Correct, Incorrect, or Too slow.

## 9. Speed goals and rewards

Each participant has four separate speed bars: rewarded 2-choice, rewarded 8-choice, unrewarded 2-choice, and unrewarded 8-choice.

- Block average = mean `rt` of the trials in that block with correct = 1 and rt_valid = 1.
- Bar for a training block = the block average of the previous block with the same condition and set size. The first training block therefore uses its baseline block. If that block has fewer than MIN_TRIALS_FOR_BAR qualifying trials, keep the previous bar; if there is no previous bar, use RESPONSE_TIMEOUT_MS.
- fast = 1 when correct = 1, rt_valid = 1, and rt < bar.
- Points, in rewarded training blocks only: POINTS_PER_FAST_CORRECT for each fast trial, plus BLOCK_BONUS_POINTS if the block average is below the bar. Unrewarded, baseline, test, and new-word blocks never earn points.

Screens (keep the layout identical between conditions; the rewarded condition adds only the star and points lines):

- Condition intro.
  - Rewarded: "In this part, you can earn gold stars! Each fast, correct answer earns a star (+1 point). Beat your speed goal on average for a bonus."
  - Unrewarded: "In this part, there are no stars or points. Just do your best."
- Before each training block, in both conditions: "Your speed goal: beat your last average of 0.81 seconds." Show seconds with 2 decimals.
- After each training block, in both conditions: "You got 22 of 24 correct. Your average: 0.76 s. Your goal: 0.81 s." plus "You beat your goal!" or "Keep trying!" The rewarded condition adds: "Stars this round: 9. Bonus: +3. Total points: 31."
- After baseline and new-word blocks: "Round complete. You got 22 of 24 correct." Nothing about speed.
- After test blocks: "Round complete." Nothing else.

## 10. Randomization

- Each block uses each word TRIALS_PER_BLOCK ÷ set size times.
- Order trials with `shuffleMaxRun`: shuffle, and reject any order where a word appears more than MAX_RUN times in a row. Use the same rule for 2-choice and 8-choice blocks. Give up with an error after 10,000 tries.
- Do NOT use jsPsych's `shuffleNoRepeats` or any "no immediate repeat" rule. With 2 words, that forces strict alternation (A B A B ...), which removes the choice and breaks the 2-choice condition.
- Record is_repeat = 1 when a trial's word is the same as the previous trial's word in the same block.

## 11. Data output

The main file has one row per word-response trial in the learning, test, and new phases. It has no practice, study, fixation, feedback, or instruction rows. Columns, in this order:

| Column | Values |
|---|---|
| participant_id | integer |
| version | 0–5 |
| list_rewarded, list_unrewarded, list_new | L1 / L2 / L3 |
| condition_order | rewarded_first / unrewarded_first |
| phase | learning / test / new |
| condition | rewarded / unrewarded / none |
| condition_position | 1 or 2 (blank in the new phase) |
| block_type | baseline / training / test / new |
| block_number | counted per condition and set size: baseline = 1, training = 2, 3, ...; test = 1; new = 1, 2, ... |
| set_size | 2 or 8 |
| trial_in_block | 1, 2, ... |
| word | the word shown |
| correct_key | the correct key |
| key_pressed | blank if no response |
| correct | 1 / 0 |
| rt | ms; blank if no response |
| rt_valid | 1 if a key was pressed and rt ≥ RT_MIN_VALID_MS, else 0 |
| timed_out | 1 / 0 |
| is_repeat | 1 / 0 |
| bar_ms | the block's speed bar in training blocks; blank otherwise |
| fast | 1 / 0 in training blocks; blank otherwise |
| points_earned | points from this trial |
| block_bonus | bonus points on the last trial of a block; 0 on all other trials |
| total_points | running total after this trial |
| session_start | ISO date-time |

Use 1 and 0, never true and false, and plain numbers, so Google Sheets formulas like AVERAGEIFS work directly. Quote CSV fields properly so the `;` key value doesn't break anything.

Files, downloaded with jsPsych's local save:

- `P{id}_trials_{YYYYMMDD-HHMM}.csv`: the main file, saved at the end.
- `P{id}_raw_{YYYYMMDD-HHMM}.csv`: every jsPsych data row, as a backup, saved at the end.
- `P{id}_backup_break.csv`: main-file format, saved right before the break.
- `P{id}_summary.csv`: only for cross-checking my Google Sheets work. For each phase × condition × block_type × block_number × set size: the number of valid correct trials, accuracy, and the mean and median rt of valid correct trials. Also, for each condition: baseline slope, final training slope, test slope, and slope drop (baseline minus test), using the formula in §1, computed from means and separately from medians.

## 12. Do not

- Don't use `shuffleNoRepeats` or any no-immediate-repeat rule.
- Don't show key-mapping hints during response trials.
- Don't let any timing (fixation, feedback, block structure) differ between conditions.
- Don't mention the hypothesis, "Hick," or "reward experiment" on any screen.
- Don't use localStorage, network requests, or ES modules.

## 13. Build stages

Stop after each stage and tell me how to check it.

1. Setup: folders, vendored jsPsych in `lib/`, `config.js`, `words.js` with placeholders and validation, and an `index.html` that opens offline from `file://` and shows a test screen.
2. Pure functions and unit tests (`node --test`):
   - shuffleMaxRun: correct word counts; no run longer than MAX_RUN; 2-word sequences are not strict alternation.
   - makeKeyMapping: one word per key; no first-letter matches.
   - getVersion: matches the §5 table for participants 1–12.
   - blockAverage, computeBar, isFast: only valid correct trials count; fallbacks work.
   - blockBonus and the slope formula.
3. One learning block working end to end: fixation, word, feedback, scoring, and the data columns.
4. The full session flow (§6), with both conditions, goal screens, and feedback rules.
5. Data saving: all four files, the break backup, and the beforeunload warning.
6. Simulation check: use jsPsych's simulation mode (`index.html?simulate=1`) to run a full session for each of the 6 versions with fake responses (about 90% correct; rt around 500 ms for 2-choice and 900 ms for 8-choice). Confirm and report:
   - trial counts per block are right;
   - each word appears equally often;
   - no run is longer than MAX_RUN;
   - points appear only in rewarded training blocks;
   - fixation and feedback timing are identical across conditions;
   - every column is filled correctly.

   I'll use the simulated CSVs to build my Google Sheets formulas before collecting real data.
7. README:
   - how to run a session step by step, with an experimenter checklist (laptop plugged in, other apps closed, Chrome extensions off, fullscreen, enter participant number);
   - how to change settings;
   - how counterbalancing works;
   - a data dictionary for every column.