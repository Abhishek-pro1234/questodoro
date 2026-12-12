(() => {
  "use strict";

  const SAVE_KEY = "questodoro_rpg_v2";
  const SESSION_SECONDS = 25 * 60;
  const MONSTERS = [
    { name: "The Algebra Ogre", description: "A creature of unfinished equations", rank: "COMMON", icon: "👹", hp: 100, xp: 40, gold: 10 },
    { name: "The Procrastination Dragon", description: "It grows stronger when you put things off", rank: "RARE", icon: "🐉", hp: 125, xp: 55, gold: 16 },
    { name: "The Exam Lich", description: "Keeper of forgotten revision notes", rank: "EPIC", icon: "💀", hp: 150, xp: 75, gold: 24 },
    { name: "The Shadow Overlord", description: "The final boss of distraction", rank: "LEGENDARY", icon: "👾", hp: 180, xp: 100, gold: 35 }
  ];

  const $ = (id) => document.getElementById(id);
  const elements = {
    statLevel: $("statLevel"), statXp: $("statXp"), statWins: $("statWins"), statGold: $("statGold"),
    monsterRank: $("monsterRank"), monsterArt: $("monsterArt"), monsterName: $("monsterName"),
    monsterDesc: $("monsterDesc"), monsterHpText: $("monsterHpText"), monsterHpBar: $("monsterHpBar"),
    timer: $("timer"), timerSub: $("timerSub"), sessionState: $("sessionState"),
    startBtn: $("startBtn"), pauseBtn: $("pauseBtn"), resetBtn: $("resetBtn"),
    heroLevel: $("heroLevel"), playerHpText: $("playerHpText"), playerHpBar: $("playerHpBar"),
    xpText: $("xpText"), xpBar: $("xpBar"), questProgress: $("questProgress"), battleLog: $("battleLog")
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

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (!saved || typeof saved !== "object") return freshState();
      const base = { ...freshState(), ...saved, active: false };
      base.level = Math.max(1, Number(base.level) || 1);
      base.xp = Math.max(0, Number(base.xp) || 0);
      base.wins = Math.max(0, Number(base.wins) || 0);
      base.gold = Math.max(0, Number(base.gold) || 0);
      base.playerHp = clamp(Number(base.playerHp) || 100, 0, 100);
      base.monsterIndex = Math.max(0, Number(base.monsterIndex) || 0);
      base.remaining = clamp(Number(base.remaining) || SESSION_SECONDS, 0, SESSION_SECONDS);
      const monster = currentMonster(base);
      base.monsterHp = clamp(Number(base.monsterHp) || monster.hp, 0, monster.hp);
      if (base.playerHp <= 0) base.playerHp = 100;
      return base;
    } catch {
      return freshState();
    }
  }

  function currentMonster(target = state) {
    return MONSTERS[target.monsterIndex % MONSTERS.length];
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function saveState() {
    state.lastSaved = Date.now();
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({ ...state, active: false }));
    } catch (error) {
      addLog("Progress could not be saved in this browser.");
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

  function render() {
    const monster = currentMonster();
    const xpNeeded = state.level * 100;
    const monsterPercent = (state.monsterHp / monster.hp) * 100;
    const hpPercent = state.playerHp;
    const xpPercent = (state.xp / xpNeeded) * 100;

    elements.statLevel.textContent = state.level;
    elements.statXp.textContent = `${state.xp} XP`;
    elements.statWins.textContent = state.wins;
    elements.statGold.textContent = state.gold;
    elements.monsterRank.textContent = monster.rank;
    elements.monsterArt.textContent = monster.icon;
    elements.monsterName.textContent = monster.name;
    elements.monsterDesc.textContent = monster.description;
    elements.monsterHpText.textContent = `${state.monsterHp} / ${monster.hp}`;
    elements.monsterHpBar.style.width = `${monsterPercent}%`;
    elements.timer.textContent = formatTime(state.remaining);
    elements.sessionState.textContent = state.active ? "IN PROGRESS" : (state.remaining < SESSION_SECONDS ? "PAUSED" : "READY");
    elements.timerSub.textContent = state.active ? "Stay focused. Your hero is holding the line." : "One session. One enemy. Stay in the realm.";
    elements.startBtn.textContent = state.active ? "Focus in progress" : (state.remaining < SESSION_SECONDS ? "Resume focus" : "Begin focus");
    elements.startBtn.disabled = state.active;
    elements.pauseBtn.disabled = !state.active;
    elements.heroLevel.textContent = `Level ${state.level} Adventurer`;
    elements.playerHpText.textContent = `${state.playerHp} / 100`;
    elements.playerHpBar.style.width = `${hpPercent}%`;
    elements.xpText.textContent = `${state.xp} / ${xpNeeded} XP`;
    elements.xpBar.style.width = `${xpPercent}%`;
    elements.questProgress.textContent = `Sessions completed: ${state.completedSessions} · Clean sessions: ${state.cleanSessions} · Victories: ${state.wins}`;
  }

  function startSession() {
    if (state.active) return;
    if (state.remaining <= 0) state.remaining = SESSION_SECONDS;
    state.active = true;
    sessionHadDistraction = false;
    addLog("A focus session has begun. Stay the course.");
    interval = window.setInterval(tick, 1000);
    saveState();
    render();
  }

  function pauseSession() {
    if (!state.active) return;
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
    state.remaining = SESSION_SECONDS;
    sessionHadDistraction = false;
    addLog("The focus timer was reset.");
    saveState();
    render();
  }

  function tick() {
    if (!state.active || document.hidden) return;
    state.remaining = Math.max(0, state.remaining - 1);
    if (state.remaining === 0) {
      completeSession();
      return;
    }
    render();
    if (state.remaining % 5 === 0) saveState();
  }

  function completeSession() {
    state.active = false;
    window.clearInterval(interval);
    interval = null;
    const monster = currentMonster();
    state.completedSessions += 1;
    if (!sessionHadDistraction) state.cleanSessions += 1;
    state.monsterHp = 0;
    state.xp += monster.xp;
    state.gold += monster.gold;
    state.wins += 1;
    addLog(`${monster.name} defeated! +${monster.xp} XP and +${monster.gold} gold.`);
    levelUpIfNeeded();
    elements.monsterArt.classList.remove("hit");
    elements.monsterArt.classList.add("victory");
    window.setTimeout(() => elements.monsterArt.classList.remove("victory"), 750);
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
    if (!state.active || document.hidden) return;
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
      addLog("Your hero has recovered at the entrance. The session was ended.");
    }
    saveState();
    render();
  }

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