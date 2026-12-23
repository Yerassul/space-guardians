# Space Guardians
Plain JS modules, Three.js 0.165 from a CDN, no build step. Serve the folder over http and open index.html.
- js/main.js: renderer, asteroids, input, collisions, events, camera rig (LAG = 0.25 s), rock fading (fadeRock), modes, menus, loop
- js/render.js: drawing pipeline (half-size sky, one antialiased scene pass, short bloom)
- js/missions.js: the 22 missions, goals and star rules. Add a line to add a mission
- js/race.js: the five rivals. js/planet.js: destination planets, each with a painted map assets/planet_*.jpg
- js/galaxy.js: star map data: planets, routes, loads, pay
- js/landing.js: the descent through the clouds and the landing. js/sites.js: ground, pad and buildings of each planet (LOOK, getSite)
- js/decor.js: scenery outside the flight lane (moons, stations, wrecks). js/icons.js: every sign used on buttons
- js/ships.js: the first four ship models, and grow(): parts that get bigger with upgrades, painted liveries, exhaust
- js/fleet.js: Voyager, Sentinel, Helios, Crab, Xeno. js/paint.js: the seven paints and which part takes which colour
- js/sky.js: moving backdrops for the nine maps; fly() brings the picture up to 1.3x closer during a flight
- js/fx.js: fire, smoke, shock rings, debris, rocket model. js/enemies.js: pirates, their bolts and rockets, shield bubble
- js/skills.js: each ship's own ability (SKILLS), rocket (ROCKETS) and numbers from start to limit (RANGE)
- js/fireworks.js: the show and the applause after a landing
- js/daily.js: seven-day gifts (GIFTS) and the Gravity Shot mini-game. js/codex.js: texts behind the ? button
- js/pickups.js: power-ups (POWER table), crystals, boost gates
- maps/*.json: per-map settings. assets/: ship art and skies
Quality settings change sharpness only. The game rules are the same on phone and PC.
Controls: WASD or arrows fly, F or click fires, Space boost, Q missile, E ship ability, hold Shift to sprint, R warp, Esc pause. Phone: left thumb stick, right thumb buttons.

Loading: go() in js/main.js prepares everything behind the loading screen and tune() times the device to choose the sharpness; watchFps() corrects it in flight. Far asteroids are drawn in batches (buildBatches).
Countdown: tickCount(), 10 s before a race, 3 s before the rest. Asteroids thin out near the planet: thin().

Button places: LAYOUTS in js/main.js; players can drag them (Settings, Buttons).
Modes: Star map (deliveries), Missions, Race (five rivals, 6 km), Endless. Progress is kept in localStorage under sg-*.
Tests: tests/*.cjs (Playwright, paths at the top of shot.cjs). bot.cjs plays missions and races to check difficulty.
