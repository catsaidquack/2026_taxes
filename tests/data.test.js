// Tests for trial scoring logic
const { test } = require('node:test');
const assert = require('node:assert');

// Mock the scoreTrial function's logic for testing
// Since scoreTrial needs jsPsych instance, we'll test the scoring rules directly

/**
 * Helper to simulate trial scoring without full jsPsych setup
 */
function scoreTrialTest(params) {
  const {
    keyPressed,        // "" for timeout, or a key string
    rt,                // number or null for timeout
    correctKey,
    rtMinValid = 200
  } = params;

  // Timeout check
  const timedOut = (keyPressed === "" || keyPressed === null) ? 1 : 0;

  // RT value (blank if no response)
  const rtValue = (rt !== null && rt !== undefined) ? rt : "";

  // Correct check (using simple string comparison to simulate compareKeys)
  const correct = (keyPressed && keyPressed === correctKey) ? 1 : 0;

  // RT validity check
  const rtValid = (keyPressed && rtValue !== "" && rtValue >= rtMinValid) ? 1 : 0;

  return { correct, rt: rtValue, rtValid, timedOut };
}

// Unit tests from ANALYSIS_PLAN §1

test('Trial scoring: right key → correct = 1', () => {
  const result = scoreTrialTest({
    keyPressed: 'j',
    rt: 500,
    correctKey: 'j'
  });

  assert.strictEqual(result.correct, 1, 'Should be correct when key matches');
  assert.strictEqual(result.rt, 500);
  assert.strictEqual(result.rtValid, 1, 'Should be valid (rt >= 200)');
  assert.strictEqual(result.timedOut, 0);
});

test('Trial scoring: wrong key → correct = 0', () => {
  const result = scoreTrialTest({
    keyPressed: 'f',
    rt: 500,
    correctKey: 'j'
  });

  assert.strictEqual(result.correct, 0, 'Should be incorrect when key does not match');
  assert.strictEqual(result.rt, 500);
  assert.strictEqual(result.rtValid, 1, 'RT should still be valid if >= 200');
  assert.strictEqual(result.timedOut, 0);
});

test('Trial scoring: timeout → correct = 0, rt blank, rt_valid = 0', () => {
  const result = scoreTrialTest({
    keyPressed: "",
    rt: null,
    correctKey: 'j'
  });

  assert.strictEqual(result.correct, 0, 'Timeout should be incorrect');
  assert.strictEqual(result.rt, "", 'RT should be blank for timeout');
  assert.strictEqual(result.rtValid, 0, 'RT should be invalid for timeout');
  assert.strictEqual(result.timedOut, 1, 'Should be marked as timed out');
});

test('Trial scoring: correct response at 150 ms → correct = 1, rt_valid = 0', () => {
  const result = scoreTrialTest({
    keyPressed: 'j',
    rt: 150,
    correctKey: 'j'
  });

  assert.strictEqual(result.correct, 1, 'Should be correct even if RT too fast');
  assert.strictEqual(result.rt, 150);
  assert.strictEqual(result.rtValid, 0, 'Should be invalid when rt < 200ms');
  assert.strictEqual(result.timedOut, 0);
});

test('Trial scoring: correct at exactly 200 ms → rt_valid = 1', () => {
  const result = scoreTrialTest({
    keyPressed: 'j',
    rt: 200,
    correctKey: 'j'
  });

  assert.strictEqual(result.correct, 1);
  assert.strictEqual(result.rt, 200);
  assert.strictEqual(result.rtValid, 1, 'Should be valid at exactly 200ms (boundary case)');
  assert.strictEqual(result.timedOut, 0);
});

test('Trial scoring: correct at 199 ms → rt_valid = 0', () => {
  const result = scoreTrialTest({
    keyPressed: 'j',
    rt: 199,
    correctKey: 'j'
  });

  assert.strictEqual(result.correct, 1);
  assert.strictEqual(result.rt, 199);
  assert.strictEqual(result.rtValid, 0, 'Should be invalid at 199ms (just below threshold)');
  assert.strictEqual(result.timedOut, 0);
});

test('Trial scoring: wrong key at 150 ms → correct = 0, rt_valid = 0', () => {
  const result = scoreTrialTest({
    keyPressed: 'f',
    rt: 150,
    correctKey: 'j'
  });

  assert.strictEqual(result.correct, 0, 'Should be incorrect');
  assert.strictEqual(result.rt, 150);
  assert.strictEqual(result.rtValid, 0, 'Should be invalid when rt < 200ms even if wrong');
  assert.strictEqual(result.timedOut, 0);
});
