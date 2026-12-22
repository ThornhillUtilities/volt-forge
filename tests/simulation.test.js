'use strict';

const assert = require('assert');

// Load game modules in browser dependency order
require('../js/config.js');
require('../js/state.js');
require('../js/simulation.js');

const VF = globalThis.VF;

console.log('--- Running VOLT FORGE Energy Incremental Tests ---');

// 1. Formatting sanity checks
{
  assert.strictEqual(VF.formatEnergy(0), '0 J');
  assert.strictEqual(VF.formatEnergy(20), '20 J');
  assert.strictEqual(VF.formatEnergy(1500), '1.50 KJ');
  assert.strictEqual(VF.formatEnergy(2.5e6), '2.50 MJ');
  assert.strictEqual(VF.formatPower(140000), '140 KW');
  console.log('✓ SI Energy & Power formatting verified');
}

// 2. Starter cranking builds RPM, earns energy, and unlocks first Clockwork Crank Rig
{
  const state = VF.createInitialState();
  const sim = new VF.GridSimulation(state);

  assert.strictEqual(state.energy, 0);
  for (let i = 0; i < 16; i++) {
    sim.manualCrank(0.2, 0.5, false);
  }
  assert.ok(state.rpm > 60, `RPM should climb on rapid cranking, got ${state.rpm}`);
  assert.ok(state.energy >= 20, `16 cranks with RPM should afford first Crank Rig (20 J), got ${state.energy}`);
  assert.strictEqual(state.totalCranks, 16);

  const buyRes = VF.buyGenerator(state, 'crankRig', 1);
  assert.strictEqual(buyRes.ok, true, 'Should purchase first Clockwork Crank Rig');
  assert.strictEqual(state.generators.crankRig, 1);

  const stats = VF.computeStats(state);
  assert.ok(stats.totalWatts >= 0.5, `1 Crank Rig should yield at least 0.5 W, got ${stats.totalWatts}`);
  console.log(`✓ Starter crank & first generator verified (16 cranks -> ${state.energy.toFixed(1)} J left, ${stats.totalWatts.toFixed(2)} W)`);
}

// 3. All 10 generators scale cleanly in cost, output, and payback across 11+ orders of magnitude
{
  assert.strictEqual(VF.GENERATORS.length, 10, 'Should have 10 escalating generator tiers');
  const first = VF.GENERATORS[0];
  const last = VF.GENERATORS[VF.GENERATORS.length - 1];
  assert.ok(last.baseCost / first.baseCost >= 1e11, 'Tier 1 to Tier 10 must span >= 11 orders of magnitude');

  for (let i = 1; i < VF.GENERATORS.length; i++) {
    const prev = VF.GENERATORS[i - 1];
    const curr = VF.GENERATORS[i];
    assert.ok(curr.baseCost > prev.baseCost * 10, `${curr.name} cost must be >10x ${prev.name}`);
    assert.ok(curr.baseWatts > prev.baseWatts * 5, `${curr.name} watts must be >5x ${prev.name}`);
    const prevPayback = prev.baseCost / prev.baseWatts;
    const currPayback = curr.baseCost / curr.baseWatts;
    assert.ok(currPayback > prevPayback * 1.5, `${curr.name} payback should strictly increase`);
  }
  console.log('✓ All 10 generator tiers strictly escalate across 11+ orders of magnitude');
}

// 4. Bulk buy & Max buy math exactness
{
  const gen = VF.GENERATORS[0]; // base 20, mult 1.16
  const c1 = VF.getGeneratorCost(gen, 0);
  const c10 = VF.getGeneratorBulkCost(gen, 0, 10);
  assert.strictEqual(c1, 20);
  assert.ok(c10 > c1 * 10, 'Geometric bulk cost of 10 should exceed 10x single cost');
  const maxForC10 = VF.getMaxAffordableGenerators(gen, 0, c10);
  assert.strictEqual(maxForC10, 10, 'Max affordable at exact 10-unit cost should be 10');
  const maxForLess = VF.getMaxAffordableGenerators(gen, 0, c10 - 1);
  assert.strictEqual(maxForLess, 9, 'Max affordable 1 J short of 10-unit cost should be 9');
  console.log('✓ Bulk & Max generator purchase math verified');
}

