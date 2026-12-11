# Space War

A fast arcade shooter in the browser. Dodge enemy ships and meteors, fire back, and climb the score before you run out of lives. The game waits for Start, and your high score is kept in this browser when local storage is available.

**[Play now](https://tharun-111.github.io/space_war_game-tn01/)**

![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)
![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-222?logo=github&logoColor=white)

## How to play

You fly a small ship at the bottom of the screen. Enemy craft and meteors drop from above. Shoot them, stay alive, and build your score as the level rises.

| Control | Keyboard | On-screen |
| --- | --- | --- |
| Move left | `←` or `A` | ◀ |
| Move right | `→` or `D` | ▶ |
| Fire | `Space` | 🔥 FIRE |
| Pause | `P` or `Escape` when the playfield is focused | Pause |
| Resume | Focus and activate Resume game | Resume game |
| Restart after game over | `R` | Play again |

Keyboard movement uses the focused playfield; Start or Resume moves focus there. Switching tabs or windows pauses the game and clears held controls. You start with **3 lives**. Hitting an enemy or a meteor costs one life. When lives reach zero, the run ends.

## Scoring

| Target | Points |
| --- | --- |
| Enemy ship | **100** |
| Meteor | **50** |

Level increases every **500** points. Higher levels spawn threats faster, so the field gets denser the longer you last.

## Run it locally

No build step or install. Clone the repo and open `index.html` in a browser:

```bash
git clone https://github.com/Tharun-111/space_war_game-tn01.git
cd space_war_game-tn01
```

Then open `index.html` (double-click, or use a simple static server if you prefer):

```bash
python3 -m http.server 8000
```

Open http://localhost:8000 after starting the server.

## Test

Run `node --test` with Node.js installed. Tests load the actual browser script in an isolated fixture and exercise start, pause, resume, focus, restart, and local high scores.

## Project layout

```
space_war_game-tn01/
├── index.html                 # Page shell, HUD, and touch controls
├── css/style.css              # Layout and look
├── js/game.js                 # Game loop, drawing, collisions
└── .github/workflows/pages.yml
```

Built with plain **HTML**, **CSS**, and **JavaScript** on a `<canvas>`. There is no framework and no backend.

## Deploy

Pushes to `main` publish the site with GitHub Actions to GitHub Pages:

https://tharun-111.github.io/space_war_game-tn01/