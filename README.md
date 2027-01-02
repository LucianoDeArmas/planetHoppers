# Planet Hoppers

[Play Planet Hoppers](https://lucianodearmas.github.io/planetHoppers/)

Start on Haven Station, drop to Verdant and build a factory that can fuel a rocket. Each new world has a different mineral. Connect your outposts, design the right vehicle for each hop, then bring Sol fuel back to Haven.

Open `index.html` in a current browser with WebGL enabled to play offline. Keep the project folders together. All models, fonts, sounds and code are local. No install, build step or server is needed to play.

## Your first launch

1. **Choose a cargo kit.** Builder starts with 24 alloy and 8 MW. Power gives you 20 alloy and 12 MW. Launch the pod from the station.
2. **Make alloy.** Place a drill rig on orange iron. Build a smelter and a press. Select **Belt** or press **B**, choose an output, then choose an input. Connect the drill to the smelter, the smelter to the press, and the press to the launchpad. Each connection is a separate conveyor.
3. **Make fuel.** Belt a drill on blue ice into a fuel plant. Send the output to the launchpad, command pod or a depot. The plant starts with a blend of 6 Rime and 4 Flare per batch. You can also select one fuel in the plant.
4. **Supply power.** Both starter lines need 12 MW together. If you brought the Builder kit, add a solar array. Power shortages slow connected equipment.
5. **Assemble your rocket.** Open Rocket and choose tank sections and booster pairs. The first flight to Cinder works with one tank, no side boosters, 60% Rime and 40% Flare.
6. **Test and fly.** Check range, thrust and heat. Test burns cost nothing. Launch when the checks pass. During flight, hold Boost to heat the chamber and release to cool it. Time in the green band earns bonus alloy. Navigation is automatic.

## Building in first person

You land facing a deposit. Press **E** to equip a drill and **E** again to place it. Or press **Q** with empty hands for the full build menu. The numbered keys work directly. Use **Tab** for mouse look or drag the view. **WASD** moves while you aim. The build tool projects the selected machine onto the square under the crosshair.

- **Cyan** means ready. **Amber** warns about power. **Red** means placement is blocked. Step back if you are standing on the site.
- **Click** or press **E** to build. The same tool stays equipped for another placement. Scroll to rotate. Middle-click an existing machine to copy its type and rotation.
- Press **B** and aim at a machine. Confirm its output, then aim at the next machine and confirm its input. You can also aim at the ground and confirm each bend along the way. **Q** switches belt height after you choose an output.
- **Right-click** undoes a bend, clears a selected output or puts away the tool. Press **Esc** to release mouse look or cancel. With empty hands, use **E** on equipment to inspect or upgrade it.
- **F** equips the dismantling tool. Aim to see the alloy refund and the number of connected belts. Hold the left mouse button or **E** to remove the target. Release early or look away to cancel.
- **C** or **Mission assist** selects the next mission tool and aims at a suggested location. For a conveyor, it picks the output and faces the input. Check your aim and confirm the placement yourself. If a machine blocks the view, move to a clearer spot.
- **Touch controls** work with a thumb on the movement stick and a swipe elsewhere to aim. Tap **Build**, choose a blueprint, then tap the prompt below the crosshair. Use the top-left rotation, belt height and cancel buttons. Hold the dismantle prompt to recover equipment.

Press **V** or select the helmet button to switch to the overhead view. The browser remembers your choice. Overhead, the mission card offers **Build here** or a suggested belt destination, and you can click any other legal square instead.

## Factory controls

- **Route belts.** A free Mk 1 belt moves up to 150 items per factory minute. Click open squares to add bends before choosing an input. After picking the source, switch **Ground** to **Raised** to cross another belt. Switching heights clears bends. A crossing keeps both lanes independent.
- **Expand.** Open **Build** or the overhead **More** menu. A splitter shares one input across up to three outputs, skipping blocked lanes. A merger joins up to three belts. Place either directly on a ground belt to insert it. The input section keeps the original upgrade and the new output starts at Mk 1.
- **Find bottlenecks.** Select a machine to see its recipe, buffer levels and nominal rates at current power. Switching recipes restarts the cycle. Select a connected belt to inspect the cargo and delivery count. A full input backs up the supply line. Upgrade a belt or machine for double speed at each tier.
- **Use storage.** The launchpad, pod and receiving depots share inventory across worlds. Stored alloy and fuel are available for rockets. To return raw materials to production, set a disconnected depot to iron, ingots or a local mineral, then connect it to a processor. Each shared bin holds 999 units. Excess deliveries are discarded.
- **Manage power.** The pod, launchpad and solar arrays supply machines up to five squares away. Power poles extend the grid. A disconnected machine stops. A connected machine slows down when demand exceeds supply.
- **Rebuild.** Select a machine or belt to dismantle it. Removing a machine also removes its attached belts. Cargo and spent alloy return to storage up to the bin limit. The launchpad and command pod stay in place.

## Research and the tech tree

Tap the atom in the top bar or press **K** on a planet. Verdant gives you 6 research points (RP), enough for one starting technology. Choose **Deep drills** for more material, **Solar cells** for extra grid power or **Light hulls** for a lighter rocket.

Earn 6 RP for each first landing, 1 RP for every 50 combined units of alloy and fuel produced across all outposts, and 10 RP for your first return to Haven. The progress bar tracks the next production reward. Factories keep running in the tech tree. The orange dot on the counter means you can afford an available technology.

Select a technology to see its effect and cost. The arrow keys move between technologies. Choose **Research** to spend your points. Unlocks apply across the expedition, including to factories and rockets already built. Older saves receive credit for previous exploration and production.

| Branch | Verdant · 6 RP | Cinder · 10 RP | Borealis · 14 RP |
| --- | --- | --- | --- |
| Industry | Deep drills mine 3 units per cycle | Hot forging produces 4 alloy from 2 ingots | Recovery returns half the frame’s alloy on arrival |
| Energy | Solar cells raise Mk 1 output to 15 MW | Catalysts cut fuel plant input to 2 minerals | Cryogenics cuts heat by 12 percentage points |
| Flight | Light hulls cut dry mass by 15% | Turbopumps add 15% thrust | Ion engines add 12% range |

Follow each branch from left to right in this table. Reach Umbra and finish all three branches to research the **Shuttle network** for 18 RP. On the star map, choose **Shuttle** to visit a known outpost for free. Choose the planet itself to plan a rocket flight. Rockets are still needed to discover planets and return to Haven.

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
| Move | WASD, arrow keys, touch stick or tap open ground |
| Switch between overhead and first person | V or the helmet button |
| Sprint / jump on a planet | Hold Shift / press Space |
| Place or interact at the crosshair | E or click |
| Mouse look / release pointer | Tab |
| Build menu / mission assist | Q with empty hands / C |
| Dismantle | F, then hold E or left-click |
| Copy a machine | Middle-click |
| Look around, orbit or rotate the rocket in the lab | Drag |
| Pan overhead | Shift-drag, middle mouse drag or two fingers |
| Zoom overhead | Wheel, pinch or + and − |
| Center overhead | C |
| Drill rig, smelter, press, fuel plant, solar array | 1, 2, 3, 4, 5 |
| Splitter, merger, depot, power pole | 6, 7, 8, 9 or Build |
| Start a conveyor | B |
| Rotate equipment or switch belt height | Q while equipped or scroll to rotate in first person |
| Undo a bend | Backspace or right-click |
| Rocket lab | R or select the launchpad |
| Tech tree | K or tap the atom in the top bar |
| Star map | G or select the world name |
| Inventory | I or select the resource bar |
| Cycle factory time | T or the speed button |
| Launch pod or boost in orbit | Space or the on-screen button |
| Manual / sound | H / M |
| Cancel placement, close a panel or pause during play | Escape |

Progress saves in this browser on this device. The live site and a local file have separate saves. Interrupted flights restore the pre-launch checkpoint. Factories run while the game is active and unpaused. The settings menu offers reduced motion, economy graphics and a confirmed save reset. Keep exploring after the return to Haven to revisit the factories you built.

When you open an older save, the game keeps a backup in the same browser. It preserves your equipment, research and flight progress, adds presses, and routes conveyors where space permits. Check any line with a disconnected input or output after conversion.

## Development

The game uses plain browser scripts. `js/logistics.js` simulates power, production and conveyors. `js/sim.js` holds the simulation, research and flight rules. `js/game.js` handles controls, scene transitions and persistence. `js/hud.js` and `js/research.js` build the interface. `js/factory.js` generates equipment, tracks and cargo. `js/surface.js` runs the surface cameras, movement and placement previews. `js/builder.js` renders the hologram and construction tool.

With Node.js available, run `node --test tests/simulation.cjs` for simulation checks. The optional `node tests/browser.cjs` campaign test and `node tests/construction.cjs` first-person test use Chrome and `playwright-core`. Set `PLAYWRIGHT_CORE` to the module directory if it is installed elsewhere. Set `GAME_URL` to run the same checks against a hosted build. It uses an isolated browser profile.

## Credits

- [Three.js](https://threejs.org/) r159, distributed under the [MIT License](lib/three.LICENSE.txt).
- [Barlow](assets/barlow.LICENSE.txt) and [Exo 2](assets/exo-2.LICENSE.txt), distributed under the SIL Open Font License.
- Planet Hoppers models, shaders, toolbar renders and procedural sound effects were made for this game.
