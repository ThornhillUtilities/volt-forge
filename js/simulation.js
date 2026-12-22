(function (root) {
  'use strict';

  const VF = (root.VF = root.VF || {});

  class GridSimulation {
    constructor(state, callbacks = {}) {
      this.state = state;
      this.cb = callbacks;
      this.autoCrankAccum = 0;
      this.autoBuyAccum = 0;
      this.orbSpawnAccum = 28;
      this.overdriveZapAccum = 0;
      this.nextOrbId = 1;
      this.surgeOrbs = [];
    }

    setState(newState) {
      this.state = newState;
      this.surgeOrbs = [];
      this.autoCrankAccum = 0;
      this.autoBuyAccum = 0;
    }

    _awardEnergy(joules, allowChannel = true) {
      if (joules <= 0 || !Number.isFinite(joules)) return;
      const s = this.state;
      const stats = VF.computeStats(s);
      let toPool = joules;

      if (allowChannel && stats.isChanneling) {
        const project = VF.getFocusedMegaproject(s);
        if (project && !s.megaprojectCompleted[project.id]) {
          const boost = stats.weatherDef.id === 'peak' ? 1.2 : 1.0;
          const diverted = joules * 0.5;
          toPool = joules - diverted;
          const prev = s.megaprojectProgress[project.id] || 0;
          const next = prev + diverted * boost;
          s.megaprojectProgress[project.id] = Math.min(project.requiredEnergy, next);

          if (s.megaprojectProgress[project.id] >= project.requiredEnergy) {
            s.megaprojectCompleted[project.id] = true;
            s.channelingProject = false;
            s.energy += project.instantReward;
            s.runEnergy += project.instantReward;
            s.lifetimeEnergy += project.instantReward;
            // Advance focus to next unfinished megaproject
            const nextIdx = VF.MEGAPROJECTS.findIndex((mp) => !s.megaprojectCompleted[mp.id]);
            if (nextIdx >= 0) s.focusedProjectIdx = nextIdx;
            if (this.cb.onMegaprojectComplete) this.cb.onMegaprojectComplete(project);
          }
        }
      }

      s.energy += toPool;
      s.runEnergy += joules;
      s.lifetimeEnergy += joules;

      // Advance energy contract
      const completedContract = VF.advanceContract(s, 'energy', joules);
      if (completedContract && this.cb.onContractComplete) {
        this.cb.onContractComplete(completedContract);
      }

      // Check milestones
      this._checkMilestones();
    }

    _checkMilestones() {
      const s = this.state;
      for (const ms of VF.MILESTONES) {
        if (!s.milestonesClaimed[ms.id] && s.lifetimeEnergy >= ms.target) {
          s.milestonesClaimed[ms.id] = true;
          s.energy += ms.reward;
          s.runEnergy += ms.reward;
          s.lifetimeEnergy += ms.reward;
          if (this.cb.onMilestone) this.cb.onMilestone(ms);
        }
      }
    }

    manualCrank(xNorm = 0.24, yNorm = 0.62, isAuto = false) {
      const s = this.state;
      const stats = VF.computeStats(s);

      // Build RPM flywheel momentum (auto-crank maintains gentle RPM)
      const rpmGain = isAuto ? stats.rpmGainPerClick * 0.35 : stats.rpmGainPerClick;
      s.rpm = Math.min(100, (s.rpm || 0) + rpmGain);

      // Recompute crank power with updated RPM
      const freshStats = VF.computeStats(s);
      const isCrit = !isAuto && Math.random() < freshStats.critChance;
      const autoScale = isAuto ? 0.55 : 1.0;
      const amount = freshStats.crankPower * autoScale * (isCrit ? freshStats.critMult : 1);

      s.totalCranks += 1;
      if (isCrit) s.totalCrits += 1;

      this._awardEnergy(amount, true);

      // Charge Overdrive capacitor on cranks (if not currently discharging)
      if (s.overdriveTimer <= 0) {
        const clickCharge = (isAuto ? 0.2 : 0.95) * freshStats.overdriveChargeRate;
        s.overdriveCharge = Math.min(100, s.overdriveCharge + clickCharge);
      }

      // Advance contracts
      const cCrank = VF.advanceContract(s, 'cranks', 1);
      if (cCrank && this.cb.onContractComplete) this.cb.onContractComplete(cCrank);
      if (isCrit) {
        const cCrit = VF.advanceContract(s, 'crits', 1);
        if (cCrit && this.cb.onContractComplete) this.cb.onContractComplete(cCrit);
      }

      const info = { amount, isCrit, isAuto, rpm: s.rpm, xNorm, yNorm };
      if (this.cb.onCrank) this.cb.onCrank(info);
      return info;
    }

    ventHeat() {
      const s = this.state;
      if (s.ventCooldown > 0) return false;
      if (s.coreHeat <= 0 && s.scramTimer <= 0) return false;

      s.coreHeat = Math.max(0, s.coreHeat - 36);
      if (s.scramTimer > 0) {
        s.scramTimer = Math.max(0, s.scramTimer - 2.2);
      }
      s.ventCooldown = 3.5;
      if (this.cb.onVent) this.cb.onVent();
      return true;
    }

    triggerOverdrive() {
      const s = this.state;
      if (s.overdriveCharge < 100 || s.overdriveTimer > 0) return false;
      const stats = VF.computeStats(s);
      s.overdriveCharge = 0;
      s.overdriveTimer = stats.overdriveDuration;
      s.scramTimer = 0;
      s.coreHeat = Math.min(s.coreHeat, stats.sweetSpotMax - 5);
      s.totalOverdrives += 1;
      if (this.cb.onOverdriveStart) this.cb.onOverdriveStart(stats);
      return true;
    }

    zapSurgeOrb(orbId) {
      const idx = this.surgeOrbs.findIndex((o) => o.id === orbId);
      if (idx < 0) return null;
      const orb = this.surgeOrbs[idx];
      this.surgeOrbs.splice(idx, 1);

      const s = this.state;
      const stats = VF.computeStats(s);
      const payout = Math.ceil(
        Math.max(20, stats.basePassiveWatts * 8 + stats.crankPower * 6) * stats.orbPayMult
      );
      s.totalOrbsZapped += 1;
      this._awardEnergy(payout, true);
      if (s.overdriveTimer <= 0) {
        s.overdriveCharge = Math.min(100, s.overdriveCharge + 14);
      }
      const result = { orb, payout };
      if (this.cb.onOrbZapped) this.cb.onOrbZapped(result);
      return result;
    }

    _spawnSurgeOrb() {
      if (this.surgeOrbs.length >= 2) return;
      const fromLeft = Math.random() < 0.5;
      this.surgeOrbs.push({
        id: this.nextOrbId++,
        x: fromLeft ? -0.04 : 1.04,
        y: 0.16 + Math.random() * 0.34,
        vx: (fromLeft ? 1 : -1) * (0.045 + Math.random() * 0.03),
        phase: Math.random() * Math.PI * 2,
        life: 0,
        maxLife: 18,
      });
    }

    _runAutoBuyer() {
      const s = this.state;
      const stats = VF.computeStats(s);
      if (!stats.autoBuyUnlocked || !s.autoBuyEnabled) return;

      // 1. Prioritize affordable Tech Lab upgrades
      for (const lab of VF.LAB_UPGRADES) {
        if (!s.labOwned[lab.id] && VF.isLabUnlocked(s, lab)) {
          const cost = Math.ceil(lab.cost * stats.costDiscount);
          if (s.energy >= cost) {
            const res = VF.buyLabUpgrade(s, lab.id);
            if (res.ok && this.cb.onAutoBuy) this.cb.onAutoBuy(lab.name);
            return;
          }
        }
      }

      // 2. Buy best ROI affordable generator or crank upgrade
      let bestCandidate = null;
      for (const gen of VF.GENERATORS) {
        if (!VF.isGeneratorVisible(s, gen)) continue;
        const cost = VF.getGeneratorCost(gen, s.generators[gen.id] || 0, stats.costDiscount);
        if (s.energy >= cost) {
          const score = gen.baseWatts / cost;
          if (!bestCandidate || score > bestCandidate.score) {
            bestCandidate = { kind: 'gen', id: gen.id, name: gen.name, score };
          }
        }
      }
      if (bestCandidate) {
        const res = VF.buyGenerator(s, bestCandidate.id, 1);
        if (res.ok && this.cb.onAutoBuy) this.cb.onAutoBuy(bestCandidate.name);
      }
    }

    step(dt) {
      const s = this.state;
      if (dt <= 0 || !Number.isFinite(dt)) return;
      const clampedDt = Math.min(dt, 0.25);
      s.playTime += clampedDt;

      // Vent cooldown
      if (s.ventCooldown > 0) {
        s.ventCooldown = Math.max(0, s.ventCooldown - clampedDt);
      }

      // Weather cycle
      s.weatherTimer -= clampedDt;
      if (s.weatherTimer <= 0) {
        const candidates = VF.WEATHERS.filter((w) => w.id !== s.weatherId);
        const next = candidates[Math.floor(Math.random() * candidates.length)];
        s.weatherId = next.id;
        s.weatherTimer =
          VF.CONSTANTS.WEATHER_MIN_DURATION +
          Math.random() * (VF.CONSTANTS.WEATHER_MAX_DURATION - VF.CONSTANTS.WEATHER_MIN_DURATION);
        if (this.cb.onWeatherChange) this.cb.onWeatherChange(next);
      }

      const stats = VF.computeStats(s);

      // Overdrive timer & cosmetic lightning surges
      if (s.overdriveTimer > 0) {
        s.overdriveTimer = Math.max(0, s.overdriveTimer - clampedDt);
        this.overdriveZapAccum += clampedDt;
        if (this.overdriveZapAccum >= 0.65) {
          this.overdriveZapAccum = 0;
          if (this.cb.onOverdriveZap) this.cb.onOverdriveZap();
        }
        if (s.overdriveTimer === 0 && this.cb.onOverdriveEnd) {
          this.cb.onOverdriveEnd();
        }
      }

      // Core Heat & Thermal Scram simulation
      if (s.scramTimer > 0) {
        s.scramTimer = Math.max(0, s.scramTimer - clampedDt);
        s.coreHeat = Math.max(0, s.coreHeat - 18 * clampedDt);
      } else if (s.overdriveTimer > 0) {
        // Overdrive locks cooling to zero risk
        s.coreHeat = Math.max(0, s.coreHeat - 14 * clampedDt);
      } else {
        const netHeat = stats.heatGainRate - stats.coolRate;
        s.coreHeat = Math.max(0, Math.min(100, s.coreHeat + netHeat * clampedDt));
        if (s.coreHeat >= 100) {
          s.scramTimer = VF.CONSTANTS.SCRAM_DURATION;
          s.overclock = 100;
          if (this.cb.onThermalScram) this.cb.onThermalScram();
        }
      }

      // RPM flywheel decay
      if (s.rpm > 0) {
        s.rpm = Math.max(0, s.rpm - stats.rpmDecayRate * clampedDt);
      }

      // Auto-Crank
      if (stats.autoCrankUnlocked && s.autoCrankEnabled && stats.autoCrankRate > 0) {
        this.autoCrankAccum += clampedDt * stats.autoCrankRate;
        const maxPerStep = 4;
        let fired = 0;
        while (this.autoCrankAccum >= 1 && fired < maxPerStep) {
          this.autoCrankAccum -= 1;
          this.manualCrank(0.2 + Math.random() * 0.08, 0.56 + Math.random() * 0.1, true);
          fired++;
        }
      }

      // Passive generator energy tick
      const liveStats = VF.computeStats(s);
      if (liveStats.totalWatts > 0) {
        this._awardEnergy(liveStats.totalWatts * clampedDt, true);
        if (liveStats.totalWatts > s.peakWatts) {
          s.peakWatts = liveStats.totalWatts;
        }
      }

      // Passive Overdrive capacitor charging (~65s full passive charge)
      if (s.overdriveTimer <= 0 && (liveStats.totalWatts > 0 || s.totalCranks > 0)) {
        const baseChargePerSec = liveStats.totalWatts > 0 ? 1.45 : 0.25;
        s.overdriveCharge = Math.min(
          100,
          s.overdriveCharge + baseChargePerSec * liveStats.overdriveChargeRate * clampedDt
        );
      }

      // Floating Plasma Surge Orbs (every ~48-78s base)
      this.orbSpawnAccum -= clampedDt * liveStats.orbSpawnRateMult;
      if (this.orbSpawnAccum <= 0) {
        this._spawnSurgeOrb();
        this.orbSpawnAccum = 48 + Math.random() * 30;
      }
      for (let i = this.surgeOrbs.length - 1; i >= 0; i--) {
        const orb = this.surgeOrbs[i];
        orb.life += clampedDt;
        orb.x += orb.vx * clampedDt;
        orb.phase += clampedDt * 3.5;
        if (orb.life >= orb.maxLife || orb.x < -0.08 || orb.x > 1.08) {
          this.surgeOrbs.splice(i, 1);
        }
      }

      // Auto-Buyer check
      if (liveStats.autoBuyUnlocked && s.autoBuyEnabled) {
        this.autoBuyAccum += clampedDt;
        if (this.autoBuyAccum >= 0.75) {
          this.autoBuyAccum = 0;
          this._runAutoBuyer();
        }
      }
    }
  }

  VF.GridSimulation = GridSimulation;
})(typeof window !== 'undefined' ? window : globalThis);
