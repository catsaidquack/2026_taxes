// Tests for merge.js summary calculations
const { test } = require('node:test');
const assert = require('node:assert');
const path = require('path');
const {
  parseCSV,
  filterCell,
  getLastTrainingBlock,
  computeCellMeasures,
  computeSlopeMeasures,
  checkExclusion,
  checkRTUsable,
  processParticipant,
  MIN_CV_PER_CELL,
  MIN_OVERALL_ACCURACY,
  MAX_TIMEOUT_RATE
} = require('../tools/merge.js');

const testDataPath = path.join(__dirname, 'test_data_P99.csv');

// ============================================================================
// EXPECTED VALUES FOR P99 TEST DATA
// ============================================================================

/*
P99 test data breakdown (hand-calculated):

REWARDED BASELINE (set_size 2):
- Trials 1-3
- Trial 1: correct=1, rt=400, rt_valid=1
- Trial 2: correct=1, rt=500, rt_valid=1
- Trial 3: correct=0, rt=600, rt_valid=1
- n_trials=3, n_cv=2 (trials 1,2)
- rtmean=(400+500)/2=450
- rtmed=450 (median of [400, 500])
- acc=2/3=0.667
- ies=450/0.667=674.9...

REWARDED BASELINE (set_size 4):
- Trials 4-6
- Trial 4: correct=1, rt=800, rt_valid=1
- Trial 5: correct=1, rt=900, rt_valid=1
- Trial 6: correct=0, rt=(blank), rt_valid=0, timed_out=1
- n_trials=3, n_cv=2
- rtmean=(800+900)/2=850
- rtmed=850
- acc=2/3=0.667
- ies=850/0.667=1274.9...

REWARDED BASE SLOPES:
- slope_rtmean = 850 - 450 = 400
- slope_rtmed = 850 - 450 = 400
- slope_ies = 1274.9 - 674.9 = 600
- acc_cost = 0.667 - 0.667 = 0
- acc_all = (2+2)/(3+3) = 4/6 = 0.667

UNREWARDED BASELINE (set_size 2):
- Trials 7-9
- Trial 7: correct=1, rt=410, rt_valid=1
- Trial 8: correct=1, rt=490, rt_valid=1
- Trial 9: correct=0, rt=610, rt_valid=1
- n_trials=3, n_cv=2
- rtmean=(410+490)/2=450
- rtmed=450
- acc=2/3=0.667
- ies=450/0.667=674.9...

UNREWARDED BASELINE (set_size 4):
- Trials 10-12
- Trial 10: correct=1, rt=820, rt_valid=1
- Trial 11: correct=1, rt=880, rt_valid=1
- Trial 12: correct=1, rt=150, rt_valid=0 (too fast!)
- n_trials=3, n_cv=2 (trials 10,11 only)
- rtmean=(820+880)/2=850
- rtmed=850
- acc=3/3=1.0
- ies=850/1.0=850

UNREWARDED BASE SLOPES:
- slope_rtmean = 850 - 450 = 400
- slope_rtmed = 850 - 450 = 400
- slope_ies = 850 - 674.9 = 175.1
- acc_cost = 0.667 - 1.0 = -0.333 (more errors with 2 choices!)
- acc_all = (2+3)/(3+3) = 5/6 = 0.833

REWARDED LAST TRAINING (block 3, set_size 2):
- Trials 17-18
- Trial 17: correct=1, rt=300, rt_valid=1
- Trial 18: correct=1, rt=400, rt_valid=1
- n_trials=2, n_cv=2
- rtmean=(300+400)/2=350
- rtmed=350
- acc=2/2=1.0
- ies=350/1.0=350

REWARDED LAST TRAINING (block 3, set_size 4):
- Trials 19-20
- Trial 19: correct=1, rt=600, rt_valid=1
- Trial 20: correct=1, rt=700, rt_valid=1
- n_trials=2, n_cv=2
- rtmean=(600+700)/2=650
- rtmed=650
- acc=2/2=1.0
- ies=650/1.0=650

REWARDED TRAIN SLOPES:
- slope_rtmean = 650 - 350 = 300
- slope_rtmed = 650 - 350 = 300
- slope_ies = 650 - 350 = 300
- acc_cost = 1.0 - 1.0 = 0
- acc_all = (2+2)/(2+2) = 1.0

UNREWARDED LAST TRAINING (block 3, set_size 2):
- Trials 25-26
- Trial 25: correct=1, rt=340, rt_valid=1
- Trial 26: correct=1, rt=460, rt_valid=1
- n_trials=2, n_cv=2
- rtmean=(340+460)/2=400
- rtmed=400
- acc=2/2=1.0
- ies=400/1.0=400

UNREWARDED LAST TRAINING (block 3, set_size 4):
- Trials 27-28
- Trial 27: correct=1, rt=680, rt_valid=1
- Trial 28: correct=1, rt=720, rt_valid=1
- n_trials=2, n_cv=2
- rtmean=(680+720)/2=700
- rtmed=700
- acc=2/2=1.0
- ies=700/1.0=700

UNREWARDED TRAIN SLOPES:
- slope_rtmean = 700 - 400 = 300
- slope_rtmed = 700 - 400 = 300
- slope_ies = 700 - 400 = 300
- acc_cost = 1.0 - 1.0 = 0
- acc_all = (2+2)/(2+2) = 1.0

REWARDED TEST (set_size 2):
- Trials 29-31
- Trial 29: correct=1, rt=250, rt_valid=1
- Trial 30: correct=1, rt=350, rt_valid=1
- Trial 31: correct=1, rt=450, rt_valid=1
- n_trials=3, n_cv=3
- rtmean=(250+350+450)/3=350
- rtmed=350
- acc=3/3=1.0
- ies=350/1.0=350

REWARDED TEST (set_size 4):
- Trials 32-34
- Trial 32: correct=1, rt=550, rt_valid=1
- Trial 33: correct=1, rt=650, rt_valid=1
- Trial 34: correct=1, rt=750, rt_valid=1
- n_trials=3, n_cv=3
- rtmean=(550+650+750)/3=650
- rtmed=650
- acc=3/3=1.0
- ies=650/1.0=650

REWARDED TEST SLOPES:
- slope_rtmean = 650 - 350 = 300
- slope_rtmed = 650 - 350 = 300
- slope_ies = 650 - 350 = 300
- acc_cost = 1.0 - 1.0 = 0
- acc_all = (3+3)/(3+3) = 1.0

UNREWARDED TEST (set_size 2):
- Trials 35-37
- Trial 35: correct=1, rt=260, rt_valid=1
- Trial 36: correct=1, rt=340, rt_valid=1
- Trial 37: correct=1, rt=440, rt_valid=1
- n_trials=3, n_cv=3
- rtmean=(260+340+440)/3=346.667
- rtmed=340
- acc=3/3=1.0
- ies=346.667/1.0=346.667

UNREWARDED TEST (set_size 4):
- Trials 38-40
- Trial 38: correct=1, rt=600, rt_valid=1
- Trial 39: correct=1, rt=700, rt_valid=1
- Trial 40: correct=1, rt=800, rt_valid=1
- n_trials=3, n_cv=3
- rtmean=(600+700+800)/3=700
- rtmed=700
- acc=3/3=1.0
- ies=700/1.0=700

UNREWARDED TEST SLOPES:
- slope_rtmean = 700 - 346.667 = 353.333
- slope_rtmed = 700 - 340 = 360
- slope_ies = 700 - 346.667 = 353.333
- acc_cost = 1.0 - 1.0 = 0
- acc_all = (3+3)/(3+3) = 1.0

DROPS (base - test):
- rew_drop_rtmean = 400 - 300 = 100
- rew_drop_rtmed = 400 - 300 = 100
- rew_drop_ies = 600 - 300 = 300
- unrew_drop_rtmean = 400 - 353.333 = 46.667
- unrew_drop_rtmed = 400 - 360 = 40
- unrew_drop_ies = 175.1 - 353.333 = -178.2

EFFECTS (rewarded - unrewarded):
- effect_rtmean = 100 - 46.667 = 53.333
- effect_rtmed = 100 - 40 = 60
- effect_ies = 300 - (-178.2) = 478.2
- effect_test_acc = 1.0 - 1.0 = 0

EXCLUSION:
- Overall: 36 correct out of 40 scored trials = 0.9 = 90% > 70% ✓
- Timeouts: 1 timeout out of 40 = 0.025 = 2.5% < 20% ✓
- excluded = 0

RT USABILITY:
- All 8 main cells have n_cv >= 2
- BUT MIN_CV_PER_CELL = 5
- So rt_usable = 0, low_cells should list all 8 cells
*/

