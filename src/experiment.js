// Main experiment builder
// Constructs the full session timeline

/**
 * Builds complete experiment timeline
 * @param {number} participantId - Participant ID (1-indexed)
 * @param {object} jspsych - jsPsych instance
 * @param {string} mode - 'practice', 'test', or 'experiment' (default: 'experiment')
 * @param {string} rewardOverride - 'rewarded' or 'unrewarded' to force condition (optional)
 */
function buildExperiment(participantId, jspsych, mode = 'experiment', rewardOverride = null) {
  const timeline = [];
  console.log(`Building experiment in mode: ${mode}${rewardOverride ? ', reward override: ' + rewardOverride : ''}`);

  // Get version and create session data
  const versionInfo = getVersion(participantId);
  const sessionData = createSessionData(participantId, versionInfo, mode, rewardOverride);

  console.log('Session configuration:', {
    participantId,
    version: versionInfo.version,
    lists: { R: versionInfo.R, U: versionInfo.U },
    testLists: { R_test: versionInfo.R_test, U_test: versionInfo.U_test },
    order: versionInfo.order
  });

  // Create key mappings for all lists using FIXED assignments (not random)
  const keyMappings = {};
  for (const listName of ['L1', 'L2', 'L3', 'L4']) {
    keyMappings[listName] = {
      two: makeFixedKeyMapping(WORD_LISTS[listName].two),
      four: makeFixedKeyMapping(WORD_LISTS[listName].four)
    };
  }

  console.log('Key mappings:', keyMappings);

  // Track whether baseline goals have been set (set once, used for all training)
  const baselineGoalsSet = {
    rewarded_2: false,
    rewarded_4: false,
    unrewarded_2: false,
    unrewarded_4: false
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

  // 3. Confirmation screen (for experimenter)
  // Note: Participant ID is now collected on the homepage before starting
  timeline.push({
    type: jsPsychHtmlKeyboardResponse,
    stimulus: `
      <div style="text-align: center; max-width: 600px; margin: 0 auto;">
        <h2>Confirmation</h2>
        <p style="font-size: 20px;"><strong>Participant:</strong> ${participantId}</p>
        <p style="font-size: 20px;"><strong>Version:</strong> ${versionInfo.version}</p>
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

    // Show key - allow immediate responses
    timeline.push({
      type: jsPsychHtmlKeyboardResponse,
      stimulus: `<div class="word-stimulus">${targetKey.toUpperCase()}</div>`,
      choices: config.KEYS_4,
      trial_duration: config.RESPONSE_TIMEOUT_MS,
      response_ends_trial: true,
      stimulus_duration: null, // Keep stimulus visible until response
      data: { trial_part: 'practice_word', target_key: targetKey },
      on_finish: function(data) {
        // Store whether response was correct for next trial
        // Note: data.response will be null if timed out, otherwise it's the key pressed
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

    // Baseline blocks (one 2-choice, one 4-choice, always in order 2 then 4)
    const baselineSizes = [2, 4];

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
        bar: null,
        rewardOverride: rewardOverride
      };

      const block = makeBlock(words, keyMapping, keys, blockContext, sessionData, jspsych);
      timeline.push(...block);

      // Block summary (will compute trials at runtime)
      const historyKey = `${condition}_${setSize}`;
      timeline.push({
        type: jsPsychHtmlKeyboardResponse,
        stimulus: function() {
          const blockSize = setSize * config.REPS_PER_WORD;
          console.log(`Baseline summary: ${condition}_${setSize}, round ${currentRound}/${TOTAL_ROUNDS}, trials: ${sessionData.trials.length}`);
          // Get the last blockSize trials from sessionData
          const startIdx = sessionData.trials.length - blockSize;
          const blockTrials = sessionData.trials.slice(startIdx);

          // Compute goal from baseline (median of correct trials)
          if (!baselineGoalsSet[historyKey]) {
            const validTrials = blockTrials.filter(t => t.correct === 1 && t.rt_valid === 1);
            if (validTrials.length >= config.MIN_TRIALS_FOR_BAR) {
              sessionData.bars[historyKey] = blockMedian(blockTrials);
              sessionData.baselineGoalSufficient = sessionData.baselineGoalSufficient || {};
              sessionData.baselineGoalSufficient[historyKey] = true;
            } else {
              sessionData.bars[historyKey] = config.FALLBACK_GOAL_MS;
              sessionData.baselineGoalSufficient = sessionData.baselineGoalSufficient || {};
              sessionData.baselineGoalSufficient[historyKey] = false;
              console.warn(`Baseline ${historyKey}: only ${validTrials.length} correct trials, using fallback goal`);
            }
            baselineGoalsSet[historyKey] = true;
          }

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
    // Add detailed point explanation before first training block (rewarded only)
    // Show explanation if: condition is rewarded AND not globally suppressed by rewardOverride
    const showPointsIntro = (condition === 'rewarded') && (rewardOverride !== 'unrewarded');
    if (showPointsIntro) {
      timeline.push({
        type: jsPsychHtmlKeyboardResponse,
        stimulus: `
          <div style="text-align: center; max-width: 700px; margin: 0 auto;">
            <h2>Time to Earn Points!</h2>
            <p style="font-size: 20px; margin-bottom: 25px;">Now you can start earning points for fast, correct answers.</p>

            <div style="background-color: #f8f9fa; padding: 25px; border-radius: 8px; margin: 20px auto; max-width: 550px;">
              <p style="font-size: 18px; font-weight: bold; margin-bottom: 15px;">How to earn points:</p>
              <ul style="text-align: left; font-size: 18px; line-height: 1.8; margin-bottom: 0;">
                <li style="margin-bottom: 12px;">Each <strong>fast and correct</strong> answer earns a gold star ⭐ <strong>(+1 point)</strong></li>
                <li>Beat your speed goal on average for a <strong>bonus (+3 points)</strong></li>
              </ul>
            </div>

            <p style="font-size: 18px; margin-top: 25px;">Try to be both fast and accurate to maximize your points!</p>
            <p style="margin-top: 40px;">Press the space bar to continue.</p>
          </div>
        `,
        choices: [' '],
        data: { trial_part: 'training_points_intro' }
      });
    }

    for (let blockNum = 1; blockNum <= config.TRAINING_BLOCKS; blockNum++) {
      const trainingSizes = [2, 4]; // Always 2 then 4

      for (const setSize of trainingSizes) {
        const words = setSize === 2 ? list.two : list.four;
        const keys = setSize === 2 ? config.KEYS_2 : config.KEYS_4;
        const keyMapping = setSize === 2 ? mapping.two : mapping.four;
        const historyKey = `${condition}_${setSize}`;

        // Goal screen (uses baseline goal, does not recompute)
        timeline.push({
          type: jsPsychHtmlKeyboardResponse,
          stimulus: function() {
            // Use baseline goal (already computed)
            const bar = sessionData.bars[historyKey] || config.FALLBACK_GOAL_MS;
            const barSeconds = (bar / 1000).toFixed(2);

            // Add point system explanation for rewarded condition
            // Show explanation if: condition is rewarded AND not globally suppressed by rewardOverride
            let pointsExplanation = '';
            if ((condition === 'rewarded') && (rewardOverride !== 'unrewarded')) {
              pointsExplanation = `
                <div style="margin-top: 30px; padding: 20px; background-color: #f8f9fa; border-radius: 8px; max-width: 500px; margin-left: auto; margin-right: auto;">
                  <p style="font-size: 18px; font-weight: bold; margin-bottom: 10px;">How to earn points:</p>
                  <ul style="text-align: left; font-size: 16px; line-height: 1.6;">
                    <li>Each <strong>fast and correct</strong> answer earns ⭐ +1 point</li>
                    <li>Beat this goal on average for a <strong>bonus of +3 points</strong></li>
                  </ul>
                </div>
              `;
            }

            return `
              <div style="text-align: center;">
                <h2>Speed Goal</h2>
                <p style="font-size: 20px;">Beat your last average of <strong>${barSeconds}</strong> seconds.</p>
                ${pointsExplanation}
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
          bar: null,  // Will be set in trials via closure
          rewardOverride: rewardOverride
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
            const blockSize = setSize * config.REPS_PER_WORD;
            console.log(`Training summary: ${condition}_${setSize}, block ${blockNum}, round ${currentRound}/${TOTAL_ROUNDS}`);

            const startIdx = sessionData.trials.length - blockSize;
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

            if (condition === "rewarded" && rewardOverride !== "unrewarded") {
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
    // Practice mode: use rewardOverride if provided, otherwise default to rewarded
    const condition = rewardOverride || "rewarded";
    addLearningSection(versionInfo.R, condition, 1);
  } else if (mode === 'test') {
    // Test mode: use rewardOverride if provided, otherwise default to unrewarded
    const condition = rewardOverride || "unrewarded";
    addLearningSection(versionInfo.U, condition, 1);
  } else {
    // Full experiment: both conditions
    // IMPORTANT: Always use "rewarded" and "unrewarded" labels for data recording
    // The rewardOverride only affects whether stars/points are SHOWN, not the condition label
    const firstCondition = versionInfo.order === "rewarded_first" ? "rewarded" : "unrewarded";
    const firstList = versionInfo.order === "rewarded_first" ? versionInfo.R : versionInfo.U;
    addLearningSection(firstList, firstCondition, 1);

    // 7.5. Stretch break between conditions (no countdown, just space to continue)
    timeline.push({
      type: jsPsychHtmlKeyboardResponse,
      stimulus: `
        <div style="text-align: center;">
          <h2>Stretch Break</h2>
          <p style="font-size: 20px;">Please take a moment to stretch.</p>
          <p style="margin-top: 40px; font-size: 18px;">Press the space bar when ready to continue.</p>
        </div>
      `,
      choices: [' '],
      data: { trial_part: 'stretch_break' }
    });

    // 8. Second condition learning section
    const secondCondition = versionInfo.order === "rewarded_first" ? "unrewarded" : "rewarded";
    const secondList = versionInfo.order === "rewarded_first" ? versionInfo.U : versionInfo.R;
    addLearningSection(secondList, secondCondition, 2);
  }

  // Practice mode ends here - no break or test phase
  if (mode === 'practice') {
    // Skip to end screen for practice mode
  } else if (mode === 'test') {
    // Test mode: NEW WORD LEARNING at the beginning
    // Study and practice new word sets, then test on them

    // Determine which test list to use based on condition
    const testList = rewardOverride === 'rewarded' ? versionInfo.R_test : versionInfo.U_test;
    const testCondition = rewardOverride || "unrewarded";

    // Study new 2-word set
    timeline.push(...makeStudyPhase(WORD_LISTS[testList].two, keyMappings[testList].two, config.KEYS_2));

    // Guided practice for new 2-word set
    timeline.push(...makeGuidedPractice(WORD_LISTS[testList].two, keyMappings[testList].two, config.KEYS_2));

    // Study new 4-word set
    timeline.push(...makeStudyPhase(WORD_LISTS[testList].four, keyMappings[testList].four, config.KEYS_4));

    // Guided practice for new 4-word set
    timeline.push(...makeGuidedPractice(WORD_LISTS[testList].four, keyMappings[testList].four, config.KEYS_4));

    // Test intro for test mode
    timeline.push({
      type: jsPsychHtmlKeyboardResponse,
      stimulus: `
        <div style="text-align: center; max-width: 600px; margin: 0 auto;">
          <h2>Final Test</h2>
          <p style="font-size: 20px;">Now you'll be tested on the new words you just learned.</p>
          <p style="font-size: 18px; margin-top: 20px;">Do your best to respond as quickly and accurately as possible.</p>
          <p style="margin-top: 40px;">Press the space bar to begin.</p>
        </div>
      `,
      choices: [' '],
      data: { trial_part: 'test_intro' }
    });

    // Test on new words (2-choice and 4-choice, random order)
    const testSizes = shuffle([2, 4]);
    for (const setSize of testSizes) {
      const words = setSize === 2 ? WORD_LISTS[testList].two : WORD_LISTS[testList].four;
      const keys = setSize === 2 ? config.KEYS_2 : config.KEYS_4;
      const keyMapping = setSize === 2 ? keyMappings[testList].two : keyMappings[testList].four;

      currentRound++;
      timeline.push(makeGetReadyScreen(keys, setSize, currentRound, TOTAL_ROUNDS));

      const blockContext = {
        phase: "test",
        condition: testCondition,
        conditionPosition: 1,
        blockType: "test",
        blockNumber: 1,
        bar: null,
        rewardOverride: rewardOverride
      };

      const block = makeBlock(words, keyMapping, keys, blockContext, sessionData, jspsych);
      timeline.push(...block);

      // Test block summary
      timeline.push({
        type: jsPsychHtmlKeyboardResponse,
        stimulus: function() {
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
  } else {
    // Full experiment mode: Break → Test phase instructions → Test

    // 9. Break (no countdown, just space to continue)
    timeline.push({
      type: jsPsychHtmlKeyboardResponse,
      stimulus: `
        <div style="text-align: center;">
          <h2>Break</h2>
          <p style="font-size: 20px;">Great work! Take a break.</p>
          <p style="margin-top: 40px; font-size: 18px;">Press the space bar when ready to continue.</p>
        </div>
      `,
      choices: [' '],
      data: { trial_part: 'break' }
    });

    // 9.5. Test phase instructions
    timeline.push({
      type: jsPsychHtmlKeyboardResponse,
      stimulus: function() {
        // Check if participant actually SAW rewards during training
        // Only show "no rewards" message if they experienced rewards AND rewards aren't globally suppressed
        const sawRewards = (mode === 'experiment' || rewardOverride === 'rewarded')
                           && rewardOverride !== 'unrewarded';

        let rewardMessage = '';
        if (sawRewards) {
          rewardMessage = '<p style="font-size: 18px; margin-top: 20px; color: #d9534f;"><strong>Note:</strong> During this final test, there will be no stars or points. Just try your hardest!</p>';
        }

        return `
          <div style="text-align: center; max-width: 600px; margin: 0 auto;">
            <h2>Final Test</h2>
            <p style="font-size: 20px;">Now you'll be tested on all the words you've learned.</p>
            ${rewardMessage}
            <p style="font-size: 18px; margin-top: 20px;">Do your best to respond as quickly and accurately as possible.</p>
            <p style="margin-top: 40px;">Press the space bar to begin.</p>
          </div>
        `;
      },
      choices: [' '],
      data: { trial_part: 'test_intro' }
    });

    // 10. Test phase - full experiment uses new word lists
    const firstCondition = versionInfo.order === "rewarded_first" ? "rewarded" : "unrewarded";
    const firstTestList = versionInfo.order === "rewarded_first" ? versionInfo.R_test : versionInfo.U_test;
    const secondCondition = versionInfo.order === "rewarded_first" ? "unrewarded" : "rewarded";
    const secondTestList = versionInfo.order === "rewarded_first" ? versionInfo.U_test : versionInfo.R_test;
    const testOrder = [
      { list: firstTestList, condition: firstCondition, setSize: shuffle([2, 4]) },
      { list: secondTestList, condition: secondCondition, setSize: shuffle([2, 4]) }
    ];

    for (const { list, condition, setSize: sizes } of testOrder) {
      for (const setSize of sizes) {
        const words = setSize === 2 ? WORD_LISTS[list].two : WORD_LISTS[list].four;
        const keys = setSize === 2 ? config.KEYS_2 : config.KEYS_4;
        const keyMapping = setSize === 2 ? keyMappings[list].two : keyMappings[list].four;

        // Show word-key study screen before test block
        timeline.push(...makeStudyPhase(words, keyMapping, keys));

        currentRound++;
        timeline.push(makeGetReadyScreen(keys, setSize, currentRound, TOTAL_ROUNDS));

        const blockContext = {
          phase: "test",
          condition: condition,
          conditionPosition: condition === firstCondition ? 1 : 2,
          blockType: "test",
          blockNumber: 1,
          bar: null,
          rewardOverride: rewardOverride
        };

        const block = makeBlock(words, keyMapping, keys, blockContext, sessionData, jspsych);
        timeline.push(...block);

        // Test block summary
        timeline.push({
          type: jsPsychHtmlKeyboardResponse,
          stimulus: function() {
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
  }

  // 11. End screen
  timeline.push({
    type: jsPsychHtmlKeyboardResponse,
    stimulus: function() {
      // Check if any rewarded blocks were run AND not suppressed by rewardOverride
      const hasRewardedBlocks = (mode === 'practice' || mode === 'experiment') && rewardOverride !== 'unrewarded';

      let pointsMessage = '';
      if (hasRewardedBlocks) {
        pointsMessage = `<p style="font-size: 20px; margin-top: 30px;">Total points earned: <strong>${sessionData.totalPoints}</strong></p>`;
      }

      return `
        <div style="text-align: center;">
          <h1>All Done!</h1>
          <p style="font-size: 24px;">Thank you for participating!</p>
          ${pointsMessage}
          <p style="font-size: 18px; margin-top: 40px; font-style: italic;">Please get the experimenter.</p>
          <p style="margin-top: 60px; color: #666;">Press any key to finish.</p>
        </div>
      `;
    },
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
