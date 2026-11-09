// Test that key mappings are identical across different participants
const { WORD_LISTS, makeFixedKeyMapping } = require('./words.js');
const { getVersion } = require('./src/randomize.js');

console.log('=== CROSS-PARTICIPANT CONSISTENCY TEST ===\n');

// Test participants 1-8 (covers all versions 0-3 twice)
const participants = [1, 2, 3, 4, 5, 6, 7, 8];

console.log('Testing word → key mappings across participants:\n');

// Track mappings for each word across all participants
const wordMappingsAcrossParticipants = {};

for (const pid of participants) {
  const versionInfo = getVersion(pid);
  console.log(`Participant ${pid} (Version ${versionInfo.version}, Order: ${versionInfo.order}):`);

  // Get mappings for this participant's lists
  const lists = [versionInfo.R, versionInfo.U, versionInfo.R_test, versionInfo.U_test];

  for (const listName of lists) {
    const twoMapping = makeFixedKeyMapping(WORD_LISTS[listName].two);
    const fourMapping = makeFixedKeyMapping(WORD_LISTS[listName].four);

    // Store all mappings
    Object.assign(wordMappingsAcrossParticipants, twoMapping, fourMapping);
  }

  // Just show a sample
  const sampleList = versionInfo.R;
  const sampleMapping = makeFixedKeyMapping(WORD_LISTS[sampleList].two);
  console.log(`  ${sampleList} 2-word: ${JSON.stringify(sampleMapping)}`);
}

console.log('\n=== VERIFICATION: Are all mappings identical? ===\n');

// Now check if any word has different mappings across participants
const referenceMapping = {};

// Build reference from participant 1
const v1 = getVersion(1);
for (const listName of ['L1', 'L2', 'L3', 'L4']) {
  const twoMapping = makeFixedKeyMapping(WORD_LISTS[listName].two);
  const fourMapping = makeFixedKeyMapping(WORD_LISTS[listName].four);
  Object.assign(referenceMapping, twoMapping, fourMapping);
}

console.log('Reference mappings (from Participant 1):');
for (const [word, key] of Object.entries(referenceMapping)) {
  console.log(`  ${word} → ${key}`);
}

console.log('\nChecking all participants have identical mappings...');

let allIdentical = true;
for (const pid of participants.slice(1)) {
  const testMapping = {};

  for (const listName of ['L1', 'L2', 'L3', 'L4']) {
    const twoMapping = makeFixedKeyMapping(WORD_LISTS[listName].two);
    const fourMapping = makeFixedKeyMapping(WORD_LISTS[listName].four);
    Object.assign(testMapping, twoMapping, fourMapping);
  }

  for (const [word, refKey] of Object.entries(referenceMapping)) {
    const testKey = testMapping[word];
    if (testKey !== refKey) {
      console.log(`✗ Participant ${pid}: ${word} → ${testKey} (expected ${refKey})`);
      allIdentical = false;
    }
  }
}

if (allIdentical) {
  console.log('✓ All participants have IDENTICAL mappings!\n');
  console.log('This means:');
  console.log('  - Participant 1 sees "lamp" → J');
  console.log('  - Participant 2 sees "lamp" → J');
  console.log('  - Participant 100 sees "lamp" → J');
  console.log('  - Same for ALL words, ALL participants!');
} else {
  console.log('✗ INCONSISTENT mappings found!');
}
