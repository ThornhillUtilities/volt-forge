(function (root) {
  'use strict';

  const VF = (root.VF = root.VF || {});

  const CONSTANTS = {
    SAVE_KEY: 'volt_forge_energy_incremental_v1',
    FIXED_DT: 1 / 20,
    PRESTIGE_UNLOCK_ENERGY: 5e8, // 500 MJ run energy unlocks Grid Ascension (Nuclear/Fusion era)
    SWEET_SPOT_MIN: 65,
    SWEET_SPOT_MAX: 90,
    SCRAM_DURATION: 8.0, // seconds of thermal cooldown if heat hits 100%
    WEATHER_MIN_DURATION: 45,
    WEATHER_MAX_DURATION: 80,
  };

  // ================= NUMBER & SI UNIT FORMATTING =================
  const SI_UNITS = ['', 'K', 'M', 'G', 'T', 'P', 'E', 'Z', 'Y'];

  function formatUnit(value, suffix) {
    if (!Number.isFinite(value)) return `0 ${suffix}`;
    const sign = value < 0 ? '-' : '';
    const v = Math.abs(value);
    if (v < 1000) {
      if (v === 0) return `0 ${suffix}`;
      if (v < 10) return `${sign}${v.toFixed(1).replace(/\.0$/, '')} ${suffix}`;
      return `${sign}${Math.floor(v)} ${suffix}`;
    }
    const tier = Math.min(SI_UNITS.length - 1, Math.floor(Math.log10(v) / 3));
    const scaled = v / Math.pow(10, tier * 3);
    const decimals = scaled >= 100 ? 0 : scaled >= 10 ? 1 : 2;
    return `${sign}${scaled.toFixed(decimals)} ${SI_UNITS[tier]}${suffix}`;
  }

  function formatEnergy(joules) {
    return formatUnit(joules, 'J');
  }

  function formatPower(watts) {
    return formatUnit(watts, 'W');
  }

  function formatNumber(n) {
    if (!Number.isFinite(n)) return '0';
    const abs = Math.abs(n);
    if (abs < 1000) return `${Math.round(n)}`;
    const tier = Math.min(SI_UNITS.length - 1, Math.floor(Math.log10(abs) / 3));
    const scaled = n / Math.pow(10, tier * 3);
    return `${scaled.toFixed(scaled >= 100 ? 0 : 1)}${SI_UNITS[tier]}`;
  }

  // ================= 10 ESCALATING GENERATORS (11+ ORDERS OF MAGNITUDE) =================
  const GENERATORS = [
    {
      id: 'crankRig',
      tier: 1,
      name: 'Clockwork Crank Rig',
      shortName: 'CRANK RIG',
      description: 'Spring-wound brass gears automatically turn copper hand cranks.',
      baseCost: 20,
      costMult: 1.16,
      baseWatts: 0.5,
      unlockAt: 0,
      accent: '#f59e0b',
      eraName: 'ERA I: MANUAL DYNAMO',
    },
    {
      id: 'waterwheel',
      tier: 2,
      name: 'Hydro Waterwheel',
      shortName: 'WATERWHEEL',
      description: 'Oak millwheel harnessing rushing canal rapids to spin iron dynamos.',
      baseCost: 220,
      costMult: 1.16,
      baseWatts: 3,
      unlockAt: 100,
      accent: '#38bdf8',
      eraName: 'ERA II: HYDROPOWER MILL',
    },
    {
      id: 'coalPlant',
      tier: 3,
      name: 'Coal Steam Plant',
      shortName: 'COAL PLANT',
      description: 'Brick smokestacks & roaring boilers driving high-pressure steam pistons.',
      baseCost: 2800,
      costMult: 1.17,
      baseWatts: 22,
      unlockAt: 1400,
      accent: '#fb923c',
      eraName: 'ERA III: INDUSTRIAL STEAM',
    },
    {
      id: 'windFarm',
      tier: 4,
      name: 'Wind Turbine Farm',
      shortName: 'WIND FARM',
      description: 'Tall ridge-top rotors harvesting atmospheric gusts. +45% in Gale Winds!',
      baseCost: 42000,
      costMult: 1.17,
      baseWatts: 180,
      unlockAt: 20000,
      accent: '#e2e8f0',
      eraName: 'ERA IV: RENEWABLE RIDGE',
    },
    {
      id: 'solarArray',
      tier: 5,
      name: 'Solar Mirror Array',
      shortName: 'SOLAR ARRAY',
      description: 'Photovoltaic fields & heliostat receiver tower. +50% in Solar Flares!',
      baseCost: 680000,
      costMult: 1.18,
      baseWatts: 1500,
      unlockAt: 320000,
      accent: '#fde047',
      eraName: 'ERA V: HELIOSTAT GRID',
    },
    {
      id: 'geothermal',
      tier: 6,
      name: 'Geothermal Borehole',
      shortName: 'GEOTHERMAL',
      description: 'Deep tectonic shafts tapping molten magma vents for relentless baseload power.',
      baseCost: 12000000,
      costMult: 1.18,
      baseWatts: 14000,
      unlockAt: 5500000,
      accent: '#ef4444',
      eraName: 'ERA VI: TECTONIC CORE',
    },
    {
      id: 'nuclear',
      tier: 7,
      name: 'Nuclear Fission Reactor',
      shortName: 'NUCLEAR',
      description: 'Pressurized uranium core & twin cooling towers glowing Cherenkov blue.',
      baseCost: 240000000,
      costMult: 1.19,
      baseWatts: 140000,
      unlockAt: 110000000,
      accent: '#22c55e',
      eraName: 'ERA VII: ATOMIC AGE',
    },
    {
      id: 'fusion',
      tier: 8,
      name: 'Tokamak Fusion Core',
      shortName: 'FUSION CORE',
      description: 'Superconducting magnetic torus confining incandescent plasma stars.',
      baseCost: 5500000000,
      costMult: 1.19,
      baseWatts: 1600000,
      unlockAt: 2400000000,
      accent: '#c084fc',
      eraName: 'ERA VIII: STELLAR FUSION',
    },
    {
      id: 'antimatter',
      tier: 9,
      name: 'Antimatter Annihilator',
      shortName: 'ANTIMATTER',
      description: 'Levitating positron containment chamber converting pure mass to energy.',
      baseCost: 140000000000,
      costMult: 1.2,
      baseWatts: 20000000,
      unlockAt: 65000000000,
      accent: '#f43f5e',
      eraName: 'ERA IX: ANTIMATTER MATRIX',
    },
    {
      id: 'dyson',
      tier: 10,
      name: 'Orbital Dyson Swarm',
      shortName: 'DYSON SWARM',
      description: 'Orbital collector ring beaming gigawatts straight down from the sun!',
      baseCost: 4200000000000,
      costMult: 1.21,
      baseWatts: 280000000,
      unlockAt: 1800000000000,
      accent: '#facc15',
      eraName: 'ERA X: TYPE-II DYSON GRID',
    },
  ];

  // Visual evolution names for the foreground manual clicker rig
  const CRANK_TIERS = [
    { minLevel: 0, name: 'HAND CRANK', verb: 'TURN CRANK' },
    { minLevel: 3, name: 'FLYWHEEL DYNAMO', verb: 'SPIN DYNAMO' },
    { minLevel: 7, name: 'GEARBOX ALTERNATOR', verb: 'CRANK GEARBOX' },
    { minLevel: 12, name: 'TESLA COIL TAP', verb: 'PULSE COIL' },
    { minLevel: 18, name: 'ARC PLASMA INDUCTOR', verb: 'FIRE ARC' },
    { minLevel: 24, name: 'ZERO-POINT TAP', verb: 'SIPHON VOID' },
  ];

  // ================= CRANK & GRID UPGRADES (TAB 2) =================
  const CRANK_UPGRADES = [
    {
      id: 'copperCoil',
      name: 'Copper Dynamo Coil',
      description: 'Upgrades your manual generator rig, boosting base energy per crank.',
      baseCost: 30,
      costMult: 1.9,
      maxLevel: 35,
      effectSummary: (lvl) => `${formatEnergy(Math.round((1 + lvl * 1.5) * Math.pow(1.18, lvl)))} base`,
    },
    {
      id: 'gridTap',
      name: 'Grid Feedback Tap',
      description: 'Channels a fraction of base Grid Watts into every manual crank click.',
      baseCost: 650,
      costMult: 2.6,
      maxLevel: 15,
      effectSummary: (lvl) => (lvl === 0 ? '0% of W/s' : `+${(lvl * 0.4).toFixed(1)}% base W/s`),
    },
    {
      id: 'flywheel',
      name: 'Heavy Flywheel',
      description: 'Increases peak RPM combo multiplier and slows flywheel spin-down.',
      baseCost: 140,
      costMult: 2.25,
      maxLevel: 15,
      effectSummary: (lvl) => `Max ${(1.75 + lvl * 0.15).toFixed(2)}x RPM`,
    },
    {
      id: 'sparkCrit',
      name: 'Arc Spark Condenser',
      description: 'Manual cranks can trigger Arc Crits for bonus multiplied bursts.',
      baseCost: 260,
      costMult: 2.35,
      maxLevel: 15,
      effectSummary: (lvl) =>
        `${Math.min(35, 4 + lvl * 1.5).toFixed(1)}% crit · ${(2.2 + lvl * 0.18).toFixed(2)}x`,
    },
    {
      id: 'autoCrank',
      name: 'Servo Auto-Cranker',
      description: 'Level 1 unlocks AUTO-CRANK (55% manual power). Higher levels crank faster.',
      baseCost: 480,
      costMult: 2.65,
      maxLevel: 12,
      effectSummary: (lvl) => (lvl === 0 ? 'Manual only' : `${(0.8 + lvl * 0.45).toFixed(1)} cranks/s`),
    },
    {
      id: 'cryoCooler',
      name: 'Cryo Cooling Loops',
      description: 'Cuts Overclock heat gain, speeds cooling, and raises max Overclock ceiling.',
      baseCost: 1800,
      costMult: 2.7,
      maxLevel: 15,
      effectSummary: (lvl) => `Max ${175 + lvl * 5}% OC · -${Math.round((1 - Math.pow(0.93, lvl)) * 100)}% heat`,
    },
    {
      id: 'capacitorBank',
      name: 'Supercapacitor Bank',
      description: 'Charges Overdrive faster, extends duration, and boosts Overdrive power.',
      baseCost: 3200,
      costMult: 2.85,
      maxLevel: 12,
      effectSummary: (lvl) => `${(2.5 + lvl * 0.25).toFixed(2)}x · ${(8 + lvl * 0.5).toFixed(1)}s`,
    },
    {
      id: 'stormCatcher',
      name: 'Lightning Rod Array',
      description: 'Attracts drifting Plasma Surge Orbs more often with richer payouts.',
      baseCost: 1500,
      costMult: 2.55,
      maxLevel: 12,
      effectSummary: (lvl) => `${(1 + lvl * 0.2).toFixed(2)}x orb pay`,
    },
    {
      id: 'hvLines',
      name: 'Superconducting Pylons',
      description: 'Slashes grid line resistance, multiplying ALL energy output globally!',
      baseCost: 4500,
      costMult: 3.5,
      maxLevel: 20,
      effectSummary: (lvl) => `${Math.pow(1.12, lvl).toFixed(2)}x global`,
    },
  ];

  // ================= TECH LAB ONE-TIME UPGRADES (TAB 3) =================
  const LAB_UPGRADES = [
    {
      id: 'lab_brass_gears',
      name: 'Lubricated Brass Gears',
      description: 'Clockwork Crank Rigs spin twice as smoothly. (2x Crank Rig output)',
      cost: 350,
      reqGen: 'crankRig',
      reqCount: 10,
      targetGen: 'crankRig',
      mult: 2.0,
      badge: 'CRANK RIG x2',
    },
    {
      id: 'lab_pelton_wheel',
      name: 'Pelton Hydro Nozzles',
      description: 'High-velocity water jets double Hydro Waterwheel torque. (2x Waterwheel)',
      cost: 3800,
      reqGen: 'waterwheel',
      reqCount: 10,
      targetGen: 'waterwheel',
      mult: 2.0,
      badge: 'HYDRO x2',
    },
    {
      id: 'lab_hydro_coal_syn',
      name: 'River-Cooled Condensers',
      description: 'SYNERGY: Every Hydro Waterwheel boosts Coal Steam Plants by +2%!',
      cost: 18000,
      reqGen: 'coalPlant',
      reqCount: 5,
      synergy: { from: 'waterwheel', to: 'coalPlant', perUnit: 0.02 },
      badge: 'SYNERGY',
    },
    {
      id: 'lab_superheat_coal',
      name: 'Superheated Boilers',
      description: 'Pulverized anthracite injection doubles Coal Steam Plant output. (2x Coal)',
      cost: 48000,
      reqGen: 'coalPlant',
      reqCount: 10,
      targetGen: 'coalPlant',
      mult: 2.0,
      badge: 'COAL x2',
    },
    {
      id: 'lab_sweet_tuning',
      name: 'Thermal Sweet-Spot Tuning',
      description: 'Upgrades the 65%-90% Core Heat Sweet Spot bonus from +20% to +40% output!',
      cost: 140000,
      reqEnergy: 60000,
      special: 'sweetSpotBoost',
      badge: 'THERMAL +40%',
    },
    {
      id: 'lab_carbon_blades',
      name: 'Carbon-Fiber Rotors',
      description: 'Featherweight aerodynamic blades double Wind Turbine output. (2x Wind)',
      cost: 750000,
      reqGen: 'windFarm',
      reqCount: 10,
      targetGen: 'windFarm',
      mult: 2.0,
      badge: 'WIND x2',
    },
    {
      id: 'lab_crank_synergy',
      name: 'Capacitive Grid Coupling',
      description: 'SYNERGY: Every generator building you own adds +0.8% Manual Crank power!',
      cost: 2200000,
      reqEnergy: 900000,
      special: 'crankBuildingSynergy',
      badge: 'CRANK SYNERGY',
    },
    {
      id: 'lab_perovskite',
      name: 'Perovskite Tracking Mirrors',
      description: 'Multi-junction heliostats double Solar Mirror Array capture. (2x Solar)',
      cost: 12000000,
      reqGen: 'solarArray',
      reqCount: 10,
      targetGen: 'solarArray',
      mult: 2.0,
      badge: 'SOLAR x2',
    },
    {
      id: 'lab_autobuy_ai',
      name: 'Grid Dispatch AI',
      description: 'Unlocks the AUTO-BUY toggle to automatically expand your grid when affordable!',
      cost: 35000000,
      reqEnergy: 15000000,
      special: 'unlockAutoBuy',
      badge: 'AUTO-BUY',
    },
    {
      id: 'lab_magma_pipes',
      name: 'Titanium Magma Pipes',
      description: 'Supercritical brine loops double Geothermal Borehole output. (2x Geothermal)',
      cost: 220000000,
      reqGen: 'geothermal',
      reqCount: 10,
      targetGen: 'geothermal',
      mult: 2.0,
      badge: 'GEO x2',
    },
    {
      id: 'lab_wind_nuke_syn',
      name: 'Gale-Cooled Containment',
      description: 'SYNERGY: Every Wind Turbine boosts Nuclear Reactors by +1.5%!',
      cost: 1500000000,
      reqGen: 'nuclear',
      reqCount: 5,
      synergy: { from: 'windFarm', to: 'nuclear', perUnit: 0.015 },
      badge: 'SYNERGY',
    },
    {
      id: 'lab_breeder_rods',
      name: 'Fast Breeder Fuel Rods',
      description: 'Closed-cycle neutron reflection doubles Nuclear Reactor output! (2x Nuclear)',
      cost: 4800000000,
      reqGen: 'nuclear',
      reqCount: 10,
      targetGen: 'nuclear',
      mult: 2.0,
      badge: 'NUCLEAR x2',
    },
    {
      id: 'lab_ybco_magnets',
      name: 'YBCO Superconductors',
      description: 'High-Tesla toroidal fields double Tokamak Fusion output! (2x Fusion)',
      cost: 110000000000,
      reqGen: 'fusion',
      reqCount: 10,
      targetGen: 'fusion',
      mult: 2.0,
      badge: 'FUSION x2',
    },
    {
      id: 'lab_solar_fusion_syn',
      name: 'Heliostat Laser Ignition',
      description: 'SYNERGY: Every Solar Array boosts Tokamak Fusion Cores by +1.5%!',
      cost: 350000000000,
      reqGen: 'fusion',
      reqCount: 6,
      synergy: { from: 'solarArray', to: 'fusion', perUnit: 0.015 },
      badge: 'SYNERGY',
    },
    {
      id: 'lab_penning_trap',
      name: 'Harmonic Penning Traps',
      description: 'Zero-drift magnetic bottles double Antimatter output! (2x Antimatter)',
      cost: 2800000000000,
      reqGen: 'antimatter',
      reqCount: 10,
      targetGen: 'antimatter',
      mult: 2.0,
      badge: 'ANTIMATTER x2',
    },
    {
      id: 'lab_dyson_relays',
      name: 'Quantum Microwave Relays',
      description: 'Phase-locked orbital beaming doubles Dyson Swarm output! (2x Dyson)',
      cost: 90000000000000,
      reqGen: 'dyson',
      reqCount: 10,
      targetGen: 'dyson',
      mult: 2.0,
      badge: 'DYSON x2',
    },
  ];

  // ================= 4 GRID DISTRIBUTION MODES =================
  const GRID_MODES = [
    {
      id: 'balanced',
      label: 'BALANCED',
      short: 'STD',
      color: '#38bdf8',
      unlockEnergy: 0,
      genMult: 1.0,
      crankMult: 1.0,
      chargeMult: 1.0,
      heatMult: 1.0,
      tooltip: 'Standard balanced distribution (100% Grid, 100% Crank).',
    },
    {
      id: 'surge',
      label: 'SURGE TAP',
      short: 'CRANK+',
      color: '#fde047',
      unlockEnergy: 1200,
      genMult: 0.85,
      crankMult: 1.5,
      chargeMult: 1.1,
      heatMult: 0.9,
      tooltip: '+50% Manual Crank power & faster RPM build (-15% passive grid).',
    },
    {
      id: 'charge',
      label: 'CAP CHARGE',
      short: 'CAP+',
      color: '#c084fc',
      unlockEnergy: 25000,
      genMult: 0.88,
      crankMult: 1.0,
      chargeMult: 1.85,
      heatMult: 0.85,
      tooltip: '1.85x Overdrive Capacitor charging speed (-12% direct output).',
    },
    {
      id: 'overload',
      label: 'OVERLOAD',
      short: 'GRID+',
      color: '#ef4444',
      unlockEnergy: 400000,
      genMult: 1.25,
      crankMult: 1.1,
      chargeMult: 1.05,
      heatMult: 1.65,
      tooltip: '+25% All Generators, but builds Core Heat 65% faster!',
    },
  ];

  // ================= DYNAMIC WEATHER & GRID CONDITIONS =================
  const WEATHERS = [
    {
      id: 'calm',
      name: 'CALM GRID',
      bonusLabel: 'NOMINAL',
      color: '#4ade80',
      windMult: 1.0,
      solarMult: 1.0,
      crankMult: 1.0,
      globalMult: 1.0,
      coolMult: 1.0,
      orbRateMult: 1.0,
    },
    {
      id: 'gale',
      name: 'GALE WINDS',
      bonusLabel: 'WIND +45%',
      color: '#7dd3fc',
      windMult: 1.45,
      solarMult: 0.95,
      crankMult: 1.0,
      globalMult: 1.0,
      coolMult: 1.2,
      orbRateMult: 1.1,
    },
    {
      id: 'solar',
      name: 'SOLAR FLARE',
      bonusLabel: 'SOLAR +50%',
      color: '#fde047',
      windMult: 1.0,
      solarMult: 1.5,
      crankMult: 1.0,
      globalMult: 1.0,
      coolMult: 0.9,
      orbRateMult: 1.25,
    },
    {
      id: 'storm',
      name: 'THUNDERSTORM',
      bonusLabel: 'CRANK +35%',
      color: '#c084fc',
      windMult: 1.2,
      solarMult: 0.85,
      crankMult: 1.35,
      globalMult: 1.0,
      coolMult: 1.1,
      orbRateMult: 1.7,
    },
    {
      id: 'peak',
      name: 'PEAK DEMAND',
      bonusLabel: 'ALL +20%',
      color: '#fb923c',
      windMult: 1.0,
      solarMult: 1.0,
      crankMult: 1.15,
      globalMult: 1.2,
      coolMult: 0.95,
      orbRateMult: 1.15,
    },
  ];

  // ================= 8 MEGAPROJECTS (BOSS EQUIVALENTS) =================
  const MEGAPROJECTS = [
    {
      id: 'mp_microgrid',
      name: 'RURAL MICROGRID',
      requiredEnergy: 8000,
      rewardText: '+10% GRID',
      bonusType: 'global',
      bonusVal: 0.1,
      instantReward: 1500,
      desc: 'Electrify the valley town and unlock regional substation demand.',
    },
    {
      id: 'mp_foundry',
      name: 'ARC STEEL FOUNDRY',
      requiredEnergy: 180000,
      rewardText: '+20% CRANK',
      bonusType: 'crank',
      bonusVal: 0.2,
      instantReward: 35000,
      desc: 'Power giant electric-arc furnaces forging superconducting coils.',
    },
    {
      id: 'mp_metro',
      name: 'METRO RAIL GRID',
      requiredEnergy: 4500000,
      rewardText: '+15% GRID',
      bonusType: 'global',
      bonusVal: 0.15,
      instantReward: 800000,
      desc: 'Energize the high-speed subterranean maglev transit network.',
    },
    {
      id: 'mp_collider',
      name: 'HADRON COLLIDER',
      requiredEnergy: 120000000,
      rewardText: '+25% OVERDRIVE',
      bonusType: 'overdrive',
      bonusVal: 0.25,
      instantReward: 22000000,
      desc: 'Feed superconducting ring dipoles to discover new energy harmonics.',
    },
    {
      id: 'mp_massdriver',
      name: 'ORBITAL MASS DRIVER',
      requiredEnergy: 3500000000,
      rewardText: '+20% GRID',
      bonusType: 'global',
      bonusVal: 0.2,
      instantReward: 600000000,
      desc: 'Launch solar collector payloads into geosynchronous orbit.',
    },
    {
      id: 'mp_shield',
      name: 'PLANETARY ION SHIELD',
      requiredEnergy: 120000000000,
      rewardText: '+25% GRID',
      bonusType: 'global',
      bonusVal: 0.25,
      instantReward: 20000000000,
      desc: 'Wrap the biosphere in a magnetized aurora energy harvesting grid.',
    },
    {
      id: 'mp_starforge',
      name: 'STELLAR IGNITION RING',
      requiredEnergy: 4500000000000,
      rewardText: '+35% GRID',
      bonusType: 'global',
      bonusVal: 0.35,
      instantReward: 800000000000,
      desc: 'Focus petawatts to stabilize an artificial miniature star.',
    },
    {
      id: 'mp_warp',
      name: 'GALACTIC WARP BEACON',
      requiredEnergy: 250000000000000,
      rewardText: '+60% GRID',
      bonusType: 'global',
      bonusVal: 0.6,
      instantReward: 45000000000000,
      desc: 'Broadcast a Kardashev-scale energy beacon across the Milky Way!',
    },
  ];

  // ================= ENERGY MILESTONES =================
  const MILESTONES = [
    { id: 'ms_250', target: 250, label: '250 J', title: 'First Spark', reward: 40 },
    { id: 'ms_5k', target: 5000, label: '5.0 KJ', title: 'Workshop Dynamo', reward: 750 },
    { id: 'ms_100k', target: 100000, label: '100 KJ', title: 'Industrial Kilowatt', reward: 15000 },
    { id: 'ms_2m', target: 2e6, label: '2.0 MJ', title: 'Regional Substation', reward: 300000 },
    { id: 'ms_50m', target: 5e7, label: '50 MJ', title: 'Megajoule Utility', reward: 7500000 },
    { id: 'ms_500m', target: 5e8, label: '500 MJ', title: 'Ascension Ready', reward: 75000000 },
    { id: 'ms_10g', target: 1e10, label: '10 GJ', title: 'Fusion Frontier', reward: 1500000000 },
    { id: 'ms_500g', target: 5e11, label: '500 GJ', title: 'Antimatter Epoch', reward: 75000000000 },
    { id: 'ms_25t', target: 2.5e13, label: '25 TJ', title: 'Dyson Architect', reward: 3500000000000 },
    { id: 'ms_1p', target: 1e15, label: '1.0 PJ', title: 'Kardashev Type-II', reward: 120000000000000 },
  ];

  // ================= 8-NODE QUANTUM CORE PRESTIGE TECH TREE =================
  const QUANTUM_TECH = [
    {
      id: 'qt_output',
      name: 'Zero-Point Harmonics',
      description: 'Permanently boosts ALL generator and crank energy output by +25% per level.',
      baseCost: 1,
      costMult: 2.1,
      maxLevel: 8,
      effectText: (lvl) => `+${lvl * 25}% all output`,
    },
    {
      id: 'qt_start',
      name: 'Residual Capacitor',
      description: 'Start every new Grid Ascension with pre-charged energy reserves.',
      baseCost: 1,
      costMult: 2.2,
      maxLevel: 6,
      effectText: (lvl) => (lvl === 0 ? '0 J start' : `${formatEnergy(500 * Math.pow(6, lvl - 1))} start`),
    },
    {
      id: 'qt_cost',
      name: 'Modular Blueprints',
      description: 'Cuts purchase costs of all Generators & Crank Upgrades by 5% per level.',
      baseCost: 2,
      costMult: 2.4,
      maxLevel: 5,
      effectText: (lvl) => `-${lvl * 5}% build costs`,
    },
    {
      id: 'qt_rpm',
      name: 'Magnetic Bearing Flywheel',
      description: 'Speeds up RPM build and raises peak RPM combo cap by +0.6x per level.',
      baseCost: 2,
      costMult: 2.2,
      maxLevel: 4,
      effectText: (lvl) => `+${(lvl * 0.6).toFixed(1)}x max RPM`,
    },
    {
      id: 'qt_thermal',
      name: 'Cryo-Superfluid Core',
      description: 'Cuts Core Heat gain by 18% per level and widens the Thermal Sweet Spot.',
      baseCost: 2,
      costMult: 2.3,
      maxLevel: 4,
      effectText: (lvl) => `-${Math.min(72, lvl * 18)}% heat gain`,
    },
    {
      id: 'qt_overdrive',
      name: 'Tachyon Overdrive',
      description: 'Overdrive charges +20% faster and adds +0.6x multiplier per level.',
      baseCost: 3,
      costMult: 2.4,
      maxLevel: 5,
      effectText: (lvl) => `+${(lvl * 0.6).toFixed(1)}x OD · +${lvl * 20}% chg`,
    },
    {
      id: 'qt_autocrank',
      name: 'Perpetual Servo Core',
      description: 'Start every Ascension with Auto-Crank & Auto-Buy immediately unlocked!',
      baseCost: 4,
      costMult: 3,
      maxLevel: 1,
      effectText: (lvl) => (lvl > 0 ? 'UNLOCKED' : 'Locked'),
    },
    {
      id: 'qt_cores',
      name: 'Quantum Resonance',
      description: 'Earn +20% more Quantum Cores on every Grid Ascension.',
      baseCost: 4,
      costMult: 2.6,
      maxLevel: 5,
      effectText: (lvl) => `+${lvl * 20}% Q-Cores`,
    },
  ];

  // Cost math helpers
  function getGeneratorCost(gen, owned, costDiscount = 1) {
    return Math.ceil(gen.baseCost * Math.pow(gen.costMult, owned) * costDiscount);
  }

  function getGeneratorBulkCost(gen, owned, count, costDiscount = 1) {
    if (count <= 0) return 0;
    const first = gen.baseCost * Math.pow(gen.costMult, owned) * costDiscount;
    const r = gen.costMult;
    const raw = first * ((Math.pow(r, count) - 1) / (r - 1));
    return Math.ceil(raw);
  }

  function getMaxAffordableGenerators(gen, owned, energy, costDiscount = 1) {
    const first = gen.baseCost * Math.pow(gen.costMult, owned) * costDiscount;
    if (energy < Math.ceil(first)) return 0;
    const r = gen.costMult;
    const n = Math.floor(Math.log((energy * (r - 1)) / first + 1) / Math.log(r));
    let count = Math.max(1, n);
    while (count > 0 && getGeneratorBulkCost(gen, owned, count, costDiscount) > energy) {
      count--;
    }
    while (getGeneratorBulkCost(gen, owned, count + 1, costDiscount) <= energy) {
      count++;
    }
    return count;
  }

  function getUpgradeCost(upg, level, costDiscount = 1) {
    return Math.ceil(upg.baseCost * Math.pow(upg.costMult, level) * costDiscount);
  }

  function getTechCost(tech, level) {
    return Math.ceil(tech.baseCost * Math.pow(tech.costMult, level));
  }

  function getCrankTier(copperCoilLevel) {
    let chosen = CRANK_TIERS[0];
    for (const tier of CRANK_TIERS) {
      if (copperCoilLevel >= tier.minLevel) chosen = tier;
    }
    return chosen;
  }

  VF.CONSTANTS = CONSTANTS;
  VF.GENERATORS = GENERATORS;
  VF.CRANK_TIERS = CRANK_TIERS;
  VF.CRANK_UPGRADES = CRANK_UPGRADES;
  VF.LAB_UPGRADES = LAB_UPGRADES;
  VF.GRID_MODES = GRID_MODES;
  VF.WEATHERS = WEATHERS;
  VF.MEGAPROJECTS = MEGAPROJECTS;
  VF.MILESTONES = MILESTONES;
  VF.QUANTUM_TECH = QUANTUM_TECH;

  VF.formatEnergy = formatEnergy;
  VF.formatPower = formatPower;
  VF.formatNumber = formatNumber;
  VF.getGeneratorCost = getGeneratorCost;
  VF.getGeneratorBulkCost = getGeneratorBulkCost;
  VF.getMaxAffordableGenerators = getMaxAffordableGenerators;
  VF.getUpgradeCost = getUpgradeCost;
  VF.getTechCost = getTechCost;
  VF.getCrankTier = getCrankTier;
})(typeof window !== 'undefined' ? window : globalThis);
