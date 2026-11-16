// Run verification tests
// Usage: node run_verification.js

// Load dependencies
const { CONFIG } = require('./config.js');
const { WORD_LISTS } = require('./words.js');
const { shuffleNoRepeats, getVersion } = require('./src/randomize.js');
const { verifySession, printVerificationResults, runVerificationTests } = require('./src/verify.js');

// Make config and word lists global for verify.js
global.config = CONFIG;
global.WORD_LISTS = WORD_LISTS;
global.shuffleNoRepeats = shuffleNoRepeats;
global.getVersion = getVersion;

console.log('╔═══════════════════════════════════════════════════════════╗');
console.log('║          EXPERIMENT VERIFICATION TOOL                     ║');
console.log('╔═══════════════════════════════════════════════════════════╗');
console.log('');
console.log('Configuration:');
console.log(`  REPS_PER_WORD: ${CONFIG.REPS_PER_WORD}`);
console.log(`  BASELINE_BLOCKS: ${CONFIG.BASELINE_BLOCKS}`);
console.log(`  TRAINING_BLOCKS: ${CONFIG.TRAINING_BLOCKS}`);
console.log(`  Block sizes: 2-choice = ${2 * CONFIG.REPS_PER_WORD} trials, 4-choice = ${4 * CONFIG.REPS_PER_WORD} trials`);
console.log('');

// Run tests on several random seeds
const numTests = 5;
runVerificationTests(numTests, 'experiment');

// Calculate session duration
console.log('╔═══════════════════════════════════════════════════════════╗');
console.log('║          SESSION DURATION ESTIMATE                        ║');
console.log('╚═══════════════════════════════════════════════════════════╝');
console.log('');

// Count trials per full experiment session
const trialsPerCondition = (CONFIG.BASELINE_BLOCKS + CONFIG.TRAINING_BLOCKS) * (
  2 * CONFIG.REPS_PER_WORD +  // 2-choice blocks
  4 * CONFIG.REPS_PER_WORD    // 4-choice blocks
);

const testTrials = 2 * (2 * CONFIG.REPS_PER_WORD + 4 * CONFIG.REPS_PER_WORD); // 2 conditions × (2-choice + 4-choice)

const totalTrials = 2 * trialsPerCondition + testTrials; // 2 conditions learning + test

console.log(`Trials breakdown per full session:`);
console.log(`  Learning (per condition): ${trialsPerCondition} trials`);
console.log(`    - Baseline blocks: ${CONFIG.BASELINE_BLOCKS} × (${2 * CONFIG.REPS_PER_WORD} + ${4 * CONFIG.REPS_PER_WORD}) = ${CONFIG.BASELINE_BLOCKS * (2 * CONFIG.REPS_PER_WORD + 4 * CONFIG.REPS_PER_WORD)} trials`);
console.log(`    - Training blocks: ${CONFIG.TRAINING_BLOCKS} × (${2 * CONFIG.REPS_PER_WORD} + ${4 * CONFIG.REPS_PER_WORD}) = ${CONFIG.TRAINING_BLOCKS * (2 * CONFIG.REPS_PER_WORD + 4 * CONFIG.REPS_PER_WORD)} trials`);
console.log(`  Test phase: ${testTrials} trials`);
console.log(`  Total trials: ${totalTrials}`);
console.log('');

// Timing estimates
// Each trial = fixation (400ms avg) + response (assume 1000ms) + feedback (600-1200ms avg ~900ms) = ~2300ms
const msPerTrial = 2300;
const totalTimeMs = totalTrials * msPerTrial;
const totalTimeMin = totalTimeMs / 1000 / 60;

// Add overhead for instructions, breaks, study phases
const instructionsMin = 3;  // Initial instructions
const studyTimePerList = 2; // Study phases per list (4 lists total in full experiment)
const breakTimeMin = 2;     // Stretch break between conditions
const totalOverheadMin = instructionsMin + (studyTimePerList * 4) + breakTimeMin;

const totalSessionMin = totalTimeMin + totalOverheadMin;

console.log(`Timing estimates:`);
console.log(`  Time per trial: ~${msPerTrial}ms (fixation + response + feedback)`);
console.log(`  Core trials: ${totalTimeMin.toFixed(1)} minutes`);
console.log(`  Overhead (instructions, study, breaks): ~${totalOverheadMin} minutes`);
console.log(`  Total session time: ~${totalSessionMin.toFixed(1)} minutes (${(totalSessionMin / 60).toFixed(1)} hours)`);
console.log('');
console.log('╚═══════════════════════════════════════════════════════════╝');
console.log('');
