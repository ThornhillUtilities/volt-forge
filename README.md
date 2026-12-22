# VOLT FORGE

A 16-bit pixel-art energy generation incremental clicker game styled after `IRON ARC`. Start with a humble Copper Hand Crank and build an animated power complex all the way up to Coal Steam Plants, Wind Farms, Solar Mirror Arrays, Geothermal Boreholes, Nuclear Reactors, Tokamak Fusion Cores, Antimatter Annihilators, and an Orbital Dyson Swarm.

## Play Locally

Zero build step or dependencies required — open `index.html` directly in a browser or serve locally:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Features

- **Living 16-Bit Power Plant Canvas**: Every generator tier you build appears and animates on the skyline, connected by power pylons carrying live pixel energy pulses to an electrifying city horizon.
- **Interactive Hand Crank & RPM Momentum**: Click the canvas, press the Crank button, or hit `[SPACE]` to spin up flywheel RPM (scaling your click multiplier) and evolve your manual rig from a Hand Crank through a Flywheel Dynamo, Tesla Coil Tap, and Zero-Point Inductor.
- **10 Escalating Generator Tiers**: Clockwork Crank Rig, Hydro Waterwheel, Coal Steam Plant, Wind Turbine Farm, Solar Mirror Array, Geothermal Borehole, Nuclear Fission Reactor, Tokamak Fusion Core, Antimatter Annihilator, and Orbital Dyson Swarm.
- **Turbine Overclock & Thermal Sweet-Spot**: Push Overclock above 100% for massive output while balancing Core Heat — stay in the 65%–90% Sweet Spot for bonus output or Vent Heat (`[V]`) to avoid a Thermal Scram.
- **Grid Modes, Overdrive & Surge Orbs**: Switch between 4 Grid Modes (`STD`, `CRANK+`, `CAP+`, `GRID+`), unleash 5x+ Capacitor Overdrive (`[E]`), and click drifting Plasma Surge Orbs on the canvas for lightning-bolt payouts.
- **Megaprojects, Contracts, Weather & Quantum Ascension**: Channel power into 8 permanent Megaprojects, adapt to dynamic Weather shifts (Gale Winds, Solar Flare, Thunderstorm, Peak Demand), complete rotating Contracts, and Ascend for Quantum Cores to unlock an 8-node permanent Tech Tree.
- **16-Bit Web Audio Synth & Chiptune BGM**: Toggleable 16-bit chiptune soundtrack and procedural retro sound effects.

## Run Tests

```bash
node tests/simulation.test.js
```
