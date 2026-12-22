(function (root) {
  'use strict';

  const VF = (root.VF = root.VF || {});

  // Detailed, dark-outlined 24x24 pixel-grid SVG icons for all 10 Generators + 16x16 Upgrade icons
  const PIXEL_ICONS = {
    crankRig: `<svg viewBox="0 0 24 24" shape-rendering="crispEdges"><rect x="2" y="18" width="20" height="4" fill="#080c16"/><rect x="3" y="19" width="18" height="2" fill="#64748b"/><rect x="4" y="8" width="16" height="11" fill="#080c16"/><rect x="5" y="9" width="14" height="9" fill="#78350f"/><rect x="6" y="10" width="6" height="7" fill="#b45309"/><rect x="7" y="11" width="4" height="1" fill="#fde047"/><rect x="7" y="13" width="4" height="1" fill="#fbbf24"/><rect x="7" y="15" width="4" height="1" fill="#fde047"/><rect x="13" y="10" width="5" height="5" fill="#f59e0b"/><rect x="14" y="11" width="3" height="3" fill="#fde047"/><rect x="15" y="12" width="1" height="1" fill="#080c16"/><rect x="16" y="4" width="5" height="5" fill="#080c16"/><rect x="17" y="5" width="3" height="3" fill="#dc2626"/><rect x="17" y="5" width="1" height="1" fill="#fca5a5"/><rect x="15" y="8" width="2" height="3" fill="#cbd5e1"/><rect x="8" y="4" width="6" height="4" fill="#080c16"/><rect x="9" y="5" width="4" height="2" fill="#fde047"/></svg>`,
    waterwheel: `<svg viewBox="0 0 24 24" shape-rendering="crispEdges"><rect x="1" y="18" width="22" height="4" fill="#080c16"/><rect x="2" y="19" width="20" height="2" fill="#0284c7"/><rect x="4" y="19" width="5" height="1" fill="#7dd3fc"/><rect x="13" y="19" width="6" height="1" fill="#bae6fd"/><rect x="2" y="7" width="10" height="12" fill="#080c16"/><rect x="3" y="8" width="8" height="10" fill="#475569"/><rect x="1" y="4" width="12" height="4" fill="#080c16"/><rect x="2" y="5" width="10" height="2" fill="#2563eb"/><rect x="3" y="5" width="8" height="1" fill="#60a5fa"/><rect x="5" y="10" width="4" height="5" fill="#fde047"/><rect x="11" y="7" width="11" height="11" fill="#080c16"/><rect x="12" y="8" width="9" height="9" fill="#92400e"/><rect x="13" y="9" width="7" height="7" fill="#d97706"/><rect x="16" y="6" width="1" height="13" fill="#78350f"/><rect x="10" y="12" width="13" height="1" fill="#78350f"/><rect x="15" y="11" width="3" height="3" fill="#cbd5e1"/><rect x="16" y="12" width="1" height="1" fill="#fde047"/></svg>`,
    coalPlant: `<svg viewBox="0 0 24 24" shape-rendering="crispEdges"><rect x="5" y="1" width="4" height="3" fill="#94a3b8"/><rect x="15" y="2" width="4" height="3" fill="#cbd5e1"/><rect x="4" y="4" width="5" height="8" fill="#080c16"/><rect x="5" y="5" width="3" height="7" fill="#991b1b"/><rect x="5" y="6" width="3" height="1" fill="#f59e0b"/><rect x="15" y="5" width="5" height="7" fill="#080c16"/><rect x="16" y="6" width="3" height="6" fill="#991b1b"/><rect x="16" y="7" width="3" height="1" fill="#f59e0b"/><rect x="2" y="10" width="20" height="12" fill="#080c16"/><rect x="3" y="11" width="18" height="2" fill="#475569"/><rect x="3" y="13" width="18" height="8" fill="#991b1b"/><rect x="4" y="13" width="16" height="1" fill="#dc2626"/><rect x="5" y="15" width="4" height="5" fill="#ea580c"/><rect x="6" y="16" width="2" height="3" fill="#fde047"/><rect x="10" y="15" width="4" height="5" fill="#ea580c"/><rect x="11" y="16" width="2" height="3" fill="#ffffff"/><rect x="15" y="15" width="4" height="5" fill="#ea580c"/><rect x="16" y="16" width="2" height="3" fill="#fde047"/></svg>`,
    windFarm: `<svg viewBox="0 0 24 24" shape-rendering="crispEdges"><rect x="7" y="20" width="10" height="3" fill="#080c16"/><rect x="8" y="21" width="8" height="1" fill="#64748b"/><rect x="10" y="9" width="4" height="12" fill="#080c16"/><rect x="11" y="10" width="2" height="10" fill="#e2e8f0"/><rect x="11" y="10" width="1" height="10" fill="#ffffff"/><rect x="10" y="2" width="4" height="7" fill="#080c16"/><rect x="11" y="3" width="2" height="6" fill="#f8fafc"/><rect x="11" y="2" width="2" height="1" fill="#38bdf8"/><rect x="3" y="10" width="7" height="4" fill="#080c16"/><rect x="4" y="11" width="6" height="2" fill="#f8fafc"/><rect x="3" y="11" width="1" height="2" fill="#38bdf8"/><rect x="14" y="10" width="7" height="4" fill="#080c16"/><rect x="14" y="11" width="6" height="2" fill="#f8fafc"/><rect x="20" y="11" width="1" height="2" fill="#38bdf8"/><rect x="10" y="9" width="4" height="4" fill="#080c16"/><rect x="11" y="10" width="2" height="2" fill="#38bdf8"/></svg>`,
    solarArray: `<svg viewBox="0 0 24 24" shape-rendering="crispEdges"><rect x="16" y="2" width="6" height="6" fill="#f59e0b"/><rect x="17" y="3" width="4" height="4" fill="#fde047"/><rect x="18" y="4" width="2" height="2" fill="#ffffff"/><rect x="9" y="6" width="6" height="15" fill="#080c16"/><rect x="10" y="11" width="4" height="9" fill="#64748b"/><rect x="10" y="7" width="4" height="4" fill="#fde047"/><rect x="11" y="8" width="2" height="2" fill="#ffffff"/><rect x="1" y="12" width="10" height="7" fill="#080c16"/><rect x="2" y="13" width="8" height="5" fill="#1d4ed8"/><rect x="3" y="14" width="6" height="3" fill="#38bdf8"/><rect x="5" y="13" width="1" height="5" fill="#1e3a8a"/><rect x="2" y="15" width="8" height="1" fill="#1e3a8a"/><rect x="13" y="12" width="10" height="7" fill="#080c16"/><rect x="14" y="13" width="8" height="5" fill="#1d4ed8"/><rect x="15" y="14" width="6" height="3" fill="#38bdf8"/><rect x="18" y="13" width="1" height="5" fill="#1e3a8a"/><rect x="14" y="15" width="8" height="1" fill="#1e3a8a"/></svg>`,
    geothermal: `<svg viewBox="0 0 24 24" shape-rendering="crispEdges"><rect x="1" y="18" width="22" height="4" fill="#080c16"/><rect x="3" y="19" width="18" height="2" fill="#ea580c"/><rect x="7" y="19" width="10" height="2" fill="#fde047"/><rect x="10" y="1" width="4" height="3" fill="#fdba74"/><rect x="7" y="4" width="10" height="3" fill="#080c16"/><rect x="8" y="5" width="8" height="1" fill="#f59e0b"/><rect x="6" y="7" width="3" height="11" fill="#080c16"/><rect x="7" y="7" width="1" height="11" fill="#94a3b8"/><rect x="15" y="7" width="3" height="11" fill="#080c16"/><rect x="16" y="7" width="1" height="11" fill="#94a3b8"/><rect x="9" y="7" width="6" height="12" fill="#080c16"/><rect x="10" y="7" width="4" height="11" fill="#f97316"/><rect x="11" y="8" width="2" height="10" fill="#fde047"/><rect x="8" y="11" width="8" height="2" fill="#cbd5e1"/></svg>`,
    nuclear: `<svg viewBox="0 0 24 24" shape-rendering="crispEdges"><rect x="3" y="2" width="5" height="3" fill="#e2e8f0"/><rect x="16" y="2" width="5" height="3" fill="#e2e8f0"/><rect x="2" y="6" width="8" height="16" fill="#080c16"/><rect x="3" y="7" width="6" height="14" fill="#94a3b8"/><rect x="3" y="7" width="2" height="14" fill="#cbd5e1"/><rect x="3" y="8" width="6" height="2" fill="#ef4444"/><rect x="14" y="6" width="8" height="16" fill="#080c16"/><rect x="15" y="7" width="6" height="14" fill="#94a3b8"/><rect x="15" y="7" width="2" height="14" fill="#cbd5e1"/><rect x="15" y="8" width="6" height="2" fill="#ef4444"/><rect x="8" y="11" width="8" height="11" fill="#080c16"/><rect x="9" y="12" width="6" height="9" fill="#334155"/><rect x="10" y="14" width="4" height="6" fill="#16a34a"/><rect x="11" y="15" width="2" height="4" fill="#4ade80"/></svg>`,
    fusion: `<svg viewBox="0 0 24 24" shape-rendering="crispEdges"><rect x="2" y="18" width="20" height="4" fill="#080c16"/><rect x="3" y="19" width="18" height="2" fill="#6366f1"/><rect x="3" y="5" width="18" height="14" fill="#080c16"/><rect x="4" y="6" width="16" height="12" fill="#312e81"/><rect x="5" y="7" width="14" height="10" fill="#080c16"/><rect x="6" y="8" width="12" height="8" fill="#7e22ce"/><rect x="7" y="9" width="10" height="6" fill="#c084fc"/><rect x="8" y="10" width="8" height="4" fill="#38bdf8"/><rect x="10" y="8" width="4" height="8" fill="#475569"/><rect x="11" y="9" width="2" height="6" fill="#cbd5e1"/><rect x="7" y="11" width="2" height="2" fill="#ffffff"/><rect x="15" y="11" width="2" height="2" fill="#ffffff"/></svg>`,
    antimatter: `<svg viewBox="0 0 24 24" shape-rendering="crispEdges"><rect x="2" y="19" width="20" height="3" fill="#080c16"/><rect x="3" y="20" width="18" height="1" fill="#f43f5e"/><rect x="3" y="3" width="4" height="17" fill="#080c16"/><rect x="4" y="4" width="2" height="15" fill="#475569"/><rect x="4" y="3" width="2" height="2" fill="#e11d48"/><rect x="17" y="3" width="4" height="17" fill="#080c16"/><rect x="18" y="4" width="2" height="15" fill="#475569"/><rect x="18" y="3" width="2" height="2" fill="#e11d48"/><rect x="8" y="6" width="8" height="8" fill="#080c16"/><rect x="9" y="7" width="6" height="6" fill="#be123c"/><rect x="10" y="8" width="4" height="4" fill="#fb7185"/><rect x="11" y="9" width="2" height="2" fill="#ffffff"/><rect x="11" y="14" width="2" height="6" fill="#fda4af"/><rect x="6" y="6" width="3" height="1" fill="#38bdf8"/><rect x="15" y="6" width="3" height="1" fill="#38bdf8"/></svg>`,
    dyson: `<svg viewBox="0 0 24 24" shape-rendering="crispEdges"><rect x="7" y="7" width="10" height="10" fill="#080c16"/><rect x="8" y="8" width="8" height="8" fill="#d97706"/><rect x="9" y="9" width="6" height="6" fill="#facc15"/><rect x="10" y="10" width="4" height="4" fill="#fef08a"/><rect x="11" y="11" width="2" height="2" fill="#ffffff"/><rect x="2" y="3" width="5" height="3" fill="#080c16"/><rect x="3" y="4" width="3" height="1" fill="#38bdf8"/><rect x="17" y="3" width="5" height="3" fill="#080c16"/><rect x="18" y="4" width="3" height="1" fill="#38bdf8"/><rect x="2" y="18" width="5" height="3" fill="#080c16"/><rect x="3" y="19" width="3" height="1" fill="#38bdf8"/><rect x="17" y="18" width="5" height="3" fill="#080c16"/><rect x="18" y="19" width="3" height="1" fill="#38bdf8"/><rect x="1" y="10" width="4" height="4" fill="#fde047"/><rect x="19" y="10" width="4" height="4" fill="#fde047"/><rect x="10" y="1" width="4" height="4" fill="#fde047"/><rect x="10" y="19" width="4" height="4" fill="#fde047"/></svg>`,

    // Crank & Grid upgrades
    copperCoil: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="4" y="3" width="8" height="10" fill="#b45309"/><rect x="3" y="5" width="10" height="2" fill="#f59e0b"/><rect x="3" y="9" width="10" height="2" fill="#f59e0b"/><rect x="6" y="1" width="4" height="2" fill="#fde047"/><rect x="6" y="13" width="4" height="2" fill="#94a3b8"/></svg>`,
    gridTap: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="2" y="7" width="12" height="2" fill="#38bdf8"/><rect x="7" y="2" width="2" height="12" fill="#fde047"/><rect x="5" y="5" width="6" height="6" fill="#0284c7"/><rect x="6" y="6" width="4" height="4" fill="#ffffff"/></svg>`,
    flywheel: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="4" y="2" width="8" height="12" fill="#64748b"/><rect x="2" y="4" width="12" height="8" fill="#64748b"/><rect x="4" y="4" width="8" height="8" fill="#94a3b8"/><rect x="6" y="6" width="4" height="4" fill="#0f172a"/><rect x="7" y="7" width="2" height="2" fill="#fde047"/></svg>`,
    sparkCrit: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="8" y="1" width="4" height="4" fill="#fde047"/><rect x="5" y="5" width="5" height="3" fill="#ffffff"/><rect x="4" y="8" width="8" height="2" fill="#facc15"/><rect x="6" y="10" width="4" height="5" fill="#f97316"/></svg>`,
    autoCrank: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="3" y="3" width="10" height="10" fill="#334155"/><rect x="4" y="4" width="8" height="8" fill="#475569"/><rect x="6" y="6" width="4" height="4" fill="#4ade80"/><rect x="7" y="1" width="2" height="2" fill="#94a3b8"/><rect x="7" y="13" width="2" height="2" fill="#94a3b8"/></svg>`,
    cryoCooler: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="7" y="1" width="2" height="14" fill="#7dd3fc"/><rect x="1" y="7" width="14" height="2" fill="#7dd3fc"/><rect x="4" y="4" width="8" height="8" fill="#0284c7"/><rect x="6" y="6" width="4" height="4" fill="#ffffff"/></svg>`,
    capacitorBank: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="3" y="2" width="10" height="12" fill="#4c1d95"/><rect x="4" y="3" width="8" height="10" fill="#7e22ce"/><rect x="7" y="4" width="3" height="4" fill="#fde047"/><rect x="6" y="8" width="4" height="4" fill="#e9d5ff"/></svg>`,
    stormCatcher: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="7" y="2" width="2" height="12" fill="#94a3b8"/><rect x="5" y="12" width="6" height="2" fill="#475569"/><rect x="6" y="1" width="4" height="3" fill="#fde047"/><rect x="3" y="4" width="2" height="3" fill="#38bdf8"/><rect x="11" y="4" width="2" height="3" fill="#38bdf8"/></svg>`,
    hvLines: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="7" y="2" width="2" height="12" fill="#cbd5e1"/><rect x="2" y="4" width="12" height="2" fill="#94a3b8"/><rect x="4" y="8" width="8" height="2" fill="#94a3b8"/><rect x="2" y="3" width="2" height="2" fill="#fde047"/><rect x="12" y="3" width="2" height="2" fill="#fde047"/></svg>`,
    labDefault: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="6" y="2" width="4" height="3" fill="#cbd5e1"/><rect x="5" y="5" width="6" height="3" fill="#38bdf8"/><rect x="3" y="8" width="10" height="5" fill="#22c55e"/><rect x="4" y="9" width="8" height="3" fill="#4ade80"/><rect x="6" y="10" width="2" height="1" fill="#ffffff"/></svg>`,
  };

  class UIController {
    constructor(handlers) {
      this.handlers = handlers;
      this.activeTab = 'generators';
      this.lastRenderedKey = '';
      this.cards = new Map();

      this.el = {
        energy: document.getElementById('hud-energy'),
        watts: document.getElementById('hud-watts'),
        peak: document.getElementById('hud-peak'),
        coresPill: document.getElementById('hud-cores-pill'),
        cores: document.getElementById('hud-cores'),

        btnMilestones: document.getElementById('btn-milestones'),
        btnMusic: document.getElementById('btn-music'),
        btnMute: document.getElementById('btn-mute'),
        btnSettings: document.getElementById('btn-settings'),

        demandRadar: document.getElementById('demand-radar'),
        demandName: document.getElementById('demand-radar-name'),
        demandReward: document.getElementById('demand-radar-reward'),
        demandFill: document.getElementById('demand-radar-fill'),
        demandCharge: document.getElementById('demand-radar-charge'),
        btnDemandPrev: document.getElementById('btn-demand-prev'),
        btnDemandNext: document.getElementById('btn-demand-next'),
        btnDemandChannel: document.getElementById('btn-demand-channel'),

        gridEraName: document.getElementById('grid-era-name'),
        gridTotalMult: document.getElementById('grid-total-mult'),
        gridCrankPwr: document.getElementById('grid-crank-pwr'),
        gridRpmMult: document.getElementById('grid-rpm-mult'),
        gridCritChance: document.getElementById('grid-crit-chance'),
        gridThermalBonus: document.getElementById('grid-thermal-bonus'),

        teleRpm: document.getElementById('tele-rpm'),
        teleClick: document.getElementById('tele-click'),
        teleUnits: document.getElementById('tele-units'),
        teleHeatPct: document.getElementById('tele-heat-pct'),
        teleHeatFill: document.getElementById('tele-heat-fill'),
        weatherName: document.getElementById('weather-name'),
        weatherBonus: document.getElementById('weather-bonus'),
        overdriveBanner: document.getElementById('overdrive-banner'),
        overdriveTimer: document.getElementById('overdrive-timer'),
        toastContainer: document.getElementById('toast-container'),

        btnCrank: document.getElementById('btn-crank'),
        crankRpmBar: document.getElementById('crank-rpm-bar'),
        crankLabel: document.getElementById('crank-label'),
        crankSub: document.getElementById('crank-sub'),
        overclockSlider: document.getElementById('overclock-slider'),
        overclockVal: document.getElementById('overclock-val'),
        btnVent: document.getElementById('btn-vent'),
        modeSelector: document.getElementById('mode-selector'),
        btnOverdrive: document.getElementById('btn-overdrive'),
        overdriveProgress: document.getElementById('overdrive-progress'),
        overdriveLabel: document.getElementById('overdrive-label'),
        btnAuto: document.getElementById('btn-auto'),
        autoLabel: document.getElementById('auto-label'),
        autoSub: document.getElementById('auto-sub'),

        tabButtons: Array.from(document.querySelectorAll('.tab-btn')),
        dotGenerators: document.getElementById('dot-generators'),
        dotCrank: document.getElementById('dot-crank'),
        dotLab: document.getElementById('dot-lab'),
        specsStrip: document.getElementById('specs-strip'),
        btnBuyMult: document.getElementById('btn-buymult'),
        btnAutoBuy: document.getElementById('btn-autobuy'),

        contractTitle: document.getElementById('contract-title'),
        contractReward: document.getElementById('contract-reward'),
        contractDesc: document.getElementById('contract-desc'),
        contractFill: document.getElementById('contract-fill'),
        contractPct: document.getElementById('contract-pct'),
        upgradeList: document.getElementById('upgrade-list'),

        prestigeSub: document.getElementById('prestige-sub'),
        btnTechTree: document.getElementById('btn-tech-tree'),
        btnPrestige: document.getElementById('btn-prestige'),

        modalMilestones: document.getElementById('modal-milestones'),
        milestonesList: document.getElementById('milestones-list'),
        modalTechTree: document.getElementById('modal-techtree'),
        techCoresAvail: document.getElementById('tech-cores-avail'),
        techPassiveInfo: document.getElementById('tech-passive-info'),
        techList: document.getElementById('tech-list'),
        modalSettings: document.getElementById('modal-settings'),
        settingsStats: document.getElementById('settings-stats'),
        projectsSummary: document.getElementById('projects-summary'),
        btnSaveNow: document.getElementById('btn-save-now'),
        btnResetSave: document.getElementById('btn-reset-save'),
      };

      this._bindEvents();
      this._buildModeButtons();
    }

    _bindEvents() {
      this.el.btnCrank.addEventListener('click', () => this.handlers.onCrank());
      this.el.overclockSlider.addEventListener('input', (e) => {
        this.handlers.onOverclockChange(Number(e.target.value));
      });
      this.el.btnVent.addEventListener('click', () => this.handlers.onVent());
      this.el.btnOverdrive.addEventListener('click', () => this.handlers.onOverdrive());
      this.el.btnAuto.addEventListener('click', () => this.handlers.onToggleAutoCrank());

      this.el.btnDemandPrev.addEventListener('click', () => this.handlers.onCycleProject(-1));
      this.el.btnDemandNext.addEventListener('click', () => this.handlers.onCycleProject(1));
      this.el.btnDemandChannel.addEventListener('click', () => this.handlers.onToggleChannel());

      this.el.btnBuyMult.addEventListener('click', () => this.handlers.onCycleBuyMult());
      this.el.btnAutoBuy.addEventListener('click', () => this.handlers.onToggleAutoBuy());

      this.el.btnMusic.addEventListener('click', () => this.handlers.onToggleMusic());
      this.el.btnMute.addEventListener('click', () => this.handlers.onToggleMute());
      this.el.btnMilestones.addEventListener('click', () => this.openModal('modal-milestones'));
      this.el.btnSettings.addEventListener('click', () => this.openModal('modal-settings'));
      this.el.btnTechTree.addEventListener('click', () => this.openModal('modal-techtree'));
      this.el.coresPill.addEventListener('click', () => this.openModal('modal-techtree'));
      this.el.btnPrestige.addEventListener('click', () => this.handlers.onAscend());

      this.el.btnSaveNow.addEventListener('click', () => this.handlers.onSaveNow());
      this.el.btnResetSave.addEventListener('click', () => this.handlers.onHardReset());

      for (const btn of this.el.tabButtons) {
        btn.addEventListener('click', () => this.setTab(btn.dataset.tab));
      }

      document.querySelectorAll('[data-close]').forEach((btn) => {
        btn.addEventListener('click', () => this.closeModal(btn.dataset.close));
      });

      document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
        backdrop.addEventListener('click', (e) => {
          if (e.target === backdrop) backdrop.classList.add('hidden');
        });
      });
    }

    _buildModeButtons() {
      this.el.modeSelector.innerHTML = '';
      this.modeButtons = new Map();
      for (const m of VF.GRID_MODES) {
        const btn = document.createElement('button');
        btn.className = 'btn-mode';
        btn.style.setProperty('--mode-col', m.color);
        btn.textContent = m.short;
        btn.title = m.tooltip;
        btn.addEventListener('click', () => this.handlers.onSelectMode(m.id));
        this.el.modeSelector.appendChild(btn);
        this.modeButtons.set(m.id, btn);
      }
    }

    setTab(tab) {
      if (this.activeTab === tab) return;
      this.activeTab = tab;
      this.lastRenderedKey = '';
      for (const btn of this.el.tabButtons) {
        btn.classList.toggle('active', btn.dataset.tab === tab);
      }
      this.handlers.onTabChange();
    }

    openModal(id) {
      const m = document.getElementById(id);
      if (m) m.classList.remove('hidden');
      this.handlers.onModalOpen(id);
    }

    closeModal(id) {
      const m = document.getElementById(id);
      if (m) m.classList.add('hidden');
    }

    showToast(text) {
      const div = document.createElement('div');
      div.className = 'toast';
      div.textContent = text;
      this.el.toastContainer.appendChild(div);
      setTimeout(() => {
        div.remove();
      }, 3200);
    }

    pulseCrankButton() {
      this.el.btnCrank.classList.add('pressed');
      clearTimeout(this._crankPressTimer);
      this._crankPressTimer = setTimeout(() => {
        this.el.btnCrank.classList.remove('pressed');
      }, 90);
    }

    _getVisibleListKey(state) {
      if (this.activeTab === 'generators') {
        const vis = VF.GENERATORS.filter((g) => VF.isGeneratorVisible(state, g)).map((g) => g.id);
        // Always show next 1 upcoming locked generator as a teaser!
        if (vis.length < VF.GENERATORS.length) {
          vis.push(`teaser:${VF.GENERATORS[vis.length].id}`);
        }
        return `gen:${vis.join(',')}`;
      }
      if (this.activeTab === 'crank') {
        return 'crank:all';
      }
      const visLab = VF.LAB_UPGRADES.filter((l) => VF.isLabVisible(state, l)).map(
        (l) => `${l.id}:${state.labOwned[l.id] ? 1 : 0}`
      );
      return `lab:${visLab.join(',')}`;
    }

    _rebuildList(state, stats) {
      this.el.upgradeList.innerHTML = '';
      this.cards.clear();

      if (this.activeTab === 'generators') {
        const visibleGens = VF.GENERATORS.filter((g) => VF.isGeneratorVisible(state, g));
        const nextTeaser =
          visibleGens.length < VF.GENERATORS.length ? VF.GENERATORS[visibleGens.length] : null;

        for (const gen of visibleGens) {
          const card = document.createElement('div');
          card.className = 'upgrade-card';
          card.innerHTML = `
            <div class="upg-top">
              <div class="upg-title-wrap">
                <div class="upg-icon">${PIXEL_ICONS[gen.id] || PIXEL_ICONS.crankRig}</div>
                <div class="upg-name-block">
                  <div class="upg-name">${gen.name}</div>
                  <div class="upg-sub" data-role="rate">0 W total</div>
                </div>
              </div>
              <span class="upg-level" data-role="count">OWNED 0</span>
            </div>
            <p class="upg-desc">${gen.description}</p>
            <div class="upg-bottom">
              <div class="upg-effect" data-role="unit">+1 W each</div>
              <div class="upg-actions">
                <button class="btn-buy" data-role="buy">15 J</button>
              </div>
            </div>
          `;
          card.querySelector('[data-role="buy"]').addEventListener('click', () => {
            this.handlers.onBuyGenerator(gen.id);
          });
          this.el.upgradeList.appendChild(card);
          this.cards.set(`gen:${gen.id}`, { card, gen });
        }

        if (nextTeaser) {
          const card = document.createElement('div');
          card.className = 'upgrade-card locked-tier';
          card.innerHTML = `
            <div class="upg-top">
              <div class="upg-title-wrap">
                <div class="upg-icon">${PIXEL_ICONS[nextTeaser.id] || PIXEL_ICONS.crankRig}</div>
                <div class="upg-name-block">
                  <div class="upg-name">NEXT TIER: ${nextTeaser.name}</div>
                  <div class="upg-sub">UNLOCKS AT ${VF.formatEnergy(nextTeaser.unlockAt * 0.5)}</div>
                </div>
              </div>
              <span class="upg-level">TIER ${nextTeaser.tier}</span>
            </div>
            <p class="upg-desc">Generate more energy to unlock this advanced generator blueprint.</p>
          `;
          this.el.upgradeList.appendChild(card);
        }
      } else if (this.activeTab === 'crank') {
        for (const upg of VF.CRANK_UPGRADES) {
          const card = document.createElement('div');
          card.className = 'upgrade-card';
          card.innerHTML = `
            <div class="upg-top">
              <div class="upg-title-wrap">
                <div class="upg-icon">${PIXEL_ICONS[upg.id] || PIXEL_ICONS.copperCoil}</div>
                <div class="upg-name-block">
                  <div class="upg-name">${upg.name}</div>
                  <div class="upg-sub" data-role="cur"></div>
                </div>
              </div>
              <span class="upg-level" data-role="lvl">LV 0/${upg.maxLevel}</span>
            </div>
            <p class="upg-desc">${upg.description}</p>
            <div class="upg-bottom">
              <div class="upg-effect" data-role="next"></div>
              <div class="upg-actions">
                <button class="btn-buy" data-role="buy">20 J</button>
              </div>
            </div>
          `;
          card.querySelector('[data-role="buy"]').addEventListener('click', () => {
            this.handlers.onBuyCrankUpgrade(upg.id);
          });
          this.el.upgradeList.appendChild(card);
          this.cards.set(`crank:${upg.id}`, { card, upg });
        }
      } else {
        // TECH LAB: Show unowned visible first, then owned at bottom
        const visibleLabs = VF.LAB_UPGRADES.filter((l) => VF.isLabVisible(state, l)).sort((a, b) => {
          const ao = state.labOwned[a.id] ? 1 : 0;
          const bo = state.labOwned[b.id] ? 1 : 0;
          if (ao !== bo) return ao - bo;
          return a.cost - b.cost;
        });

        if (visibleLabs.length === 0) {
          const empty = document.createElement('div');
          empty.className = 'upgrade-card locked-tier';
          empty.innerHTML = `
            <div class="upg-name">TECH LAB STANDBY</div>
            <p class="upg-desc">Build at least 5 Clockwork Crank Rigs to unlock high-impact Grid Research &amp; Synergies!</p>
          `;
          this.el.upgradeList.appendChild(empty);
        }

        for (const lab of visibleLabs) {
          const owned = !!state.labOwned[lab.id];
          const card = document.createElement('div');
          card.className = `upgrade-card ${owned ? 'owned-lab' : ''}`;
          card.innerHTML = `
            <div class="upg-top">
              <div class="upg-title-wrap">
                <div class="upg-icon">${PIXEL_ICONS[lab.targetGen] || PIXEL_ICONS.labDefault}</div>
                <div class="upg-name-block">
                  <div class="upg-name">${lab.name}</div>
                  <div class="upg-sub">${lab.badge}</div>
                </div>
              </div>
              <span class="upg-level" data-role="status">${owned ? 'RESEARCHED' : 'LAB'}</span>
            </div>
            <p class="upg-desc">${lab.description}</p>
            <div class="upg-bottom">
              <div class="upg-effect" data-role="req"></div>
              <div class="upg-actions">
                <button class="btn-buy" data-role="buy">${owned ? 'OWNED' : VF.formatEnergy(lab.cost)}</button>
              </div>
            </div>
          `;
          card.querySelector('[data-role="buy"]').addEventListener('click', () => {
            this.handlers.onBuyLabUpgrade(lab.id);
          });
          this.el.upgradeList.appendChild(card);
          this.cards.set(`lab:${lab.id}`, { card, lab });
        }
      }
    }

    sync(state, stats) {
      // Top HUD
      this.el.energy.textContent = VF.formatEnergy(state.energy);
      this.el.watts.textContent = `${VF.formatPower(stats.netWatts)}${stats.isChanneling ? '*' : ''}`;
      this.el.peak.textContent = VF.formatPower(state.peakWatts);

      if (state.totalCoresEarned > 0 || state.quantumCores > 0 || state.ascensions > 0) {
        this.el.coresPill.classList.remove('hidden');
        this.el.cores.textContent = `${state.quantumCores}`;
      } else {
        this.el.coresPill.classList.add('hidden');
      }

      this.el.btnMusic.textContent = state.musicEnabled ? 'BGM ON' : 'BGM OFF';
      this.el.btnMusic.classList.toggle('active-music', !!state.musicEnabled);
      this.el.btnMute.textContent = state.muted ? 'SFX OFF' : 'SFX ON';

      // Megaproject Demand Radar
      const proj = VF.getFocusedMegaproject(state);
      const allDone = VF.MEGAPROJECTS.every((mp) => state.megaprojectCompleted[mp.id]);
      if (proj) {
        const done = !!state.megaprojectCompleted[proj.id];
        const cur = done ? proj.requiredEnergy : state.megaprojectProgress[proj.id] || 0;
        const pct = Math.min(100, (cur / proj.requiredEnergy) * 100);
        this.el.demandName.textContent = `${proj.name}${done ? ' [ONLINE]' : ''}`;
        this.el.demandReward.textContent = proj.rewardText;
        this.el.demandFill.style.width = `${pct.toFixed(1)}%`;
        this.el.demandCharge.textContent = done
          ? 'POWERED'
          : `${VF.formatEnergy(cur)} / ${VF.formatEnergy(proj.requiredEnergy)}`;

        this.el.demandRadar.classList.toggle('channeling', stats.isChanneling && !done);
        this.el.demandRadar.classList.toggle('all-done', allDone);
        this.el.btnDemandChannel.disabled = done;
        this.el.btnDemandChannel.classList.toggle('active', stats.isChanneling && !done);
        this.el.btnDemandChannel.textContent = done
          ? 'DONE'
          : stats.isChanneling
          ? 'ACTIVE'
          : 'CHANNEL';
      }

      // Grid Breakdown Card
      this.el.gridEraName.textContent = stats.eraName;
      this.el.gridTotalMult.textContent = `${stats.liveGlobalMult.toFixed(2)}x MULT`;
      this.el.gridCrankPwr.textContent = VF.formatEnergy(stats.crankPower);
      this.el.gridRpmMult.textContent = `${stats.rpmMult.toFixed(2)}x RPM`;
      this.el.gridCritChance.textContent = `${Math.round(stats.critChance * 100)}%`;

      this.el.gridThermalBonus.className = 'grid-amt';
      if (stats.isScram) {
        this.el.gridThermalBonus.textContent = `SCRAM ${state.scramTimer.toFixed(1)}s`;
        this.el.gridThermalBonus.classList.add('scram');
      } else if (stats.isSweetSpot) {
        this.el.gridThermalBonus.textContent = `SWEET +${Math.round(stats.sweetSpotBonus * 100)}%`;
        this.el.gridThermalBonus.classList.add('sweet');
      } else {
        this.el.gridThermalBonus.textContent = 'NOMINAL';
      }

      // Canvas CRT Telemetry
      this.el.teleRpm.textContent = `${Math.round(state.rpm * 18)}`;
      this.el.teleClick.textContent = VF.formatEnergy(stats.crankPower);
      this.el.teleUnits.textContent = `${stats.totalBuildings}`;
      this.el.teleHeatPct.textContent = `${Math.round(state.coreHeat)}%`;
      this.el.teleHeatFill.style.width = `${Math.min(100, state.coreHeat).toFixed(1)}%`;
      this.el.teleHeatFill.className = 'heat-fill';
      if (stats.isScram || state.coreHeat > stats.sweetSpotMax) {
        this.el.teleHeatFill.classList.add('danger');
      } else if (stats.isSweetSpot) {
        this.el.teleHeatFill.classList.add('sweet');
      }

      this.el.weatherName.textContent = stats.weatherDef.name;
      this.el.weatherBonus.textContent = stats.weatherDef.bonusLabel;
      this.el.weatherBonus.style.color = stats.weatherDef.color;

      if (stats.isOverdrive) {
        this.el.overdriveBanner.classList.remove('hidden');
        this.el.overdriveTimer.textContent = `${state.overdriveTimer.toFixed(1)}s (${stats.overdriveMult.toFixed(1)}x)`;
      } else {
        this.el.overdriveBanner.classList.add('hidden');
      }

      // Control Deck
      this.el.crankLabel.textContent = stats.crankTier.verb;
      this.el.crankSub.textContent = `+${VF.formatEnergy(stats.crankPower)} / CLICK`;
      this.el.crankRpmBar.style.width = `${Math.min(100, state.rpm).toFixed(1)}%`;
      this.el.btnCrank.classList.toggle('overdrive-live', stats.isOverdrive);

      this.el.overclockSlider.max = String(stats.maxOverclock);
      if (Number(this.el.overclockSlider.value) !== stats.clampedOverclock) {
        this.el.overclockSlider.value = String(stats.clampedOverclock);
      }
      const ocStatus =
        stats.clampedOverclock <= 100
          ? 'SAFE'
          : stats.isScram
          ? 'TRIPPED'
          : stats.heatGainRate > stats.coolRate
          ? 'HEATING'
          : 'COOLED';
      this.el.overclockVal.innerHTML = `<strong>${stats.clampedOverclock}%</strong> · ${ocStatus}`;

      this.el.btnVent.disabled =
        state.ventCooldown > 0 || (state.coreHeat <= 0 && state.scramTimer <= 0);
      this.el.btnVent.textContent =
        state.ventCooldown > 0 ? `VENT ${state.ventCooldown.toFixed(1)}s` : 'VENT HEAT [V]';

      // Grid Modes
      for (const m of VF.GRID_MODES) {
        const btn = this.modeButtons.get(m.id);
        if (!btn) continue;
        const unlocked = VF.isModeUnlocked(state, m);
        btn.disabled = !unlocked;
        btn.classList.toggle('active', state.gridMode === m.id);
        btn.title = unlocked ? m.tooltip : `Unlocks at ${VF.formatEnergy(m.unlockEnergy)} generated`;
      }

      // Overdrive button
      const odReady = state.overdriveCharge >= 100 && !stats.isOverdrive;
      this.el.btnOverdrive.disabled = !odReady;
      this.el.btnOverdrive.classList.toggle('ready', odReady);
      this.el.overdriveProgress.style.width = stats.isOverdrive
        ? `${(state.overdriveTimer / stats.overdriveDuration) * 100}%`
        : `${Math.min(100, state.overdriveCharge).toFixed(1)}%`;
      this.el.overdriveLabel.textContent = stats.isOverdrive
        ? `SURGING ${state.overdriveTimer.toFixed(1)}s`
        : odReady
        ? 'OVERDRIVE READY [E]'
        : `OVERDRIVE ${Math.floor(state.overdriveCharge)}%`;

      // Auto-Crank button
      this.el.btnAuto.disabled = !stats.autoCrankUnlocked;
      this.el.btnAuto.classList.toggle('active', stats.autoCrankUnlocked && state.autoCrankEnabled);
      this.el.autoLabel.textContent = !stats.autoCrankUnlocked
        ? 'AUTO-CRANK: LOCKED'
        : state.autoCrankEnabled
        ? 'AUTO-CRANK: ON'
        : 'AUTO-CRANK: OFF';
      this.el.autoSub.textContent = stats.autoCrankUnlocked
        ? `${stats.autoCrankRate.toFixed(1)} CRANKS/S`
        : 'SERVO AUTO-CRANKER LV 1';

      // Specs strip + Buy Mult + Auto-Buy
      this.el.btnBuyMult.classList.toggle('hidden', this.activeTab !== 'generators');
      this.el.btnBuyMult.textContent =
        state.buyMult === 'max' ? 'BUY MAX' : `BUY x${state.buyMult}`;

      if (stats.autoBuyUnlocked) {
        this.el.btnAutoBuy.classList.remove('hidden');
        this.el.btnAutoBuy.classList.toggle('active', !!state.autoBuyEnabled);
        this.el.btnAutoBuy.textContent = state.autoBuyEnabled ? 'AUTO-BUY: ON' : 'AUTO-BUY: OFF';
      } else {
        this.el.btnAutoBuy.classList.add('hidden');
      }

      this._syncSpecsStrip(state, stats);
      this._syncContract(state);
      this._syncTabDots(state, stats);

      // Rebuild list only when visible items change
      const key = this._getVisibleListKey(state);
      if (key !== this.lastRenderedKey) {
        this.lastRenderedKey = key;
        this._rebuildList(state, stats);
      }
      this._updateCardsInPlace(state, stats);

      // Prestige footer
      const canAsc = VF.canAscend(state);
      const earnCores = VF.calculateAscensionCores(state);
      this.el.btnPrestige.disabled = !canAsc;
      this.el.btnPrestige.textContent = canAsc ? `ASCEND (+${earnCores})` : 'LOCKED';
      this.el.prestigeSub.textContent = canAsc
        ? `RESET FOR +${earnCores} Q-CORES (+${earnCores * 10}% PASSIVE)`
        : `GENERATE ${VF.formatEnergy(VF.CONSTANTS.PRESTIGE_UNLOCK_ENERGY)} (${Math.min(
            99,
            Math.floor((state.runEnergy / VF.CONSTANTS.PRESTIGE_UNLOCK_ENERGY) * 100)
          )}%)`;
      this.el.btnTechTree.classList.toggle('has-cores', state.quantumCores > 0);
    }

    _syncSpecsStrip(state, stats) {
      if (this.activeTab === 'generators') {
        this.el.specsStrip.innerHTML = `
          <span class="spec-chip">TOTAL <strong>${VF.formatPower(stats.totalWatts)}</strong></span>
          <span class="spec-chip">UNITS <strong>${stats.totalBuildings}</strong></span>
        `;
      } else if (this.activeTab === 'crank') {
        this.el.specsStrip.innerHTML = `
          <span class="spec-chip">CRANK <strong>${VF.formatEnergy(stats.crankPower)}</strong></span>
          <span class="spec-chip">MAX RPM <strong>${stats.maxRpmMult.toFixed(1)}x</strong></span>
        `;
      } else {
        const ownedCount = Object.keys(state.labOwned).length;
        this.el.specsStrip.innerHTML = `
          <span class="spec-chip">RESEARCHED <strong>${ownedCount}/${VF.LAB_UPGRADES.length}</strong></span>
        `;
      }
    }

    _syncContract(state) {
      const c = state.activeContract;
      if (!c) return;
      this.el.contractTitle.textContent = c.title;
      this.el.contractReward.textContent = `+${VF.formatEnergy(c.reward)}`;
      this.el.contractDesc.textContent = c.desc;
      const pct = Math.min(100, (c.progress / Math.max(1, c.target)) * 100);
      this.el.contractFill.style.width = `${pct.toFixed(1)}%`;
      this.el.contractPct.textContent =
        c.type === 'energy'
          ? `${VF.formatEnergy(c.progress)}/${VF.formatEnergy(c.target)}`
          : `${Math.floor(c.progress)}/${c.target}`;
    }

    _syncTabDots(state, stats) {
      const canBuyGen = VF.GENERATORS.some(
        (g) =>
          VF.isGeneratorVisible(state, g) &&
          state.energy >= VF.getGeneratorCost(g, state.generators[g.id] || 0, stats.costDiscount)
      );
      const canBuyCrank = VF.CRANK_UPGRADES.some((u) => {
        const lvl = state.upgrades[u.id] || 0;
        return (
          lvl < u.maxLevel &&
          state.energy >= VF.getUpgradeCost(u, lvl, stats.costDiscount)
        );
      });
      const canBuyLab = VF.LAB_UPGRADES.some(
        (l) =>
          !state.labOwned[l.id] &&
          VF.isLabUnlocked(state, l) &&
          state.energy >= Math.ceil(l.cost * stats.costDiscount)
      );

      this.el.dotGenerators.classList.toggle('hidden', !canBuyGen);
      this.el.dotCrank.classList.toggle('hidden', !canBuyCrank);
      this.el.dotLab.classList.toggle('hidden', !canBuyLab);
    }

    _updateCardsInPlace(state, stats) {
      if (this.activeTab === 'generators') {
        for (const gen of VF.GENERATORS) {
          const entry = this.cards.get(`gen:${gen.id}`);
          if (!entry) continue;
          const { card } = entry;
          const owned = state.generators[gen.id] || 0;
          const rate = stats.generatorRates[gen.id];
          const buyCount =
            state.buyMult === 'max'
              ? Math.max(1, VF.getMaxAffordableGenerators(gen, owned, state.energy, stats.costDiscount))
              : Number(state.buyMult) || 1;
          const cost = VF.getGeneratorBulkCost(gen, owned, buyCount, stats.costDiscount);
          const affordable = state.energy >= cost;

          card.classList.toggle('affordable', affordable);
          card.querySelector('[data-role="count"]').textContent = `OWNED ${owned}`;
          const sharePct = Math.round((rate.share || 0) * 100);
          card.querySelector('[data-role="rate"]').textContent =
            owned > 0
              ? `${VF.formatPower(rate.totalWatts)} (${sharePct}% GRID)`
              : `${VF.formatPower(rate.unitWatts)} / UNIT`;
          card.querySelector('[data-role="unit"]').innerHTML = `EACH <span class="next-val">+${VF.formatPower(
            rate.unitWatts
          )}</span>`;

          const btn = card.querySelector('[data-role="buy"]');
          btn.disabled = !affordable;
          btn.textContent =
            buyCount > 1 ? `+${buyCount} · ${VF.formatEnergy(cost)}` : VF.formatEnergy(cost);
        }
      } else if (this.activeTab === 'crank') {
        for (const upg of VF.CRANK_UPGRADES) {
          const entry = this.cards.get(`crank:${upg.id}`);
          if (!entry) continue;
          const { card } = entry;
          const lvl = state.upgrades[upg.id] || 0;
          const maxed = lvl >= upg.maxLevel;
          const cost = maxed ? 0 : VF.getUpgradeCost(upg, lvl, stats.costDiscount);
          const affordable = !maxed && state.energy >= cost;

          card.classList.toggle('affordable', affordable);
          card.querySelector('[data-role="lvl"]').textContent = `LV ${lvl}/${upg.maxLevel}`;
          card.querySelector('[data-role="cur"]').textContent = upg.effectSummary(lvl);
          card.querySelector('[data-role="next"]').innerHTML = maxed
            ? `<span class="next-val">MAX LEVEL</span>`
            : `NEXT <span class="next-val">${upg.effectSummary(lvl + 1)}</span>`;

          const btn = card.querySelector('[data-role="buy"]');
          btn.disabled = !affordable;
          btn.textContent = maxed ? 'MAXED' : VF.formatEnergy(cost);
        }
      } else {
        for (const lab of VF.LAB_UPGRADES) {
          const entry = this.cards.get(`lab:${lab.id}`);
          if (!entry) continue;
          const { card } = entry;
          const owned = !!state.labOwned[lab.id];
          const unlocked = VF.isLabUnlocked(state, lab);
          const cost = Math.ceil(lab.cost * stats.costDiscount);
          const affordable = !owned && unlocked && state.energy >= cost;

          card.classList.toggle('affordable', affordable);
          card.classList.toggle('owned-lab', owned);

          let reqText = 'READY TO RESEARCH';
          if (owned) reqText = 'ACTIVE ON GRID';
          else if (!unlocked) {
            if (lab.reqGen) {
              const gDef = VF.GENERATORS.find((g) => g.id === lab.reqGen);
              reqText = `REQUIRES ${lab.reqCount}x ${gDef ? gDef.shortName : lab.reqGen}`;
            } else if (lab.reqEnergy) {
              reqText = `REQUIRES ${VF.formatEnergy(lab.reqEnergy)} RUN ENERGY`;
            }
          }
          card.querySelector('[data-role="req"]').textContent = reqText;

          const btn = card.querySelector('[data-role="buy"]');
          btn.disabled = !affordable;
          btn.textContent = owned ? 'OWNED' : VF.formatEnergy(cost);
        }
      }
    }

    renderMilestonesModal(state) {
      this.el.milestonesList.innerHTML = '';
      for (const ms of VF.MILESTONES) {
        const claimed = !!state.milestonesClaimed[ms.id];
        const row = document.createElement('div');
        row.className = `milestone-row ${claimed ? 'claimed' : ''}`;
        row.innerHTML = `
          <div>
            <div class="ms-name">${ms.title} ${claimed ? '✓' : ''}</div>
            <div class="ms-dist">LIFETIME TARGET: ${ms.label}</div>
          </div>
          <div class="ms-reward">${claimed ? 'CLAIMED' : `+${VF.formatEnergy(ms.reward)}`}</div>
        `;
        this.el.milestonesList.appendChild(row);
      }
    }

    renderTechTreeModal(state) {
      this.el.techCoresAvail.textContent = String(state.quantumCores);
      this.el.techPassiveInfo.textContent = `PASSIVE: +${state.totalCoresEarned * 10}% ALL OUTPUT`;
      this.el.techList.innerHTML = '';

      for (const tech of VF.QUANTUM_TECH) {
        const lvl = state.quantumTech[tech.id] || 0;
        const maxed = lvl >= tech.maxLevel;
        const cost = VF.getTechCost(tech, lvl);
        const affordable = !maxed && state.quantumCores >= cost;

        const node = document.createElement('div');
        node.className = `tech-node ${maxed ? 'maxed' : affordable ? 'affordable' : ''}`;
        node.innerHTML = `
          <div>
            <div class="tech-top">
              <span class="tech-name">${tech.name}</span>
              <span class="tech-lvl">LV ${lvl}/${tech.maxLevel}</span>
            </div>
            <p class="tech-desc">${tech.description}</p>
          </div>
          <div class="tech-foot">
            <span class="tech-eff">${tech.effectText(lvl)}</span>
            <button class="btn-buy-tech" ${!affordable ? 'disabled' : ''}>
              ${maxed ? 'MAXED' : `${cost} Q-CORE`}
            </button>
          </div>
        `;
        node.querySelector('.btn-buy-tech').addEventListener('click', () => {
          this.handlers.onBuyQuantumTech(tech.id);
        });
        this.el.techList.appendChild(node);
      }
    }

    renderSettingsModal(state, stats) {
      const mins = Math.floor(state.playTime / 60);
      const secs = Math.floor(state.playTime % 60);
      const boxes = [
        ['LIFETIME ENERGY', VF.formatEnergy(state.lifetimeEnergy)],
        ['PEAK OUTPUT', VF.formatPower(state.peakWatts)],
        ['TOTAL CRANKS', VF.formatNumber(state.totalCranks)],
        ['ARC CRITS', VF.formatNumber(state.totalCrits)],
        ['SURGE ORBS ZAPPED', VF.formatNumber(state.totalOrbsZapped)],
        ['ASCENSIONS', `${state.ascensions} (${state.totalCoresEarned} CORES)`],
        ['CONTRACTS DONE', `${state.contractsCompleted}`],
        ['OVERDRIVES USED', `${state.totalOverdrives}`],
        ['PLAY TIME', `${mins}m ${secs}s`],
      ];
      this.el.settingsStats.innerHTML = boxes
        .map(
          ([k, v]) => `
          <div class="s-box">
            <div class="k">${k}</div>
            <div class="v">${v}</div>
          </div>`
        )
        .join('');

      this.el.projectsSummary.innerHTML = VF.MEGAPROJECTS.map((mp, idx) => {
        const done = !!state.megaprojectCompleted[mp.id];
        const pct = done
          ? 100
          : Math.min(99, Math.floor(((state.megaprojectProgress[mp.id] || 0) / mp.requiredEnergy) * 100));
        return `
          <div class="hof-row">
            <span><span class="hof-rank">#${idx + 1}</span>${mp.name}</span>
            <span class="hof-pay">${done ? `ONLINE (${mp.rewardText})` : `${pct}%`}</span>
          </div>
        `;
      }).join('');
    }
  }

  VF.UIController = UIController;
})(typeof window !== 'undefined' ? window : globalThis);
