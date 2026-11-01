// Tests for randomization functions
const { test } = require('node:test');
const assert = require('node:assert');
const { shuffleMaxRun, makeKeyMapping, getVersion } = require('../src/randomize.js');

// Test shuffleMaxRun
test('shuffleMaxRun: maintains correct word counts', () => {
  const words = ['a', 'a', 'a', 'b', 'b', 'b', 'c', 'c'];
  const shuffled = shuffleMaxRun(words, 3);

  // Count each word
  const counts = {};
  for (const word of shuffled) {
    counts[word] = (counts[word] || 0) + 1;
  }

  assert.strictEqual(counts['a'], 3, 'Should have 3 "a"s');
  assert.strictEqual(counts['b'], 3, 'Should have 3 "b"s');
  assert.strictEqual(counts['c'], 2, 'Should have 2 "c"s');
  assert.strictEqual(shuffled.length, 8, 'Should have 8 total items');
});

test('shuffleMaxRun: no run exceeds maxRun', () => {
  const words = ['a', 'a', 'a', 'a', 'b', 'b', 'b', 'b'];
  const maxRun = 3;
  const shuffled = shuffleMaxRun(words, maxRun);

  // Find longest run
  let currentRun = 1;
  let longestRun = 1;

  for (let i = 1; i < shuffled.length; i++) {
    if (shuffled[i] === shuffled[i - 1]) {
      currentRun++;
      longestRun = Math.max(longestRun, currentRun);
    } else {
      currentRun = 1;
    }
  }

  assert.ok(longestRun <= maxRun, `Longest run (${longestRun}) should not exceed maxRun (${maxRun})`);
});

test('shuffleMaxRun: 2-word sequences are NOT strict alternation', () => {
  // With 2 words appearing 12 times each (24 trials), we should NOT get strict alternation
  // Run multiple times to check randomization
  const words = Array(12).fill('a').concat(Array(12).fill('b'));
  let foundNonAlternating = false;

  // Try 10 shuffles - at least one should have consecutive repeats
  for (let trial = 0; trial < 10; trial++) {
    const shuffled = shuffleMaxRun(words, 3);

    // Check if there's any immediate repeat
    for (let i = 1; i < shuffled.length; i++) {
      if (shuffled[i] === shuffled[i - 1]) {
        foundNonAlternating = true;
        break;
      }
    }

    if (foundNonAlternating) break;
  }

  assert.ok(foundNonAlternating, 'Should allow consecutive repeats with 2-choice (not force strict alternation)');
});

test('shuffleMaxRun: handles empty array', () => {
  const shuffled = shuffleMaxRun([], 3);
  assert.deepStrictEqual(shuffled, [], 'Empty array should return empty array');
});

test('shuffleMaxRun: throws error after max attempts if impossible', () => {
  // Impossible case: 8 identical items with maxRun=1
  const words = Array(8).fill('a');

  assert.throws(
    () => shuffleMaxRun(words, 1, 10),
    /Failed to generate valid shuffle/,
    'Should throw error when constraint is impossible'
  );
});

// Test makeKeyMapping
test('makeKeyMapping: one word per key', () => {
  const words = ['lamp', 'book'];
  const keys = ['f', 'j'];
  const mapping = makeKeyMapping(words, keys);

  assert.strictEqual(Object.keys(mapping).length, 2, 'Should have 2 mappings');
  assert.ok(mapping['lamp'] === 'f' || mapping['lamp'] === 'j', 'lamp should map to f or j');
  assert.ok(mapping['book'] === 'f' || mapping['book'] === 'j', 'book should map to f or j');
  assert.notStrictEqual(mapping['lamp'], mapping['book'], 'Words should map to different keys');
});

test('makeKeyMapping: no first-letter matches', () => {
  const words = ['lamp', 'sand', 'door', 'fire', 'jungle', 'kite', 'leaf', 'seed'];
  const keys = ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'];

  // Run multiple times to ensure constraint is consistently met
  for (let i = 0; i < 20; i++) {
    const mapping = makeKeyMapping(words, keys);

    for (const word of words) {
      const key = mapping[word];
      const firstLetter = word[0].toLowerCase();
      const keyLetter = key.toLowerCase();

      assert.notStrictEqual(firstLetter, keyLetter,
        `Word "${word}" should not be mapped to key "${key}" (first letter match)`);
    }
  }
});

test('makeKeyMapping: throws error if word count != key count', () => {
  const words = ['lamp', 'book'];
  const keys = ['f', 'j', 'k'];

  assert.throws(
    () => makeKeyMapping(words, keys),
    /Word count.*must equal key count/,
    'Should throw error when counts do not match'
  );
});

test('makeKeyMapping: 4-word mapping works', () => {
  const words = ['tree', 'moon', 'star', 'rain'];
  const keys = ['d', 'f', 'j', 'k'];
  const mapping = makeKeyMapping(words, keys);

  assert.strictEqual(Object.keys(mapping).length, 4, 'Should have 4 mappings');

  // All keys should be used exactly once
  const usedKeys = Object.values(mapping);
  const uniqueKeys = new Set(usedKeys);
  assert.strictEqual(uniqueKeys.size, 4, 'All 4 keys should be used');
});

// Test getVersion
test('getVersion: returns correct version for participants 1-8', () => {
  const expected = [
    { p: 1, v: 0, R: "L1", U: "L2", order: "rewarded_first" },
    { p: 2, v: 1, R: "L1", U: "L2", order: "unrewarded_first" },
    { p: 3, v: 2, R: "L2", U: "L1", order: "rewarded_first" },
    { p: 4, v: 3, R: "L2", U: "L1", order: "unrewarded_first" },
    { p: 5, v: 0, R: "L1", U: "L2", order: "rewarded_first" },
    { p: 6, v: 1, R: "L1", U: "L2", order: "unrewarded_first" },
    { p: 7, v: 2, R: "L2", U: "L1", order: "rewarded_first" },
    { p: 8, v: 3, R: "L2", U: "L1", order: "unrewarded_first" }
  ];

  for (const exp of expected) {
    const result = getVersion(exp.p);
    assert.strictEqual(result.version, exp.v, `Participant ${exp.p} should be version ${exp.v}`);
    assert.strictEqual(result.R, exp.R, `P${exp.p}: Rewarded list should be ${exp.R}`);
    assert.strictEqual(result.U, exp.U, `P${exp.p}: Unrewarded list should be ${exp.U}`);
    assert.strictEqual(result.order, exp.order, `P${exp.p}: Order should be ${exp.order}`);
  }
});

test('getVersion: cycles correctly (mod 4)', () => {
  const v1 = getVersion(1);
  const v5 = getVersion(5);
  const v9 = getVersion(9);

  assert.deepStrictEqual(v1, v5, 'Participant 1 and 5 should have same version');
  assert.deepStrictEqual(v1, v9, 'Participant 1 and 9 should have same version');
});
