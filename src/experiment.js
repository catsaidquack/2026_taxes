// Main experiment builder
// Constructs the full session timeline

/**
 * Builds complete experiment timeline
 * @param {number} participantId - Participant ID (1-indexed)
 * @param {object} jspsych - jsPsych instance
 * @param {string} mode - 'practice', 'test', or 'experiment' (default: 'experiment')
 */
function buildExperiment(participantId, jspsych, mode = 'experiment') {
  const timeline = [];
  console.log(`Building experiment in mode: ${mode}`);

  // Get version and create session data
  const versionInfo = getVersion(participantId);
  const sessionData = createSessionData(participantId, versionInfo);

  console.log('Session configuration:', {
    participantId,
    version: versionInfo.version,
    lists: { R: versionInfo.R, U: versionInfo.U },
    order: versionInfo.order
  });

  // Create key mappings for all lists (fixed for whole session)
  const keyMappings = {};
  for (const listName of ['L1', 'L2']) {
    keyMappings[listName] = {
      two: makeKeyMapping(WORD_LISTS[listName].two, config.KEYS_2),
      four: makeKeyMapping(WORD_LISTS[listName].four, config.KEYS_4)
    };
  }

  console.log('Key mappings:', keyMappings);

  // Track block trials for computing bars and bonuses
  const blockHistory = {
    rewarded_2: [],
    rewarded_4: [],
    unrewarded_2: [],
    unrewarded_4: []
  };

  // Track round numbers for progress display
  const TOTAL_ROUNDS = (config.BASELINE_BLOCKS + config.TRAINING_BLOCKS) * 2 * 2 + 4; // (baseline + training) * 2 conditions * 2 sizes + 4 test blocks
  let currentRound = 0;

  // 1. Browser check (Chrome only) - manual check to avoid file:// issues
  const isChrome = /Chrome/.test(navigator.userAgent) && /Google Inc/.test(navigator.vendor);
  if (!isChrome) {
    timeline.push({
      type: jsPsychHtmlKeyboardResponse,
      stimulus: `
        <div style="text-align: center; max-width: 600px; margin: 0 auto;">
          <h1 style="color: #c00;">Browser Not Supported</h1>
          <p style="font-size: 20px;">This experiment requires Google Chrome.</p>
          <p>Please open this page in Chrome and try again.</p>
          <p style="margin-top: 40px;">Press any key to close this message.</p>
        </div>
      `,
      choices: "ALL_KEYS"
    });
    return { timeline, sessionData };
  }

  // 2. Fullscreen
  timeline.push({
    type: jsPsychFullscreen,
    fullscreen_mode: true
  });

  // 3. Participant number entry
  timeline.push({
    type: jsPsychSurveyText,
    questions: [
      {
        prompt: 'Enter participant number:',
        name: 'participant_check',
        required: true
      }
    ],
    data: { trial_part: 'participant_entry' }
  });

  // 4. Confirmation screen (for experimenter)
  timeline.push({
    type: jsPsychHtmlKeyboardResponse,
    stimulus: `
      <div style="text-align: center; max-width: 600px; margin: 0 auto;">
        <h2>Confirmation</h2>
        <p style="font-size: 20px;"><strong>Participant:</strong> ${participantId}</p>
        <p style="font-size: 20px;"><strong>Version:</strong> ${versionInfo.version}</p>
        <p style="font-size: 16px; margin-top: 30px;">
          Rewarded: ${versionInfo.R}<br>
          Unrewarded: ${versionInfo.U}<br>
          Order: ${versionInfo.order}
        </p>
        <p style="margin-top: 40px; font-style: italic;">Experimenter: Check these values, then press the space bar to continue.</p>
      </div>
    `,
    choices: [' '],
    data: { trial_part: 'confirmation' }
  });

  // 5. Welcome and instructions
  timeline.push({
    type: jsPsychInstructions,
    pages: [
      `
        <div style="max-width: 700px; margin: 0 auto; text-align: left;">
          <h1 style="text-align: center;">Welcome!</h1>
          <p>In this study, you'll learn word-key pairs and respond as quickly and accurately as possible.</p>
          <p>Place your fingers on the keyboard like this:</p>
          <ul>
            <li><strong>Left hand:</strong> D, F</li>
            <li><strong>Right hand:</strong> J, K</li>
          </ul>
          <p>Keep your fingers on these keys throughout the study.</p>
        </div>
      `,
      `
        <div style="max-width: 700px; margin: 0 auto; text-align: left;">
          <h2>How it works</h2>
          <p>You'll see a word, and you need to press its key as quickly and accurately as you can.</p>
          <p>First, you'll study the word-key pairs. Then you'll practice responding to them.</p>
          <p><strong>Be fast, but also be accurate!</strong></p>
        </div>
      `
    ],
    show_clickable_nav: true,
    data: { trial_part: 'instructions' }
  });

  // 6. Key practice
  const practiceKeys = [];
  for (let i = 0; i < 2; i++) {  // Each key appears twice
    practiceKeys.push(...config.KEYS_4);
  }
  const shuffledPracticeKeys = shuffle(practiceKeys);

  for (let i = 0; i < config.KEY_PRACTICE_TRIALS; i++) {
    const targetKey = shuffledPracticeKeys[i];

    // Fixation
    timeline.push({
      type: jsPsychHtmlKeyboardResponse,
      stimulus: '<div class="fixation">+</div>',
      choices: "NO_KEYS",
      trial_duration: () => config.FIXATION_MIN_MS + Math.random() * (config.FIXATION_MAX_MS - config.FIXATION_MIN_MS),
      data: { trial_part: 'practice_fixation' }
    });

    // Show key
    timeline.push({
      type: jsPsychHtmlKeyboardResponse,
      stimulus: `<div class="word-stimulus">${targetKey.toUpperCase()}</div>`,
      choices: config.KEYS_4,
      trial_duration: config.RESPONSE_TIMEOUT_MS,
      response_ends_trial: true,
      data: { trial_part: 'practice_word', target_key: targetKey },
      on_finish: function(data) {
        // Store whether response was correct for next trial
        // In on_finish, jsPsych instance is passed as parameter to buildExperiment, use closure
        const correctResponse = data.response && jspsych.pluginAPI.compareKeys(data.response, targetKey);
        data.was_correct = correctResponse ? 1 : 0;
      }
    });

    // Feedback - use previous trial's data
    timeline.push({
      type: jsPsychHtmlKeyboardResponse,
      stimulus: function() {
        // Access jsPsych from closure (passed to buildExperiment)
        const prevTrial = jspsych.data.get().last(1).values()[0];
        const wasCorrect = prevTrial.was_correct;
        return `<div class="feedback">${wasCorrect ? 'Correct' : 'Incorrect'}</div>`;
      },
      choices: "NO_KEYS",
      trial_duration: function() {
        const prevTrial = jspsych.data.get().last(1).values()[0];
        const wasCorrect = prevTrial.was_correct;
        return wasCorrect ? config.FEEDBACK_CORRECT_MS : config.FEEDBACK_ERROR_MS;
      },
      data: { trial_part: 'practice_feedback' }
    });
  }

  // Helper function to build a learning section (baseline + training blocks)
  function addLearningSection(listName, condition, conditionPosition) {
    console.log(`Building learning section: ${condition}, list: ${listName}, position: ${conditionPosition}`);
    const list = WORD_LISTS[listName];
    const mapping = keyMappings[listName];

    // Condition intro
    timeline.push(makeConditionIntro(condition));

    // Study 2-word set
    timeline.push(...makeStudyPhase(list.two, mapping.two, config.KEYS_2));

    // Guided practice for 2-word set
    timeline.push(...makeGuidedPractice(list.two, mapping.two, config.KEYS_2));

    // Study 4-word set
    timeline.push(...makeStudyPhase(list.four, mapping.four, config.KEYS_4));

    // Guided practice for 4-word set
    timeline.push(...makeGuidedPractice(list.four, mapping.four, config.KEYS_4));

    // Baseline blocks (one 2-choice, one 4-choice, random order)
    const baselineSizes = shuffle([2, 4]);

    for (const setSize of baselineSizes) {
      const words = setSize === 2 ? list.two : list.four;
      const keys = setSize === 2 ? config.KEYS_2 : config.KEYS_4;
      const keyMapping = setSize === 2 ? mapping.two : mapping.four;

      currentRound++;
      timeline.push(makeGetReadyScreen(keys, setSize, currentRound, TOTAL_ROUNDS));

      const blockContext = {
        phase: "learning",
        condition: condition,
        conditionPosition: conditionPosition,
        blockType: "baseline",
        blockNumber: 1,
        bar: null
      };

      const block = makeBlock(words, keyMapping, keys, blockContext, sessionData, jspsych);
      timeline.push(...block);

      // Block summary (will compute trials at runtime)
      const historyKey = `${condition}_${setSize}`;
      timeline.push({
        type: jsPsychHtmlKeyboardResponse,
        stimulus: function() {
          console.log(`Baseline summary: ${condition}_${setSize}, round ${currentRound}/${TOTAL_ROUNDS}, trials: ${sessionData.trials.length}`);
          // Get the last TRIALS_PER_BLOCK trials from sessionData
          const startIdx = sessionData.trials.length - config.TRIALS_PER_BLOCK;
          const blockTrials = sessionData.trials.slice(startIdx);

          // Store for computing next bar
          if (!blockHistory[historyKey]) {
            blockHistory[historyKey] = [];
          }
          blockHistory[historyKey].push(blockTrials);

          // Generate summary
          const correct = blockTrials.filter(t => t.correct === 1).length;
          const total = blockTrials.length;

          return `
            <div style="text-align: center;">
              <h2>Round Complete</h2>
              <p style="font-size: 20px;">You got <strong>${correct} of ${total}</strong> correct.</p>
              <p style="margin-top: 40px;">Press the space bar to continue.</p>
            </div>
          `;
        },
        choices: [' '],
        data: { trial_part: 'block_summary' }
      });
    }

    // Training blocks
    for (let blockNum = 1; blockNum <= config.TRAINING_BLOCKS; blockNum++) {
      const trainingSizes = shuffle([2, 4]);

      for (const setSize of trainingSizes) {
        const words = setSize === 2 ? list.two : list.four;
        const keys = setSize === 2 ? config.KEYS_2 : config.KEYS_4;
        const keyMapping = setSize === 2 ? mapping.two : mapping.four;
        const historyKey = `${condition}_${setSize}`;

        // Goal screen (computed at runtime)
        timeline.push({
          type: jsPsychHtmlKeyboardResponse,
          stimulus: function() {
            // Compute bar from previous block (now available at runtime)
            const prevBlock = blockHistory[historyKey][blockHistory[historyKey].length - 1];
            const bar = computeBar(prevBlock, config.MIN_TRIALS_FOR_BAR,
              sessionData.bars[historyKey] || config.RESPONSE_TIMEOUT_MS);

            sessionData.bars[historyKey] = bar;

            const barSeconds = (bar / 1000).toFixed(2);
            return `
              <div style="text-align: center;">
                <h2>Speed Goal</h2>
                <p style="font-size: 20px;">Beat your last average of <strong>${barSeconds}</strong> seconds.</p>
                <p style="margin-top: 40px;">Press the space bar to continue.</p>
              </div>
            `;
          },
          choices: [' '],
          data: { trial_part: 'goal_screen' }
        });

        currentRound++;
        timeline.push(makeGetReadyScreen(keys, setSize, currentRound, TOTAL_ROUNDS));

        // Block context needs bar, but we compute it at trial time
        const blockContext = {
          phase: "learning",
          condition: condition,
          conditionPosition: conditionPosition,
          blockType: "training",
          blockNumber: blockNum + 1,  // +1 because baseline is block 1
          bar: null  // Will be set in trials via closure
        };

        // Store current historyKey in closure for trial access
        const currentHistoryKey = historyKey;

        // Override blockContext.bar getter to compute at trial time
        Object.defineProperty(blockContext, 'bar', {
          get: function() {
            return sessionData.bars[currentHistoryKey] || config.RESPONSE_TIMEOUT_MS;
          }
        });

        const block = makeBlock(words, keyMapping, keys, blockContext, sessionData, jspsych);
        timeline.push(...block);

        // Block summary (computed at runtime)
        timeline.push({
          type: jsPsychHtmlKeyboardResponse,
          stimulus: function() {
            console.log(`Training summary: ${condition}_${setSize}, block ${blockNum}, round ${currentRound}/${TOTAL_ROUNDS}`);

            const startIdx = sessionData.trials.length - config.TRIALS_PER_BLOCK;
            const blockTrials = sessionData.trials.slice(startIdx);
            const bar = sessionData.bars[historyKey];

            // Add block bonus if earned
            if (condition === "rewarded") {
              const bonus = blockBonus(blockTrials, bar, config.BLOCK_BONUS_POINTS);
              if (bonus > 0) {
                sessionData.trials[sessionData.trials.length - 1].block_bonus = bonus;
                sessionData.trials[sessionData.trials.length - 1].total_points += bonus;
                sessionData.totalPoints += bonus;
              }
            }

            // Store for next bar computation
            blockHistory[historyKey].push(blockTrials);

            // Generate summary
            const correct = blockTrials.filter(t => t.correct === 1).length;
            const total = blockTrials.length;
            const validCorrect = blockTrials.filter(t => t.correct === 1 && t.rt_valid === 1);
            const avg = validCorrect.length > 0
              ? validCorrect.reduce((sum, t) => sum + t.rt, 0) / validCorrect.length
              : null;

            const avgSeconds = avg !== null ? (avg / 1000).toFixed(2) : "—";
            const barSeconds = (bar / 1000).toFixed(2);
            const beatGoal = avg !== null && avg < bar;

            let summary = `
              <div style="text-align: center;">
                <h2>Round Complete</h2>
                <p style="font-size: 18px;">You got <strong>${correct} of ${total}</strong> correct.</p>
                <p style="font-size: 18px;">Your average: <strong>${avgSeconds} s</strong></p>
                <p style="font-size: 18px;">Your goal: <strong>${barSeconds} s</strong></p>
                <p style="font-size: 22px; margin-top: 20px; font-weight: bold;">
                  ${beatGoal ? '✓ You beat your goal!' : 'Keep trying!'}
                </p>
            `;

            if (condition === "rewarded") {
              const starsEarned = blockTrials.filter(t => t.fast === 1).length;
              const bonus = beatGoal ? config.BLOCK_BONUS_POINTS : 0;
              const totalPoints = sessionData.totalPoints;

              summary += `
                <p style="font-size: 18px; margin-top: 30px;">Stars this round: <strong>${starsEarned}</strong></p>
                <p style="font-size: 18px;">Bonus: <strong>+${bonus}</strong></p>
                <p style="font-size: 20px; font-weight: bold;">Total points: <strong>${totalPoints}</strong></p>
              `;
            }

            summary += `
                <p style="margin-top: 40px;">Press the space bar to continue.</p>
              </div>
            `;

            return summary;
          },
          choices: [' '],
          data: { trial_part: 'block_summary' }
        });
      }
    }
  }

  // 7. Learning sections based on mode
  if (mode === 'practice') {
    // Practice mode: only rewarded condition
    addLearningSection(versionInfo.R, "rewarded", 1);
  } else if (mode === 'test') {
    // Test mode: only unrewarded condition
    addLearningSection(versionInfo.U, "unrewarded", 1);
  } else {
    // Full experiment: both conditions
    const firstCondition = versionInfo.order === "rewarded_first" ? "rewarded" : "unrewarded";
    const firstList = versionInfo.order === "rewarded_first" ? versionInfo.R : versionInfo.U;
    addLearningSection(firstList, firstCondition, 1);

    // 7.5. Stretch break between conditions (30 seconds)
    timeline.push({
      type: jsPsychHtmlKeyboardResponse,
      stimulus: `
        <div style="text-align: center;">
          <h2>Stretch Break</h2>
          <p style="font-size: 20px;">Please take a moment to stretch. The experiment will continue in:</p>
          <p id="stretch-countdown" style="font-size: 48px; font-weight: bold; margin-top: 40px;">${config.STRETCH_BREAK_SECONDS}</p>
        </div>
      `,
      choices: "NO_KEYS",
      trial_duration: config.STRETCH_BREAK_SECONDS * 1000,
      on_load: function() {
        let timeLeft = config.STRETCH_BREAK_SECONDS;
        const countdown = setInterval(() => {
          timeLeft--;
          const elem = document.getElementById('stretch-countdown');
          if (elem) elem.textContent = timeLeft;
          if (timeLeft <= 0) clearInterval(countdown);
        }, 1000);
      },
      data: { trial_part: 'stretch_break' }
    });

    // 8. Second condition learning section
    const secondCondition = versionInfo.order === "rewarded_first" ? "unrewarded" : "rewarded";
    const secondList = versionInfo.order === "rewarded_first" ? versionInfo.U : versionInfo.R;
    addLearningSection(secondList, secondCondition, 2);
  }

  // 9. Break with countdown
  timeline.push({
    type: jsPsychHtmlKeyboardResponse,
    stimulus: `
      <div style="text-align: center;">
        <h2>Break</h2>
        <p style="font-size: 20px;">Great work! Please wait for the countdown...</p>
        <p id="countdown" style="font-size: 48px; font-weight: bold; margin-top: 40px;">${config.BREAK_SECONDS}</p>
      </div>
    `,
    choices: "NO_KEYS",
    trial_duration: config.BREAK_SECONDS * 1000,
    on_load: function() {
      let timeLeft = config.BREAK_SECONDS;
      const countdown = setInterval(() => {
        timeLeft--;
        const elem = document.getElementById('countdown');
        if (elem) elem.textContent = timeLeft;
        if (timeLeft <= 0) clearInterval(countdown);
      }, 1000);
    },
    data: { trial_part: 'break_countdown' }
  });

  timeline.push({
    type: jsPsychHtmlKeyboardResponse,
    stimulus: `
      <div style="text-align: center;">
        <h2>Ready to Continue</h2>
        <p style="font-size: 20px;">Press the space bar when the experimenter says to continue.</p>
      </div>
    `,
    choices: [' '],
    data: { trial_part: 'break_continue' }
  });

  // 9.5. Test phase instructions
  timeline.push({
    type: jsPsychHtmlKeyboardResponse,
    stimulus: `
      <div style="text-align: center; max-width: 600px; margin: 0 auto;">
        <h2>Final Test</h2>
        <p style="font-size: 20px;">Now you'll be tested on all the words you've learned.</p>
        <p style="font-size: 18px; margin-top: 20px;">Do your best to respond as quickly and accurately as possible.</p>
        <p style="margin-top: 40px;">Press the space bar to begin.</p>
      </div>
    `,
    choices: [' '],
    data: { trial_part: 'test_intro' }
  });

  // 10. Test phase - adapt based on mode
  let testOrder;
  if (mode === 'practice') {
    // Practice: only test rewarded list
    testOrder = [{ list: versionInfo.R, setSize: shuffle([2, 4]) }];
  } else if (mode === 'test') {
    // Test: only test unrewarded list
    testOrder = [{ list: versionInfo.U, setSize: shuffle([2, 4]) }];
  } else {
    // Full experiment: test both lists
    const firstList = versionInfo.order === "rewarded_first" ? versionInfo.R : versionInfo.U;
    const secondList = versionInfo.order === "rewarded_first" ? versionInfo.U : versionInfo.R;
    testOrder = [
      { list: firstList, setSize: shuffle([2, 4]) },
      { list: secondList, setSize: shuffle([2, 4]) }
    ];
  }

  for (const { list, setSize: sizes } of testOrder) {
    for (const setSize of sizes) {
      const words = setSize === 2 ? WORD_LISTS[list].two : WORD_LISTS[list].four;
      const keys = setSize === 2 ? config.KEYS_2 : config.KEYS_4;
      const keyMapping = setSize === 2 ? keyMappings[list].two : keyMappings[list].four;

      currentRound++;
      timeline.push(makeGetReadyScreen(keys, setSize, currentRound, TOTAL_ROUNDS));

      const blockContext = {
        phase: "test",
        condition: list === versionInfo.R ? "rewarded" : "unrewarded",
        conditionPosition: mode === 'experiment' ? (list === (versionInfo.order === "rewarded_first" ? versionInfo.R : versionInfo.U) ? 1 : 2) : 1,
        blockType: "test",
        blockNumber: 1,
        bar: null
      };

      const block = makeBlock(words, keyMapping, keys, blockContext, sessionData, jspsych);
      timeline.push(...block);

      // Test block summary (runtime)
      timeline.push({
        type: jsPsychHtmlKeyboardResponse,
        stimulus: function() {
          console.log(`Test summary: round ${currentRound}/${TOTAL_ROUNDS}`);

          return `
            <div style="text-align: center;">
              <h2>Round Complete</h2>
              <p style="margin-top: 40px;">Press the space bar to continue.</p>
            </div>
          `;
        },
        choices: [' '],
        data: { trial_part: 'block_summary' }
      });
    }
  }

  // 11. End screen
  timeline.push({
    type: jsPsychHtmlKeyboardResponse,
    stimulus: `
      <div style="text-align: center;">
        <h1>All Done!</h1>
        <p style="font-size: 24px;">Thank you for participating!</p>
        <p style="font-size: 20px; margin-top: 30px;">Total points earned: <strong>${sessionData.totalPoints}</strong></p>
        <p style="font-size: 18px; margin-top: 40px; font-style: italic;">Please get the experimenter.</p>
        <p style="margin-top: 60px; color: #666;">Press any key to finish.</p>
      </div>
    `,
    choices: "ALL_KEYS",
    data: { trial_part: 'end' }
  });

  // Exit fullscreen
  timeline.push({
    type: jsPsychFullscreen,
    fullscreen_mode: false
  });

  return { timeline, sessionData };
}

// Export for browser use
if (typeof module !== "undefined") {
  module.exports = { buildExperiment };
}
