# Questodoro

### A Pomodoro timer, but what if studying was an RPG?

I wanted to make focusing a little more fun, so I came up with Questodoro.

Instead of staring at a plain 25-minute timer, you get to face monsters while you work. Complete a focus session, earn XP, level up, and move on to the next enemy. Think of it as turning your study sessions into a little adventure.

## How does it work?

- Start a 25-minute focus session.
- A monster appears in the dungeon.
- Stay focused until the timer reaches zero to defeat it.
- Switching tabs or leaving the page during an active session costs health and lets the monster recover.
- Defeat the monster to earn XP and gold.
- Level up and take on stronger enemies.

The goal is simple: make it a little easier to stick with a focus session.

## Meet your enemies

There are currently four monsters waiting for you:

| Monster | Difficulty |
|---|---|
| The Algebra Ogre | Common |
| The Procrastination Dragon | Rare |
| The Exam Lich | Epic |
| The Shadow Overlord | Legendary |

The encounters cycle as you continue playing.

## Features

- 25-minute focus sessions.
- Monster battles based on completing focus sessions.
- XP, gold, and a leveling system.
- Player health and monster health.
- A penalty for switching tabs during an active session.
- Quests and a battle chronicle.
- Progress saving with browser Local Storage.
- Dark fantasy-inspired interface.
- Responsive layout for desktop and mobile.

## Built with

I kept the tech stack simple so the project stays lightweight and easy to run:

- HTML
- CSS
- Vanilla JavaScript
- Local Storage
- Page Visibility API

No framework, build step, or backend is required.

## Project structure

```text
questodoro/
├── index.html
├── game.js
└── README.md
```

## Getting started

1. Clone the repository:

   ```bash
   git clone https://github.com/Abhishek-pro1234/questodoro.git
   ```

2. Open the project folder.
3. Open `index.html` in your browser.

That's it. You're ready to enter the dungeon.

## Deploying on Vercel

Questodoro is a static website, so deploying it is straightforward:

1. Push the project to GitHub.
2. Import the repository into [Vercel](https://vercel.com/).
3. Select **Other** as the framework preset.
4. Leave the build command and output directory empty/default.
5. Deploy.

## Saving progress

Your progress is saved in your browser using Local Storage. It includes your XP, level, victories, gold, health, current monster, and remaining timer.

Progress is stored per browser, so it won't automatically transfer between devices. An active timer is paused if you reload the page.

## What's next?

This is still a work in progress. A few ideas I'd like to explore:

- An inventory with equipment.
- A shop where you can spend earned gold.
- More monsters and boss encounters.
- Better combat animations and sound effects.
- Daily quests and achievements.
- A study statistics page.
- Custom focus and break durations.

## Feedback and contributions

I'm open to suggestions, ideas, and improvements. If you spot something that could work better or have an idea for a new feature, feel free to open an issue.

## License

This project is licensed under the MIT License.

---

**Less scrolling. More slaying.**

Built to make focusing feel a little less boring.
