// Simulation to verify test phase uses correct words and keys
const { WORD_LISTS } = require('./words.js');
const { getVersion, makeKeyMapping } = require('./src/randomize.js');
const { CONFIG } = require('./config.js');

const config = CONFIG;

console.log('=== TEST PHASE SIMULATION ===\n');

// Simulate participant 1
const participantId = 1;
const versionInfo = getVersion(participantId);

console.log('Participant:', participantId);
console.log('Version:', versionInfo.version);
console.log('Rewarded list (R):', versionInfo.R);
console.log('Unrewarded list (U):', versionInfo.U);
console.log('Order:', versionInfo.order);
console.log();

// Create key mappings (same as experiment does at line 26-33)
const keyMappings = {};
for (const listName of ['L1', 'L2', 'L3', 'L4']) {
  keyMappings[listName] = {
    two: makeKeyMapping(WORD_LISTS[listName].two, config.KEYS_2),
    four: makeKeyMapping(WORD_LISTS[listName].four, config.KEYS_4)
  };
}

console.log('=== KEY MAPPINGS ===');
console.log('L1 (2-word):', keyMappings.L1.two);
console.log('L1 (4-word):', keyMappings.L1.four);
console.log('L2 (2-word):', keyMappings.L2.two);
console.log('L2 (4-word):', keyMappings.L2.four);
console.log();

// Simulate test phase (FIXED version)
console.log('=== TEST PHASE (AFTER FIX) ===');
const firstCondition = versionInfo.order === "rewarded_first" ? "rewarded" : "unrewarded";
const firstTestList = versionInfo.order === "rewarded_first" ? versionInfo.R : versionInfo.U;
const secondCondition = versionInfo.order === "rewarded_first" ? "unrewarded" : "rewarded";
const secondTestList = versionInfo.order === "rewarded_first" ? versionInfo.U : versionInfo.R;

const testOrder = [
  { list: firstTestList, condition: firstCondition },
  { list: secondTestList, condition: secondCondition }
];

for (const { list, condition } of testOrder) {
  console.log(`\n--- ${condition} condition ---`);
  console.log('List:', list);
  console.log('2-word set:', WORD_LISTS[list].two);
  console.log('2-word mapping:', keyMappings[list].two);
  console.log('4-word set:', WORD_LISTS[list].four);
  console.log('4-word mapping:', keyMappings[list].four);
}

// Simulate a perfect participant responding correctly
console.log('\n=== SIMULATED TEST TRIALS (2-word block, rewarded) ===');
const testList = versionInfo.R;
const testWords = WORD_LISTS[testList].two;
const testMapping = keyMappings[testList].two;
const testKeys = config.KEYS_2;

console.log('Words in test:', testWords);
console.log('Key mapping:', testMapping);
console.log('Allowed keys:', testKeys);
console.log();

// Simulate 8 trials (16 total, showing first 8)
const trialsPerWord = 8 / testWords.length;
const trialWords = [];
for (const word of testWords) {
  for (let i = 0; i < trialsPerWord; i++) {
    trialWords.push(word);
  }
}

// Shuffle (simplified - just use as is)
const simTrials = [];
for (let i = 0; i < Math.min(8, trialWords.length); i++) {
  const word = trialWords[i];
  const correctKey = testMapping[word];
  const keyPressed = correctKey; // Perfect participant
  const rt = 300 + Math.random() * 200; // 300-500ms
  const correct = keyPressed === correctKey ? 1 : 0;
  const rtValid = rt >= 200 ? 1 : 0;
  const timedOut = 0;

  simTrials.push({
    trial: i + 1,
    word,
    correct_key: correctKey,
    key_pressed: keyPressed,
    rt: Math.round(rt),
    correct,
    rt_valid: rtValid,
    timed_out: timedOut
  });
}

console.log('Trial | Word | Correct Key | Key Pressed | RT(ms) | Correct | RT Valid | Timed Out');
console.log('-'.repeat(85));
for (const t of simTrials) {
  console.log(
    `${String(t.trial).padStart(5)} | ` +
    `${t.word.padEnd(4)} | ` +
    `${t.correct_key.padEnd(11)} | ` +
    `${t.key_pressed.padEnd(11)} | ` +
    `${String(t.rt).padStart(6)} | ` +
    `${String(t.correct).padStart(7)} | ` +
    `${String(t.rt_valid).padStart(8)} | ` +
    `${String(t.timed_out).padStart(9)}`
  );
}

const correctCount = simTrials.filter(t => t.correct === 1).length;
const validCount = simTrials.filter(t => t.correct === 1 && t.rt_valid === 1).length;
console.log();
console.log(`Correct: ${correctCount}/${simTrials.length} (should be 8/8 for perfect participant)`);
console.log(`Valid & Correct: ${validCount}/${simTrials.length}`);
console.log();

// Verify consistency
console.log('=== VERIFICATION ===');
let allMatch = true;
for (const condition of ['rewarded', 'unrewarded']) {
  const list = condition === 'rewarded' ? versionInfo.R : versionInfo.U;
  console.log(`\n${condition} condition uses list: ${list}`);

  for (const setSize of [2, 4]) {
    const words = setSize === 2 ? WORD_LISTS[list].two : WORD_LISTS[list].four;
    const mapping = setSize === 2 ? keyMappings[list].two : keyMappings[list].four;

    console.log(`  ${setSize}-word set: ${words.join(', ')}`);
    for (const word of words) {
      const key = mapping[word];
      console.log(`    ${word} → ${key}`);
      if (!key) {
        console.log(`    ERROR: No key mapping for ${word}!`);
        allMatch = false;
      }
    }
  }
}

console.log();
if (allMatch) {
  console.log('✓ All words have consistent key mappings!');
} else {
  console.log('✗ ERROR: Some words missing key mappings!');
}
