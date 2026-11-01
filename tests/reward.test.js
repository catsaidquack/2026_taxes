// Tests for reward and speed-bar functions
const { test } = require('node:test');
const assert = require('node:assert');
const { blockAverage, computeBar, isFast, blockBonus, hickSlope } = require('../src/reward.js');

// Test blockAverage
test('blockAverage: only includes valid correct trials', () => {
  const trials = [
    { correct: 1, rt_valid: 1, rt: 500 },
    { correct: 1, rt_valid: 1, rt: 600 },
    { correct: 0, rt_valid: 1, rt: 400 }, // incorrect - excluded
    { correct: 1, rt_valid: 0, rt: 100 }, // invalid RT - excluded
    { correct: 1, rt_valid: 1, rt: 700 }
  ];

  const avg = blockAverage(trials);
  const expected = (500 + 600 + 700) / 3;

  assert.strictEqual(avg, expected, `Average should be ${expected}`);
});

test('blockAverage: returns null when no qualifying trials', () => {
  const trials = [
    { correct: 0, rt_valid: 1, rt: 500 },
    { correct: 1, rt_valid: 0, rt: 600 }
  ];

  const avg = blockAverage(trials);
  assert.strictEqual(avg, null, 'Should return null when no valid correct trials');
});

test('blockAverage: handles empty array', () => {
  const avg = blockAverage([]);
  assert.strictEqual(avg, null, 'Should return null for empty array');
});

test('blockAverage: computes correct mean', () => {
  const trials = [
    { correct: 1, rt_valid: 1, rt: 400 },
    { correct: 1, rt_valid: 1, rt: 500 },
    { correct: 1, rt_valid: 1, rt: 600 },
    { correct: 1, rt_valid: 1, rt: 700 }
  ];

  const avg = blockAverage(trials);
  assert.strictEqual(avg, 550, 'Average of 400, 500, 600, 700 should be 550');
});

// Test computeBar
test('computeBar: uses previous block average when enough trials', () => {
  const previousTrials = [
    { correct: 1, rt_valid: 1, rt: 500 },
    { correct: 1, rt_valid: 1, rt: 600 },
    { correct: 1, rt_valid: 1, rt: 700 }
  ];

  const bar = computeBar(previousTrials, 3, 4000);
  assert.strictEqual(bar, 600, 'Should use block average when minTrials met');
});

test('computeBar: uses fallback when too few valid trials', () => {
  const previousTrials = [
    { correct: 1, rt_valid: 1, rt: 500 },
    { correct: 0, rt_valid: 1, rt: 600 } // incorrect
  ];

  const fallback = 4000;
  const bar = computeBar(previousTrials, 3, fallback);
  assert.strictEqual(bar, fallback, 'Should use fallback when fewer than minTrials');
});

test('computeBar: uses fallback when no valid trials', () => {
  const previousTrials = [
    { correct: 0, rt_valid: 1, rt: 500 },
    { correct: 1, rt_valid: 0, rt: 600 }
  ];

  const fallback = 4000;
  const bar = computeBar(previousTrials, 1, fallback);
  assert.strictEqual(bar, fallback, 'Should use fallback when no valid trials');
});

// Test isFast
test('isFast: returns 1 when correct, valid, and rt < bar', () => {
  const trial = { correct: 1, rt_valid: 1, rt: 500 };
  const bar = 600;

  assert.strictEqual(isFast(trial, bar), 1, 'Should be fast when rt < bar');
});

test('isFast: returns 0 when rt >= bar', () => {
  const trial = { correct: 1, rt_valid: 1, rt: 600 };
  const bar = 600;

  assert.strictEqual(isFast(trial, bar), 0, 'Should not be fast when rt >= bar');
});

test('isFast: returns 0 when incorrect', () => {
  const trial = { correct: 0, rt_valid: 1, rt: 500 };
  const bar = 600;

  assert.strictEqual(isFast(trial, bar), 0, 'Should not be fast when incorrect');
});

test('isFast: returns 0 when rt invalid', () => {
  const trial = { correct: 1, rt_valid: 0, rt: 500 };
  const bar = 600;

  assert.strictEqual(isFast(trial, bar), 0, 'Should not be fast when rt invalid');
});

// Test blockBonus
test('blockBonus: awards bonus when block average < bar', () => {
  const trials = [
    { correct: 1, rt_valid: 1, rt: 500 },
    { correct: 1, rt_valid: 1, rt: 600 }
  ];
  const bar = 600;
  const bonusPoints = 3;

  const bonus = blockBonus(trials, bar, bonusPoints);
  assert.strictEqual(bonus, bonusPoints, 'Should award bonus when avg (550) < bar (600)');
});

test('blockBonus: no bonus when block average >= bar', () => {
  const trials = [
    { correct: 1, rt_valid: 1, rt: 600 },
    { correct: 1, rt_valid: 1, rt: 700 }
  ];
  const bar = 600;
  const bonusPoints = 3;

  const bonus = blockBonus(trials, bar, bonusPoints);
  assert.strictEqual(bonus, 0, 'Should not award bonus when avg (650) >= bar (600)');
});

test('blockBonus: no bonus when no valid trials', () => {
  const trials = [
    { correct: 0, rt_valid: 1, rt: 500 }
  ];
  const bar = 600;
  const bonusPoints = 3;

  const bonus = blockBonus(trials, bar, bonusPoints);
  assert.strictEqual(bonus, 0, 'Should not award bonus when no valid trials');
});

test('blockBonus: exact boundary case (avg = bar)', () => {
  const trials = [
    { correct: 1, rt_valid: 1, rt: 600 }
  ];
  const bar = 600;
  const bonusPoints = 3;

  const bonus = blockBonus(trials, bar, bonusPoints);
  assert.strictEqual(bonus, 0, 'Should not award bonus when avg equals bar');
});

// Test hickSlope
test('hickSlope: computes correct slope formula', () => {
  const rt2 = 500;
  const rt4 = 900;

  const slope = hickSlope(rt2, rt4);
  const expected = (900 - 500) / 1;

  assert.strictEqual(slope, expected, `Slope should be (${rt4} - ${rt2}) / 1 = ${expected}`);
});

test('hickSlope: handles equal RTs (zero slope)', () => {
  const slope = hickSlope(500, 500);
  assert.strictEqual(slope, 0, 'Slope should be 0 when RTs are equal');
});

test('hickSlope: handles negative slope', () => {
  const slope = hickSlope(900, 500);
  assert.strictEqual(slope, -400, 'Should compute negative slope correctly');
});

test('hickSlope: formula matches spec (RT_4 - RT_2) / 1', () => {
  // Example from spec would give slope in ms/bit
  const rt2 = 600;
  const rt4 = 1000;
  const slope = hickSlope(rt2, rt4);

  assert.strictEqual(slope, 400, 'Slope of 400 ms/bit from spec formula');
});
