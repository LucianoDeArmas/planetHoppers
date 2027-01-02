# Planet Hoppers

[Play Planet Hoppers](https://lucianodearmas.github.io/planetHoppers/)

Start on Haven Station, drop to Verdant and build a factory that can fuel a rocket. Each new world has a different mineral. Connect your outposts, design the right vehicle for each hop, then bring Sol fuel back to Haven.

Open `index.html` in a current browser with WebGL enabled to play offline. Keep the project folders together. All models, fonts, sounds and code are local. No install, build step or server is needed to play.

## Your first launch

1. **Choose a cargo kit.** Builder starts with 24 alloy and 8 MW. Power gives you 20 alloy and 12 MW. Select **Pilot pod** at the station to steer your first descent, or **Guided** for an automatic landing.
2. **Make alloy.** Place a drill rig on orange iron. Build a smelter and a press. Select **Belt** or press **B**, choose an output, then choose an input. Connect the drill to the smelter, the smelter to the press, and the press to the launchpad. Each connection is a separate conveyor.
3. **Make fuel.** Belt a drill on blue ice into a fuel plant. Send the output to the launchpad, command pod or a depot. The plant starts with a blend of 6 Rime and 4 Flare per batch. You can also select one fuel in the plant.
4. **Supply power.** Both starter lines need 12 MW together. If you brought the Builder kit, press **P** and add a solar array or a wind turbine with at least two clear sides. Power shortages slow connected equipment.
5. **Assemble your rocket.** Open Rocket and choose tank sections and booster pairs. The first flight to Cinder works with one tank, no side boosters, 60% Rime and 40% Flare.
6. **Test and fly.** Check range, thrust and heat. Test burns cost nothing. When the checks pass, choose **Fly rocket** to pilot the ship or **Guided** for an automatic route.

## Pilot a flight

Choose **Flight school** on the title screen or press **L** at a factory. Pick a planet and practice a landing above its pad or take a loaner on a full flight from that world. A Solara departure ends with docking at Haven. Practice leaves your expedition and its stock alone.

### A first trip to Cinder

1. **Climb.** In Flight school, choose **Verdant → Full flight**. Leave the camera on Chase and stabilization on Level. Hold **Space** or **Thrust** until you reach about 35 m. The camera turns to face the route.
2. **Turn and coast.** Keep thrusting and tilt forward with **W** or the stick. Release both when **Closing** reaches about 40 m/s. The dashed line predicts the path with the engine off. Gravity keeps bending it.
3. **Brake.** When the prompt says **Slow down**, tilt back with **S**. Give the rocket a moment to turn, then burn until closing speed is near zero and release. Holding **B** also turns against your motion and brakes to a hover. Hovering costs fuel.
4. **Land.** The map switches to a top-down radar near the target. Aim for the teal circle. Use short upward burns to ease down, watching the **Vertical**, **Drift** and **Tilt** readouts. The starter rocket needs at most 6 m/s down, 4.5 m/s sideways and 18° of tilt. The pod tolerates 7 m/s down. Drift fuel increases the rocket’s drift and tilt limits. On a planet a gentle landing off the pad still counts. The closer you land to the centre, the more bonus alloy you earn. Use the marked deck to dock at Haven.

**Closing** measures horizontal speed toward the target pad. A negative number means you are moving away. Vertical speed and drift are relative to the nearest world. The round instrument shows your orientation. A green marker shows your direction of travel. An orange crossed marker points against it. Open the map to check your predicted closest approach and remaining change in speed (Δv).

### Flight controls

| Action | Keyboard or pointer |
| --- | --- |
| Full power while held | Space or Thrust |
| Steer relative to camera | WASD, arrows or the stick |
| Increase / decrease sustained throttle | Shift / Ctrl or drag the throttle |
| Set full / cut engine | Z / X |
| Brake to a hover / follow the flight plan | Hold B / hold F, or hold Brake / Assist |
| Cycle Level, Hold, Prograde, Retrograde | C or the mode button |
| Toggle landing gear / separate boosters | G / J |
| Rotate the view / zoom | Drag or Q and E / pinch, wheel or + and − |
| Chase, Orbit or overhead landing camera | V or the camera button |
| Expand or close the trajectory map | M or tap the map |
| Cycle 1×, 2× and 4× flight speed | T or the speed button |
| Pause, see controls, retry or revert | Escape or the pause button |

**Level** rights the rocket when you release the stick. **Hold** preserves your chosen angle. **Prograde** points along your velocity and **Retrograde** points against it. Boosters separate and landing legs deploy automatically unless you take over. Assist uses your engines and remaining fuel. Release it to take control at any point.

Flights use miniature worlds at fixed positions for each route. Both gravity wells pull on the ship. Atmospheric drag, surface shape, live mass, engine thrust and remaining propellant affect your trajectory. Distances, accelerations and fuel use are scaled for short flights. **Guided** remains available at the station and in Rocket Lab. In a guided rocket burn, hold Boost to raise chamber heat and release to cool. Time in the green earns alloy.

The game keeps the pre-launch save until you land. A missed landing can be retried for free. On an incoming pass with enough fuel and height you can also retry the approach. Reverting restores the factory and assembled rocket as they were at launch. A successful landing commits the trip once.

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
- **Manage power.** The pod, launchpad and generators supply machines up to five squares away. Power poles extend the grid. A disconnected machine stops. A connected machine slows down when demand exceeds supply.
- **Rebuild.** Select a machine or belt to dismantle it. Removing a machine also removes its attached belts. Cargo and spent alloy return to storage up to the bin limit. The launchpad and command pod stay in place.

## Power sources

Press **P** to compare demand and supply, or open **Inventory → Build power sources**. The command pod and launchpad share a base supply of 8 MW, or 12 MW with the Power kit. The grid is local to each planet. Every active generator reaches five squares. A connected power pole extends that reach by another five.

| Source | Key | Alloy | Mk 1 output | Where to use it |
| --- | --- | --- | --- | --- |
| Solar array | 5 | 4 | 9 MW | Steady power anywhere. Solar cells research raises output to 15 MW. |
| Wind turbine | 0 | 3 | 2–6 MW | Keep its four sides clear. Each open side adds 1 MW. Deposits and buildings block wind. Belts can run alongside. |
| Geothermal | J | 6 | 13 MW | Place on the highlighted outer edge of the build area for steady power. |
| Fuel generator | N | 5 | 20 MW | Feed any propellant by conveyor. A canister lasts ten factory seconds. |
| Power pole | 9 | 1 | 0 MW | Connect distant equipment to your existing sources. |

Try a drill on ice, a fuel plant and a splitter. Connect one output to a fuel generator and another to the launchpad. The generator can hold four spare canisters. Pause it to save fuel. A generator that runs dry stops powering nearby machines, so keep the drill and plant in reach of another source. Inspect a generator to upgrade its output and check **Inventory** for live production by source.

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

## 2D engine lab

Set tank sections and booster pairs in **Rocket Lab**. Then press **X** on the surface or choose **2D engine lab**. On smaller screens use **Diagram**, **Fuel lines** and **Parts**.

1. Pick an **injector**, **chamber** and **nozzle**. You can tap a part in the drawing to cycle it or drag a part from the list onto the matching slot. The 27 combinations trade speed, thrust, mass, heat and cost.
2. Slide valves in five-percentage-point steps. The total stays at 100%. Lock a share to keep it fixed while adjusting the rest. Select a fuel name to see its effect. Quantities show stored liters followed by required liters.
3. Drag each tank to **Main** for direct thrust or **Loop** to cool the chamber first. You can also tap the route button on a fuel line. The loop returns fuel to the chamber. Heat reduction depends on the fuel and its share. Routing every line through the loop costs 18 percentage points of engine thrust.
4. **Test burn** is free. Check range, thrust-to-weight and heat. **Reset** restores the design you opened. Escape discards the draft. **Apply design** saves your changes and returns to Rocket Lab. Assembly charges alloy for the hardware and credits the old frame. Changing only the mix or routes is free. Launch spends the fuel.

Try **Twin jet**, **Ice jacket** and **Expansion bell** on Verdant with one tank and no boosters. Set 45% Rime, 40% Flare and 15% Wisp. Send Rime through the cooling loop. Compare the gauges before and after switching to the short bell.

## Propellants

Select a connected **Fuel plant** to change recipes. It uses the local mineral. A single standard fuel produces 8 L per cycle. The special recipe on each planet makes 6 L. Verdant’s default **Blend** gives 6 L of Rime and 4 L of Flare together. Send fuel to storage to use it on any planet.

| World | Mineral | Fuel | Propulsion effect |
| --- | --- | --- | --- |
| Verdant | Ice | Rime | Runs cool. A 60% Rime / 40% Flare blend gets 8% extra exhaust speed. |
| Verdant | Ice | Flare | High liftoff thrust at the cost of heat and range. |
| Verdant | Ice | Wisp | The Wisp portion weighs 40% less. Easier liftoff with less range. |
| Cinder | Firestone | Magma | Strong thrust and longer range than Flare. Needs cooling. |
| Cinder | Firestone | Kick | Increases side booster thrust by up to 50%. Requires boosters. |
| Borealis | Frostglass | Polar | Efficient long burns and the strongest cooling loop, with less lift. |
| Borealis | Frostglass | Drift | Widens the green orbital boost band by up to 20 percentage points. |
| Umbra | Void shard | Pulse | Powerful hot plasma. A 60% Polar / 40% Pulse mix gains 5% exhaust speed and sheds 8 heat. |
| Umbra | Void shard | Arc | Each other fuel adds 15% exhaust speed times the Arc share, up to four partners. |
| Solara | Sunstone | Sol | High exhaust speed and moderate heat for the return to Haven. |
| Solara | Sunstone | Helio | Each tank after the first adds up to 6% exhaust speed. |

Bonuses scale with each fuel’s share. **Suggested design** loads a working frame, standard engine and blend for your destination. Recycling an assembled rocket returns the alloy spent on the frame and parts.

The game uses fictional propellants and a simplified rocket equation. Its range readout is a velocity budget in m/s. Loaded mass, local gravity and the fuel blend affect lift. Launch requires thrust-to-weight of at least 1.10, heat at or below 100%, the route’s velocity budget and enough stored fuel.

## Station and factory controls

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
| Power menu | P or Inventory → Build power sources |
| Wind turbine, geothermal, fuel generator | 0, J, N |
| Start a conveyor | B |
| Rotate equipment or switch belt height | Q while equipped or scroll to rotate in first person |
| Undo a bend | Backspace or right-click |
| Rocket lab | R or select the launchpad |
| 2D engine lab | X or the 2D engine lab button in Rocket Lab |
| Tech tree | K or tap the atom in the top bar |
| Star map | G or select the world name |
| Inventory | I or select the resource bar |
| Cycle factory time | T or the speed button |
| Pilot the pod / boost on a guided burn | Space or the on-screen button |
| Flight school | L on the title screen or at a factory |
| Manual / sound | H / M |
| Cancel placement, close a panel or pause during play | Escape |

Progress saves in this browser on this device. The live site and a local file have separate saves. Interrupted flights restore the pre-launch checkpoint. Factories run while the game is active and unpaused. The settings menu offers reduced motion, economy graphics and a confirmed save reset. Keep exploring after the return to Haven to revisit the factories you built.

Saves with six fuels retain the existing blend, frame, inventory and research. New fuel quantities start at zero. The original engine stays available at no extra cost.

When converting a save from before the conveyor update, the game keeps a backup in the same browser. It preserves your equipment, research and flight progress, adds presses, and routes conveyors where space permits. Check any line with a disconnected input or output after conversion.

## Development

The game uses plain browser scripts. `js/logistics.js` simulates power, production and conveyors. `js/sim.js` holds the simulation, research and route rules. `js/flight.js` integrates the flight physics. `js/airspace.js` renders the ship and worlds. `js/cockpit.js` handles guidance, instruments and pilot controls. `js/engine.js` defines engine hardware and fuel routing. `js/workshop.js` draws and controls the 2D engine lab. `js/game.js` handles controls, scene transitions and persistence. `js/hud.js` and `js/research.js` build the interface. `js/factory.js` generates equipment, tracks and cargo. `js/surface.js` runs the surface cameras, movement and placement previews. `js/builder.js` renders the hologram and construction tool.

With Node.js available, run `node --test tests/simulation.cjs tests/workshop.cjs tests/flight.cjs` for simulation checks. The optional `node tests/browser.cjs` campaign test, `node tests/construction.cjs` first-person test, `node tests/workshop-browser.cjs` engine and power test and `node tests/flight-browser.cjs` piloting test use Chrome and `playwright-core`. Set `PLAYWRIGHT_CORE` to the module directory if it is installed elsewhere. Set `GAME_URL` to run the same checks against a hosted build. Each browser test uses an isolated profile.

## Credits

- [Three.js](https://threejs.org/) r159, distributed under the [MIT License](lib/three.LICENSE.txt).
- [Barlow](assets/barlow.LICENSE.txt) and [Exo 2](assets/exo-2.LICENSE.txt), distributed under the SIL Open Font License.
- Planet Hoppers models, shaders, toolbar renders and procedural sound effects were made for this game.
