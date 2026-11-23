// Timeline building functions for jsPsych experiment
// Creates trial sequences for blocks and phases

/**
 * Creates a single response trial: fixation + word + feedback
 */
function makeResponseTrial(word, correctKey, keys, blockContext, sessionData, jspsych) {
  const trials = [];

  // Variable to store trial record for feedback
  let currentTrialRecord = null;

  // 1. Fixation cross
  trials.push({
    type: jsPsychHtmlKeyboardResponse,
    stimulus: '<div class="fixation">+</div>',
    choices: "NO_KEYS",
    trial_duration: () => {
      return config.FIXATION_MIN_MS + Math.random() * (config.FIXATION_MAX_MS - config.FIXATION_MIN_MS);
    },
    data: { trial_part: 'fixation' }
  });

  // 2. Word stimulus
  const wordTrial = {
    type: jsPsychHtmlKeyboardResponse,
    stimulus: `<div class="word-stimulus">${word}</div>`,
    choices: keys,
    trial_duration: config.RESPONSE_TIMEOUT_MS,
    response_ends_trial: true,
    data: {
      trial_part: 'word',
      word: word,
      correct_key: correctKey,
      block_context: blockContext
    },
    on_finish: function(data) {
      // Score the trial and record it (use jspsych from closure)
      const trialRecord = scoreTrial(data, sessionData, {
        ...blockContext,
        word: word,
        correctKey: correctKey
      }, jspsych);

      // Store for feedback display in closure variable
      currentTrialRecord = trialRecord;
      data.trial_record = trialRecord;
    }
  };
  trials.push(wordTrial);

  // 3. Feedback
  trials.push({
    type: jsPsychHtmlKeyboardResponse,
    stimulus: function() {
      // Use the trial record stored in closure - no need to access jsPsych.data
      return generateFeedback(currentTrialRecord, blockContext);
    },
    choices: "NO_KEYS",
    trial_duration: function() {
      // Variable feedback duration: 600ms for correct, 1200ms for errors
      return currentTrialRecord.correct === 1 ? config.FEEDBACK_CORRECT_MS : config.FEEDBACK_ERROR_MS;
    },
    data: { trial_part: 'feedback' }
  });

  return trials;
}

/**
 * Generates feedback HTML based on trial outcome and block type
 */
function generateFeedback(record, blockContext) {
  const { blockType, condition, rewardOverride } = blockContext;

  let feedback = "";

  // Determine basic feedback
  if (record.correct === 1) {
    feedback = "Correct";
  } else if (record.timed_out === 1) {
    feedback = `Too slow — ${record.word} is ${record.correct_key.toUpperCase()}`;
  } else {
    feedback = `Incorrect — ${record.word} is ${record.correct_key.toUpperCase()}`;
  }

  // Add speed feedback for training blocks (and test blocks if TEST_REWARDS is enabled)
  // Only show rewards for rewarded condition AND not globally suppressed by rewardOverride
  const showRewards = ((blockType === "training") || (blockType === "test" && config.TEST_REWARDS))
                       && condition === "rewarded"
                       && rewardOverride !== "unrewarded";

  if (showRewards && record.correct === 1 && record.fast === 1) {
    feedback += "<br><br>Faster than your goal";
    feedback += '<br><svg class="star-icon" width="30" height="30" viewBox="0 0 24 24"><path fill="gold" stroke="orange" stroke-width="1" d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg> +1';
  }

  // Test phase: show feedback only if TEST_FEEDBACK is true
  if (blockType === "test" && !config.TEST_FEEDBACK) {
    feedback = ""; // Blank screen but same duration
  }

  return `<div class="feedback">${feedback}</div>`;
}

/**
 * Creates a complete block of trials
 * Each word appears exactly REPS_PER_WORD times, shuffled with no immediate repeats
 */
function makeBlock(words, keyMapping, keys, blockContext, sessionData, jspsych) {
  const setSize = words.length;
  const repsPerWord = config.REPS_PER_WORD;

  // Create trial list: each word appears exactly repsPerWord times
  const trialWords = [];
  for (const word of words) {
    for (let i = 0; i < repsPerWord; i++) {
      trialWords.push(word);
    }
  }

  // Shuffle with max run constraint (allow up to 3 consecutive same words)
  // This provides randomness while preventing very long runs
  const shuffledWords = shuffleMaxRun(trialWords, 3);

  // Build trials
  const blockTrials = [];
  let previousWord = null;

  for (let i = 0; i < shuffledWords.length; i++) {
    const word = shuffledWords[i];
    const correctKey = keyMapping[word];

    const trialContext = {
      ...blockContext,
      trialInBlock: i + 1,
      setSize: setSize,
      previousWord: previousWord,
      blockBonus: 0 // Will be set on last trial if earned
    };

    const trialSequence = makeResponseTrial(word, correctKey, keys, trialContext, sessionData, jspsych);
    blockTrials.push(...trialSequence);

    previousWord = word;
  }

  return blockTrials;
}

/**
 * Creates a "Get ready" screen before a block
 */
