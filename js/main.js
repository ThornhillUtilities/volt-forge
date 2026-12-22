(function (root) {
  'use strict';

  const VF = (root.VF = root.VF || {});

  function boot() {
    const canvas = document.getElementById('game-canvas');
    if (!canvas) return;

    let state = VF.loadState();
    const audio = new VF.SoundEngine();
    audio.setMuted(state.muted);
    audio.setMusicEnabled(!!state.musicEnabled);

    const renderer = new VF.GridRenderer(canvas);
    let ui = null;

    const sim = new VF.GridSimulation(state, {
      onCrank(info) {
        audio.playCrank(info.rpm / 100, info.isCrit, info.isAuto);
        renderer.spawnCrankEffect(info);
      },
      onVent() {
        audio.playVent();
        renderer.spawnVentSteam();
        if (ui) ui.showToast('COOLANT VENTED — CORE HEAT REDUCED!');
      },
      onThermalScram() {
        audio.playScram();
        if (ui) ui.showToast('⚠ THERMAL SCRAM! OVERCLOCK RESET TO 100%');
      },
      onOverdriveStart(stats) {
        audio.playOverdrive();
        audio.setMusicIntense(true);
        renderer.spawnOverdriveBurst();
        if (ui) ui.showToast(`⚡ OVERDRIVE UNLEASHED! ${stats.overdriveMult.toFixed(1)}x OUTPUT!`);
      },
      onOverdriveZap() {
        const x1 = renderer.width * (0.15 + Math.random() * 0.7);
        const x2 = renderer.width * (0.15 + Math.random() * 0.7);
        renderer.spawnLightningBolt(x1, 0, x2, renderer.getGroundY() - 20, '#e9d5ff');
      },
      onOverdriveEnd() {
        audio.setMusicIntense(false);
      },
      onOrbZapped({ orb, payout }) {
        audio.playOrbZap();
        renderer.spawnOrbZapEffect(orb, payout);
        if (ui) ui.showToast(`⚡ PLASMA ORB ZAPPED! +${VF.formatEnergy(payout)}`);
      },
      onWeatherChange(nextWeather) {
        if (ui) ui.showToast(`WEATHER SHIFT: ${nextWeather.name} (${nextWeather.bonusLabel})`);
      },
      onMilestone(ms) {
        audio.playFanfare();
        if (ui) ui.showToast(`★ MILESTONE: ${ms.title} (+${VF.formatEnergy(ms.reward)})`);
        VF.saveState(state);
      },
      onContractComplete(contract) {
        audio.playFanfare();
        if (ui) ui.showToast(`✓ ${contract.title} COMPLETE (+${VF.formatEnergy(contract.reward)})`);
      },
      onMegaprojectComplete(project) {
        audio.playFanfare();
        renderer.spawnOverdriveBurst();
        if (ui) ui.showToast(`⚡ ${project.name} ONLINE! (${project.rewardText})`);
        VF.saveState(state);
      },
      onAutoBuy(name) {
        audio.playBuy(false);
      },
    });

    ui = new VF.UIController({
      onCrank() {
        sim.manualCrank(0.16 + (Math.random() - 0.5) * 0.06, 0.58 + (Math.random() - 0.5) * 0.06, false);
        ui.pulseCrankButton();
      },
      onOverclockChange(val) {
        const stats = VF.computeStats(state);
        state.overclock = Math.max(100, Math.min(stats.maxOverclock, val));
      },
      onVent() {
        sim.ventHeat();
      },
      onOverdrive() {
        sim.triggerOverdrive();
      },
      onToggleAutoCrank() {
        const stats = VF.computeStats(state);
        if (!stats.autoCrankUnlocked) return;
        state.autoCrankEnabled = !state.autoCrankEnabled;
        VF.saveState(state);
      },
      onSelectMode(modeId) {
        const def = VF.getModeDef(modeId);
        if (!VF.isModeUnlocked(state, def)) return;
        state.gridMode = modeId;
        audio.playBuy(false);
        VF.saveState(state);
      },
      onCycleProject(dir) {
        const len = VF.MEGAPROJECTS.length;
        state.focusedProjectIdx = ((state.focusedProjectIdx + dir) % len + len) % len;
      },
      onToggleChannel() {
        const proj = VF.getFocusedMegaproject(state);
        if (!proj || state.megaprojectCompleted[proj.id]) return;
        state.channelingProject = !state.channelingProject;
        audio.playBuy(false);
      },
      onCycleBuyMult() {
        const order = [1, 10, 'max'];
        const idx = order.indexOf(state.buyMult);
        state.buyMult = order[(idx + 1) % order.length];
      },
      onToggleAutoBuy() {
        const stats = VF.computeStats(state);
        if (!stats.autoBuyUnlocked) return;
        state.autoBuyEnabled = !state.autoBuyEnabled;
        VF.saveState(state);
      },
      onBuyGenerator(genId) {
        const res = VF.buyGenerator(state, genId);
        if (res.ok) {
          audio.playBuy(res.bought >= 5 || res.gen.tier >= 6);
          const anchor = renderer.getCrankAnchor();
          const slot = renderer.getGeneratorSlot(genId);
          renderer.spawnLightningBolt(
            anchor.x,
            anchor.y - 44,
            slot.x,
            slot.y - 30,
            res.gen.accent
          );
          if (res.completedContract) {
            audio.playFanfare();
            ui.showToast(
              `✓ ${res.completedContract.title} COMPLETE (+${VF.formatEnergy(res.completedContract.reward)})`
            );
          }
          VF.saveState(state);
          ui.sync(state, VF.computeStats(state));
        }
      },
      onBuyCrankUpgrade(upgId) {
        const res = VF.buyCrankUpgrade(state, upgId);
        if (res.ok) {
          audio.playBuy(res.level % 5 === 0);
          VF.saveState(state);
          ui.sync(state, VF.computeStats(state));
        }
      },
      onBuyLabUpgrade(labId) {
        const res = VF.buyLabUpgrade(state, labId);
        if (res.ok) {
          audio.playFanfare();
          ui.showToast(`RESEARCH COMPLETE: ${res.lab.name}`);
          VF.saveState(state);
          ui.sync(state, VF.computeStats(state));
        }
      },
      onBuyQuantumTech(techId) {
        const res = VF.buyQuantumTech(state, techId);
        if (res.ok) {
          audio.playFanfare();
          VF.saveState(state);
          ui.renderTechTreeModal(state);
          ui.sync(state, VF.computeStats(state));
        }
      },
      onAscend() {
        if (!VF.canAscend(state)) return;
        const earn = VF.calculateAscensionCores(state);
        const ok = window.confirm(
          `ASCEND THE GRID?\n\nReset generators, upgrades & megaprojects to claim +${earn} Quantum Cores (+${
            earn * 10
          }% permanent passive output + Tech Tree unlocks).`
        );
        if (!ok) return;
        const res = VF.performAscension(state);
        if (res.ok) {
          sim.setState(state);
          audio.playOverdrive();
          renderer.spawnOverdriveBurst();
          ui.showToast(`★ GRID ASCENSION #${state.ascensions}! +${res.earned} Q-CORES`);
          VF.saveState(state);
          ui.lastRenderedKey = '';
          ui.sync(state, VF.computeStats(state));
        }
      },
      onToggleMusic() {
        state.musicEnabled = !state.musicEnabled;
        audio.setMusicEnabled(state.musicEnabled);
        VF.saveState(state);
      },
      onToggleMute() {
        state.muted = !state.muted;
        audio.setMuted(state.muted);
        VF.saveState(state);
      },
      onTabChange() {
        ui.sync(state, VF.computeStats(state));
      },
      onModalOpen(id) {
        const stats = VF.computeStats(state);
        if (id === 'modal-milestones') ui.renderMilestonesModal(state);
        if (id === 'modal-techtree') ui.renderTechTreeModal(state);
        if (id === 'modal-settings') ui.renderSettingsModal(state, stats);
      },
      onSaveNow() {
        VF.saveState(state);
        ui.showToast('GRID STATE SAVED!');
      },
      onHardReset() {
        if (!window.confirm('HARD RESET ALL VOLT FORGE PROGRESS? This cannot be undone.')) return;
        VF.clearSave();
        state = VF.createInitialState();
        sim.setState(state);
        audio.setMuted(false);
        audio.setMusicEnabled(false);
        ui.closeModal('modal-settings');
        ui.lastRenderedKey = '';
        ui.showToast('POWER GRID RESET TO ZERO.');
        ui.sync(state, VF.computeStats(state));
      },
    });

    // Interactive Canvas Click: Zap floating Surge Orbs OR Crank the Generator!
    canvas.addEventListener('pointerdown', (e) => {
      const rect = canvas.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;

      const hitOrb = renderer.hitTestOrb(cx, cy, sim.surgeOrbs);
      if (hitOrb) {
        sim.zapSurgeOrb(hitOrb.id);
        return;
      }

      sim.manualCrank(cx / Math.max(1, rect.width), cy / Math.max(1, rect.height), false);
      ui.pulseCrankButton();
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (!e.repeat) {
          sim.manualCrank(0.16 + (Math.random() - 0.5) * 0.05, 0.58, false);
          ui.pulseCrankButton();
        }
      } else if (e.key === 'e' || e.key === 'E') {
        sim.triggerOverdrive();
      } else if (e.key === 'v' || e.key === 'V') {
        sim.ventHeat();
      } else if (e.key === '1') {
        ui.setTab('generators');
      } else if (e.key === '2') {
        ui.setTab('crank');
      } else if (e.key === '3') {
        ui.setTab('lab');
      }
    });

    window.addEventListener('resize', () => renderer.resize());
    window.addEventListener('orientationchange', () => {
      setTimeout(() => renderer.resize(), 180);
    });

    // Announce offline earnings if returning player
    if (state._offlineBonus) {
      const { seconds, energy } = state._offlineBonus;
      delete state._offlineBonus;
      ui.showToast(`WELCOME BACK! +${VF.formatEnergy(energy)} GENERATED (${Math.round(seconds / 60)}m IDLE)`);
    }

    // Main 60fps render & fixed-step simulation loop
    let lastTime = performance.now();
    let uiAccum = 0;
    let saveAccum = 0;

    function frame(now) {
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      sim.step(dt);
      const stats = VF.computeStats(state);
      renderer.update(dt, state, stats);
      renderer.render(state, stats, sim.surgeOrbs);

      uiAccum += dt;
      if (uiAccum >= 0.09) {
        uiAccum = 0;
        ui.sync(state, stats);
      }

      saveAccum += dt;
      if (saveAccum >= 10) {
        saveAccum = 0;
        VF.saveState(state);
      }

      requestAnimationFrame(frame);
    }

    ui.sync(state, VF.computeStats(state));
    requestAnimationFrame(frame);
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', boot);
    } else {
      boot();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
