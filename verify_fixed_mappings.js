// Verify that key mappings are always the same (not random)
const { WORD_LISTS, FIXED_KEY_MAPPINGS, makeFixedKeyMapping } = require('./words.js');

console.log('=== FIXED KEY MAPPINGS VERIFICATION ===\n');

// User-specified mappings
const userSpecified = {
  "leaf": "d",
  "snow": "f",
  "wave": "j",
  "fire": "k",
  "book": "f",
  "lamp": "j",
  "rock": "f",
  "fish": "j"
};

console.log('Checking user-specified mappings:');
let allCorrect = true;
for (const [word, expectedKey] of Object.entries(userSpecified)) {
  const actualKey = FIXED_KEY_MAPPINGS[word];
  const match = actualKey === expectedKey ? '✓' : '✗';
  console.log(`  ${match} ${word} → ${actualKey} (expected: ${expectedKey})`);
  if (actualKey !== expectedKey) {
    allCorrect = false;
  }
}
console.log();

if (allCorrect) {
  console.log('✓ All user-specified mappings are correct!\n');
} else {
  console.log('✗ Some user-specified mappings are WRONG!\n');
}

// Show all mappings organized by list
console.log('=== ALL FIXED MAPPINGS BY LIST ===\n');

for (const listName of ['L1', 'L2', 'L3', 'L4']) {
  console.log(`${listName}:`);

  const twoWords = WORD_LISTS[listName].two;
  const fourWords = WORD_LISTS[listName].four;

  console.log('  2-word set:');
  for (const word of twoWords) {
    console.log(`    ${word} → ${FIXED_KEY_MAPPINGS[word]}`);
  }

  console.log('  4-word set:');
  for (const word of fourWords) {
    console.log(`    ${word} → ${FIXED_KEY_MAPPINGS[word]}`);
  }

  console.log();
}

// Test that makeFixedKeyMapping works correctly
console.log('=== TESTING makeFixedKeyMapping() ===\n');

for (const listName of ['L1', 'L2', 'L3', 'L4']) {
  const twoMapping = makeFixedKeyMapping(WORD_LISTS[listName].two);
  const fourMapping = makeFixedKeyMapping(WORD_LISTS[listName].four);

  console.log(`${listName} 2-word:`, twoMapping);
  console.log(`${listName} 4-word:`, fourMapping);
}
console.log();

// Verify consistency - run the function multiple times
console.log('=== CONSISTENCY TEST (run 5 times) ===\n');
let consistent = true;

const firstRun = makeFixedKeyMapping(WORD_LISTS.L2.four);
console.log('Run 1:', firstRun);

for (let i = 2; i <= 5; i++) {
  const run = makeFixedKeyMapping(WORD_LISTS.L2.four);
  console.log(`Run ${i}:`, run);

  // Check if identical to first run
  for (const word of WORD_LISTS.L2.four) {
    if (run[word] !== firstRun[word]) {
      console.log(`✗ INCONSISTENT: ${word} changed from ${firstRun[word]} to ${run[word]}`);
      consistent = false;
    }
  }
}
console.log();

if (consistent) {
  console.log('✓ Mappings are CONSISTENT across multiple runs!');
} else {
  console.log('✗ Mappings are INCONSISTENT!');
}

// Verify no first-letter matches (from original makeKeyMapping constraint)
console.log('\n=== CHECKING FIRST-LETTER CONSTRAINT ===\n');
let violations = 0;

for (const [word, key] of Object.entries(FIXED_KEY_MAPPINGS)) {
  const firstLetter = word[0].toLowerCase();
  if (firstLetter === key.toLowerCase()) {
    console.log(`⚠ "${word}" → ${key} (first letter matches!)`);
    violations++;
  }
}

if (violations === 0) {
  console.log('✓ No first-letter violations');
} else {
  console.log(`\n⚠ Found ${violations} first-letter violations`);
}
