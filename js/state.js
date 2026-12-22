(function (root) {
  'use strict';

  const VF = (root.VF = root.VF || {});

  function createInitialState() {
    const generators = {};
    for (const g of VF.GENERATORS) generators[g.id] = 0;

    const upgrades = {};
    for (const u of VF.CRANK_UPGRADES) upgrades[u.id] = 0;

    const megaprojectProgress = {};
    for (const mp of VF.MEGAPROJECTS) megaprojectProgress[mp.id] = 0;

    const quantumTech = {};
    for (const qt of VF.QUANTUM_TECH) quantumTech[qt.id] = 0;

    const state = {
      energy: 0,
      runEnergy: 0,
      lifetimeEnergy: 0,
      peakWatts: 0,

      totalCranks: 0,
      totalCrits: 0,
      totalOrbsZapped: 0,
      totalOverdrives: 0,
      playTime: 0,

      generators,
      upgrades,
      labOwned: {},
      milestonesClaimed: {},

      megaprojectProgress,
      megaprojectCompleted: {},
      focusedProjectIdx: 0,
      channelingProject: false,

      gridMode: 'balanced',
      overclock: 100,
      coreHeat: 0,
      scramTimer: 0,
      ventCooldown: 0,

      rpm: 0,
      overdriveCharge: 0,
      overdriveTimer: 0,

      weatherId: 'calm',
      weatherTimer: 45,

      autoCrankEnabled: false,
      autoBuyEnabled: false,
      buyMult: 1,

      quantumCores: 0,
      totalCoresEarned: 0,
      ascensions: 0,
      quantumTech,

      activeContract: null,
      contractsCompleted: 0,

      muted: false,
      musicEnabled: false,
    };

    state.activeContract = generateContract(state);
    return state;
  }

  function getTotalGeneratorCount(state) {
    let total = 0;
    for (const g of VF.GENERATORS) {
      total += state.generators[g.id] || 0;
    }
    return total;
  }

  function getHighestOwnedGenerator(state) {
    let highest = null;
    for (const g of VF.GENERATORS) {
      if ((state.generators[g.id] || 0) > 0) highest = g;
    }
    return highest;
  }

  function getWeatherDef(weatherId) {
    return VF.WEATHERS.find((w) => w.id === weatherId) || VF.WEATHERS[0];
  }

  function getModeDef(modeId) {
    return VF.GRID_MODES.find((m) => m.id === modeId) || VF.GRID_MODES[0];
  }

  function isModeUnlocked(state, modeDef) {
    return Math.max(state.runEnergy, state.lifetimeEnergy) >= modeDef.unlockEnergy;
  }

  function isGeneratorVisible(state, gen) {
    if (gen.unlockAt <= 0) return true;
    if ((state.generators[gen.id] || 0) > 0) return true;
    return state.runEnergy >= gen.unlockAt * 0.5 || state.energy >= gen.unlockAt * 0.5;
  }

  function isLabVisible(state, lab) {
    if (state.labOwned[lab.id]) return true;
    if (lab.reqGen) {
      return (state.generators[lab.reqGen] || 0) >= Math.max(1, Math.floor(lab.reqCount * 0.5));
    }
    if (lab.reqEnergy) {
      return state.runEnergy >= lab.reqEnergy * 0.4;
    }
    return true;
  }

  function isLabUnlocked(state, lab) {
    if (lab.reqGen) {
      return (state.generators[lab.reqGen] || 0) >= lab.reqCount;
    }
    if (lab.reqEnergy) {
      return state.runEnergy >= lab.reqEnergy;
    }
    return true;
  }

  function computeStats(state) {
    const u = state.upgrades;
    const qt = state.quantumTech;
    const weatherDef = getWeatherDef(state.weatherId);
    const modeDef = getModeDef(state.gridMode);

    // Cost discount from Modular Blueprints quantum tech (-5% per level)
    const costDiscount = Math.max(0.7, 1 - (qt.qt_cost || 0) * 0.05);

    // Thermal parameters
    const maxOverclock = 175 + (u.cryoCooler || 0) * 5;
    const clampedOverclock = Math.max(100, Math.min(maxOverclock, state.overclock || 100));
    const thermalTechLvl = qt.qt_thermal || 0;
    const sweetSpotMin = Math.max(54, VF.CONSTANTS.SWEET_SPOT_MIN - thermalTechLvl * 3);
    const sweetSpotMax = Math.min(95, VF.CONSTANTS.SWEET_SPOT_MAX + thermalTechLvl * 1.2);
    const isScram = (state.scramTimer || 0) > 0;
    const isOverdrive = (state.overdriveTimer || 0) > 0;
    const isSweetSpot =
      !isScram &&
      (state.coreHeat || 0) >= sweetSpotMin &&
      (state.coreHeat || 0) <= sweetSpotMax;

    const sweetSpotBonus = state.labOwned.lab_sweet_tuning ? 0.4 : 0.2;
    const thermalMult = isScram ? 0.25 : isSweetSpot ? 1 + sweetSpotBonus : 1.0;

    // Overclock multiplier (linear 1.0x at 100% up to 2.5x at 250%)
    const overclockMult = clampedOverclock / 100;

    // Megaproject permanent bonuses
    let mpGlobalBonus = 0;
    let mpCrankBonus = 0;
    let mpOverdriveBonus = 0;
    for (const mp of VF.MEGAPROJECTS) {
      if (state.megaprojectCompleted[mp.id]) {
        if (mp.bonusType === 'global') mpGlobalBonus += mp.bonusVal;
        if (mp.bonusType === 'crank') mpCrankBonus += mp.bonusVal;
        if (mp.bonusType === 'overdrive') mpOverdriveBonus += mp.bonusVal;
      }
    }

    // Quantum Core prestige multipliers (+10% passive per core, +25% per qt_output)
    const corePassiveMult = 1 + (state.totalCoresEarned || 0) * 0.1;
    const qtOutputMult = 1 + (qt.qt_output || 0) * 0.25;

    // HV Lines global multiplier (+12% per level)
    const hvMult = Math.pow(1.12, u.hvLines || 0);

    // Overdrive stats (2.5x base, 8.0s base)
    const overdriveMult =
      (2.5 + (u.capacitorBank || 0) * 0.25 + (qt.qt_overdrive || 0) * 0.6) *
      (1 + mpOverdriveBonus);
    const overdriveDuration = 8.0 + (u.capacitorBank || 0) * 0.5;
    const overdriveChargeRate =
      (1 + (u.capacitorBank || 0) * 0.1) *
      (1 + (qt.qt_overdrive || 0) * 0.2) *
      modeDef.chargeMult *
      (weatherDef.id === 'solar' ? 1.15 : 1.0);

    // Combined global multiplier (base vs live with active Overdrive)
    const activeOverdriveMult = isOverdrive ? overdriveMult : 1.0;
    const baseGlobalMult =
      corePassiveMult *
      qtOutputMult *
      hvMult *
      (1 + mpGlobalBonus) *
      weatherDef.globalMult;
    const preOverdriveGlobalMult =
      baseGlobalMult * overclockMult * thermalMult * modeDef.genMult;
    const liveGlobalMult = preOverdriveGlobalMult * activeOverdriveMult;

    // Per-generator output calculations (with Lab multipliers, Synergies, Weather)
    const generatorRates = {};
    let totalWatts = 0;
    let basePassiveWatts = 0;
    const totalBuildings = getTotalGeneratorCount(state);

    for (const gen of VF.GENERATORS) {
      const count = state.generators[gen.id] || 0;
      let genMult = 1.0;

      // Lab direct multipliers & synergies
      for (const lab of VF.LAB_UPGRADES) {
        if (!state.labOwned[lab.id]) continue;
        if (lab.targetGen === gen.id && lab.mult) {
          genMult *= lab.mult;
        }
        if (lab.synergy && lab.synergy.to === gen.id) {
          const fromCount = state.generators[lab.synergy.from] || 0;
          genMult *= 1 + fromCount * lab.synergy.perUnit;
        }
      }

      // Weather bonuses on specific generator classes
      if (gen.id === 'windFarm') genMult *= weatherDef.windMult;
      if (gen.id === 'solarArray' || gen.id === 'dyson') genMult *= weatherDef.solarMult;

      // Milestone-per-unit tier bonus (every 25 of a generator gives +15% to that tier)
      const tierBonus = 1 + Math.floor(count / 25) * 0.15;
      genMult *= tierBonus;

      const unitBaseWatts = gen.baseWatts * genMult * preOverdriveGlobalMult;
      const unitWatts = unitBaseWatts * activeOverdriveMult;
      const watts = unitWatts * count;
      generatorRates[gen.id] = {
        count,
        unitWatts,
        totalWatts: watts,
        share: 0,
      };
      basePassiveWatts += unitBaseWatts * count;
      totalWatts += watts;
    }

    if (totalWatts > 0) {
      for (const gen of VF.GENERATORS) {
        generatorRates[gen.id].share = generatorRates[gen.id].totalWatts / totalWatts;
      }
    }

    // Channeling split if actively powering an unfinished Megaproject
    const activeProject = getFocusedMegaproject(state);
    const isChanneling =
      !!(state.channelingProject && activeProject && !state.megaprojectCompleted[activeProject.id]);
    const channelRateBoost = weatherDef.id === 'peak' ? 1.2 : 1.0;
    const channelWatts = isChanneling ? totalWatts * 0.5 * channelRateBoost : 0;
    const netWatts = isChanneling ? totalWatts * 0.5 : totalWatts;

    // Manual Crank & RPM calculations (no double-stacking Overdrive with Grid Tap!)
    const maxRpmMult = 1.75 + (u.flywheel || 0) * 0.15 + (qt.qt_rpm || 0) * 0.6;
    const rpmNorm = Math.max(0, Math.min(1, (state.rpm || 0) / 100));
    const rpmMult = 1 + rpmNorm * (maxRpmMult - 1);
    const rpmDecayRate = Math.max(10, 28 * Math.pow(0.93, u.flywheel || 0));
    const rpmGainPerClick = (8 + (qt.qt_rpm || 0) * 3) * (modeDef.id === 'surge' ? 1.25 : 1.0);

    const coilLvl = u.copperCoil || 0;
    const crankBase = (1 + coilLvl * 1.5) * Math.pow(1.18, coilLvl);
    const gridTapShare = (u.gridTap || 0) * 0.004;
    const buildingSynergyMult = state.labOwned.lab_crank_synergy
      ? 1 + totalBuildings * 0.008
      : 1.0;

    // Base crank scales with RPM & modes; Grid Tap adds a controlled share of base passive W/s
    const rawManualCore =
      crankBase *
      baseGlobalMult *
      (1 + mpCrankBonus) *
      buildingSynergyMult *
      weatherDef.crankMult *
      modeDef.crankMult *
      rpmMult;
    const gridTapBonus = basePassiveWatts * gridTapShare * Math.min(2.0, rpmMult);
    const crankPower = (rawManualCore + gridTapBonus) * activeOverdriveMult;

    const critChance = Math.min(0.35, 0.04 + (u.sparkCrit || 0) * 0.015);
    const critMult = 2.2 + (u.sparkCrit || 0) * 0.18;

    const autoCrankUnlocked = (u.autoCrank || 0) > 0 || (qt.qt_autocrank || 0) > 0;
    const autoCrankRate = autoCrankUnlocked
      ? 0.8 + Math.max(1, u.autoCrank || 1) * 0.45
      : 0;
    const autoBuyUnlocked = !!state.labOwned.lab_autobuy_ai || (qt.qt_autocrank || 0) > 0;

    // Heat generation & cooling per second
    const overPct = Math.max(0, clampedOverclock - 100) / 100;
    const heatReduction = Math.pow(0.93, u.cryoCooler || 0) * Math.max(0.28, 1 - thermalTechLvl * 0.18);
    const modeHeatBase = modeDef.id === 'overload' ? 6.5 : 0;
    const heatGainRate = (overPct * 16.5 + modeHeatBase) * modeDef.heatMult * heatReduction;
    const coolRate =
      (4.2 + (u.cryoCooler || 0) * 0.9) *
      weatherDef.coolMult *
      (state.labOwned.lab_wind_nuke_syn ? 1 + (state.generators.windFarm || 0) * 0.005 : 1);

    // Surge Orbs
    const orbPayMult = 1 + (u.stormCatcher || 0) * 0.2;
    const orbSpawnRateMult = (1 + (u.stormCatcher || 0) * 0.12) * weatherDef.orbRateMult;

    const highestGen = getHighestOwnedGenerator(state);
    const eraName = highestGen ? highestGen.eraName : 'ERA I: MANUAL DYNAMO';
    const crankTier = VF.getCrankTier(coilLvl);

    return {
      costDiscount,
      maxOverclock,
      clampedOverclock,
      sweetSpotMin,
      sweetSpotMax,
      isSweetSpot,
      isScram,
      isOverdrive,
      sweetSpotBonus,
      thermalMult,
      overclockMult,
      weatherDef,
      modeDef,
      corePassiveMult,
      qtOutputMult,
      hvMult,
      baseGlobalMult,
      liveGlobalMult,
      overdriveMult,
      overdriveDuration,
      overdriveChargeRate,
      generatorRates,
      basePassiveWatts,
      totalWatts,
      channelWatts,
      netWatts,
      isChanneling,
      totalBuildings,
      maxRpmMult,
      rpmMult,
      rpmDecayRate,
      rpmGainPerClick,
      crankBase,
      crankPower,
      critChance,
      critMult,
      autoCrankUnlocked,
      autoCrankRate,
      autoBuyUnlocked,
      heatGainRate,
      coolRate,
      orbPayMult,
      orbSpawnRateMult,
      eraName,
      crankTier,
    };
  }

  function getFocusedMegaproject(state) {
    const list = VF.MEGAPROJECTS;
    if (!list.length) return null;
    const idx = ((state.focusedProjectIdx || 0) % list.length + list.length) % list.length;
    return list[idx];
  }

  // ================= PURCHASING =================
  function buyGenerator(state, genId, amountMode = null) {
    const gen = VF.GENERATORS.find((g) => g.id === genId);
    if (!gen) return { ok: false, bought: 0, spent: 0 };

    const stats = computeStats(state);
    const owned = state.generators[genId] || 0;
    const mode = amountMode !== null ? amountMode : state.buyMult;

    let count = 1;
    if (mode === 'max') {
      count = VF.getMaxAffordableGenerators(gen, owned, state.energy, stats.costDiscount);
    } else {
      count = Math.max(1, Number(mode) || 1);
    }

    if (count <= 0) return { ok: false, bought: 0, spent: 0 };
    const cost = VF.getGeneratorBulkCost(gen, owned, count, stats.costDiscount);
    if (state.energy < cost) return { ok: false, bought: 0, spent: 0 };

    state.energy -= cost;
    state.generators[genId] = owned + count;
    const completedContract = advanceContract(state, 'build', count);
    return { ok: true, bought: count, spent: cost, gen, completedContract };
  }

  function buyCrankUpgrade(state, upgId) {
    const upg = VF.CRANK_UPGRADES.find((u) => u.id === upgId);
    if (!upg) return { ok: false };
    const lvl = state.upgrades[upgId] || 0;
    if (lvl >= upg.maxLevel) return { ok: false };

    const stats = computeStats(state);
    const cost = VF.getUpgradeCost(upg, lvl, stats.costDiscount);
    if (state.energy < cost) return { ok: false };

    state.energy -= cost;
    state.upgrades[upgId] = lvl + 1;

    // Auto-enable auto-crank when first unlocked
    if (upgId === 'autoCrank' && lvl === 0) {
      state.autoCrankEnabled = true;
    }
    return { ok: true, spent: cost, level: lvl + 1, upg };
  }

  function buyLabUpgrade(state, labId) {
    const lab = VF.LAB_UPGRADES.find((l) => l.id === labId);
    if (!lab || state.labOwned[labId]) return { ok: false };
    if (!isLabUnlocked(state, lab)) return { ok: false };

    const stats = computeStats(state);
    const cost = Math.ceil(lab.cost * stats.costDiscount);
    if (state.energy < cost) return { ok: false };

    state.energy -= cost;
    state.labOwned[labId] = true;
    return { ok: true, spent: cost, lab };
  }

  function buyQuantumTech(state, techId) {
    const tech = VF.QUANTUM_TECH.find((t) => t.id === techId);
    if (!tech) return { ok: false };
    const lvl = state.quantumTech[techId] || 0;
    if (lvl >= tech.maxLevel) return { ok: false };
    const cost = VF.getTechCost(tech, lvl);
    if (state.quantumCores < cost) return { ok: false };

    state.quantumCores -= cost;
    state.quantumTech[techId] = lvl + 1;
    return { ok: true, spent: cost, level: lvl + 1, tech };
  }

  // ================= PRESTIGE / GRID ASCENSION =================
  function canAscend(state) {
    return state.runEnergy >= VF.CONSTANTS.PRESTIGE_UNLOCK_ENERGY;
  }

  function calculateAscensionCores(state) {
    if (!canAscend(state)) return 0;
    const ratio = state.runEnergy / VF.CONSTANTS.PRESTIGE_UNLOCK_ENERGY;
    const raw = Math.floor(Math.pow(ratio, 0.36) * 2);
    const bonusMult = 1 + (state.quantumTech.qt_cores || 0) * 0.2;
    return Math.max(1, Math.floor(raw * bonusMult));
  }

  function performAscension(state) {
    const earned = calculateAscensionCores(state);
    if (earned <= 0) return { ok: false, earned: 0 };

    state.quantumCores += earned;
    state.totalCoresEarned += earned;
    state.ascensions += 1;

    // Reset run progress while preserving Quantum Cores, Quantum Tech, Milestones, and lifetime stats
    const startLvl = state.quantumTech.qt_start || 0;
    const startEnergy = startLvl > 0 ? 500 * Math.pow(6, startLvl - 1) : 0;

    state.energy = startEnergy;
    state.runEnergy = startEnergy;
    for (const g of VF.GENERATORS) state.generators[g.id] = 0;
    for (const u of VF.CRANK_UPGRADES) state.upgrades[u.id] = 0;
    state.labOwned = {};
    for (const mp of VF.MEGAPROJECTS) state.megaprojectProgress[mp.id] = 0;
    state.megaprojectCompleted = {};
    state.focusedProjectIdx = 0;
    state.channelingProject = false;
    state.gridMode = 'balanced';
    state.overclock = 100;
    state.coreHeat = 0;
    state.scramTimer = 0;
    state.rpm = 0;
    state.overdriveCharge = 0;
    state.overdriveTimer = 0;
    state.autoCrankEnabled = (state.quantumTech.qt_autocrank || 0) > 0;
    state.activeContract = generateContract(state);

    return { ok: true, earned };
  }

  // ================= GRID CONTRACTS =================
  function generateContract(state) {
    const stats = computeStats(state);
    // Reward scales off current active production (12–18s of output), never lifetime exponential runaway
    const baseOutput = Math.max(3, stats.basePassiveWatts + stats.crankPower * 1.5);
    const tier = state.contractsCompleted || 0;
    const roll = tier % 4;

    if (roll === 0) {
      const target = Math.max(20, 25 + Math.min(95, tier * 8));
      const reward = Math.ceil(Math.max(40, stats.crankPower * target * 0.45 + stats.basePassiveWatts * 10));
      return {
        type: 'cranks',
        title: `CONTRACT #${tier + 1}`,
        desc: `Turn the generator crank ${target} times`,
        target,
        progress: 0,
        reward,
      };
    }
    if (roll === 1) {
      const target = Math.ceil(Math.max(150, baseOutput * 55));
      const reward = Math.ceil(target * 0.22);
      return {
        type: 'energy',
        title: `CONTRACT #${tier + 1}`,
        desc: `Generate ${VF.formatEnergy(target)} total energy`,
        target,
        progress: 0,
        reward,
      };
    }
    if (roll === 2) {
      const target = Math.min(15, 4 + Math.floor(tier / 2));
      const reward = Math.ceil(Math.max(85, baseOutput * 16));
      return {
        type: 'build',
        title: `CONTRACT #${tier + 1}`,
        desc: `Construct ${target} new generator units`,
        target,
        progress: 0,
        reward,
      };
    }
    const target = Math.max(4, 4 + Math.min(16, tier));
    const reward = Math.ceil(Math.max(140, baseOutput * 18));
    return {
      type: 'crits',
      title: `CONTRACT #${tier + 1}`,
      desc: `Land ${target} Arc Crit discharges`,
      target,
      progress: 0,
      reward,
    };
  }

  function advanceContract(state, type, amount) {
    const c = state.activeContract;
    if (!c || c.type !== type) return null;
    c.progress = Math.min(c.target, c.progress + amount);
    if (c.progress >= c.target) {
      const reward = c.reward;
      state.energy += reward;
      state.runEnergy += reward;
      state.lifetimeEnergy += reward;
      state.contractsCompleted += 1;
      const completed = { ...c };
      state.activeContract = generateContract(state);
      return completed;
    }
    return null;
  }

  // ================= PERSISTENCE =================
  function saveState(state) {
    if (typeof localStorage === 'undefined') return false;
    try {
      const payload = JSON.stringify({ version: 1, savedAt: Date.now(), state });
      localStorage.setItem(VF.CONSTANTS.SAVE_KEY, payload);
      return true;
    } catch (err) {
      return false;
    }
  }

  function loadState() {
    const fresh = createInitialState();
    if (typeof localStorage === 'undefined') return fresh;
    try {
      const raw = localStorage.getItem(VF.CONSTANTS.SAVE_KEY);
      if (!raw) return fresh;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.state) return fresh;
      const s = parsed.state;

      const merged = {
        ...fresh,
        ...s,
        generators: { ...fresh.generators, ...(s.generators || {}) },
        upgrades: { ...fresh.upgrades, ...(s.upgrades || {}) },
        labOwned: { ...(s.labOwned || {}) },
        milestonesClaimed: { ...(s.milestonesClaimed || {}) },
        megaprojectProgress: { ...fresh.megaprojectProgress, ...(s.megaprojectProgress || {}) },
        megaprojectCompleted: { ...(s.megaprojectCompleted || {}) },
        quantumTech: { ...fresh.quantumTech, ...(s.quantumTech || {}) },
      };
      if (!merged.activeContract) merged.activeContract = generateContract(merged);

      // Grant capped offline energy (up to 4 hours at 50% passive rate)
      if (parsed.savedAt) {
        const elapsedSec = Math.min(4 * 3600, Math.max(0, (Date.now() - parsed.savedAt) / 1000));
        if (elapsedSec > 15) {
          const stats = computeStats(merged);
          const offlineGain = stats.totalWatts * elapsedSec * 0.5;
          if (offlineGain > 0) {
            merged.energy += offlineGain;
            merged.runEnergy += offlineGain;
            merged.lifetimeEnergy += offlineGain;
            merged._offlineBonus = { seconds: elapsedSec, energy: offlineGain };
          }
        }
      }
      return merged;
    } catch (err) {
      return fresh;
    }
  }

  function clearSave() {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(VF.CONSTANTS.SAVE_KEY);
    }
  }

  VF.createInitialState = createInitialState;
  VF.getTotalGeneratorCount = getTotalGeneratorCount;
  VF.getHighestOwnedGenerator = getHighestOwnedGenerator;
  VF.getWeatherDef = getWeatherDef;
  VF.getModeDef = getModeDef;
  VF.isModeUnlocked = isModeUnlocked;
  VF.isGeneratorVisible = isGeneratorVisible;
  VF.isLabVisible = isLabVisible;
  VF.isLabUnlocked = isLabUnlocked;
  VF.computeStats = computeStats;
  VF.getFocusedMegaproject = getFocusedMegaproject;
  VF.buyGenerator = buyGenerator;
  VF.buyCrankUpgrade = buyCrankUpgrade;
  VF.buyLabUpgrade = buyLabUpgrade;
  VF.buyQuantumTech = buyQuantumTech;
  VF.canAscend = canAscend;
  VF.calculateAscensionCores = calculateAscensionCores;
  VF.performAscension = performAscension;
  VF.generateContract = generateContract;
  VF.advanceContract = advanceContract;
  VF.saveState = saveState;
  VF.loadState = loadState;
  VF.clearSave = clearSave;
})(typeof window !== 'undefined' ? window : globalThis);
