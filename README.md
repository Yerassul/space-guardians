# Space Guardians
Play: https://yerassul.github.io/space-guardians/ (phone or computer; can be installed). Until js/server.js names a server this is a trial version that keeps everything on the device; with a server the game needs an account and the internet.
Everything is open for now: OPEN in js/catalog.js switches paid ships and maps on.

Plain JS modules, Three.js 0.165 from a CDN, no build step for development. Serve the folder over http and open index.html.

## On a phone
- iPhone and Android: `docs/` is a web app. Put it on any https host (GitHub Pages: Settings, Pages, branch main, folder /docs). Open the link once, then iPhone: Safari, Share, Add to Home Screen; Android: Chrome, menu, Install app. The files stay on the device, so it starts quickly.
- After a change to the game: `npm install && npm run build` makes it again (tools/build.mjs).

## Files
- js/sound.js: all sounds: play() for one shot, loop() for engine, wind and the like; volumes (VOL) and shortest repeats (GAP). The samples were made with ElevenLabs and are packed in js/sfx_*.js by tools/master.py; names are in assets/sfx/manifest.json. Music: js/sfx_m*.js, looped by tools/music.py, played by theme(). Settings, Sound check plays each one
- js/main.js: renderer, asteroids, input, collisions, events, camera rig (LAG = 0.25 s), rock fading (fadeRock), modes, menus, loop
- js/render.js: drawing pipeline (half-size sky, one antialiased scene pass, short bloom)
- js/surface.js: what surfaces are made of: two computed pictures (stone grain, hull plates) and patches for the standard materials (stone, hullSkin, metalwork, place, soil), rim light, soft shadow filter. Shadows themselves: SHADOW, sunBox() and sunOn() in js/main.js; off on Low, 1024 on Medium, 2048 on High. shipEnv() in js/ships.js makes the reflections of each map
- js/missions.js: the 22 missions, goals and star rules. Add a line to add a mission
- js/race.js: the five rivals, and the people of an online race. js/track.js: the race track, the same for everyone on the same map: bends, shortcuts, item boxes, mines. The game runs on a straight road; `bend` moves things only in the picture (draw() in main.js)
- js/boss.js: the four bosses of the endless mode. js/tutor.js: the training flight, one task a line (STEPS)
- server/: the game server (Cloudflare Workers): diamonds, daily gifts, rating, matching with strangers, purchases, account deletion. How to switch it on and test it: server/README.md
- js/catalog.js: prices, packs, gifts, leagues, name filter; read by both the game and the server. js/server.js: the server's address (empty: everything stays on the device). js/cloud.js: account, diamonds, saving; js/shop.js: shop, calendar, account; js/check.js: puts damaged saved data right
- js/net.js: online race. With a server, races go through it: it keeps the clock, the order and the rating. Without one, friends' devices connect directly (WebRTC through PeerJS, js/vendor/peer.js, made from tools/peer-entry.js); its public broker only introduces them. Star shape through the host, 12 messages a second, each device judges its own ship
- js/planet.js: destination planets, each with a painted map assets/planet_*.jpg
- js/galaxy.js: star map data: planets, routes, loads, pay
- js/landing.js: the descent through the clouds and the landing. js/sites.js: ground, pad and buildings of each planet (LOOK, getSite)
- js/decor.js: scenery outside the flight lane (moons, stations, wrecks). js/icons.js: every sign used on buttons
- js/ships.js: the first four ship models, and grow(): parts that get bigger with upgrades, painted liveries, exhaust
- js/ships.js puts the ships together from models made in Blender (js/models.js, js/models/, assets/models/; sources in tools/blender/). js/paint.js: the eight paints and which part takes which colour
- js/sky.js: the sky in layers: deep space (cube, worked out per map), stars and small galaxies, the painted picture straight ahead only, wisps. FEAT holds each map's main body, size and colours; fly() brings the main body up to 1.3x closer during a flight
- js/fx.js: fire, smoke, shock rings, debris, rocket model. js/enemies.js: pirates, their bolts and rockets, shield bubble
- js/skills.js: each ship's own ability (SKILLS), rocket (ROCKETS) and numbers from start to limit (RANGE)
- js/fireworks.js: the show after a landing
- js/daily.js: the Gravity Shot mini-game. js/codex.js: texts behind the ? button
- js/pickups.js: power-ups (POWER table), crystals, boost gates
- maps/*.json: per-map settings. assets/: ship art and skies
The Quality setting changes the picture only. The game rules are the same on phone and PC.
- js/options.js: every setting, one line each, and the screen that shows them; applyOption in js/main.js says what each one does.
- js/words.js: all texts in English, Kazakh and Russian; js/lang.js puts them on the page. `npm run words` lists texts without a translation.
- js/rewards.js: the inbox and the glowing reward picture.
Controls: WASD or arrows fly, F or click fires, Space boost, Q missile, E ship ability, hold Shift to sprint, R warp, X brake (any movement, sprint, boost or warp starts the ship again), C drops a mine in a race, Esc pause. Phone: left thumb stick, right thumb buttons.

Loading: go() in js/main.js prepares everything behind the loading screen and tune() times the device to choose the sharpness; watchFps() corrects it in flight. Far asteroids are drawn in batches (buildBatches).
Countdown: tickCount(), 10 s before a race, 3 s before the rest. Asteroids thin out near the planet: thin().

Button places: LAYOUTS in js/main.js; players can drag them (Settings, Buttons).
Modes: Star map (deliveries), Missions, Planet battle (js/siege.js: free flight over Aqua; defend a citadel against five waves with turrets bought for scrap, or break a fortress: generators, gate turrets, core), Race (five rivals, 6 km, or friends online with a room code), Endless (a boss every 5 km, then the next map: zoneTick, zoneJump), Training. Difficulty: DIFF, and what each load does to a delivery: CARGO, both in js/missions.js (cargoTick in main.js). Progress is kept in localStorage under sg-*.
Tests: tests/*.cjs (Playwright, paths at the top of shot.cjs). modes.cjs plays every mission, race and map with random buttons and looks for errors; hitch.cjs finds late uploads (freezes); snd.cjs checks the sounds; online.cjs lets two pages race each other through a local broker (npm i peer); bal.cjs flies a mode as an ordinary pilot; p7.cjs takes pictures; off.cjs the offline versions. rated.cjs (two pages in a rated race) and check.cjs (damaged saves, calendar, back button, shop) need the server running on this computer. warbot.cjs plays both battles to the end (node warbot.cjs defend|attack ship aim), nanwar.cjs and warcost.cjs look for broken pixels and late uploads in them. bot.cjs plays missions and races to check difficulty.