// 5. Overclock, Sweet-Spot thermal bonus, Venting & Thermal Scram recovery
{
  const state = VF.createInitialState();
  state.generators.coalPlant = 5;
  const baseWatts = VF.computeStats(state).totalWatts;

  state.overclock = 175;
  const ocStats = VF.computeStats(state);
  assert.ok(ocStats.totalWatts > baseWatts * 1.7, '175% Overclock should boost watts by 1.75x');
  assert.ok(ocStats.heatGainRate > ocStats.coolRate, '175% Overclock with 0 cooling should accumulate heat');

  state.coreHeat = 75;
  const sweetStats = VF.computeStats(state);
  assert.strictEqual(sweetStats.isSweetSpot, true, '75% heat must be in Sweet Spot');
  assert.ok(sweetStats.totalWatts > ocStats.totalWatts * 1.18, 'Sweet Spot must grant +20% bonus');

  let scramFired = false;
  const sim = new VF.GridSimulation(state, {
    onThermalScram() {
      scramFired = true;
    },
  });
  for (let i = 0; i < 400 && !scramFired; i++) {
    sim.step(0.1);
  }
  assert.strictEqual(scramFired, true, 'Overheating to 100% must trigger Thermal Scram');
  assert.ok(state.scramTimer > 0, 'Scram timer must be active');
  assert.strictEqual(state.overclock, 100, 'Scram must reset overclock to safe 100%');

  const prevHeat = state.coreHeat;
  const vented = sim.ventHeat();
  assert.strictEqual(vented, true);
  assert.ok(state.coreHeat < prevHeat, 'Venting must drop core heat');
  console.log('✓ Overclock, Thermal Sweet-Spot, Scram & Vent mechanics verified');
}

// 6. Capacitor Overdrive activation & multiplier (no runaway double-stacking with Grid Tap!)
{
  const state = VF.createInitialState();
  state.generators.windFarm = 4;
  state.upgrades.gridTap = 5;
  const before = VF.computeStats(state);
  state.overdriveCharge = 100;

  const sim = new VF.GridSimulation(state);
  const ok = sim.triggerOverdrive();
  assert.strictEqual(ok, true);
  assert.strictEqual(state.overdriveCharge, 0);
  assert.ok(state.overdriveTimer >= 8);

  const during = VF.computeStats(state);
  assert.ok(
    during.totalWatts >= before.totalWatts * 2.4 && during.totalWatts <= before.totalWatts * 2.6,
    `Overdrive base multiplier should be ~2.5x (${before.totalWatts} -> ${during.totalWatts})`
  );
  // Ensure crank power during Overdrive scales by 2.5x (not 2.5^2 = 6.25x!)
  assert.ok(
    during.crankPower <= before.crankPower * 2.6,
    `Crank with Grid Tap must not double-stack Overdrive (${before.crankPower} -> ${during.crankPower})`
  );
  console.log('✓ Capacitor Overdrive 2.5x surge verified (no Grid Tap double-stack)');
}

// 7. Tech Lab multipliers & Cross-Generator Synergies
{
  const state = VF.createInitialState();
  state.generators.waterwheel = 10;
  state.generators.coalPlant = 5;
  state.energy = 1e6;
  state.runEnergy = 1e6;

  const beforeCoal = VF.computeStats(state).generatorRates.coalPlant.totalWatts;
  const synRes = VF.buyLabUpgrade(state, 'lab_hydro_coal_syn');
  assert.strictEqual(synRes.ok, true, 'Should unlock Hydro-Coal synergy with 5 Coal Plants');
  const afterCoal = VF.computeStats(state).generatorRates.coalPlant.totalWatts;
  assert.ok(
    Math.abs(afterCoal / beforeCoal - 1.2) < 0.01,
    `10 Waterwheels * 2% should boost Coal by +20%, got ${(afterCoal / beforeCoal).toFixed(3)}x`
  );
  console.log('✓ Tech Lab Cross-Generator Synergy verified');
}