function makeGetReadyScreen(keys, setSize, roundNum, totalRounds) {
  const keyList = keys.map(k => k.toUpperCase()).join(" and ");

  const roundText = (roundNum !== undefined && totalRounds !== undefined)
    ? `<p style="font-size: 16px; color: #666;">Round ${roundNum} of ${totalRounds}</p>`
    : '';

  return {
    type: jsPsychHtmlKeyboardResponse,
    stimulus: `
      <div style="text-align: center;">
        <h2>Get Ready</h2>
        ${roundText}
        <p>This round uses ${setSize} keys: <strong>${keyList}</strong></p>
        <p style="margin-top: 40px;">Press the space bar to start.</p>
      </div>
    `,
    choices: [' '],
    data: { trial_part: 'get_ready' }
  };
}

/**
 * Creates keyboard diagram study phase for a word set
 * Shows a visual keyboard with words labeled on keys
 */
function makeStudyPhase(words, keyMapping, keys) {
  const timeline = [];

  // Create pairs sorted by keyboard position
  const pairs = words.map(word => ({
    word: word,
    key: keyMapping[word]
  })).sort((a, b) => {
    return keys.indexOf(a.key) - keys.indexOf(b.key);
  });

  // Build keyboard diagram HTML
  let keyboardHTML = '<div style="display: flex; justify-content: center; gap: 10px; margin: 40px 0;">';

  for (const pair of pairs) {
    keyboardHTML += `
      <div style="text-align: center;">
        <div style="font-size: 18px; font-weight: bold; margin-bottom: 10px;">${pair.word}</div>
        <div class="key-box">${pair.key.toUpperCase()}</div>
      </div>
    `;
  }

  keyboardHTML += '</div>';

  // First screen: timed minimum view (10 seconds)
  timeline.push({
    type: jsPsychHtmlKeyboardResponse,
    stimulus: `
      <div style="text-align: center; max-width: 700px; margin: 0 auto;">
        <h2>Learn These Pairs</h2>
        <p>Study the word-key pairs below:</p>
        ${keyboardHTML}
        <p style="margin-top: 40px; color: #666;">Please study these pairs...</p>
      </div>
    `,
    choices: "NO_KEYS",
    trial_duration: config.STUDY_REVIEW_MIN_MS,
    data: { trial_part: 'study_diagram_timed' }
  });

  // Second screen: self-paced, space to continue
  timeline.push({
    type: jsPsychHtmlKeyboardResponse,
    stimulus: `
      <div style="text-align: center; max-width: 700px; margin: 0 auto;">
        <h2>Learn These Pairs</h2>
        <p>Study the word-key pairs below:</p>
        ${keyboardHTML}
        <p style="margin-top: 40px;">Press the space bar when ready to continue.</p>
      </div>
    `,
    choices: [' '],
    data: { trial_part: 'study_diagram_continue' }
  });

  return timeline;
}

/**
 * Creates guided practice phase for a word set
 * Shows each word with its correct key, 2 passes, shuffled
 */
function makeGuidedPractice(words, keyMapping, keys) {
  const timeline = [];

  // Create pairs
  const pairs = words.map(word => ({
    word: word,
    key: keyMapping[word]
  }));

  // Two passes with shuffling
  for (let pass = 0; pass < 2; pass++) {
    const shuffledPairs = shuffle(pairs);

    for (const pair of shuffledPairs) {
      timeline.push({
        type: jsPsychHtmlKeyboardResponse,
        stimulus: `
          <div style="text-align: center;">
            <div style="font-size: 48px; font-weight: bold; margin-bottom: 40px;">${pair.word}</div>
            <div style="font-size: 24px; margin-top: 20px;">Press <strong>${pair.key.toUpperCase()}</strong></div>
          </div>
        `,
        choices: keys,
        response_ends_trial: true,
        data: { trial_part: 'guided_practice', word: pair.word, correct_key: pair.key, pass: pass + 1 }
      });
    }
  }

  return timeline;
}

/**
 * Creates goal screen shown before training blocks
 */
function makeGoalScreen(bar, setSize) {
  const barSeconds = (bar / 1000).toFixed(2);

  return {
    type: jsPsychHtmlKeyboardResponse,
    stimulus: `
      <div style="text-align: center;">
        <h2>Speed Goal</h2>
        <p style="font-size: 20px;">Beat your last average of <strong>${barSeconds}</strong> seconds.</p>
        <p style="margin-top: 40px;">Press the space bar to continue.</p>
      </div>
    `,
    choices: [' '],
    data: { trial_part: 'goal_screen' }
  };
}

/**
 * Creates block summary screen shown after blocks
 */
