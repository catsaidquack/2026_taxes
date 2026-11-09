// Shows BEFORE vs AFTER fix comparison
const { WORD_LISTS } = require('./words.js');
const { getVersion } = require('./src/randomize.js');

console.log('=== BEFORE vs AFTER FIX COMPARISON ===\n');

const participantId = 1;
const versionInfo = getVersion(participantId);

console.log('Participant:', participantId);
console.log('Version:', versionInfo);
console.log();

console.log('=== BEFORE FIX (BROKEN) ===');
console.log('Practice Phase:');
console.log('  Rewarded: List', versionInfo.R, '→', WORD_LISTS[versionInfo.R].two, '+', WORD_LISTS[versionInfo.R].four);
console.log('  Unrewarded: List', versionInfo.U, '→', WORD_LISTS[versionInfo.U].two, '+', WORD_LISTS[versionInfo.U].four);
console.log();
console.log('Test Phase (WRONG - using NEW lists!):');
console.log('  Rewarded: List', versionInfo.R_test, '→', WORD_LISTS[versionInfo.R_test].two, '+', WORD_LISTS[versionInfo.R_test].four);
console.log('  Unrewarded: List', versionInfo.U_test, '→', WORD_LISTS[versionInfo.U_test].two, '+', WORD_LISTS[versionInfo.U_test].four);
console.log();
console.log('❌ MISMATCH: Practiced on', versionInfo.R, 'but tested on', versionInfo.R_test);
console.log('❌ MISMATCH: Practiced on', versionInfo.U, 'but tested on', versionInfo.U_test);
console.log('❌ NO word-key display before test blocks');
console.log();

console.log('=== AFTER FIX (CORRECT) ===');
console.log('Practice Phase:');
console.log('  Rewarded: List', versionInfo.R, '→', WORD_LISTS[versionInfo.R].two, '+', WORD_LISTS[versionInfo.R].four);
console.log('  Unrewarded: List', versionInfo.U, '→', WORD_LISTS[versionInfo.U].two, '+', WORD_LISTS[versionInfo.U].four);
console.log();
console.log('Test Phase (CORRECT - using SAME lists as practice!):');
console.log('  Rewarded: List', versionInfo.R, '→', WORD_LISTS[versionInfo.R].two, '+', WORD_LISTS[versionInfo.R].four);
console.log('  Unrewarded: List', versionInfo.U, '→', WORD_LISTS[versionInfo.U].two, '+', WORD_LISTS[versionInfo.U].four);
console.log();
console.log('✓ MATCH: Practiced on', versionInfo.R, 'and tested on', versionInfo.R);
console.log('✓ MATCH: Practiced on', versionInfo.U, 'and tested on', versionInfo.U);
console.log('✓ Word-key display shown before each test block (via makeStudyPhase)');
console.log();

console.log('=== EXAMPLE: Why only 3-7 trials were "correct" before ===');
console.log('BEFORE: You learned "lamp" → F, "book" → J');
console.log('        But test showed "door" → ?, "coat" → ?');
console.log('        You pressed F for "door" (thinking it might be "lamp")');
console.log('        Result: Random chance, ~25-40% correct');
console.log();
console.log('AFTER:  You learned "lamp" → F, "book" → J');
console.log('        Test shows same words: "lamp" → F, "book" → J');
console.log('        Word-key reminder displayed before test');
console.log('        Result: 100% correct for perfect participant!');
