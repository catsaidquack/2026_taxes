// Reward and speed-bar computation functions
// All functions are pure (no side effects) and work in both browser and Node

/**
 * Computes the median RT from trials.
 * Only includes trials where correct=1 and rt_valid=1.
 *
 * @param {Array<Object>} trials - Array of trial data objects with {correct, rt_valid, rt}
 * @returns {number|null} Median RT in ms, or null if no qualifying trials
 */
function blockMedian(trials) {
  const validTrials = trials.filter(t => t.correct === 1 && t.rt_valid === 1);

  if (validTrials.length === 0) {
    return null;
  }

  const rts = validTrials.map(t => t.rt).sort((a, b) => a - b);
  const mid = Math.floor(rts.length / 2);

  if (rts.length % 2 === 0) {
    // Even number: average of two middle values
    return (rts[mid - 1] + rts[mid]) / 2;
  } else {
    // Odd number: middle value
    return rts[mid];
  }
}

/**
 * Computes the block average RT from trials in a block.
 * Only includes trials where correct=1 and rt_valid=1.
 *
 * @param {Array<Object>} trials - Array of trial data objects with {correct, rt_valid, rt}
 * @returns {number|null} Mean RT in ms, or null if no qualifying trials
 */
function blockAverage(trials) {
  const validTrials = trials.filter(t => t.correct === 1 && t.rt_valid === 1);

  if (validTrials.length === 0) {
    return null;
  }

  const sum = validTrials.reduce((acc, t) => acc + t.rt, 0);
  return sum / validTrials.length;
}

/**
 * Computes the speed bar (goal RT) for a training block using MEDIAN.
 * Bar = block median of the previous block with same condition and set size.
 * First training block uses its baseline block.
 *
 * @param {Array<Object>} previousTrials - Trials from the previous block
 * @param {number} minTrials - Minimum valid correct trials needed to update bar
 * @param {number} fallbackBar - Previous bar value, or RESPONSE_TIMEOUT_MS if none
 * @returns {number} Speed bar in ms
 */
function computeBar(previousTrials, minTrials, fallbackBar) {
  const validTrials = previousTrials.filter(t => t.correct === 1 && t.rt_valid === 1);

  if (validTrials.length < minTrials) {
    return fallbackBar;
  }

  return blockMedian(previousTrials);
}

/**
 * Determines if a trial is "fast" (earns a point in rewarded blocks).
 * Fast = correct AND rt_valid AND rt < bar.
 *
 * @param {Object} trial - Trial data with {correct, rt_valid, rt}
 * @param {number} bar - Speed bar in ms
 * @returns {number} 1 if fast, 0 otherwise
 */
function isFast(trial, bar) {
  if (trial.correct === 1 && trial.rt_valid === 1 && trial.rt < bar) {
    return 1;
  }
  return 0;
}

/**
 * Determines if a block earns the bonus (block average beat the goal).
 * Bonus awarded if block average < bar (using only valid correct trials).
 *
 * @param {Array<Object>} blockTrials - All trials from the block
 * @param {number} bar - Speed bar in ms
 * @param {number} bonusPoints - Points to award (usually BLOCK_BONUS_POINTS)
 * @returns {number} Bonus points (bonusPoints if earned, 0 otherwise)
 */
function blockBonus(blockTrials, bar, bonusPoints) {
  const avg = blockAverage(blockTrials);

  if (avg === null) {
    return 0;
  }

  if (avg < bar) {
    return bonusPoints;
  }

  return 0;
}

/**
 * Computes Hick-Hyman slope in ms/bit from mean RTs.
 * Formula: (RT_4 - RT_2) / (log2(4) - log2(2)) = (RT_4 - RT_2) / 1
 *
 * @param {number} rt2 - Mean RT for 2-choice in ms
 * @param {number} rt4 - Mean RT for 4-choice in ms
 * @returns {number} Slope in ms per bit
 */
function hickSlope(rt2, rt4) {
  return (rt4 - rt2) / 1;
}

// Export for both browser (as globals) and Node (as module)
if (typeof module !== "undefined") {
  module.exports = { blockMedian, blockAverage, computeBar, isFast, blockBonus, hickSlope };
}
