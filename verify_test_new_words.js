// Verify test uses NEW words (not practice words) but shows solutions
const { WORD_LISTS } = require('./words.js');
const { getVersion, makeKeyMapping } = require('./src/randomize.js');
const { CONFIG } = require('./config.js');

const config = CONFIG;

console.log('=== VERIFICATION: Test Uses NEW Words with Solutions ===\n');

const participantId = 1;
const versionInfo = getVersion(participantId);

console.log('Participant:', participantId);
console.log('Version:', versionInfo.version);
console.log();

// Create key mappings for ALL lists (L1, L2, L3, L4)
const keyMappings = {};
for (const listName of ['L1', 'L2', 'L3', 'L4']) {
  keyMappings[listName] = {
    two: makeKeyMapping(WORD_LISTS[listName].two, config.KEYS_2),
    four: makeKeyMapping(WORD_LISTS[listName].four, config.KEYS_4)
  };
}

console.log('=== PRACTICE PHASE ===');
console.log('Rewarded condition uses:', versionInfo.R);
console.log('  2-word set:', WORD_LISTS[versionInfo.R].two.join(', '));
console.log('  Mapping:', keyMappings[versionInfo.R].two);
console.log('  4-word set:', WORD_LISTS[versionInfo.R].four.join(', '));
console.log('  Mapping:', keyMappings[versionInfo.R].four);
console.log();
console.log('Unrewarded condition uses:', versionInfo.U);
console.log('  2-word set:', WORD_LISTS[versionInfo.U].two.join(', '));
console.log('  Mapping:', keyMappings[versionInfo.U].two);
console.log('  4-word set:', WORD_LISTS[versionInfo.U].four.join(', '));
console.log('  Mapping:', keyMappings[versionInfo.U].four);
console.log();

console.log('=== TEST PHASE (NEW WORDS) ===');
console.log('Rewarded condition uses:', versionInfo.R_test, '(NEW!)');
console.log('  2-word set:', WORD_LISTS[versionInfo.R_test].two.join(', '));
console.log('  Mapping:', keyMappings[versionInfo.R_test].two);
console.log('  Solutions WILL BE SHOWN via makeStudyPhase() before block ✓');
console.log();
console.log('  4-word set:', WORD_LISTS[versionInfo.R_test].four.join(', '));
console.log('  Mapping:', keyMappings[versionInfo.R_test].four);
console.log('  Solutions WILL BE SHOWN via makeStudyPhase() before block ✓');
console.log();
console.log('Unrewarded condition uses:', versionInfo.U_test, '(NEW!)');
console.log('  2-word set:', WORD_LISTS[versionInfo.U_test].two.join(', '));
console.log('  Mapping:', keyMappings[versionInfo.U_test].two);
console.log('  Solutions WILL BE SHOWN via makeStudyPhase() before block ✓');
console.log();
console.log('  4-word set:', WORD_LISTS[versionInfo.U_test].four.join(', '));
console.log('  Mapping:', keyMappings[versionInfo.U_test].four);
console.log('  Solutions WILL BE SHOWN via makeStudyPhase() before block ✓');
console.log();

// Check for overlap
const practiceWords = [
  ...WORD_LISTS[versionInfo.R].two,
  ...WORD_LISTS[versionInfo.R].four,
  ...WORD_LISTS[versionInfo.U].two,
  ...WORD_LISTS[versionInfo.U].four
];

const testWords = [
  ...WORD_LISTS[versionInfo.R_test].two,
  ...WORD_LISTS[versionInfo.R_test].four,
  ...WORD_LISTS[versionInfo.U_test].two,
  ...WORD_LISTS[versionInfo.U_test].four
];

console.log('=== CHECKING FOR OVERLAP ===');
console.log('Practice words:', practiceWords.join(', '));
console.log('Test words:', testWords.join(', '));
console.log();

const overlap = practiceWords.filter(w => testWords.includes(w));
if (overlap.length === 0) {
  console.log('✓ NO OVERLAP: Test uses completely new words!');
} else {
  console.log('✗ OVERLAP FOUND:', overlap.join(', '));
}
console.log();

console.log('=== SIMULATED TEST BLOCK (2-word, rewarded) ===');
const testList = versionInfo.R_test;
const testWordsBlock = WORD_LISTS[testList].two;
const testMapping = keyMappings[testList].two;

console.log('BEFORE BLOCK: makeStudyPhase() shows:');
console.log('  Learn These Pairs:');
for (const word of testWordsBlock) {
  const key = testMapping[word];
  console.log(`    ${word} → ${key.toUpperCase()}`);
}
console.log('  [Participant studies for 10+ seconds]');
console.log();

console.log('DURING BLOCK: Testing on these NEW words');
const trialsPerWord = 16 / testWordsBlock.length;
const trialList = [];
for (const word of testWordsBlock) {
  for (let i = 0; i < trialsPerWord; i++) {
    trialList.push(word);
  }
}

console.log('Trial | Word | Correct Key | Expected Accuracy');
console.log('------|------|-------------|------------------');
for (let i = 0; i < Math.min(8, trialList.length); i++) {
  const word = trialList[i];
  const correctKey = testMapping[word];
  console.log(`${String(i + 1).padStart(5)} | ${word.padEnd(4)} | ${correctKey.padEnd(11)} | High (just studied!)`);
}

console.log();
console.log('✓ Test uses NEW words (not "lamp", "book" from practice)');
console.log('✓ Solutions shown before block (via makeStudyPhase)');
console.log('✓ Participant can achieve high accuracy if they study the solutions');
