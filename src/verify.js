// Verification functions for checking experiment integrity
// Can be run in dry-run mode to verify block generation without displaying trials

/**
 * Verifies that a block meets all requirements:
 * - Each word appears exactly REPS_PER_WORD times
 * - No immediate repeats (same word on consecutive trials)
 * - Block length is correct (set_size × REPS_PER_WORD)
 *
 * @param {Array<string>} trialWords - Array of words in trial order
 * @param {Array<string>} expectedWords - Array of unique words expected in block
 * @param {number} repsPerWord - Expected repetitions per word
 * @returns {Object} Verification result with {pass, errors}
 */
function verifyBlock(trialWords, expectedWords, repsPerWord) {
  const errors = [];
  const setSize = expectedWords.length;
  const expectedLength = setSize * repsPerWord;

  // Check block length
  if (trialWords.length !== expectedLength) {
    errors.push(`Block length is ${trialWords.length}, expected ${expectedLength}`);
  }

  // Check word counts
  const wordCounts = {};
  for (const word of trialWords) {
    wordCounts[word] = (wordCounts[word] || 0) + 1;
  }

  for (const word of expectedWords) {
    if (wordCounts[word] !== repsPerWord) {
      errors.push(`Word "${word}" appears ${wordCounts[word] || 0} times, expected ${repsPerWord}`);
    }
  }

  // Check for immediate repeats
  let immediateRepeats = 0;
  for (let i = 1; i < trialWords.length; i++) {
    if (trialWords[i] === trialWords[i - 1]) {
      immediateRepeats++;
      errors.push(`Immediate repeat at position ${i}: word "${trialWords[i]}"`);
    }
  }

  return {
    pass: errors.length === 0,
    errors: errors,
    wordCounts: wordCounts,
    immediateRepeats: immediateRepeats
  };
}

/**
 * Simulates building a complete session and verifies all blocks
 * Does not display trials, just generates and checks them
 *
 * @param {number} participantId - Participant ID to test
 * @param {string} mode - 'practice', 'test', or 'experiment'
 * @param {string} rewardOverride - Optional reward override
 * @returns {Object} Verification results
 */
function verifySession(participantId, mode = 'experiment', rewardOverride = null) {
  const results = {
    participantId: participantId,
    mode: mode,
    rewardOverride: rewardOverride,
    blocks: [],
    totalBlocks: 0,
    totalTrials: 0,
    passedAll: true
  };

  // Get version info
  const versionInfo = getVersion(participantId);

  // Determine which lists to use
  let listsToTest = [];

  if (mode === 'practice') {
    listsToTest = [{ list: versionInfo.R, condition: rewardOverride || 'rewarded' }];
  } else if (mode === 'test') {
    listsToTest = [{ list: versionInfo.U, condition: rewardOverride || 'unrewarded' }];
  } else {
    // Full experiment
    const firstCondition = versionInfo.order === "rewarded_first" ? "rewarded" : "unrewarded";
    const firstList = versionInfo.order === "rewarded_first" ? versionInfo.R : versionInfo.U;
    const secondCondition = versionInfo.order === "rewarded_first" ? "unrewarded" : "rewarded";
    const secondList = versionInfo.order === "rewarded_first" ? versionInfo.U : versionInfo.R;

    listsToTest = [
      { list: firstList, condition: firstCondition },
      { list: secondList, condition: secondCondition }
    ];
  }

  // For each list, simulate baseline + training blocks
  for (const { list, condition } of listsToTest) {
    const wordList = WORD_LISTS[list];

    // Baseline blocks (1 per set size)
    for (const setSize of [2, 4]) {
      const words = setSize === 2 ? wordList.two : wordList.four;
      const trialWords = generateBlockWords(words, config.REPS_PER_WORD);

      const verification = verifyBlock(trialWords, words, config.REPS_PER_WORD);

      results.blocks.push({
        condition: condition,
        blockType: 'baseline',
        setSize: setSize,
        blockNumber: 1,
        ...verification
      });

      results.totalBlocks++;
      results.totalTrials += trialWords.length;

      if (!verification.pass) {
        results.passedAll = false;
      }
    }

    // Training blocks (TRAINING_BLOCKS per set size)
    for (let blockNum = 1; blockNum <= config.TRAINING_BLOCKS; blockNum++) {
      for (const setSize of [2, 4]) {
        const words = setSize === 2 ? wordList.two : wordList.four;
        const trialWords = generateBlockWords(words, config.REPS_PER_WORD);

        const verification = verifyBlock(trialWords, words, config.REPS_PER_WORD);

        results.blocks.push({
          condition: condition,
          blockType: 'training',
          setSize: setSize,
          blockNumber: blockNum + 1,
          ...verification
        });

        results.totalBlocks++;
        results.totalTrials += trialWords.length;

        if (!verification.pass) {
          results.passedAll = false;
        }
      }
    }
  }

  // Test blocks (not included in practice/test modes, only full experiment)
  if (mode === 'experiment') {
    const firstTestList = versionInfo.order === "rewarded_first" ? versionInfo.R_test : versionInfo.U_test;
    const secondTestList = versionInfo.order === "rewarded_first" ? versionInfo.U_test : versionInfo.R_test;
    const firstCondition = versionInfo.order === "rewarded_first" ? "rewarded" : "unrewarded";
    const secondCondition = versionInfo.order === "rewarded_first" ? "unrewarded" : "rewarded";

    const testLists = [
      { list: firstTestList, condition: firstCondition },
      { list: secondTestList, condition: secondCondition }
    ];

    for (const { list, condition } of testLists) {
      const wordList = WORD_LISTS[list];

      for (const setSize of [2, 4]) {
        const words = setSize === 2 ? wordList.two : wordList.four;
        const trialWords = generateBlockWords(words, config.REPS_PER_WORD);

        const verification = verifyBlock(trialWords, words, config.REPS_PER_WORD);

        results.blocks.push({
          condition: condition,
          blockType: 'test',
          setSize: setSize,
          blockNumber: 1,
          ...verification
        });

        results.totalBlocks++;
        results.totalTrials += trialWords.length;

        if (!verification.pass) {
          results.passedAll = false;
        }
      }
    }
  }

  return results;
}