// 8. Weather effects on Wind & Solar
{
  const state = VF.createInitialState();
  state.generators.windFarm = 3;
  state.generators.solarArray = 3;
  state.weatherId = 'calm';
  const calmWind = VF.computeStats(state).generatorRates.windFarm.totalWatts;
  const calmSolar = VF.computeStats(state).generatorRates.solarArray.totalWatts;

  state.weatherId = 'gale';
  const galeWind = VF.computeStats(state).generatorRates.windFarm.totalWatts;
  assert.ok(galeWind > calmWind * 1.4, 'Gale Winds must boost Wind Farm by +45%');

  state.weatherId = 'solar';
  const flareSolar = VF.computeStats(state).generatorRates.solarArray.totalWatts;
  assert.ok(flareSolar > calmSolar * 1.45, 'Solar Flare must boost Solar Array by +50%');
  console.log('✓ Dynamic Weather generator bonuses verified');
}

// 9. Megaproject Channeling & Permanent Reward
{
  const state = VF.createInitialState();
  state.generators.coalPlant = 20;
  state.focusedProjectIdx = 0; // Rural Microgrid (8,000 J)
  state.channelingProject = true;

  let completedProj = null;
  const sim = new VF.GridSimulation(state, {
    onMegaprojectComplete(mp) {
      completedProj = mp;
    },
  });

  const beforeGlobal = VF.computeStats(state).baseGlobalMult;
  for (let i = 0; i < 600 && !completedProj; i++) {
    sim.step(0.1);
  }
  assert.ok(completedProj && completedProj.id === 'mp_microgrid', 'Rural Microgrid should complete via channeling');
  const afterGlobal = VF.computeStats(state).baseGlobalMult;
  assert.ok(afterGlobal > beforeGlobal * 1.09, 'Completing Rural Microgrid must grant +10% permanent global bonus');
  console.log('✓ Megaproject channeling & permanent bonus verified');
}

// 10. Surge Orb spawning & zapping
{
  const state = VF.createInitialState();
  state.generators.coalPlant = 3;
  const sim = new VF.GridSimulation(state);
  sim._spawnSurgeOrb();
  assert.strictEqual(sim.surgeOrbs.length, 1);

  const energyBefore = state.energy;
  const res = sim.zapSurgeOrb(sim.surgeOrbs[0].id);
  assert.ok(res && res.payout > 0, 'Zapping Surge Orb must award energy');
  assert.strictEqual(sim.surgeOrbs.length, 0);
  assert.ok(state.energy > energyBefore, 'Energy must increase after zapping Surge Orb');
  console.log(`✓ Plasma Surge Orb zap verified (+${VF.formatEnergy(res.payout)})`);
}

// 11. Grid Ascension (Prestige) & Quantum Core Tech Tree
{
  const state = VF.createInitialState();
  assert.strictEqual(VF.canAscend(state), false);

  state.runEnergy = 2e9; // 2 GJ (4x the 500 MJ unlock)
  state.lifetimeEnergy = 2e9;
  assert.strictEqual(VF.canAscend(state), true);
  const expectedCores = VF.calculateAscensionCores(state);
  assert.ok(expectedCores >= 2 && expectedCores <= 6, `2 GJ should award 2-6 Quantum Cores, got ${expectedCores}`);

  const asc = VF.performAscension(state);
  assert.strictEqual(asc.ok, true);
  assert.strictEqual(state.quantumCores, expectedCores);
  assert.strictEqual(state.ascensions, 1);
  assert.strictEqual(state.generators.crankRig, 0);

  const techRes = VF.buyQuantumTech(state, 'qt_output');
  assert.strictEqual(techRes.ok, true, 'Should be able to spend Quantum Core on Zero-Point Harmonics');
  const postStats = VF.computeStats(state);
  assert.ok(postStats.corePassiveMult > 1, 'Earned Quantum Cores must grant passive multiplier');
  assert.ok(postStats.qtOutputMult >= 1.25, 'Zero-Point Harmonics Lv 1 must grant 1.25x multiplier');
  console.log(`✓ Grid Ascension & Quantum Core Tech Tree verified (+${expectedCores} cores)`);
}

