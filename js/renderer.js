(function (root) {
  'use strict';

  const VF = (root.VF = root.VF || {});

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  class GridRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.width = 900;
      this.height = 500;
      this.dpr = 1;

      this.time = 0;
      this.crankAngle = 0;
      this.crankSpinVel = 0;
      this.crankKick = 0;
      this.shakeMag = 0;
      this.flashAlpha = 0;
      this.flashColor = '#fde047';

      this.particles = [];
      this.bolts = [];
      this.floaters = [];
      this.smokePuffs = [];
      this.powerPackets = Array.from({ length: 18 }, (_, i) => ({
        t: i / 18,
        lane: i % 2,
      }));

      // Static starfield & pixel skyline buildings
      this.stars = Array.from({ length: 95 }, () => ({
        rx: Math.random(),
        ry: Math.random() * 0.52,
        s: Math.random() < 0.7 ? 2 : 3,
        tw: Math.random() * Math.PI * 2,
      }));

      this.cityBuildings = Array.from({ length: 28 }, (_, i) => ({
        rx: i / 28,
        w: 18 + ((i * 13) % 24),
        h: 22 + ((i * 29) % 68),
        seed: i * 17 + 3,
      }));

      this.windStreaks = Array.from({ length: 16 }, () => ({
        rx: Math.random(),
        ry: 0.1 + Math.random() * 0.55,
        len: 28 + Math.random() * 52,
        speed: 0.35 + Math.random() * 0.45,
      }));

      this.resize();
    }

    resize() {
      const rect = this.canvas.getBoundingClientRect();
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.max(300, Math.floor(rect.width));
      this.height = Math.max(240, Math.floor(rect.height));
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.ctx.imageSmoothingEnabled = false;
    }

    getSpriteScale() {
      // Scale pixel art cleanly so all 10 structures fit without overlapping on phones
      const byW = this.width / 760;
      const byH = this.height / 400;
      return clamp(Math.min(byW, byH), 0.54, 1.0);
    }

    getGroundY() {
      return Math.floor(this.height * (this.width < 520 ? 0.82 : 0.8));
    }

    getRidgeY() {
      return Math.floor(this.height * (this.width < 520 ? 0.64 : 0.62));
    }

    getCrankAnchor() {
      return {
        x: Math.floor(this.width * (this.width < 520 ? 0.12 : 0.13)),
        y: this.getGroundY(),
      };
    }

    getGeneratorSlot(genId) {
      const w = this.width;
      const groundY = this.getGroundY();
      const ridgeY = this.getRidgeY();
      const slots = {
        // Lower Industrial Yard (Front Row)
        crankRig: { x: Math.floor(w * 0.28), y: groundY, layer: 'front' },
        waterwheel: { x: Math.floor(w * 0.43), y: groundY, layer: 'front' },
        coalPlant: { x: Math.floor(w * 0.59), y: groundY, layer: 'front' },
        geothermal: { x: Math.floor(w * 0.75), y: groundY, layer: 'front' },
        dyson: { x: Math.floor(w * 0.9), y: groundY, layer: 'front' },
        // Upper Ridge Terrace (Back Row — zero overlap!)
        windFarm: { x: Math.floor(w * 0.21), y: ridgeY, layer: 'ridge' },
        solarArray: { x: Math.floor(w * 0.39), y: ridgeY, layer: 'ridge' },
        nuclear: { x: Math.floor(w * 0.58), y: ridgeY, layer: 'ridge' },
        fusion: { x: Math.floor(w * 0.76), y: ridgeY, layer: 'ridge' },
        antimatter: { x: Math.floor(w * 0.91), y: ridgeY, layer: 'ridge' },
      };
      return slots[genId] || { x: Math.floor(w * 0.5), y: groundY, layer: 'front' };
    }

    spawnCrankEffect(info) {
      const anchor = this.getCrankAnchor();
      const px = info.xNorm ? clamp(info.xNorm * this.width, 30, this.width - 30) : anchor.x;
      const py = info.yNorm ? clamp(info.yNorm * this.height, 40, this.getGroundY() - 10) : anchor.y - 44;

      this.crankSpinVel = Math.min(26, this.crankSpinVel + (info.isAuto ? 3.5 : 8.5));
      this.crankKick = Math.min(1, this.crankKick + (info.isCrit ? 1 : 0.45));

      if (info.isCrit && !info.isAuto) {
        this.shakeMag = Math.max(this.shakeMag, 4.5);
        this.flashAlpha = Math.max(this.flashAlpha, 0.16);
        this.flashColor = '#fde047';
      }

      // Pixel sparks
      const count = info.isAuto ? 3 : info.isCrit ? 14 : 7;
      for (let i = 0; i < count; i++) {
        const ang = -Math.PI * 0.1 - Math.random() * Math.PI * 0.8;
        const spd = 45 + Math.random() * (info.isCrit ? 160 : 95);
        this.particles.push({
          x: anchor.x + (Math.random() - 0.5) * 20,
          y: anchor.y - 44 + (Math.random() - 0.5) * 16,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 20,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.3,
          size: info.isCrit ? 4 : 3,
          color: info.isCrit
            ? i % 2 === 0
              ? '#ffffff'
              : '#fde047'
            : i % 2 === 0
            ? '#facc15'
            : '#38bdf8',
        });
      }

      // Floating energy number (limit auto-crank spam)
      if (!info.isAuto || Math.random() < 0.32) {
        this.floaters.push({
          x: px + (Math.random() - 0.5) * 26,
          y: py - 10,
          vy: -42,
          text: `${info.isCrit ? 'CRIT! ' : ''}+${VF.formatEnergy(info.amount)}`,
          color: info.isCrit ? '#fde047' : info.isAuto ? '#7dd3fc' : '#4ade80',
          scale: info.isCrit ? 1.25 : 1.0,
          life: 0,
          maxLife: info.isCrit ? 1.15 : 0.85,
        });
      }
    }

    spawnLightningBolt(x1, y1, x2, y2, color = '#7dd3fc') {
      const segs = [];
      const steps = 8;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const jitter = i === 0 || i === steps ? 0 : (Math.random() - 0.5) * 28;
        segs.push({
          x: Math.round(x1 + (x2 - x1) * t + jitter),
          y: Math.round(y1 + (y2 - y1) * t + (i === 0 || i === steps ? 0 : (Math.random() - 0.5) * 14)),
        });
      }
      this.bolts.push({ segs, color, life: 0, maxLife: 0.28 });
    }

    spawnOrbZapEffect(orb, payout) {
      const anchor = this.getCrankAnchor();
      const ox = orb.x * this.width;
      const oy = orb.y * this.height + Math.sin(orb.phase) * 10;
      this.spawnLightningBolt(anchor.x, anchor.y - 52, ox, oy, '#fde047');
      this.spawnLightningBolt(anchor.x, anchor.y - 52, ox, oy, '#38bdf8');
      this.shakeMag = Math.max(this.shakeMag, 6);
      this.flashAlpha = 0.25;
      this.flashColor = '#38bdf8';

      for (let i = 0; i < 20; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 50 + Math.random() * 140;
        this.particles.push({
          x: ox,
          y: oy,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          life: 0,
          maxLife: 0.55,
          size: 4,
          color: i % 2 === 0 ? '#fde047' : '#38bdf8',
        });
      }
      this.floaters.push({
        x: ox,
        y: oy - 12,
        vy: -36,
        text: `SURGE! +${VF.formatEnergy(payout)}`,
        color: '#fde047',
        scale: 1.35,
        life: 0,
        maxLife: 1.5,
      });
    }

    spawnOverdriveBurst() {
      this.shakeMag = 8;
      this.flashAlpha = 0.42;
      this.flashColor = '#c084fc';
      const anchor = this.getCrankAnchor();
      for (let i = 0; i < 4; i++) {
        this.spawnLightningBolt(
          this.width * (0.2 + i * 0.22),
          0,
          anchor.x + i * 110,
          this.getGroundY() - 30,
          i % 2 === 0 ? '#e9d5ff' : '#fde047'
        );
      }
    }

    spawnVentSteam() {
      const groundY = this.getGroundY();
      for (let i = 0; i < 18; i++) {
        this.smokePuffs.push({
          x: this.width * (0.1 + Math.random() * 0.8),
          y: groundY - 6,
          vx: (Math.random() - 0.5) * 30,
          vy: -45 - Math.random() * 40,
          size: 8 + Math.random() * 10,
          color: '#bae6fd',
          life: 0,
          maxLife: 0.9,
        });
      }
    }

    hitTestOrb(canvasX, canvasY, surgeOrbs) {
      for (const orb of surgeOrbs) {
        const ox = orb.x * this.width;
        const oy = orb.y * this.height + Math.sin(orb.phase) * 10;
        const dx = canvasX - ox;
        const dy = canvasY - oy;
        if (dx * dx + dy * dy <= 34 * 34) {
          return orb;
        }
      }
      return null;
    }

    update(dt, state, stats) {
      const cdt = Math.min(dt, 0.1);
      this.time += cdt;

      // Spin manual crank smoothly based on clicks + RPM
      const baseRpmSpin = (state.rpm / 100) * 14 + (stats.isOverdrive ? 10 : 0);
      this.crankAngle += (this.crankSpinVel + baseRpmSpin) * cdt;
      this.crankSpinVel = Math.max(0, this.crankSpinVel - 16 * cdt);
      this.crankKick = Math.max(0, this.crankKick - 4.5 * cdt);
      this.shakeMag = Math.max(0, this.shakeMag - 22 * cdt);
      this.flashAlpha = Math.max(0, this.flashAlpha - 1.4 * cdt);

      // Advance power-line packets
      const packetSpeed =
        0.12 + Math.min(1.4, Math.log10(Math.max(1, stats.totalWatts + 1)) * 0.14) + (stats.isOverdrive ? 0.6 : 0);
      for (const p of this.powerPackets) {
        p.t = (p.t + packetSpeed * cdt) % 1;
      }

      // Wind streaks
      const windSpeedMult = state.weatherId === 'gale' ? 2.4 : state.weatherId === 'storm' ? 1.7 : 0.7;
      for (const ws of this.windStreaks) {
        ws.rx += ws.speed * windSpeedMult * cdt;
        if (ws.rx > 1.2) {
          ws.rx = -0.2;
          ws.ry = 0.08 + Math.random() * 0.55;
        }
      }

      // Ambient coal / geothermal / nuclear smoke puffs anchored to exact scaled sprite chimneys
      if (Math.random() < cdt * 14) {
        const sc = this.getSpriteScale();
        if ((state.generators.coalPlant || 0) > 0) {
          const slot = this.getGeneratorSlot('coalPlant');
          const chimneyX = slot.x + (Math.random() < 0.5 ? -19 : 19) * sc;
          this.smokePuffs.push({
            x: chimneyX,
            y: slot.y - 82 * sc,
            vx: state.weatherId === 'gale' ? 42 : 12,
            vy: -20 - Math.random() * 14,
            size: (6 + Math.random() * 5) * sc,
            color: '#64748b',
            life: 0,
            maxLife: 1.9,
          });
        }
        if ((state.generators.nuclear || 0) > 0) {
          const slot = this.getGeneratorSlot('nuclear');
          const towerX = slot.x + (Math.random() < 0.5 ? -30 : 30) * sc;
          this.smokePuffs.push({
            x: towerX,
            y: slot.y - 82 * sc,
            vx: state.weatherId === 'gale' ? 35 : 8,
            vy: -24 - Math.random() * 12,
            size: (8 + Math.random() * 6) * sc,
            color: '#e2e8f0',
            life: 0,
            maxLife: 2.2,
          });
        }
        if ((state.generators.geothermal || 0) > 0) {
          const slot = this.getGeneratorSlot('geothermal');
          this.smokePuffs.push({
            x: slot.x + (Math.random() - 0.5) * 10 * sc,
            y: slot.y - 74 * sc,
            vx: (Math.random() - 0.5) * 10,
            vy: -28 - Math.random() * 12,
            size: (5 + Math.random() * 4) * sc,
            color: '#fdba74',
            life: 0,
            maxLife: 1.3,
          });
        }
      }

      // Update particles, smoke, bolts, floaters
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += cdt;
        p.x += p.vx * cdt;
        p.y += p.vy * cdt;
        p.vy += 260 * cdt;
        if (p.life >= p.maxLife) this.particles.splice(i, 1);
      }

      for (let i = this.smokePuffs.length - 1; i >= 0; i--) {
        const sm = this.smokePuffs[i];
        sm.life += cdt;
        sm.x += sm.vx * cdt;
        sm.y += sm.vy * cdt;
        sm.size += 5 * cdt;
        if (sm.life >= sm.maxLife) this.smokePuffs.splice(i, 1);
      }

      for (let i = this.bolts.length - 1; i >= 0; i--) {
        this.bolts[i].life += cdt;
        if (this.bolts[i].life >= this.bolts[i].maxLife) this.bolts.splice(i, 1);
      }

      for (let i = this.floaters.length - 1; i >= 0; i--) {
        const fl = this.floaters[i];
        fl.life += cdt;
        fl.y += fl.vy * cdt;
        fl.vy *= 0.96;
        if (fl.life >= fl.maxLife) this.floaters.splice(i, 1);
      }
    }

    render(state, stats, surgeOrbs = []) {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      const groundY = this.getGroundY();

      ctx.save();
      if (this.shakeMag > 0.2) {
        const sx = Math.round((Math.random() - 0.5) * this.shakeMag * 2);
        const sy = Math.round((Math.random() - 0.5) * this.shakeMag * 2);
        ctx.translate(sx, sy);
      }

      // 1. 16-Bit Stepped Sky Gradient
      const ridgeY = this.getRidgeY();
      this._drawSky(ctx, w, h, ridgeY, state, stats);

      // 2. Orbital Dyson Swarm Satellites & Beams (if owned, high in sky!)
      if ((state.generators.dyson || 0) > 0) {
        this._drawDysonSwarm(ctx, w, groundY, state.generators.dyson, stats);
      }

      // 3. Distant Mountains & Living Electrified City Skyline behind Ridge
      this._drawMountainsAndCity(ctx, w, ridgeY, stats);

      // 4. Upper Industrial Ridge Terrace + Back-Row Generators
      this._drawRidgeTerrace(ctx, w, ridgeY, groundY);
      this._drawRidgeGenerators(ctx, state, stats);

      // 5. Power Transmission Pylons & Flowing Energy Packets
      this._drawPowerLines(ctx, w, groundY, stats);

      // 6. Pixel Ground & Subterranean Thermal Conduit
      this._drawGround(ctx, w, h, groundY, state, stats);

      // 7. Front-Row Industrial Yard Generators + Hero Manual Crank Pad
      this._drawFrontGenerators(ctx, state, stats);
      this._drawManualGenerator(ctx, state, stats);

      // 8. Smoke Puffs, Sparks, Bolts
      for (const sm of this.smokePuffs) {
        const alpha = clamp(1 - sm.life / sm.maxLife, 0, 1) * 0.55;
        ctx.fillStyle = sm.color;
        ctx.globalAlpha = alpha;
        const sz = Math.round(sm.size);
        ctx.fillRect(Math.round(sm.x - sz / 2), Math.round(sm.y - sz / 2), sz, sz);
      }
      ctx.globalAlpha = 1;

      for (const p of this.particles) {
        ctx.globalAlpha = clamp(1 - p.life / p.maxLife, 0, 1);
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      }
      ctx.globalAlpha = 1;

      // 9. Interactive Floating Plasma Surge Orbs
      this._drawSurgeOrbs(ctx, w, h, surgeOrbs);

      // 10. Jagged Pixel Lightning Bolts
      for (const bolt of this.bolts) {
        const alpha = clamp(1 - bolt.life / bolt.maxLife, 0, 1);
        ctx.strokeStyle = bolt.color;
        ctx.lineWidth = 3;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        bolt.segs.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // 11. Floating Pixel Numbers
      for (const fl of this.floaters) {
        const alpha = clamp(1 - fl.life / fl.maxLife, 0, 1);
        ctx.globalAlpha = alpha;
        const sz = Math.round(11 * fl.scale);
        ctx.font = `bold ${sz}px "Press Start 2P", monospace`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#04070d';
        ctx.fillText(fl.text, Math.round(fl.x) + 2, Math.round(fl.y) + 2);
        ctx.fillStyle = fl.color;
        ctx.fillText(fl.text, Math.round(fl.x), Math.round(fl.y));
      }
      ctx.globalAlpha = 1;

      // 12. Click-to-Crank Prompt when player hasn't clicked much yet
      if (state.totalCranks < 6) {
        const anchor = this.getCrankAnchor();
        const sc = this.getSpriteScale();
        const bob = Math.round(Math.sin(this.time * 5) * 4);
        const promptX = Math.max(76, anchor.x + 14);
        const promptY = Math.max(66, anchor.y - Math.round(92 * sc) + bob);
        ctx.font = `bold ${this.width < 520 ? 8 : 10}px "Press Start 2P", monospace`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#04070d';
        ctx.fillText('TAP TO CRANK!', promptX + 2, promptY + 2);
        ctx.fillStyle = '#fde047';
        ctx.fillText('TAP TO CRANK!', promptX, promptY);
      }

      // 13. Screen Flash (Overdrive / Crit / Orb Zap)
      if (this.flashAlpha > 0.01) {
        ctx.fillStyle = this.flashColor;
        ctx.globalAlpha = this.flashAlpha;
        ctx.fillRect(0, 0, w, h);
        ctx.globalAlpha = 1;
      }

      ctx.restore();
    }

    _drawSky(ctx, w, h, groundY, state, stats) {
      // 16-bit color bands instead of blurry smooth gradients
      let bands = ['#070b16', '#0c1428', '#13203d', '#1c2f54', '#2c3d63'];
      if (state.weatherId === 'solar') {
        bands = ['#160f24', '#2b1838', '#522540', '#853c32', '#c26b2a'];
      } else if (state.weatherId === 'storm') {
        bands = ['#05070e', '#0c1020', '#161b33', '#232542', '#2d2b4f'];
      } else if (state.weatherId === 'peak') {
        bands = ['#0d0a1f', '#1c1236', '#331a4a', '#522554', '#7a3b47'];
      } else if (stats.isOverdrive) {
        bands = ['#110726', '#220e4a', '#3b1578', '#581c87', '#7e22ce'];
      }

      const bandH = Math.ceil(groundY / bands.length);
      for (let i = 0; i < bands.length; i++) {
        ctx.fillStyle = bands[i];
        ctx.fillRect(0, i * bandH, w, bandH + 1);
      }

      // Twinkling pixel stars
      for (const st of this.stars) {
        const blink = 0.45 + 0.55 * Math.sin(this.time * 2.2 + st.tw);
        ctx.fillStyle = stats.isOverdrive ? '#e9d5ff' : '#cbd5e1';
        ctx.globalAlpha = blink * (state.weatherId === 'solar' ? 0.35 : 0.75);
        ctx.fillRect(Math.floor(st.rx * w), Math.floor(st.ry * groundY), st.s, st.s);
      }
      ctx.globalAlpha = 1;

      // Pixel Sun / Moon
      const orbX = Math.floor(w * 0.82);
      const orbY = Math.floor(groundY * 0.24);
      if (state.weatherId === 'solar') {
        ctx.fillStyle = 'rgba(253, 224, 71, 0.2)';
        ctx.fillRect(orbX - 28, orbY - 28, 56, 56);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(orbX - 18, orbY - 18, 36, 36);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(orbX - 12, orbY - 12, 24, 24);
      } else {
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(orbX - 12, orbY - 12, 24, 24);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(orbX - 6, orbY - 4, 6, 6);
        ctx.fillRect(orbX + 2, orbY + 2, 5, 5);
      }

      // Gale / Storm wind streaks
      if (state.weatherId === 'gale' || state.weatherId === 'storm') {
        ctx.fillStyle = state.weatherId === 'gale' ? 'rgba(186, 230, 253, 0.35)' : 'rgba(192, 132, 252, 0.28)';
        for (const ws of this.windStreaks) {
          ctx.fillRect(Math.floor(ws.rx * w), Math.floor(ws.ry * groundY), Math.floor(ws.len), 2);
        }
      }
    }

    _drawDysonSwarm(ctx, w, groundY, count, stats) {
      const sc = this.getSpriteScale();
      const numSats = Math.min(w < 520 ? 4 : 7, 2 + Math.floor(count / 2));
      const rectenna = this.getGeneratorSlot('dyson');
      const beamTargetX = rectenna.x;
      const beamTargetY = rectenna.y - 58 * sc;
      for (let i = 0; i < numSats; i++) {
        const sx = Math.floor(w * (0.22 + ((i * 0.14 + this.time * 0.016) % 0.72)));
        const sy = Math.floor(this.height * (0.17 + (i % 2) * 0.08));
        // Golden microwave energy beam straight down to ground Dyson Rectenna
        ctx.strokeStyle = stats.isOverdrive
          ? 'rgba(253, 224, 71, 0.55)'
          : 'rgba(250, 204, 21, 0.25)';
        ctx.lineWidth = stats.isOverdrive ? 3 : 2;
        ctx.beginPath();
        ctx.moveTo(sx, sy + 8 * sc);
        ctx.lineTo(beamTargetX, beamTargetY);
        ctx.stroke();

        VF.Sprites.drawDysonSatellite(ctx, sx, sy, this.time, sc);
      }
    }

    _drawRidgeTerrace(ctx, w, ridgeY, groundY) {
      // Stepped 16-bit concrete retaining wall separating upper power ridge from lower yard
      ctx.fillStyle = '#080c16';
      ctx.fillRect(0, ridgeY - 2, w, 4);
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, ridgeY, w, 6);
      ctx.fillStyle = '#475569';
      ctx.fillRect(0, ridgeY, w, 2);
      ctx.fillStyle = '#141e33';
      ctx.fillRect(0, ridgeY + 6, w, groundY - ridgeY - 6);
      // Retaining wall concrete pilings & dark rock strata texture
      ctx.fillStyle = '#1e293b';
      for (let x = 18; x < w; x += 56) {
        ctx.fillRect(x, ridgeY + 6, 8, groundY - ridgeY - 6);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(x + 8, ridgeY + 6, 3, groundY - ridgeY - 6);
        ctx.fillStyle = '#1e293b';
      }
    }

    _drawMountainsAndCity(ctx, w, groundY, stats) {
      // Distant stepped pixel ridge
      ctx.fillStyle = '#111b30';
      for (let x = 0; x < w; x += 16) {
        const mh = 26 + Math.floor(Math.abs(Math.sin(x * 0.012 + 1.2)) * 38);
        ctx.fillRect(x, groundY - mh, 16, mh);
      }

      // City skyline powered by your Grid Watts!
      const powerLevel = clamp(Math.log10(Math.max(1, stats.totalWatts + 1)) / 7, 0, 1);
      for (const b of this.cityBuildings) {
        const bx = Math.floor(b.rx * w);
        const bh = Math.floor(b.h * (0.55 + powerLevel * 0.55));
        const by = groundY - bh;
        ctx.fillStyle = '#0c1322';
        ctx.fillRect(bx, by, b.w, bh);
        ctx.fillStyle = '#17233b';
        ctx.fillRect(bx + 2, by + 2, b.w - 4, bh - 2);

        // Lit pixel windows scale with Grid Watts
        const rows = Math.floor((bh - 8) / 8);
        const cols = Math.floor((b.w - 6) / 6);
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const hash = ((b.seed + r * 7 + c * 13) % 100) / 100;
            if (hash < powerLevel * 0.85 + 0.06) {
              ctx.fillStyle = (r + c + b.seed) % 5 === 0 ? '#38bdf8' : '#fde047';
              ctx.fillRect(bx + 4 + c * 6, by + 5 + r * 8, 3, 4);
            }
          }
        }
      }
    }

    _drawPowerLines(ctx, w, groundY, stats) {
      const pylonXs = [0.06, 0.28, 0.52, 0.74, 0.95].map((r) => Math.floor(r * w));
      const topY = groundY - 74;

      // Pixel steel transmission pylons
      ctx.fillStyle = '#334155';
      for (const px of pylonXs) {
        ctx.fillRect(px - 2, topY, 4, 74);
        ctx.fillRect(px - 10, topY + 6, 20, 3);
        ctx.fillRect(px - 7, topY + 18, 14, 3);
        ctx.fillStyle = '#64748b';
        ctx.fillRect(px - 5, groundY - 8, 10, 8);
        ctx.fillStyle = '#334155';
      }

      // Cables between pylons
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2;
      for (let i = 0; i < pylonXs.length - 1; i++) {
        const x1 = pylonXs[i];
        const x2 = pylonXs[i + 1];
        const midX = (x1 + x2) / 2;
        ctx.beginPath();
        ctx.moveTo(x1, topY + 8);
        ctx.quadraticCurveTo(midX, topY + 22, x2, topY + 8);
        ctx.stroke();
      }

      // Animated pixel energy packets travelling along cables!
      if (stats.totalWatts > 0 || stats.isOverdrive || this.crankSpinVel > 0.5) {
        const packetColor = stats.isOverdrive ? '#e9d5ff' : stats.isChanneling ? '#38bdf8' : '#fde047';
        for (const p of this.powerPackets) {
          const totalSpan = pylonXs[pylonXs.length - 1] - pylonXs[0];
          const gx = pylonXs[0] + p.t * totalSpan;
          // Find which segment it is on for slight sag
          let segIdx = 0;
          for (let i = 0; i < pylonXs.length - 1; i++) {
            if (gx >= pylonXs[i] && gx <= pylonXs[i + 1]) {
              segIdx = i;
              break;
            }
          }
          const segT = (gx - pylonXs[segIdx]) / Math.max(1, pylonXs[segIdx + 1] - pylonXs[segIdx]);
          const sag = Math.sin(segT * Math.PI) * 7;
          const gy = topY + 8 + sag + p.lane * 11;
          ctx.fillStyle = packetColor;
          ctx.fillRect(Math.round(gx) - 2, Math.round(gy) - 2, 5, 4);
        }
      }
    }

    _drawGround(ctx, w, h, groundY, state, stats) {
      // Concrete foundation & industrial tarmac
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, groundY, w, 6);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, groundY + 6, w, h - groundY - 6);

      // Subterranean Power Conduit glowing with live Core Heat!
      const conduitY = groundY + 18;
      ctx.fillStyle = '#05080f';
      ctx.fillRect(14, conduitY, w - 28, 12);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.strokeRect(14, conduitY, w - 28, 12);

      const heatFrac = clamp((state.coreHeat || 0) / 100, 0, 1);
      let glowCol = '#38bdf8';
      if (stats.isScram) glowCol = '#ef4444';
      else if (stats.isSweetSpot) glowCol = '#4ade80';
      else if (state.coreHeat > stats.sweetSpotMax) glowCol = '#f97316';
      else if (stats.isOverdrive) glowCol = '#c084fc';

      const barW = Math.floor((w - 34) * Math.max(0.06, heatFrac));
      ctx.fillStyle = glowCol;
      ctx.fillRect(17, conduitY + 3, barW, 6);

      // Animated pulse dashes in conduit
      ctx.fillStyle = '#ffffff';
      const offset = Math.floor(this.time * 60) % 24;
      for (let x = 18 + offset; x < 17 + barW - 4; x += 24) {
        ctx.fillRect(x, conduitY + 4, 8, 3);
      }

      // Ground caption bar (compact on mobile so left & right never collide)
      ctx.font = `${w < 520 ? 8 : 9}px "Silkscreen", monospace`;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#64748b';
      const heatTag = stats.isScram
        ? '[SCRAM!]'
        : stats.isSweetSpot
        ? '[SWEET +BONUS]'
        : '';
      ctx.fillText(
        `SUB-GRID BUS · HEAT ${Math.round(state.coreHeat)}% ${heatTag}`,
        14,
        conduitY + 24
      );
      if (w >= 580) {
        ctx.textAlign = 'right';
        ctx.fillStyle = '#94a3b8';
        ctx.fillText(`CLICK CANVAS OR [SPACE] TO CRANK · CLICK ORBS TO ZAP`, w - 18, conduitY + 24);
      }
    }

    _drawManualGenerator(ctx, state, stats) {
      const { x, y } = this.getCrankAnchor();
      const sc = this.getSpriteScale();
      VF.Sprites.drawManualGenerator(
        ctx,
        x,
        y,
        state,
        stats,
        this.crankAngle,
        this.crankKick,
        this.time,
        sc
      );

      // Label plate under foreground crank pad
      ctx.font = `${this.width < 520 ? 7 : 8}px "Silkscreen", monospace`;
      ctx.textAlign = 'center';
      const labelX = Math.max(38, x);
      ctx.fillStyle = '#04070d';
      ctx.fillText(stats.crankTier.name, labelX + 1, y + 12);
      ctx.fillStyle = '#fde047';
      ctx.fillText(stats.crankTier.name, labelX, y + 11);
    }

    _drawRidgeGenerators(ctx, state, stats) {
      const g = state.generators;
      const sc = this.getSpriteScale();
      const compact = this.width < 520;
      if ((g.windFarm || 0) > 0) {
        const s = this.getGeneratorSlot('windFarm');
        VF.Sprites.drawWindFarm(ctx, s.x, s.y, g.windFarm, state.weatherId, this.time, sc);
        this._drawUnitBadge(ctx, s.x, s.y - Math.round(98 * sc), compact ? `x${g.windFarm}` : `WIND x${g.windFarm}`, '#e2e8f0');
      }
      if ((g.solarArray || 0) > 0) {
        const s = this.getGeneratorSlot('solarArray');
        VF.Sprites.drawSolarArray(ctx, s.x, s.y, g.solarArray, state.weatherId, this.time, sc);
        this._drawUnitBadge(ctx, s.x, s.y - Math.round(82 * sc), compact ? `x${g.solarArray}` : `SOLAR x${g.solarArray}`, '#fde047');
      }
      if ((g.nuclear || 0) > 0) {
        const s = this.getGeneratorSlot('nuclear');
        VF.Sprites.drawNuclear(ctx, s.x, s.y, g.nuclear, this.time, sc);
        this._drawUnitBadge(ctx, s.x, s.y - Math.round(88 * sc), compact ? `x${g.nuclear}` : `NUCLEAR x${g.nuclear}`, '#4ade80');
      }
      if ((g.fusion || 0) > 0) {
        const s = this.getGeneratorSlot('fusion');
        VF.Sprites.drawFusion(ctx, s.x, s.y, g.fusion, this.time, sc);
        this._drawUnitBadge(ctx, s.x, s.y - Math.round(72 * sc), compact ? `x${g.fusion}` : `FUSION x${g.fusion}`, '#c084fc');
      }
      if ((g.antimatter || 0) > 0) {
        const s = this.getGeneratorSlot('antimatter');
        VF.Sprites.drawAntimatter(ctx, s.x, s.y, g.antimatter, this.time, sc);
        this._drawUnitBadge(ctx, s.x, s.y - Math.round(82 * sc), compact ? `x${g.antimatter}` : `ANTI x${g.antimatter}`, '#fb7185');
      }
    }

    _drawFrontGenerators(ctx, state, stats) {
      const g = state.generators;
      const sc = this.getSpriteScale();
      const compact = this.width < 520;
      if ((g.crankRig || 0) > 0) {
        const s = this.getGeneratorSlot('crankRig');
        VF.Sprites.drawCrankRig(ctx, s.x, s.y, g.crankRig, this.time, sc);
        this._drawUnitBadge(ctx, s.x, s.y - Math.round(54 * sc), compact ? `x${g.crankRig}` : `RIG x${g.crankRig}`, '#f59e0b');
      }
      if ((g.waterwheel || 0) > 0) {
        const s = this.getGeneratorSlot('waterwheel');
        VF.Sprites.drawWaterwheel(ctx, s.x, s.y, g.waterwheel, this.time, sc);
        this._drawUnitBadge(ctx, s.x, s.y - Math.round(66 * sc), compact ? `x${g.waterwheel}` : `HYDRO x${g.waterwheel}`, '#38bdf8');
      }
      if ((g.coalPlant || 0) > 0) {
        const s = this.getGeneratorSlot('coalPlant');
        VF.Sprites.drawCoalPlant(ctx, s.x, s.y, g.coalPlant, this.time, sc);
        this._drawUnitBadge(ctx, s.x, s.y - Math.round(88 * sc), compact ? `x${g.coalPlant}` : `COAL x${g.coalPlant}`, '#fb923c');
      }
      if ((g.geothermal || 0) > 0) {
        const s = this.getGeneratorSlot('geothermal');
        VF.Sprites.drawGeothermal(ctx, s.x, s.y, g.geothermal, this.time, sc);
        this._drawUnitBadge(ctx, s.x, s.y - Math.round(84 * sc), compact ? `x${g.geothermal}` : `GEO x${g.geothermal}`, '#ef4444');
      }
      if ((g.dyson || 0) > 0) {
        const s = this.getGeneratorSlot('dyson');
        VF.Sprites.drawDysonRectenna(ctx, s.x, s.y, g.dyson, stats, this.time, sc);
        this._drawUnitBadge(ctx, s.x, s.y - Math.round(68 * sc), compact ? `x${g.dyson}` : `DYSON x${g.dyson}`, '#fde047');
      }
    }

    _drawUnitBadge(ctx, x, y, text, color) {
      const clampedY = Math.max(54, y);
      ctx.font = `bold ${this.width < 520 ? 8 : 9}px "Silkscreen", monospace`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#04070d';
      ctx.fillText(text, x + 1, clampedY + 1);
      ctx.fillStyle = color;
      ctx.fillText(text, x, clampedY);
    }

    _drawSurgeOrbs(ctx, w, h, surgeOrbs) {
      for (const orb of surgeOrbs) {
        const ox = Math.round(orb.x * w);
        const oy = Math.round(orb.y * h + Math.sin(orb.phase) * 10);
        const pulse = 1 + Math.sin(orb.phase * 2) * 0.18;
        const r = Math.round(16 * pulse);

        // Outer glowing halo
        ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
        ctx.fillRect(ox - r, oy - r, r * 2, r * 2);

        // Inner lightning pixel orb
        ctx.fillStyle = '#fde047';
        ctx.fillRect(ox - 9, oy - 9, 18, 18);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(ox - 6, oy - 6, 12, 12);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(ox - 3, oy - 3, 6, 6);

        ctx.font = 'bold 8px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#04070d';
        ctx.fillText('ZAP!', ox + 1, oy - r - 4);
        ctx.fillStyle = '#fde047';
        ctx.fillText('ZAP!', ox, oy - r - 5);
      }
    }
  }

  VF.GridRenderer = GridRenderer;
})(typeof window !== 'undefined' ? window : globalThis);