function makeBlockSummary(blockTrials, blockType, condition, bar, rewardOverride) {
  return {
    type: jsPsychHtmlKeyboardResponse,
    stimulus: function() {
      // Calculate statistics
      const correct = blockTrials.filter(t => t.correct === 1).length;
      const total = blockTrials.length;

      let summary = `
        <div style="text-align: center;">
          <h2>Round Complete</h2>
      `;

      if (blockType === "baseline" || blockType === "new") {
        summary += `<p style="font-size: 20px;">You got <strong>${correct} of ${total}</strong> correct.</p>`;
      } else if (blockType === "training") {
        // Calculate average RT of valid correct trials
        const validCorrect = blockTrials.filter(t => t.correct === 1 && t.rt_valid === 1);
        const avg = validCorrect.length > 0
          ? validCorrect.reduce((sum, t) => sum + t.rt, 0) / validCorrect.length
          : null;

        const avgSeconds = avg !== null ? (avg / 1000).toFixed(2) : "—";
        const barSeconds = (bar / 1000).toFixed(2);
        const beatGoal = avg !== null && avg < bar;

        summary += `
          <p style="font-size: 18px;">You got <strong>${correct} of ${total}</strong> correct.</p>
          <p style="font-size: 18px;">Your average: <strong>${avgSeconds} s</strong></p>
          <p style="font-size: 18px;">Your goal: <strong>${barSeconds} s</strong></p>
          <p style="font-size: 22px; margin-top: 20px; font-weight: bold;">
            ${beatGoal ? '✓ You beat your goal!' : 'Keep trying!'}
          </p>
        `;

        // Add points for rewarded condition (only if not suppressed by rewardOverride)
        if (condition === "rewarded" && rewardOverride !== "unrewarded") {
          const starsEarned = blockTrials.filter(t => t.fast === 1).length;
          const bonus = beatGoal ? config.BLOCK_BONUS_POINTS : 0;
          const totalPoints = blockTrials[blockTrials.length - 1].total_points;

          summary += `
            <p style="font-size: 18px; margin-top: 30px;">Stars this round: <strong>${starsEarned}</strong></p>
            <p style="font-size: 18px;">Bonus: <strong>+${bonus}</strong></p>
            <p style="font-size: 20px; font-weight: bold;">Total points: <strong>${totalPoints}</strong></p>
          `;
        }
      } else if (blockType === "test") {
        // Test blocks: minimal feedback (or show rewards if TEST_REWARDS enabled)
        if (config.TEST_REWARDS && condition === "rewarded" && rewardOverride !== "unrewarded") {
          // Show rewards like training blocks
          const validCorrect = blockTrials.filter(t => t.correct === 1 && t.rt_valid === 1);
          const avg = validCorrect.length > 0
            ? validCorrect.reduce((sum, t) => sum + t.rt, 0) / validCorrect.length
            : null;

          const avgSeconds = avg !== null ? (avg / 1000).toFixed(2) : "—";
          const barSeconds = bar !== null ? (bar / 1000).toFixed(2) : "—";
          const beatGoal = avg !== null && bar !== null && avg < bar;

          summary += `
            <p style="font-size: 18px;">You got <strong>${correct} of ${total}</strong> correct.</p>
            <p style="font-size: 18px;">Your average: <strong>${avgSeconds} s</strong></p>
          `;

          if (bar !== null) {
            summary += `
              <p style="font-size: 18px;">Your goal: <strong>${barSeconds} s</strong></p>
              <p style="font-size: 22px; margin-top: 20px; font-weight: bold;">
                ${beatGoal ? '✓ You beat your goal!' : 'Keep trying!'}
              </p>
            `;
          }

          const starsEarned = blockTrials.filter(t => t.fast === 1).length;
          const bonus = beatGoal ? config.BLOCK_BONUS_POINTS : 0;
          const totalPoints = blockTrials[blockTrials.length - 1].total_points;

          summary += `
            <p style="font-size: 18px; margin-top: 30px;">Stars this round: <strong>${starsEarned}</strong></p>
            <p style="font-size: 18px;">Bonus: <strong>+${bonus}</strong></p>
            <p style="font-size: 20px; font-weight: bold;">Total points: <strong>${totalPoints}</strong></p>
          `;
        } else {
          summary += `<p style="font-size: 20px;">Round complete.</p>`;
        }
      }

      summary += `
          <p style="margin-top: 40px;">Press the space bar to continue.</p>
        </div>
      `;

      return summary;
    },
    choices: [' '],
    data: { trial_part: 'block_summary' }
  };
}

/**
 * Creates condition intro screen
 */
function makeConditionIntro(condition) {
  let message = "";

  if (condition === "rewarded") {
    message = "In this part, you can earn points! You'll learn more about how to earn them soon.";
  } else if (condition === "unrewarded") {
    message = "In this part, just do your best.";
  }

  return {
    type: jsPsychHtmlKeyboardResponse,
    stimulus: `
      <div style="text-align: center; max-width: 700px; margin: 0 auto;">
        <h2>New Section</h2>
        <p style="font-size: 20px; line-height: 1.8;">${message}</p>
        <p style="margin-top: 40px;">Press the space bar to continue.</p>
      </div>
    `,
    choices: [' '],
    data: { trial_part: 'condition_intro', condition: condition }
  };
}

// Export for both browser (as globals) and Node (as module)
if (typeof module !== "undefined") {
  module.exports = {
    makeResponseTrial,
    generateFeedback,
    makeBlock,
    makeGetReadyScreen,
    makeStudyPhase,
    makeGuidedPractice,
    makeGoalScreen,
    makeBlockSummary,
    makeConditionIntro
  };
}
