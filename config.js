// Configuration settings for the reaction-time experiment
// All timing values are in milliseconds unless otherwise noted

const CONFIG = {
  // Keys used for 2-choice blocks (left and right index fingers)
  KEYS_2: ["f", "j"],

  // Keys used for 4-choice blocks (middle and index fingers)
  KEYS_4: ["d", "f", "j", "k"],

  // Number of repetitions per word in each block
  // Block length = set_size × REPS_PER_WORD (2-choice: 12 trials, 4-choice: 24 trials)
  REPS_PER_WORD: 6,

  // Number of baseline blocks per set size per condition
  BASELINE_BLOCKS: 1,

  // Number of training blocks per set size per condition
  TRAINING_BLOCKS: 3,

  // Trial timeout: trial ends if no key pressed by this time
  RESPONSE_TIMEOUT_MS: 4000,

  // Minimum duration for random fixation cross
  FIXATION_MIN_MS: 300,

  // Maximum duration for random fixation cross
  FIXATION_MAX_MS: 500,

  // Duration of feedback for correct trials
  FEEDBACK_CORRECT_MS: 600,

  // Duration of feedback for incorrect and too-slow trials
  FEEDBACK_ERROR_MS: 1200,

  // Minimum RT to be considered valid (faster = anticipation)
  RT_MIN_VALID_MS: 200,

  // Minimum number of valid correct trials needed to compute speed bar from baseline
  MIN_TRIALS_FOR_BAR: 4,

  // Fallback speed goal if baseline has insufficient correct trials (ms)
  FALLBACK_GOAL_MS: 2000,

  // Minimum time participant must view study review screen (keyboard diagram)
  STUDY_REVIEW_MIN_MS: 10000,

  // Break duration in seconds
  BREAK_SECONDS: 120,

  // Stretch break between conditions in seconds
  STRETCH_BREAK_SECONDS: 30,

  // Points earned per fast correct response (rewarded blocks only)
  POINTS_PER_FAST_CORRECT: 1,

  // Bonus points for beating block average goal (rewarded blocks only)
  BLOCK_BONUS_POINTS: 3,

  // Whether to show Correct/Incorrect feedback during test phase
  TEST_FEEDBACK: true,

  // Whether to show rewards (stars/points) during test phase for rewarded condition
  // If true: rewarded test blocks show stars and points like training blocks
  // If false: rewarded test blocks show no stars or points (same as unrewarded)
  TEST_REWARDS: false,

  // Number of key-finding practice trials at session start (each of 4 keys twice)
  KEY_PRACTICE_TRIALS: 8
};

// Debug mode: activate with index.html?debug=1
// Reduces trials/blocks/timing for faster testing
if (typeof module !== "undefined") {
  module.exports = { CONFIG };
}