// ============================================================================
// TESTS
// ============================================================================

test('parseCSV: reads test data file', () => {
  const trials = parseCSV(testDataPath);
  assert.strictEqual(trials.length, 40, 'Should have 40 trials');
  assert.strictEqual(trials[0].participant_id, 99);
  assert.strictEqual(trials[0].set_size, 2);
  assert.strictEqual(trials[0].rt, 400);
});

test('filterCell: rewarded baseline size 2', () => {
  const trials = parseCSV(testDataPath);
  const cell = filterCell(trials, 'rewarded', 'base', 2);
  assert.strictEqual(cell.length, 3, 'Should have 3 trials');
  assert.strictEqual(cell[0].rt, 400);
  assert.strictEqual(cell[1].rt, 500);
  assert.strictEqual(cell[2].rt, 600);
});

test('filterCell: rewarded test size 4', () => {
  const trials = parseCSV(testDataPath);
  const cell = filterCell(trials, 'rewarded', 'test', 4);
  assert.strictEqual(cell.length, 3, 'Should have 3 trials');
  assert.strictEqual(cell[0].rt, 550);
  assert.strictEqual(cell[1].rt, 650);
  assert.strictEqual(cell[2].rt, 750);
});

test('getLastTrainingBlock: rewarded size 2 (block 3)', () => {
  const trials = parseCSV(testDataPath);
  const block = getLastTrainingBlock(trials, 'rewarded', 2);
  assert.strictEqual(block.length, 2, 'Should have 2 trials from last training block');
  assert.strictEqual(block[0].rt, 300);
  assert.strictEqual(block[1].rt, 400);
  assert.strictEqual(block[0].block_number, 3);
});

