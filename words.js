// Word lists for the experiment
// Two lists (L1, L2), each with a 2-word and 4-word set
// PLACEHOLDER WORDS - Replace with actual experimental stimuli

const WORD_LISTS = {
  L1: {
    two: ["lamp", "book"],
    four: ["tree", "moon", "star", "rain"]
  },
  L2: {
    two: ["fish", "rock"],
    four: ["wave", "snow", "fire", "leaf"]
  }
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

  // Check total word count (should be 12: 2 lists × (2 + 4) words)
  if (allWords.length !== 12) {
    errors.push(`Total word count is ${allWords.length}, expected 12`);
  }

  // Check for duplicate words across all lists
  const uniqueWords = new Set(allWords);
  if (uniqueWords.size !== allWords.length) {
    errors.push(`Duplicate words found - all 12 words must be unique`);
  }

  return {
    valid: errors.length === 0,
    errors: errors
  };
}

// Export for both browser and Node
if (typeof module !== "undefined") {
  module.exports = { WORD_LISTS, validateWordLists };
}
