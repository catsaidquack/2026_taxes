// Randomization functions for the experiment
// All functions are pure (no side effects) and work in both browser and Node

/**
 * Shuffles an array ensuring no immediate repeats (no element appears twice in a row).
 * Uses rejection sampling: shuffle and check, retry if any immediate repeats found.
 *
 * @param {Array} array - Array to shuffle (will not be modified)
 * @param {number} maxAttempts - Maximum shuffle attempts before giving up
 * @returns {Array} Shuffled array with no immediate repeats
 * @throws {Error} If unable to find valid shuffle within maxAttempts
 */
function shuffleNoRepeats(array, maxAttempts = 10000) {
  if (array.length === 0) return [];
  if (array.length === 1) return [...array];

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const shuffled = shuffle(array);

    // Check for immediate repeats
    let hasRepeat = false;
    for (let i = 1; i < shuffled.length; i++) {
      if (shuffled[i] === shuffled[i - 1]) {
        hasRepeat = true;
        break;
      }
    }

    if (!hasRepeat) {
      return shuffled;
    }
  }

  throw new Error(`Failed to generate valid shuffle after ${maxAttempts} attempts (no immediate repeats constraint)`);
}

/**
 * DEPRECATED: Use shuffleNoRepeats instead.
 * Shuffles an array and ensures no element appears more than maxRun times consecutively.
 * Uses rejection sampling: shuffle and check, retry if constraint violated.
 *
 * @param {Array} array - Array to shuffle (will not be modified)
 * @param {number} maxRun - Maximum consecutive repetitions allowed
 * @param {number} maxAttempts - Maximum shuffle attempts before giving up
 * @returns {Array} Shuffled array meeting the constraint
 * @throws {Error} If unable to find valid shuffle within maxAttempts
 */
function shuffleMaxRun(array, maxRun, maxAttempts = 10000) {
  if (array.length === 0) return [];
  if (maxRun >= array.length) {
    // Constraint is trivially satisfied, just shuffle once
    return shuffle(array);
  }

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const shuffled = shuffle(array);

    // Check if any run exceeds maxRun
    let currentRun = 1;
    let maxRunFound = 1;

    for (let i = 1; i < shuffled.length; i++) {
      if (shuffled[i] === shuffled[i - 1]) {
        currentRun++;
        maxRunFound = Math.max(maxRunFound, currentRun);
      } else {
        currentRun = 1;
      }
    }

    if (maxRunFound <= maxRun) {
      return shuffled;
    }
  }

  throw new Error(`Failed to generate valid shuffle after ${maxAttempts} attempts with maxRun=${maxRun}`);
}

/**
 * Simple Fisher-Yates shuffle
 * @param {Array} array - Array to shuffle
 * @returns {Array} New shuffled array (input not modified)
 */
function shuffle(array) {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * Creates a random mapping from words to keys, rejecting any mapping where
 * a word's first letter matches its assigned key.
 *
 * @param {Array<string>} words - Words to map to keys
 * @param {Array<string>} keys - Keys to map words to
 * @param {number} maxAttempts - Maximum attempts before giving up
 * @returns {Object} Mapping from word to key, e.g., {"lamp": "f", "book": "j"}
 * @throws {Error} If words.length !== keys.length or unable to find valid mapping
 */
function makeKeyMapping(words, keys, maxAttempts = 10000) {
  if (words.length !== keys.length) {
    throw new Error(`Word count (${words.length}) must equal key count (${keys.length})`);
  }

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const shuffledKeys = shuffle(keys);
    const mapping = {};
    let valid = true;

    for (let i = 0; i < words.length; i++) {
      const word = words[i];
      const key = shuffledKeys[i];

      // Check if first letter matches key
      if (word[0].toLowerCase() === key.toLowerCase()) {
        valid = false;
        break;
      }

      mapping[word] = key;
    }

    if (valid) {
      return mapping;
    }
  }

  throw new Error(`Failed to generate valid key mapping after ${maxAttempts} attempts`);
}

/**
 * Determines the experimental version (0-3) based on participant number.
 * Version determines which list is rewarded/unrewarded and the order.
 * Also assigns new test lists (L3/L4) that were not used during training.
 *
 * @param {number} participantId - Participant number (1-indexed)
 * @returns {Object} Version info with version number, list assignments, order, and test lists
 */
function getVersion(participantId) {
  const version = (participantId - 1) % 4;

  // Version table from spec §5
  // R_test and U_test are new lists used only for final testing
  const versionTable = [
    { version: 0, R: "L1", U: "L2", R_test: "L3", U_test: "L4", order: "rewarded_first" },
    { version: 1, R: "L1", U: "L2", R_test: "L3", U_test: "L4", order: "unrewarded_first" },
    { version: 2, R: "L2", U: "L1", R_test: "L4", U_test: "L3", order: "rewarded_first" },
    { version: 3, R: "L2", U: "L1", R_test: "L4", U_test: "L3", order: "unrewarded_first" }
  ];

  return versionTable[version];
}

// Export for both browser (as globals) and Node (as module)
if (typeof module !== "undefined") {
  module.exports = { shuffleNoRepeats, shuffleMaxRun, makeKeyMapping, getVersion, shuffle };
}