/**
 * Helper function to generate block words (simulates makeBlock logic)
 */
function generateBlockWords(words, repsPerWord) {
  const trialWords = [];
  for (const word of words) {
    for (let i = 0; i < repsPerWord; i++) {
      trialWords.push(word);
    }
  }

  // Shuffle with no immediate repeats
  return shuffleNoRepeats(trialWords);
}

/**
 * Prints verification results in a readable format
 */
function printVerificationResults(results) {
  console.log('\n═══════════════════════════════════════');
  console.log(`VERIFICATION RESULTS - Participant ${results.participantId}`);
  console.log(`Mode: ${results.mode}${results.rewardOverride ? ' (override: ' + results.rewardOverride + ')' : ''}`);
  console.log('═══════════════════════════════════════\n');

  console.log(`Total blocks: ${results.totalBlocks}`);
  console.log(`Total trials: ${results.totalTrials}`);
  console.log(`Overall status: ${results.passedAll ? '✓ PASS' : '✗ FAIL'}\n`);

  // Show any failed blocks
  const failedBlocks = results.blocks.filter(b => !b.pass);

  if (failedBlocks.length > 0) {
    console.log(`Failed blocks: ${failedBlocks.length}`);
    console.log('─────────────────────────────────────');

    for (const block of failedBlocks) {
      console.log(`\n${block.condition} ${block.blockType} block ${block.blockNumber}, ${block.setSize}-choice:`);
      for (const error of block.errors) {
        console.log(`  ✗ ${error}`);
      }
    }
  } else {
    console.log('All blocks passed! ✓');
    console.log('─────────────────────────────────────');
    console.log('\nBlock summary:');

    // Group by condition and type
    const summary = {};
    for (const block of results.blocks) {
      const key = `${block.condition}_${block.blockType}`;
      if (!summary[key]) {
        summary[key] = { count: 0, sizes: {} };
      }
      summary[key].count++;
      summary[key].sizes[block.setSize] = (summary[key].sizes[block.setSize] || 0) + 1;
    }

    for (const [key, data] of Object.entries(summary)) {
      const [condition, blockType] = key.split('_');
      console.log(`  ${condition} ${blockType}: ${data.count} blocks`);
      console.log(`    2-choice: ${data.sizes[2] || 0} blocks (${(data.sizes[2] || 0) * 2 * config.REPS_PER_WORD} trials)`);
      console.log(`    4-choice: ${data.sizes[4] || 0} blocks (${(data.sizes[4] || 0) * 4 * config.REPS_PER_WORD} trials)`);
    }
  }

  console.log('\n═══════════════════════════════════════\n');
}

/**
 * Runs verification on multiple random participant IDs
 */
function runVerificationTests(numTests = 5, mode = 'experiment') {
  console.log(`\n╔═══════════════════════════════════════╗`);
  console.log(`║  Running ${numTests} verification tests       ║`);
  console.log(`╚═══════════════════════════════════════╝\n`);

  const allPassed = [];

  for (let i = 0; i < numTests; i++) {
    const participantId = Math.floor(Math.random() * 100) + 1;
    const results = verifySession(participantId, mode);
    printVerificationResults(results);
    allPassed.push(results.passedAll);
  }

  const overallPass = allPassed.every(p => p);

  console.log(`\n╔═══════════════════════════════════════╗`);
  console.log(`║  OVERALL: ${overallPass ? '✓ ALL TESTS PASSED' : '✗ SOME TESTS FAILED'}    ║`);
  console.log(`╚═══════════════════════════════════════╝\n`);

  return overallPass;
}

// Export for both browser and Node
if (typeof module !== "undefined") {
  module.exports = { verifyBlock, verifySession, printVerificationResults, runVerificationTests };
}
