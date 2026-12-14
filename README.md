# Questodoro

A Pomodoro timer turned into a mini dungeon RPG so studying feels a little less boring.

**Play it live:** https://questodoro-livid.vercel.app/

## Why I built this
I get distracted easily when staring at a normal 25-minute countdown timer, so I made Questodoro. Instead of just waiting for a clock to run out, you fight monsters while you study—and if you switch tabs, you take damage.

## How it works
1. Start a **25-minute focus session**.
2. A monster spawns in the dungeon (starting with **The Algebra Ogre**).
3. Stay on the tab until the timer hits zero to defeat it and earn **XP and gold**.
4. **Don't switch tabs:** Leaving the page during an active session drains your health and heals the monster (tracked using the Page Visibility API).
5. Complete daily quests, level up, and cycle through tougher enemies.

## Monsters
* **The Algebra Ogre** (Common)
* **The Procrastination Dragon** (Rare)
* **The Exam Lich** (Epic)
* **The Shadow Overlord** (Legendary)

## What's inside
* **25-minute focus timer** with battle mechanics (`Begin focus`, `Pause`, `Reset`)
* **Hero stats & leveling** (Level, XP, Victories, Gold, Health)
* **Active Quests** (*First Steps*, *Monster Hunter*, *Keep Your Cool*) and a **Chronicle** event log
* **Tab-switch penalty** so you actually stay off other sites
* **Auto-save** in your browser using `localStorage` (progress stays on your device/browser)

## Tech stack
Built with plain **HTML**, **CSS**, and **Vanilla JavaScript** (`index.html` and `game.js`)—no frameworks or build tools needed.


## Monster quiz challenges

During an active focus session, a subject-based question appears at a varied interval of roughly one minute. The focus countdown pauses while the question is open, so answering does not take time away from the session.

Each monster has a question category:
- The Algebra Ogre: algebra
- The Procrastination Dragon: arithmetic
- The Exam Lich: fractions
- The Shadow Overlord: mixed questions

Correct answers award bonus XP and damage the current monster. Difficulty rises in four level bands and is capped at the highest tier, so progression stays challenging without scaling forever. Question generators are organized into JavaScript classes, making it straightforward to add more subjects later.