test('computeCellMeasures: rewarded baseline size 2', () => {
  const trials = parseCSV(testDataPath);
  const cell = filterCell(trials, 'rewarded', 'base', 2);
  const measures = computeCellMeasures(cell);

  assert.strictEqual(measures.n_trials, 3);
  assert.strictEqual(measures.n_cv, 2, 'Only trials 1 and 2 are correct+valid');
  assert.strictEqual(measures.rtmean, 450, 'Mean of 400 and 500');
  assert.strictEqual(measures.rtmed, 450, 'Median of 400 and 500');
  assert.strictEqual(measures.acc, 2/3, 'Accuracy 2 out of 3');

  // IES = 450 / 0.6667 ≈ 674.96
  assert.ok(Math.abs(measures.ies - 674.96) < 0.1, `IES should be ~675, got ${measures.ies}`);
});

test('computeCellMeasures: unrewarded baseline size 4 (rt_valid filter)', () => {
  const trials = parseCSV(testDataPath);
  const cell = filterCell(trials, 'unrewarded', 'base', 4);
  const measures = computeCellMeasures(cell);

  assert.strictEqual(measures.n_trials, 3);
  assert.strictEqual(measures.n_cv, 2, 'Trial with rt=150 has rt_valid=0, excluded from CV');
  assert.strictEqual(measures.rtmean, 850, 'Mean of 820 and 880 (excludes 150)');
  assert.strictEqual(measures.rtmed, 850);
  assert.strictEqual(measures.acc, 3/3, 'All 3 correct (acc counts all trials)');
  assert.strictEqual(measures.ies, 850, 'IES = 850 / 1.0');
});

test('computeCellMeasures: handles timeout (blank rt)', () => {
  const trials = parseCSV(testDataPath);
  const cell = filterCell(trials, 'rewarded', 'base', 4);
  const measures = computeCellMeasures(cell);

  assert.strictEqual(measures.n_trials, 3);
  assert.strictEqual(measures.n_cv, 2, 'Timeout trial excluded');
  assert.strictEqual(measures.rtmean, 850, 'Mean of 800 and 900');
  assert.strictEqual(measures.acc, 2/3, 'Timeout counts as incorrect');
});

