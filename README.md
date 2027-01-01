# Planet Hoppers

[Play Planet Hoppers](https://lucianodearmas.github.io/planetHoppers/)

Start on Haven Station, drop to Verdant and build a factory that can fuel a rocket. Each new world has a different mineral. Connect your outposts, design the right vehicle for each hop, then bring Sol fuel back to Haven.

Open `index.html` in a current browser with WebGL enabled to play offline. Keep the project folders together. All models, fonts, sounds and code are local. No install, build step or server is needed to play.

## Your first launch

1. **Choose a cargo kit.** Builder starts with 24 alloy and 8 MW. Power gives you 20 alloy and 12 MW. Launch the pod from the station.
2. **Make alloy.** Select a Miner and place it on orange iron. Put a Foundry on an adjacent square. A belt appears automatically and speeds processing by 50%.
3. **Make fuel.** Put another Miner on blue ice and a Refinery next to it. Add a Solar array if your machines draw more power than the pod supplies.
4. **Assemble your rocket.** Open Rocket lab and choose tank sections and booster pairs. The first flight to Cinder works with one tank, no side boosters, 60% Rime and 40% Flare.
5. **Test and fly.** Check range, thrust and heat. Test burns cost nothing. Launch when the checks pass. During flight, hold Boost to heat the chamber and release to cool it. Time in the green band earns bonus alloy. Navigation is automatic.

Select a machine to inspect its production cycle, pause it, upgrade it or recycle it. The shared inventory connects every outpost. Edge-adjacent miners speed their matching processor. Other machines use drone delivery. Power shortages reduce output across that planet.

## Propellants

| World | Mineral | Fuel | Behavior |
| --- | --- | --- | --- |
| Verdant | Ice | Rime and Flare | Rime runs cool. Flare adds lift and heat. The pair gets a range bonus. |
| Cinder | Firestone | Magma | More thrust and range, with high chamber heat. |
| Borealis | Frostglass | Polar | Efficient long burns and cooling, with less lift. |
| Umbra | Void shard | Pulse | Powerful, hot plasma. Pair it with Polar for cooling and extra range. |
| Solara | Sunstone | Sol | High exhaust speed for the return to Haven. |

The tank cutaway shows the recipe. Valve settings move in five-percent increments. Once three fuels are available, lock an ingredient to keep its share fixed. Suggested design loads a workable combination for your destination. You can adjust it before assembly. Refits credit the old frame, and recycling recovers its alloy.

The game uses fictional propellants and a simplified rocket equation. Its range readout is a velocity budget in m/s. Loaded mass, local gravity and the fuel blend affect lift. Launch requires thrust-to-weight of at least 1.10, heat at or below 100%, the route’s velocity budget and enough stored fuel.

## Controls

| Action | Input |
| --- | --- |
| Move | WASD, arrow keys or tap open ground |
| Orbit the camera or rotate the rocket in the lab | Drag |
| Pan | Shift-drag, middle mouse drag or two fingers |
| Zoom | Wheel, pinch or + and − |
| Center the view | C |
| Miner, Foundry, Refinery, Solar array | 1, 2, 3, 4 |
| Rocket lab | R or select the launchpad |
| Star map | G or select the world name |
| Inventory | I or select the resource bar |
| Cycle factory time | T or the speed button |
| Launch pod or boost in orbit | Space or the on-screen button |
| Manual / sound | H / M |
| Cancel placement, close a panel or pause during play | Escape |

Progress saves in this browser on this device. The live site and a local file have separate saves. Interrupted flights restore the pre-launch checkpoint. Factories run while the game is active and unpaused. The settings menu offers reduced motion, economy graphics and a confirmed save reset. Keep exploring after the return to Haven to revisit the factories you built.

## Development

The game uses plain browser scripts. `js/sim.js` holds the simulation and flight rules. `js/game.js` handles controls, scene transitions and persistence. `js/hud.js` builds the interface. The other scene and model files generate the 3D world at runtime.

With Node.js available, run `node --test tests/simulation.cjs` for simulation checks. The optional `node tests/browser.cjs` test uses Chrome and `playwright-core`. Set `PLAYWRIGHT_CORE` to the module directory if it is installed elsewhere. Set `GAME_URL` to run the same checks against a hosted build. It uses an isolated browser profile.

## Credits

- [Three.js](https://threejs.org/) r159, distributed under the [MIT License](lib/three.LICENSE.txt).
- [Barlow](assets/barlow.LICENSE.txt) and [Exo 2](assets/exo-2.LICENSE.txt), distributed under the SIL Open Font License.
- Planet Hoppers models, shaders, toolbar renders and procedural sound effects were made for this game.
