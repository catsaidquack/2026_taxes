// Word lists for the experiment
// Two lists (L1, L2), each with a 2-word and 4-word set
// PLACEHOLDER WORDS - Replace with actual experimental stimuli

// Words are ordered by their key position (d, f, j, k) for consistency across sessions
const WORD_LISTS = {
  L1: {
    two: ["book", "lamp"],           // f, j
    four: ["star", "rain", "moon", "tree"]  // d, f, j, k
  },
  L2: {
    two: ["rock", "fish"],           // f, j
    four: ["leaf", "snow", "wave", "fire"]  // d, f, j, k
  },
  L3: {
    two: ["door", "coat"],           // f, j
    four: ["gold", "sand", "bird", "wind"]  // d, f, j, k
  },
  L4: {
    two: ["mood", "road"],           // f, j
    four: ["coin", "lake", "town", "ring"]  // d, f, j, k
  }
};

// Fixed key mappings - same every time, not randomized
const FIXED_KEY_MAPPINGS = {
  // L1 mappings
  "lamp": "j",
  "book": "f",
  "tree": "k",
  "moon": "j",
  "star": "d",
  "rain": "f",

  // L2 mappings (user-specified)
  "fish": "j",
  "rock": "f",
  "wave": "j",
  "snow": "f",
  "fire": "k",
  "leaf": "d",

  // L3 mappings
  "door": "f",
  "coat": "j",
  "wind": "k",
  "sand": "f",
  "bird": "j",
  "gold": "d",

  // L4 mappings
  "mood": "f",
  "road": "j",
  "ring": "k",
  "coin": "d",
  "town": "j",
  "lake": "f"
};

// Validation function: checks that word lists meet requirements
function validateWordLists(lists) {
  const errors = [];
  const allWords = [];

  // Check each list
  for (const [listName, sets] of Object.entries(lists)) {
    // Check that two-word set has exactly 2 words
    if (!sets.two || sets.two.length !== 2) {
      errors.push(`${listName}.two must have exactly 2 words`);
    }

    // Check that four-word set has exactly 4 words
    if (!sets.four || sets.four.length !== 4) {
      errors.push(`${listName}.four must have exactly 4 words`);
    }

    // Collect all words for uniqueness check
    if (sets.two) {
      allWords.push(...sets.two);
    }
    if (sets.four) {
      allWords.push(...sets.four);
    }

    // Check for blank words
    const blanks = [...(sets.two || []), ...(sets.four || [])]
      .filter(w => !w || w.trim() === "");
    if (blanks.length > 0) {
      errors.push(`${listName} contains blank words`);
    }

    // Check that all words are lowercase
    const notLowercase = [...(sets.two || []), ...(sets.four || [])]
      .filter(w => w && w !== w.toLowerCase());
    if (notLowercase.length > 0) {
      errors.push(`${listName} contains non-lowercase words: ${notLowercase.join(", ")}`);
    }
  }

  // Check total word count (should be 24: 4 lists × (2 + 4) words)
  if (allWords.length !== 24) {
    errors.push(`Total word count is ${allWords.length}, expected 24`);
  }

  // Check for duplicate words across all lists
  const uniqueWords = new Set(allWords);
  if (uniqueWords.size !== allWords.length) {
    errors.push(`Duplicate words found - all 24 words must be unique`);
  }

  return {
    valid: errors.length === 0,
    errors: errors
  };
}

/**
 * Creates key mapping for a word list using fixed assignments
 * Note: WORD_LISTS arrays are already ordered by key position (d, f, j, k) for consistency
 * @param {Array<string>} words - Words to create mapping for
 * @returns {Object} Mapping from word to key
 */
function makeFixedKeyMapping(words) {
  const mapping = {};
  for (const word of words) {
    if (!FIXED_KEY_MAPPINGS[word]) {
      throw new Error(`No fixed key mapping found for word: "${word}"`);
    }
    mapping[word] = FIXED_KEY_MAPPINGS[word];
  }
  return mapping;
}

// Export for both browser and Node
if (typeof module !== "undefined") {
  module.exports = { WORD_LISTS, FIXED_KEY_MAPPINGS, validateWordLists, makeFixedKeyMapping };
}
