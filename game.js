(() => {
  "use strict";

  const SAVE_KEY = "questodoro_rpg_v2";
  const SESSION_SECONDS = 25 * 60;
  const MONSTERS = [
    { name: "The Algebra Ogre", description: "A creature of unfinished equations", rank: "COMMON", icon: "👹", hp: 100, xp: 40, gold: 10, subject: "algebra" },
    { name: "The Procrastination Dragon", description: "It grows stronger when you put things off", rank: "RARE", icon: "🐉", hp: 125, xp: 55, gold: 16, subject: "arithmetic" },
    { name: "The Exam Lich", description: "Keeper of forgotten revision notes", rank: "EPIC", icon: "💀", hp: 150, xp: 75, gold: 24, subject: "fractions" },
    { name: "The Shadow Overlord", description: "The final boss of distraction", rank: "LEGENDARY", icon: "👾", hp: 180, xp: 100, gold: 35, subject: "mixed" }
  ];

  const $ = (id) => document.getElementById(id);
  const elements = {
    statLevel: $("statLevel"), statXp: $("statXp"), statWins: $("statWins"), statGold: $("statGold"),
    monsterRank: $("monsterRank"), monsterArt: $("monsterArt"), monsterName: $("monsterName"),
    monsterDesc: $("monsterDesc"), monsterHpText: $("monsterHpText"), monsterHpBar: $("monsterHpBar"),
    timer: $("timer"), timerSub: $("timerSub"), sessionState: $("sessionState"),
    startBtn: $("startBtn"), pauseBtn: $("pauseBtn"), resetBtn: $("resetBtn"),
    heroLevel: $("heroLevel"), playerHpText: $("playerHpText"), playerHpBar: $("playerHpBar"),
    xpText: $("xpText"), xpBar: $("xpBar"), questProgress: $("questProgress"), battleLog: $("battleLog"),
    quizOverlay: $("quizOverlay"), quizKicker: $("quizKicker"), quizTitle: $("quizTitle"),
    quizPrompt: $("quizPrompt"), quizChoices: $("quizChoices"), quizFeedback: $("quizFeedback"),
    quizContinue: $("quizContinue"), quizDifficulty: $("quizDifficulty")
  };

  const freshState = () => ({
    level: 1, xp: 0, wins: 0, gold: 0, playerHp: 100, monsterIndex: 0,
    monsterHp: MONSTERS[0].hp, remaining: SESSION_SECONDS, active: false,
    completedSessions: 0, cleanSessions: 0, lastSaved: Date.now()
  });

  let state = loadState();
  let interval = null;
  let sessionHadDistraction = false;
  let logEntries = [];
  let quizActive = false;
  let quizCountdown = 0;
  let currentQuestion = null;
  let questionAnswered = false;
  let previousQuestionKey = "";

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function currentMonster(target = state) {
    return MONSTERS[target.monsterIndex % MONSTERS.length];
  }

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (!saved || typeof saved !== "object") return freshState();
      const base = { ...freshState(), ...saved, active: false };
      base.level = clamp(Math.floor(Number(base.level) || 1), 1, 999);
      base.xp = Math.max(0, Math.floor(Number(base.xp) || 0));
      base.wins = Math.max(0, Math.floor(Number(base.wins) || 0));
      base.gold = Math.max(0, Math.floor(Number(base.gold) || 0));
      base.playerHp = clamp(Math.floor(Number(base.playerHp) || 100), 0, 100);
      base.monsterIndex = Math.max(0, Math.floor(Number(base.monsterIndex) || 0));
      base.remaining = clamp(Math.floor(Number(base.remaining) || SESSION_SECONDS), 0, SESSION_SECONDS);
      base.completedSessions = Math.max(0, Math.floor(Number(base.completedSessions) || 0));
      base.cleanSessions = Math.max(0, Math.floor(Number(base.cleanSessions) || 0));
      const monster = currentMonster(base);
      base.monsterHp = clamp(Math.floor(Number(base.monsterHp) || monster.hp), 0, monster.hp);
      if (base.playerHp <= 0) base.playerHp = 100;
      return base;
    } catch {
      return freshState();
    }
  }

  function saveState() {
    state.lastSaved = Date.now();
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({ ...state, active: false }));
    } catch {
      addLog("Progress could not be saved. Check your browser storage settings.");
    }
  }

  function addLog(message) {
    logEntries.unshift(message);
    logEntries = logEntries.slice(0, 12);
    elements.battleLog.replaceChildren();
    logEntries.forEach((entry) => {
      const p = document.createElement("p");
      p.textContent = entry;
      elements.battleLog.appendChild(p);
    });
  }

  function formatTime(seconds) {
    const mins = Math.floor(seconds / 60).toString().padStart(2, "0");
    const secs = (seconds % 60).toString().padStart(2, "0");
    return `${mins}:${secs}`;
  }

  // Difficulty rises by level, then deliberately stops at tier 4.
  function difficultyTier(level = state.level) {
    if (level <= 2) return 1;
    if (level <= 4) return 2;
    if (level <= 7) return 3;
    return 4;
  }

  function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function makeChoices(answer, distractors) {
    const values = [...new Set([answer, ...distractors])].slice(0, 4);
    while (values.length < 4) values.push(answer + randomInt(1, 9));
    return values.sort(() => Math.random() - 0.5).map(String);
  }

  // Each subject owns its own generator; new subjects can be added without
  // changing the battle engine.
  class QuestionBank {
    generate() { throw new Error("A question bank must implement generate()."); }
    question(prompt, answer, distractors, explanation) {
      return { prompt, answer: String(answer), choices: makeChoices(answer, distractors), explanation };
    }
  }

  class AlgebraQuestionBank extends QuestionBank {
    generate(tier) {
      const max = [5, 10, 20, 30][tier - 1];
      const x = randomInt(1, max);
      const a = tier === 1 ? 1 : randomInt(1, tier === 2 ? 3 : 5);
      const b = randomInt(1, max);
      const answer = a * x + b;
      return this.question(`Solve for x: ${a}x + ${b} = ${answer}`, x,
        [x + randomInt(1, 3), Math.max(0, x - randomInt(1, 3)), x + randomInt(4, 7)],
        `Subtract ${b} from both sides, then divide by ${a}. x = ${x}.`);
    }
  }

  class ArithmeticQuestionBank extends QuestionBank {
    generate(tier) {
      const max = [10, 25, 60, 100][tier - 1];
      const a = randomInt(2, max);
      const b = randomInt(2, max);
      const answer = a + b;
      return this.question(`A focus potion has ${a} drops and gains ${b} more. How many drops are there now?`,
        answer, [answer + 2, Math.max(1, answer - 3), answer + 5],
        `${a} + ${b} = ${answer}.`);
    }
  }

  class FractionsQuestionBank extends QuestionBank {
    generate(tier) {
      if (tier === 1) {
        const pairs = [[1, 2, 2], [1, 4, 4], [2, 3, 3], [3, 4, 4]];
        const [n, d, multiplier] = pairs[randomInt(0, pairs.length - 1)];
        const answer = `${n * multiplier}/${d * multiplier}`;
        return this.question(`Which fraction is equivalent to ${n}/${d}?`, answer,
          [`${n}/${d + 1}`, `${n + 1}/${d}`, `${n * multiplier}/${d}`],
          `Multiply the numerator and denominator by ${multiplier}: ${answer}.`);
      }
      const denominator = tier === 2 ? 4 : tier === 3 ? 6 : 8;
      const a = randomInt(1, denominator - 1);
      const b = randomInt(1, denominator - a);
      const answer = `${a + b}/${denominator}`;
      return this.question(`Add these fractions: ${a}/${denominator} + ${b}/${denominator}`,
        answer, [`${a + b + 1}/${denominator}`, `${Math.abs(a - b)}/${denominator}`, `${a + b}/${denominator * 2}`],
        `The denominators match, so add the numerators: ${answer}.`);
    }
  }

  class MixedQuestionBank extends QuestionBank {
    constructor() {
      super();
      this.banks = [new AlgebraQuestionBank(), new ArithmeticQuestionBank(), new FractionsQuestionBank()];
    }
    generate(tier) {
      return this.banks[randomInt(0, this.banks.length - 1)].generate(tier);
    }
  }

  const QUESTION_BANKS = {
    algebra: new AlgebraQuestionBank(),
    arithmetic: new ArithmeticQuestionBank(),
    fractions: new FractionsQuestionBank(),
    mixed: new MixedQuestionBank()
  };

  function render() {
    const monster = currentMonster();
    const xpNeeded = state.level * 100;
    const monsterPercent = (state.monsterHp / monster.hp) * 100;
    elements.statLevel.textContent = state.level;
    elements.statXp.textContent = `${state.xp} XP`;
    elements.statWins.textContent = state.wins;
    elements.statGold.textContent = state.gold;
    elements.monsterRank.textContent = monster.rank;
    elements.monsterArt.textContent = monster.icon;
    elements.monsterArt.classList.add("pixel-monster");
    elements.monsterName.textContent = monster.name;
    elements.monsterDesc.textContent = monster.description;
    elements.monsterHpText.textContent = `${state.monsterHp} / ${monster.hp}`;
    elements.monsterHpBar.style.width = `${monsterPercent}%`;
    elements.timer.textContent = formatTime(state.remaining);
    elements.sessionState.textContent = quizActive ? "CHALLENGE" : state.active ? "IN PROGRESS" : (state.remaining < SESSION_SECONDS ? "PAUSED" : "READY");
    elements.timerSub.textContent = quizActive ? "Answer the monster's challenge to strike!" : state.active ? "Stay focused. Your hero is holding the line." : "One session. One enemy. Stay in the realm.";
    elements.startBtn.textContent = state.active ? "Focus in progress" : (state.remaining < SESSION_SECONDS ? "Resume focus" : "Begin focus");
    elements.startBtn.disabled = state.active;
    elements.pauseBtn.disabled = !state.active || quizActive;
    elements.heroLevel.textContent = `Level ${state.level} Adventurer`;
    elements.playerHpText.textContent = `${state.playerHp} / 100`;
    elements.playerHpBar.style.width = `${state.playerHp}%`;
    elements.xpText.textContent = `${state.xp} / ${xpNeeded} XP`;
    elements.xpBar.style.width = `${(state.xp / xpNeeded) * 100}%`;
    elements.questProgress.textContent = `Sessions completed: ${state.completedSessions} · Clean sessions: ${state.cleanSessions} · Victories: ${state.wins}`;
  }

  function scheduleNextQuestion() {
    // A little variation keeps challenges from feeling like a metronome.
    quizCountdown = randomInt(50, 70);
  }

  function startSession() {
    if (state.active) return;
    if (state.remaining <= 0) state.remaining = SESSION_SECONDS;
    state.active = true;
    quizActive = false;
    sessionHadDistraction = false;
    scheduleNextQuestion();
    addLog("A focus session has begun. Stay the course.");
    interval = window.setInterval(tick, 1000);
    saveState();
    render();
  }

  function pauseSession() {
    if (!state.active || quizActive) return;
    state.active = false;
    window.clearInterval(interval);
    interval = null;
    addLog("Session paused. Your progress is safe.");
    saveState();
    render();
  }

  function resetSession() {
    if (state.active) {
      state.active = false;
      window.clearInterval(interval);
      interval = null;
    }
    closeQuiz();
    state.remaining = SESSION_SECONDS;
    sessionHadDistraction = false;
    addLog("The focus timer was reset.");
    saveState();
    render();
  }

  function tick() {
    if (!state.active || document.hidden || quizActive) return;
    state.remaining = Math.max(0, state.remaining - 1);
    quizCountdown -= 1;
    if (state.remaining === 0) {
      completeSession();
      return;
    }
    if (quizCountdown <= 0) {
      showQuestion();
    }
    render();
    if (state.remaining % 5 === 0) saveState();
  }

  function showQuestion() {
    const monster = currentMonster();
    const tier = difficultyTier();
    const bank = QUESTION_BANKS[monster.subject] || QUESTION_BANKS.mixed;
    currentQuestion = bank.generate(tier);
    questionAnswered = false;
    elements.quizKicker.textContent = `${monster.name.toUpperCase()} · CHALLENGE`;
    elements.quizTitle.textContent = "Answer to strike!";
    elements.quizPrompt.textContent = currentQuestion.prompt;
    elements.quizDifficulty.textContent = `Difficulty: ${["", "Easy", "Moderate", "Challenging", "Advanced"][tier]} · Level ${state.level}`;
    elements.quizFeedback.textContent = "Choose the correct answer to earn bonus XP and damage.";
    elements.quizFeedback.className = "quiz-feedback";
    elements.quizContinue.hidden = true;
    elements.quizChoices.replaceChildren();
    currentQuestion.choices.forEach((choice) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "quiz-choice";
      button.textContent = choice;
      button.addEventListener("click", () => answerQuestion(choice));
      elements.quizChoices.appendChild(button);
    });
    quizActive = true;
    elements.quizOverlay.classList.add("open");
    elements.quizOverlay.querySelector(".quiz-choice")?.focus();
    render();
  }

  function answerQuestion(choice) {
    if (!quizActive || questionAnswered || !currentQuestion) return;
    questionAnswered = true;
    const correct = choice === currentQuestion.answer;
    [...elements.quizChoices.children].forEach((button) => {
      button.disabled = true;
      if (button.textContent === currentQuestion.answer) button.setAttribute("aria-label", `${button.textContent}, correct answer`);
    });
    if (correct) {
      const tier = difficultyTier();
      const damage = 12 + tier * 4;
      const reward = 8 + tier * 4;
      state.monsterHp = Math.max(0, state.monsterHp - damage);
      elements.monsterArt.classList.remove("hit");
      void elements.monsterArt.offsetWidth;
      elements.monsterArt.classList.add("hit");
      state.xp += reward;
      elements.quizFeedback.textContent = `Correct! ${currentQuestion.explanation} +${reward} XP · ${damage} damage.`;
      elements.quizFeedback.className = "quiz-feedback good";
      elements.quizTitle.textContent = "A direct hit!";
      addLog(`Challenge solved: +${reward} XP and ${damage} damage.`);
      levelUpIfNeeded();
      if (state.monsterHp <= 0) defeatMonster("quiz");
    } else {
      elements.quizFeedback.textContent = `Not quite. ${currentQuestion.explanation} No reward this time — keep going.`;
      elements.quizFeedback.className = "quiz-feedback bad";
      elements.quizTitle.textContent = "The monster holds its ground";
      addLog("The challenge was missed. No bonus earned; the focus session continues.");
    }
    elements.quizContinue.hidden = false;
    render();
    saveState();
  }

  function continueAfterQuestion() {
    if (!quizActive || !questionAnswered) return;
    closeQuiz();
    if (state.active) scheduleNextQuestion();
    render();
  }

  function closeQuiz() {
    quizActive = false;
    currentQuestion = null;
    questionAnswered = false;
    elements.quizOverlay.classList.remove("open");
  }

  function defeatMonster(source) {
    const monster = currentMonster();
    state.wins += 1;
    state.gold += monster.gold;
    state.xp += monster.xp;
    addLog(`${monster.name} defeated! +${monster.xp} XP and +${monster.gold} gold.`);
    if (source === "quiz") {
      addLog("The challenge delivered the finishing blow!");
      state.monsterIndex += 1;
      state.monsterHp = currentMonster().hp;
    }
    levelUpIfNeeded();
  }

  function completeSession() {
    state.active = false;
    window.clearInterval(interval);
    interval = null;
    closeQuiz();
    state.completedSessions += 1;
    if (!sessionHadDistraction) state.cleanSessions += 1;
    const monster = currentMonster();
    defeatMonster("session");
    state.monsterIndex += 1;
    state.monsterHp = currentMonster().hp;
    state.remaining = SESSION_SECONDS;
    saveState();
    render();
    elements.timerSub.textContent = "Victory! A new challenger approaches.";
  }

  function levelUpIfNeeded() {
    while (state.xp >= state.level * 100) {
      state.xp -= state.level * 100;
      state.level += 1;
      state.playerHp = Math.min(100, state.playerHp + 15);
      addLog(`Level up! You are now level ${state.level}.`);
    }
  }

  function applyDistractionPenalty() {
    if (!state.active) return;
    sessionHadDistraction = true;
    const monster = currentMonster();
    state.playerHp = Math.max(0, state.playerHp - 8);
    state.monsterHp = Math.min(monster.hp, state.monsterHp + 12);
    addLog("Distraction! You lose 8 health and the enemy recovers 12 HP.");
    if (state.playerHp <= 0) {
      state.playerHp = 100;
      state.remaining = SESSION_SECONDS;
      state.active = false;
      window.clearInterval(interval);
      interval = null;
      closeQuiz();
      addLog("Your hero has recovered at the entrance. The session was ended.");
    }
    saveState();
    render();
  }

  elements.quizContinue.addEventListener("click", continueAfterQuestion);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) applyDistractionPenalty();
  });
  window.addEventListener("beforeunload", saveState);
  elements.startBtn.addEventListener("click", startSession);
  elements.pauseBtn.addEventListener("click", pauseSession);
  elements.resetBtn.addEventListener("click", resetSession);

  addLog("Welcome to the Focus Realm. Your adventure begins now.");
  render();
})();