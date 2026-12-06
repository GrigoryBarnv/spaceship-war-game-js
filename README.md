# Stellar Duel

A 3D space dogfight in the browser. Pick one of five ships, fly a full 3D arena, and destroy a bot. The winner is whoever brings the other ship to zero health.

**Play it:** [https://grigorybarnv.github.io/spaceship-war-game-js/](https://grigorybarnv.github.io/spaceship-war-game-js/)

No install and no server. Three.js is bundled in `lib/three.min.js`.

## How a round works

You and the bot spawn on opposite sides of a spherical arena, facing each other. The bot always flies a different ship from yours, chosen at random.

Your guns fire on their own. They only **aim** when the enemy is in front of your nose and inside gun range. Put the red target box on the center crosshair and keep it there. The first ship to reach 0 health loses. The explosion plays for a couple of seconds, then the result screen appears. **Play again** (or Enter) returns to ship select.

Gun range for smart aim is **95**. Bolts travel about **100** units before they fade. Wraith missiles last long enough to cross most of the arena, but they only chase a target while that target is in your sights.

## Controls

| Input | What it does |
| --- | --- |
| Mouse | Steers. The farther the cursor is from the center crosshair, the harder you turn. Leave the cursor on the crosshair to fly straight. |
| Arrow keys | Steer at full deflection. Pressing an arrow switches steering to the keyboard and ignores the mouse. Move the mouse to switch back. |
| A / D | Roll |
| W | Boost (about 1.5× speed) |
| S | Brake (about 0.45× speed) |
| Enter | Launch from the menu, or return to the menu after the round |

There is a small dead zone in the middle of the mouse, so a cursor sitting on the crosshair does not twitch the ship.

## What is in the game

### Ships

Menu bars compare each ship to the best in the fleet: Ravager has the strongest hull, Viper the highest speed and agility. The firepower bar assumes every shot lands. Tempest only reaches that number up close.

| Ship | Role | Hull | Speed | Turn | Weapon | If every shot hits |
| --- | --- | --- | --- | --- | --- | --- |
| Falcon | Balanced fighter | 100 | 32 | 1.7 | Autocannon. One bolt every 0.2s, 6 damage, fast shot. | 30 / sec |
| Viper | Interceptor | 70 | 42 | 2.2 | Twin blasters. Two bolts every 0.1s, 1.6 damage each, slight spread. | 32 / sec |
| Tempest | Scatter gunner | 90 | 30 | 1.5 | Scatter cannon. Five-bolt fan every 0.6s, 5 damage each. | ~42 / sec |
| Ravager | Heavy gunship | 140 | 26 | 1.2 | Plasma mortar. One slow bolt every 0.95s, 22 damage, blast radius 5. | ~23 / sec |
| Wraith | Missile boat | 85 | 38 | 1.9 | Homing missiles. One seeker every 0.5s, 13 damage. Alternates left and right tubes. | 26 / sec |

Cruise speed is the number above. Boost multiplies it by 1.5 (Falcon and Tempest by 1.6). Brake multiplies it by 0.45.

### Weapons, in play

- **Aimed fire.** Inside a narrow cone in front of the ship (about 11 degrees off the nose) and within 95, shots lead the target: they aim where the enemy will be, not where it is now. Wraith missiles also turn to chase.
- **Unaimed fire.** Your guns still shoot on cooldown when the enemy is outside that cone or past 95. Those shots fly straight ahead and missiles do not chase. A wasted Ravager, Tempest, or Wraith shot is expensive, because the next one has to wait out a long cooldown.
- **Falcon.** Reliable single shots at any range inside the cone. The default ship when you are still learning the turn.
- **Viper.** Highest rate of fire and the fastest hull. The two barrels spread a little, so some bolts miss at long range. Close the gap.
- **Tempest.** The fan is devastating when you are near the target and most of it misses when you are far. This ship wants to be close.
- **Ravager.** Slow bolts. A direct hit does 22. A bolt that passes within 5 of the enemy still explodes for partial damage (full damage on a hit, down to about 40% at the edge of the blast). You do not have to be pixel-perfect, but you do have to hold the lead, because the shot is slow.
- **Wraith.** Missiles are slow (speed 42 against bolts around 95–105) but they turn hard and live for 5 seconds. Fire while the red box is on the crosshair, then you can maneuver. If you launch while looking away, the missile goes straight and does not seek.

### The arena

- A sphere of radius 200, drawn as a faint blue wireframe. Stars, three nebula clouds, and three planets are backdrop. They are not obstacles.
- About 80 spinning asteroids. Flying into one pushes you off it. Asteroids do **not** block shots, so they are not cover.
- Near the wall the ship is steered back toward the center. Closer still, a **Boundary — turn back** warning flashes. You cannot leave the sphere.
- Ships that get within 5 of each other are pushed apart, so you cannot sit inside the enemy.
- Hits flash the hull, kick the camera, and throw sparks. A kill bursts into fire and debris. Taking a hit tints the screen red.

### HUD

- Left: your ship name, weapon, health bar, and health numbers. The bar is green, yellow under half, red under a quarter.
- Right: the enemy ship and its health.
- Top center: bot difficulty and the round timer.
- Bottom: your current speed, and a hint for whichever steering mode is active (mouse or arrow keys).
- Center: the crosshair. A small blue ring follows the mouse cursor while mouse steering is on.
- Red box: the enemy, with distance under it, while they are on screen. If they are off screen or behind you, a red arrow at the edge points toward them.

### Bot difficulty

The bot uses the same ships and weapons you do. Difficulty scales its aim, guns, hull, and how it flies. Medium is the default.

| | Easy | Medium | Hard |
| --- | --- | --- | --- |
| Aim | Wide misses | Some error | Very tight |
| Fire rate | 75% | 100% | 125% |
| Damage | 70% | 100% | 120% |
| Hull | 85% | 100% | 115% |
| Turn | 75% | 100% | 125% |
| Speed | 90% | 100% | 108% |
| Weave | Light | Medium | Heavy |
| Holds you in its sights before the first shot | 0.9 s | 0.45 s | 0.12 s |
| Boosts to catch you when far | No | Yes | Yes |
| Approach | Straight at you | Comes in from the side | Wider side approach |

A Hard enemy Ravager, for example, has 15% more hull and hits 20% harder than the card on the menu. Easy is the same ship, but softer, slower, and a poor shot.

## Strategy

### The one rule that wins fights

The bot can only shoot what is in front of its nose, and only after it has held you there for its lock time. You can only deal real damage while the red box sits on your crosshair. **Get behind it and stay there.** On its tail you are shooting it, and it is not shooting you.

### How the bot flies, and how to punish it

- It tries to sit on **your** tail. It aims a little behind your ship, and when it is close behind you it slows down (to about half speed when it is very close) so it does not overshoot.
- If it does pass in front of you and gets inside 16 units, it breaks off for about a second. That is your moment to turn onto its new heading and take the tail.
- On Medium and Hard, while it is still far and in front of you, it does not come straight in. It picks a side and approaches toward a point behind you, offset to that side, and it picks a new side every few seconds. It also weaves. Turn to meet that angle so your nose stays on it. Do not fly a straight line at a Hard bot and hope.
- When it is far and the difficulty allows it, it boosts to close. Easy never boosts.
- If it drifts near the arena wall it turns back inward. A bot stuck on the boundary is an easy target, and so are you if you ride the wall: the arena turns you, and your guns leave the target.
- It will not shoot until you have been in its forward cone for the lock time in the table above. Easy gives you almost a second to leave its sights. Hard shoots almost as soon as it can see you. Breaking its line of sight, even briefly, resets that timer.

### How to fly

- **Hold a steady nose.** Shots lead the target only while it is in the cone. Jerking the mouse dumps the next shot into empty space. That barely matters for the Falcon and the Viper. It matters a lot for the Tempest, the Ravager, and the Wraith, because you then wait out a long reload while looking at nothing.
- **Mouse for aim, arrows for a hard turn.** Mouse steering is proportional, so small corrections stay small. Arrow keys slam the stick to the stop. Use them to whip around when the bot overshoots, then go back to the mouse (just move it) to settle the crosshair.
- **W** when you are out of range or the enemy is running. **S** when you are already on a slower ship and want to keep the red box glued to the crosshair instead of flying past.
- **Roll** does not point the guns. It banks the ship. Use it to change how you present, not to aim.
- Stay off the blue wireframe. The boundary warning means you are about to be turned around.
- Asteroids shove you off line. Give them room when you are trying to hold a shot. Do not hide behind them. Bullets pass through.

### How to fly each ship

**Falcon.** The all-rounder. Keep the crosshair on the box and take the fight at medium range. You do not need to dive in, and you do not fall apart in a head-on the way the Viper does. Best first ship, and a safe pick against Easy and Medium.

**Viper.** You win by being behind them, not by trading hits. Hull 70 dies fast, especially against a Ravager bolt or a Hard bot. Use the speed (42, fastest in the fleet) to take the tail, brake so you do not flash past, and let the twin guns work from close range where the spread still hits. Against Easy you can be sloppy. Against Hard, one head-on pass is often the whole fight.

**Tempest.** Close the distance before you care about damage. At long range the fan is a light show. Inside a short range most of the five bolts connect and you out-damage every other ship. Boost in, brake when the box is large on screen, and hold still enough that the next fan is aimed. You are a poor sniper and a strong brawler.

**Ravager.** You are the slowest ship and the one that wins a fair trade. Hull 140 soaks a lot of Viper and Falcon fire. The mortar is slow, so hold your heading and let the lead marker do the work. You do not need a perfect hit: a bolt that passes close still blasts. Do not swing off the target. A missed mortar is almost a full second of you not shooting. Against a Viper, do not chase it in a turning contest. Make it come to you, or boost only to keep it in the forward cone. Against Hard, a head-on still hurts, because that bot hits harder and aims well. Prefer to take an angle and keep firing while it weaves.

**Wraith.** Get the box on the crosshair, launch, then you are allowed to turn, because the missile keeps chasing. Do this from medium range. From the far edge of the arena the missile is slow enough that a boosting enemy can run out the clock on it, and if you launch while looking away it will not chase at all. You are fast enough (38) to take the tail against a Ravager or a Tempest. You should not stand in front of a Ravager and trade, because one mortar out-damages one missile and their hull is much thicker.

### Picking a ship against the bot

You do not choose the enemy ship. Glance at the name on the right of the HUD as soon as the round starts and fly the plan for that matchup.

- **Against a Viper:** it will try to run around you and sit on your tail. Cut throttle and turn hard when it closes so it overshoots. Falcon, Ravager, and Wraith all punish a Viper that flies in a straight boost. Do not chase it with a Ravager.
- **Against a Ravager:** do not fly straight at it. One mortar deletes a third of a Viper and a serious chunk of everyone else, and the blast still hurts on a near miss. Take the side or the tail. Viper and Wraith are the ships that can get there. Tempest wants to be close, which is where the mortar is most lethal, so brake and strafe the nose off its line rather than sitting in front of the barrel.
- **Against a Tempest:** stay at range if you are in a Falcon or a Wraith. Its fan falls apart before it reaches you. If you are in a Tempest yourself, the closer ship wins the fan fight, so be the one who gets there second and already aimed.
- **Against a Wraith:** missiles are slow and only launch once it has a lock. Leave its nose, even for a moment, and the lock timer resets. A hard turn when you see the missile leave beats trying to outrun it in a straight line. Shooting the missile does nothing. It is not a target. Kill the ship.
- **Against a Falcon:** no trick. It aims steadily and hits at any range. The tail plan is the whole plan. Out-turn it with a Viper, or outlast it with a Ravager.

### Difficulty, in one line each

- **Easy.** It comes straight at you, aims badly, waits almost a second before shooting, and never boosts. Circle off its nose and shoot it. A head-on is fine in anything except a badly aimed Tempest.
- **Medium.** It comes in from the side, weaves, boosts to close, and shoots after about half a second on target. Turn early so you meet that side approach already aimed, then take the tail when it tries to pass.
- **Hard.** It aims tightly, shoots almost immediately, hits harder, turns faster, and weaves hard on a wide approach. Do not trade head-on. Viper or Wraith onto the tail, brake, and hold the crosshair. A Ravager can still win if you make it miss the mortar window and keep your own mortar on it, but you will lose a standing duel.

## Run it on your computer

1. Open this folder.
2. Double-click `index.html`. It opens in Chrome, Edge, or Firefox.
3. Pick a ship, choose Easy, Medium, or Hard, and click **Launch** (or press Enter).

## Files

- `index.html` — page, menu, HUD, and game-over screen
- `style.css` — layout for the menu and HUD
- `js/ships.js` — the five ships, their weapons, difficulty numbers, and the ship models
- `js/game.js` — flight, firing, health, camera, and HUD
- `js/bot.js` — how the enemy steers, weaves, and decides to shoot
- `js/world.js` — stars, nebula, planets, asteroids, and the arena boundary
- `js/effects.js` — shots, missiles, sparks, and explosion debris
- `js/main.js` — menu, ship select, and the render loop
- `lib/three.min.js` — Three.js r128 (MIT)