// 12. Active Player Pacing Simulation (verify realistic progression — not trivially beatable!)
{
  const state = VF.createInitialState();
  const sim = new VF.GridSimulation(state);

  function botStep(seconds, clicksPerSec) {
    const dt = 0.25;
    const steps = Math.round(seconds / dt);
    let clickAcc = 0;

    for (let i = 0; i < steps; i++) {
      // Simulate realistic active player clicking
      clickAcc += clicksPerSec * dt;
      while (clickAcc >= 1) {
        clickAcc -= 1;
        sim.manualCrank(0.2, 0.5, false);
      }
      // Trigger Overdrive when ready
      if (state.overdriveCharge >= 100 && state.overdriveTimer <= 0) {
        sim.triggerOverdrive();
      }
      // Zap orbs
      if (sim.surgeOrbs.length > 0) {
        sim.zapSurgeOrb(sim.surgeOrbs[0].id);
      }
      sim.step(dt);

      // Buy affordable upgrades/generators greedily every second
      if (i % 4 === 0) {
        const stats = VF.computeStats(state);
        // Lab first
        for (const lab of VF.LAB_UPGRADES) {
          if (!state.labOwned[lab.id] && VF.isLabUnlocked(state, lab)) {
            VF.buyLabUpgrade(state, lab.id);
          }
        }
        // Crank upgrades if reasonably affordable
        for (const u of VF.CRANK_UPGRADES) {
          const lvl = state.upgrades[u.id] || 0;
          if (lvl < u.maxLevel) {
            const cost = VF.getUpgradeCost(u, lvl, stats.costDiscount);
            if (state.energy >= cost * 1.15) {
              VF.buyCrankUpgrade(state, u.id);
            }
          }
        }
        // Best ROI generator
        let bestGen = null;
        for (const g of VF.GENERATORS) {
          if (!VF.isGeneratorVisible(state, g)) continue;
          const cost = VF.getGeneratorCost(g, state.generators[g.id] || 0, stats.costDiscount);
          if (state.energy >= cost) {
            const score = g.baseWatts / cost;
            if (!bestGen || score > bestGen.score) bestGen = { id: g.id, score };
          }
        }
        if (bestGen) VF.buyGenerator(state, bestGen.id, 1);
      }
    }
  }

  // 2 minutes of active play (3 clicks/sec)
  botStep(120, 3);
  const s2 = VF.computeStats(state);
  console.log(
    `  [Pacing @ 2m] Era: ${s2.eraName} | Output: ${VF.formatPower(s2.totalWatts)} | Run Energy: ${VF.formatEnergy(state.runEnergy)}`
  );
  assert.ok(state.generators.nuclear === 0, 'Should NOT reach Nuclear in 2 minutes');
  assert.ok(state.generators.waterwheel > 0, 'Should reach at least Hydro Waterwheel within 2 minutes');

  // +8 minutes (10m total)
  botStep(480, 2);
  const s10 = VF.computeStats(state);
  console.log(
    `  [Pacing @ 10m] Era: ${s10.eraName} | Output: ${VF.formatPower(s10.totalWatts)} | Run Energy: ${VF.formatEnergy(state.runEnergy)}`
  );
  assert.ok(state.generators.dyson === 0, 'Should NOT reach Dyson Swarm in 10 minutes');
  assert.ok(state.generators.coalPlant > 0, 'Should reach Coal/Wind/Solar by 10 minutes');

  // +20 minutes (30m total)
  botStep(1200, 1);
  const s30 = VF.computeStats(state);
  console.log(
    `  [Pacing @ 30m] Era: ${s30.eraName} | Output: ${VF.formatPower(s30.totalWatts)} | Run Energy: ${VF.formatEnergy(state.runEnergy)}`
  );
  assert.ok(state.generators.dyson === 0, 'Dyson Swarm should require deeper progression / Ascensions, not 30m run 1');
  console.log('✓ Multi-stage active playthrough pacing curve verified!');
}

console.log('--- ALL VOLT FORGE TESTS PASSED! ---');