test('computeCellMeasures: median with odd count', () => {
  const trials = parseCSV(testDataPath);
  const cell = filterCell(trials, 'rewarded', 'test', 2);
  const measures = computeCellMeasures(cell);

  assert.strictEqual(measures.n_cv, 3);
  assert.strictEqual(measures.rtmed, 350, 'Median of [250, 350, 450] is 350');
});

test('computeSlopeMeasures: rewarded baseline', () => {
  const trials = parseCSV(testDataPath);
  const cell2 = computeCellMeasures(filterCell(trials, 'rewarded', 'base', 2));
  const cell4 = computeCellMeasures(filterCell(trials, 'rewarded', 'base', 4));
  const slopes = computeSlopeMeasures(cell2, cell4);

  assert.strictEqual(slopes.slope_rtmean, 400, '850 - 450');
  assert.strictEqual(slopes.slope_rtmed, 400);
  assert.ok(Math.abs(slopes.slope_ies - 600) < 1, 'IES slope ~600');
  assert.strictEqual(slopes.acc_cost, 0, '0.667 - 0.667');
  assert.strictEqual(slopes.acc_all, 4/6, 'Combined accuracy');
});

test('computeSlopeMeasures: unrewarded test', () => {
  const trials = parseCSV(testDataPath);
  const cell2 = computeCellMeasures(filterCell(trials, 'unrewarded', 'test', 2));
  const cell4 = computeCellMeasures(filterCell(trials, 'unrewarded', 'test', 4));
  const slopes = computeSlopeMeasures(cell2, cell4);

  // rtmean: (260+340+440)/3 = 346.667; 4-choice: (600+700+800)/3 = 700
  assert.ok(Math.abs(slopes.slope_rtmean - 353.333) < 0.01, `slope_rtmean should be ~353.33, got ${slopes.slope_rtmean}`);

  // rtmed: 340; 4-choice: 700
  assert.strictEqual(slopes.slope_rtmed, 360, '700 - 340');

  assert.strictEqual(slopes.acc_cost, 0);
  assert.strictEqual(slopes.acc_all, 1.0);
});

test('checkExclusion: P99 should not be excluded', () => {
  const trials = parseCSV(testDataPath);
  const result = checkExclusion(trials);

  assert.strictEqual(result.excluded, 0, 'Should not be excluded');
  assert.strictEqual(result.reason, '');
});

test('checkExclusion: low accuracy', () => {
  // Create mock trials with low accuracy
  const trials = Array(10).fill(null).map((_, i) => ({
    phase: 'learning',
    block_type: 'baseline',
    correct: i < 6 ? 0 : 1,  // 40% accuracy
    timed_out: 0
  }));

  const result = checkExclusion(trials);
  assert.strictEqual(result.excluded, 1);
  assert.ok(result.reason.includes('accuracy'), 'Reason should mention accuracy');
});

test('checkExclusion: high timeout rate', () => {
  // Create mock trials with many timeouts
  const trials = Array(10).fill(null).map((_, i) => ({
    phase: 'learning',
    block_type: 'baseline',
    correct: 1,
    timed_out: i < 3 ? 1 : 0  // 30% timeout rate
  }));

  const result = checkExclusion(trials);
  assert.strictEqual(result.excluded, 1);
  assert.ok(result.reason.includes('Timeout'), 'Reason should mention timeout');
});

test('processParticipant: P99 full processing', () => {
  const result = processParticipant(testDataPath);

  // Basic info
  assert.strictEqual(result.participant_id, 99);
  assert.strictEqual(result.version, 0);
  assert.strictEqual(result.condition_order, 'rewarded_first');
  assert.strictEqual(result.excluded, 0);

  // Rewarded baseline
  assert.strictEqual(result.rew_base_rtmean2, 450);
  assert.strictEqual(result.rew_base_rtmean4, 850);
  assert.strictEqual(result.rew_base_slope_rtmean, 400);

  // Rewarded test
  assert.strictEqual(result.rew_test_rtmean2, 350);
  assert.strictEqual(result.rew_test_rtmean4, 650);
  assert.strictEqual(result.rew_test_slope_rtmean, 300);

  // Drops
  assert.strictEqual(result.rew_drop_rtmean, 100, 'Base slope 400 - test slope 300');

  // Unrewarded test rtmean
  assert.ok(Math.abs(result.unrew_test_rtmean2 - 346.667) < 0.01);
  assert.strictEqual(result.unrew_test_rtmean4, 700);

  // Unrewarded test slope
  assert.ok(Math.abs(result.unrew_test_slope_rtmean - 353.333) < 0.01);

  // Unrewarded drop
  assert.ok(Math.abs(result.unrew_drop_rtmean - 46.667) < 0.01, 'Base 400 - test 353.33');

  // Effect
  assert.ok(Math.abs(result.effect_rtmean - 53.333) < 0.01, '100 - 46.667');

  // RT usability (all cells have n_cv=2 or 3, but MIN=5)
  assert.strictEqual(result.rt_usable, 0, 'Should not be RT-usable (cells have < 5 CV trials)');
  assert.ok(result.low_cells.length > 0, 'Should list low cells');
});

