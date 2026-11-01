// Data recording and column definitions
// Manages session data and prepares it for CSV export

/**
 * Session state object that persists across the experiment
 */
function createSessionData(participantId, versionInfo) {
  return {
    participantId: participantId,
    version: versionInfo.version,
    listRewarded: versionInfo.R,
    listUnrewarded: versionInfo.U,
    conditionOrder: versionInfo.order,
    sessionStart: new Date().toISOString(),
    totalPoints: 0,
    trials: [], // All word-response trials for main CSV

    // Speed bars (separate for each condition × set_size)
    bars: {
      rewarded_2: null,
      rewarded_4: null,
      unrewarded_2: null,
      unrewarded_4: null
    }
  };
}

/**
 * Scores a trial and returns data object with all required columns
 */
function scoreTrial(trialData, sessionData, blockContext, jsPsychInstance) {
  const {
    phase,           // "learning", "test"
    condition,       // "rewarded", "unrewarded", "none"
    conditionPosition, // 1 or 2
    blockType,       // "baseline", "training", "test"
    blockNumber,     // 1, 2, 3, ... (per condition and set size)
    setSize,         // 2 or 4
    trialInBlock,    // 1, 2, 3, ...
    word,
    correctKey,
    bar,             // speed bar for this block (null for non-training)
    previousWord     // for is_repeat check
  } = blockContext;

  // Extract response data from jsPsych trial
  const keyPressed = trialData.response || "";
  const rt = trialData.rt !== null ? trialData.rt : "";
  const timedOut = trialData.response === null ? 1 : 0;

  // Score correctness
  const correct = (keyPressed && jsPsychInstance.pluginAPI.compareKeys(keyPressed, correctKey)) ? 1 : 0;

  // Check RT validity (must have response and rt >= RT_MIN_VALID_MS)
  const rtValid = (keyPressed && rt !== "" && rt >= config.RT_MIN_VALID_MS) ? 1 : 0;

  // Check if repeat of previous word
  const isRepeat = (word === previousWord) ? 1 : 0;

  // Compute fast (only in training blocks)
  let fast = "";
  if (blockType === "training" && bar !== null) {
    fast = isFast({ correct, rt_valid: rtValid, rt }, bar);
  }

  // Points (only in rewarded training blocks)
  let pointsEarned = 0;
  if (condition === "rewarded" && blockType === "training" && fast === 1) {
    pointsEarned = config.POINTS_PER_FAST_CORRECT;
  }

  // Update total points
  sessionData.totalPoints += pointsEarned;

  // Block bonus is added to last trial of block (set by timeline builder)
  const blockBonus = blockContext.blockBonus || 0;
  if (blockBonus > 0) {
    sessionData.totalPoints += blockBonus;
  }

  // Build trial record with all columns in spec order
  const trialRecord = {
    participant_id: sessionData.participantId,
    version: sessionData.version,
    list_rewarded: sessionData.listRewarded,
    list_unrewarded: sessionData.listUnrewarded,
    condition_order: sessionData.conditionOrder,
    phase: phase,
    condition: condition,
    condition_position: conditionPosition !== null ? conditionPosition : "",
    block_type: blockType,
    block_number: blockNumber,
    set_size: setSize,
    trial_in_block: trialInBlock,
    word: word,
    correct_key: correctKey,
    key_pressed: keyPressed,
    correct: correct,
    rt: rt,
    rt_valid: rtValid,
    timed_out: timedOut,
    is_repeat: isRepeat,
    bar_ms: (blockType === "training" && bar !== null) ? bar : "",
    fast: fast,
    points_earned: pointsEarned,
    block_bonus: blockBonus,
    total_points: sessionData.totalPoints,
    session_start: sessionData.sessionStart
  };

  // Add to session trials
  sessionData.trials.push(trialRecord);

  return trialRecord;
}

/**
 * Converts session trials to CSV string
 */
function trialsToCSV(trials) {
  if (trials.length === 0) {
    return "";
  }

  // Column headers (must match spec order)
  const headers = [
    "participant_id", "version", "list_rewarded", "list_unrewarded",
    "condition_order", "phase", "condition", "condition_position", "block_type",
    "block_number", "set_size", "trial_in_block", "word", "correct_key",
    "key_pressed", "correct", "rt", "rt_valid", "timed_out", "is_repeat",
    "bar_ms", "fast", "points_earned", "block_bonus", "total_points", "session_start"
  ];

  let csv = headers.join(",") + "\n";

  // Add each trial
  for (const trial of trials) {
    const row = headers.map(col => {
      const value = trial[col];
      // Handle blank values
      if (value === "" || value === null || value === undefined) {
        return "";
      }
      // Quote strings that might contain commas or special chars
      if (typeof value === "string" && (value.includes(",") || value.includes(";") || value.includes('"'))) {
        return '"' + value.replace(/"/g, '""') + '"';
      }
      return value;
    });
    csv += row.join(",") + "\n";
  }

  return csv;
}

/**
 * Generates a filename with participant info and timestamp
 */
function makeFilename(participantId, type, sessionData = null) {
  const now = new Date();
  const timestamp = now.toISOString()
    .replace(/T/, '-')
    .replace(/:/g, '')
    .replace(/\..+/, '')
    .slice(0, 13); // YYYYMMDD-HHMM

  // Include session info if provided
  if (sessionData) {
    const version = sessionData.version !== undefined ? sessionData.version : '?';
    const listR = sessionData.listRewarded || '?';
    const listU = sessionData.listUnrewarded || '?';
    const order = sessionData.conditionOrder || '?';
    return `P${participantId}_v${version}_RL${listR}_UL${listU}_${order}_${type}_${timestamp}.csv`;
  }

  return `P${participantId}_${type}_${timestamp}.csv`;
}

// Export for both browser (as globals) and Node (as module)
if (typeof module !== "undefined") {
  module.exports = { createSessionData, scoreTrial, trialsToCSV, makeFilename };
}
