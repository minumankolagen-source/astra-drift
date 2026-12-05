[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/minumankolagen-source/astra-drift/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/minumankolagen-source/astra-drift/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

# Astra Drift — Make the best space exploration game

A complete, original 2D space exploration game for make.fun
([best-space-exploration-game-20261204-1200](https://make.fun/bounty/best-space-exploration-game-20261204-1200)).

Fly the survey ship SS Kestrel across the Veridia system. Scan planets,
harvest resources, manage fuel, and log every discovery before your
oxygen timer runs out. Keyboard + mouse, offline, no network.

## Play

- **WASD / Arrow keys** — thrust (fuel burns, ship drifts with inertia)
- **Mouse click** — thrust toward the cursor
- **E or Space** — scan the nearest planet/site in range
- **R** — restart, **P** — pause, **M** — mute

Win: discover all 6 sites and return to Home Station with your cargo.
Lose: fuel hits 0 far from a station, or hull hits 0 on an asteroid.

## Run locally

```
node serve.ts
# open http://localhost:8080
```

## Screenshots

`?shot=start` title screen, `?shot=play` mid-flight, `?shot=mid`
approach to ringed Halcyon, `?shot=end` mission complete. Screenshots
in `screenshots/` are real renders of the game's own code. The HUD has
a live minimap (bottom-left) with a route line to the next site.