test('processParticipant: n_cv counts', () => {
  const result = processParticipant(testDataPath);

  // Check specific n_cv values
  assert.strictEqual(result.rew_base_n_cv2, 2);
  assert.strictEqual(result.rew_base_n_cv4, 2);
  assert.strictEqual(result.rew_test_n_cv2, 3);
  assert.strictEqual(result.rew_test_n_cv4, 3);
  assert.strictEqual(result.unrew_base_n_cv2, 2);
  assert.strictEqual(result.unrew_base_n_cv4, 2, 'Should exclude rt_valid=0 trial');
});

test('Constants are correct', () => {
  assert.strictEqual(MIN_CV_PER_CELL, 5);
  assert.strictEqual(MIN_OVERALL_ACCURACY, 0.70);
  assert.strictEqual(MAX_TIMEOUT_RATE, 0.20);
});

// ============================================================================
// STATISTICAL TESTS (ANALYSIS_PLAN §5)
// ============================================================================

test('tDistribution2Tail: known critical value t=2.228, df=10 → p≈0.050', () => {
  const { tDistribution2Tail } = require('../tools/merge.js');
  const p = tDistribution2Tail(2.228, 10);

  // Should be very close to 0.050
  assert.ok(Math.abs(p - 0.050) < 0.001, `p should be ~0.050, got ${p}`);
});

test('tDistribution2Tail: known critical value t=2.042, df=30 → p≈0.050', () => {
  const { tDistribution2Tail } = require('../tools/merge.js');
  const p = tDistribution2Tail(2.042, 30);

  // Should be very close to 0.050
  assert.ok(Math.abs(p - 0.050) < 0.001, `p should be ~0.050, got ${p}`);
});

test('pairedTTest: basic calculation', () => {
  const { pairedTTest } = require('../tools/merge.js');

  // Simple test: mean diff = 10, sd = 10, n = 10
  const values1 = [110, 120, 130, 105, 115, 125, 135, 100, 110, 120];
  const values2 = [100, 110, 120, 95, 105, 115, 125, 90, 100, 110];

  const result = pairedTTest(values1, values2);

  assert.strictEqual(result.n, 10);
  assert.strictEqual(result.meanDiff, 10, 'Mean difference should be 10');

  // t = meanDiff / (sd / sqrt(n))
  // With these values, t should be positive
  assert.ok(result.t > 0, 't should be positive');
  assert.strictEqual(result.df, 9, 'df should be n-1');

  // Cohen's dz = meanDiff / sd
  assert.ok(result.cohenDz > 0, 'Cohen\'s dz should be positive');
});

test('pairedTTest: filters blanks correctly', () => {
  const { pairedTTest } = require('../tools/merge.js');

  const values1 = [100, '', 120, null, 140];
  const values2 = [90, 100, '', 110, 130];

  const result = pairedTTest(values1, values2);

  // Only pairs [100,90] and [140,130] are valid
  assert.strictEqual(result.n, 2, 'Should have 2 valid pairs');
  assert.strictEqual(result.meanDiff, 10, 'Mean diff: (10+10)/2');
});

test('pairedTTest: insufficient data', () => {
  const { pairedTTest } = require('../tools/merge.js');

  const result = pairedTTest([100], [90]);

  assert.strictEqual(result.n, 1);
  assert.strictEqual(result.mean1, '', 'Should return blanks for n<2');
  assert.strictEqual(result.t, '');
  assert.strictEqual(result.p, '');
});
