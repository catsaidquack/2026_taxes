// Test all 4 versions to ensure baseline blocks exist for both conditions
const { WORD_LISTS, makeFixedKeyMapping } = require('./words.js');
const { getVersion } = require('./src/randomize.js');
const { createSessionData, scoreTrial } = require('./src/data.js');
const { CONFIG } = require('./config.js');

// Make config global for data.js
global.config = CONFIG;

// Mock jsPsych for scoring
const mockJsPsych = {
  pluginAPI: {
    compareKeys: (a, b) => a === b
  }
};

console.log('=== TESTING ALL 4 VERSIONS ===\n');

for (let version = 0; version < 4; version++) {
  const participantId = version + 1; // 1, 2, 3, 4
  const versionInfo = getVersion(participantId);

  console.log(`\n${'='.repeat(60)}`);
  console.log(`VERSION ${version}: Participant ${participantId}`);
  console.log(`${'='.repeat(60)}`);
  console.log('Order:', versionInfo.order);
  console.log('Rewarded list:', versionInfo.R);
  console.log('Unrewarded list:', versionInfo.U);
  console.log();

  // Simulate full experiment mode (no override)
  const sessionData = createSessionData(participantId, versionInfo, 'experiment', null);

  // Helper to simulate a baseline block
  function simulateBaseline(list, condition, setSize) {
    const words = setSize === 2 ? WORD_LISTS[list].two : WORD_LISTS[list].four;
    const keys = setSize === 2 ? config.KEYS_2 : config.KEYS_4;
    const keyMapping = makeFixedKeyMapping(words);

    const trialsPerWord = CONFIG.TRIALS_PER_BLOCK / words.length;
    const trialWords = [];
    for (const word of words) {
      for (let i = 0; i < trialsPerWord; i++) {
        trialWords.push(word);
      }
    }

    for (let i = 0; i < trialWords.length; i++) {
      const word = trialWords[i];
      const correctKey = keyMapping[word];

      // Simulate trial data
      const trialData = {
        response: correctKey,
        rt: 300 + Math.random() * 200
      };

      const blockContext = {
        phase: "learning",
        condition: condition,
        conditionPosition: condition === "rewarded" ? 1 : 2,
        blockType: "baseline",
        blockNumber: 1,
        setSize: setSize,
        trialInBlock: i + 1,
        word: word,
        correctKey: correctKey,
        bar: null,
        previousWord: i > 0 ? trialWords[i - 1] : null,
        blockBonus: 0
      };

      scoreTrial(trialData, sessionData, blockContext, mockJsPsych);
    }
  }

  // Simulate baseline blocks based on order
  if (versionInfo.order === "rewarded_first") {
    // First condition: rewarded
    simulateBaseline(versionInfo.R, "rewarded", 2);
    simulateBaseline(versionInfo.R, "rewarded", 4);

    // Second condition: unrewarded
    simulateBaseline(versionInfo.U, "unrewarded", 2);
    simulateBaseline(versionInfo.U, "unrewarded", 4);
  } else {
    // First condition: unrewarded
    simulateBaseline(versionInfo.U, "unrewarded", 2);
    simulateBaseline(versionInfo.U, "unrewarded", 4);

    // Second condition: rewarded
    simulateBaseline(versionInfo.R, "rewarded", 2);
    simulateBaseline(versionInfo.R, "rewarded", 4);
  }

  // Count trials by condition x block_type x set_size
  const counts = {};
  for (const trial of sessionData.trials) {
    const key = `${trial.condition},${trial.block_type},${trial.set_size}`;
    counts[key] = (counts[key] || 0) + 1;
  }

  console.log('Trial counts:');
  const expectedCounts = {
    'rewarded,baseline,2': 16,
    'rewarded,baseline,4': 16,
    'unrewarded,baseline,2': 16,
    'unrewarded,baseline,4': 16
  };

  let allCorrect = true;
  for (const [key, expected] of Object.entries(expectedCounts)) {
    const actual = counts[key] || 0;
    const status = actual === expected ? '✓' : '✗';
    console.log(`  ${status} ${key}: ${actual} (expected ${expected})`);
    if (actual !== expected) {
      allCorrect = false;
    }
  }

  if (allCorrect) {
    console.log('\n✓ VERSION ' + version + ' PASSED: All baseline blocks present!');
  } else {
    console.log('\n✗ VERSION ' + version + ' FAILED: Missing baseline blocks!');
  }
}

console.log('\n' + '='.repeat(60));
console.log('TEST COMPLETE');
console.log('='.repeat(60));
