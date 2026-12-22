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

    getGroundY() {
      return Math.floor(this.height * 0.78);
    }

    getCrankAnchor() {
      return {
        x: Math.floor(this.width * 0.15),
        y: this.getGroundY(),
      };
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

      // Ambient coal / geothermal / nuclear smoke puffs
      if (Math.random() < cdt * 12) {
        const groundY = this.getGroundY();
        if ((state.generators.coalPlant || 0) > 0) {
          const x = this.width * 0.42;
          this.smokePuffs.push({
            x: x + (Math.random() < 0.5 ? -8 : 10),
            y: groundY - 58,
            vx: state.weatherId === 'gale' ? 42 : 12,
            vy: -20 - Math.random() * 14,
            size: 6 + Math.random() * 5,
            color: '#64748b',
            life: 0,
            maxLife: 1.8,
          });
        }
        if ((state.generators.nuclear || 0) > 0) {
          const x = this.width * 0.76;
          this.smokePuffs.push({
            x: x + (Math.random() < 0.5 ? -14 : 14),
            y: groundY - 62,
            vx: state.weatherId === 'gale' ? 35 : 8,
            vy: -24 - Math.random() * 12,
            size: 8 + Math.random() * 6,
            color: '#e2e8f0',
            life: 0,
            maxLife: 2.1,
          });
        }
        if ((state.generators.geothermal || 0) > 0) {
          const x = this.width * 0.68;
          this.smokePuffs.push({
            x,
            y: groundY - 38,
            vx: (Math.random() - 0.5) * 10,
            vy: -28 - Math.random() * 12,
            size: 5 + Math.random() * 4,
            color: '#fdba74',
            life: 0,
            maxLife: 1.2,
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
      this._drawSky(ctx, w, h, groundY, state, stats);

      // 2. Orbital Dyson Swarm (if owned, high in sky!)
      if ((state.generators.dyson || 0) > 0) {
        this._drawDysonSwarm(ctx, w, groundY, state.generators.dyson, stats);
      }

      // 3. Distant Mountains & Living Electrified City Skyline
      this._drawMountainsAndCity(ctx, w, groundY, stats);

      // 4. Power Transmission Pylons & Flowing Energy Packets
      this._drawPowerLines(ctx, w, groundY, stats);

      // 5. Pixel Ground & Subterranean Thermal Conduit
      this._drawGround(ctx, w, h, groundY, state, stats);

      // 6. All Built Generator Structures across the Landscape
      this._drawGenerators(ctx, w, groundY, state, stats);

      // 7. Foreground Interactive Manual Crank / Dynamo Pad (Left)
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
        const bob = Math.round(Math.sin(this.time * 5) * 4);
        ctx.font = 'bold 10px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#04070d';
        ctx.fillText('CLICK TO CRANK!', anchor.x + 2, anchor.y - 96 + bob + 2);
        ctx.fillStyle = '#fde047';
        ctx.fillText('CLICK TO CRANK!', anchor.x, anchor.y - 96 + bob);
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
      const numSats = Math.min(7, 2 + Math.floor(count / 2));
      const beamTargetX = Math.floor(w * 0.91);
      for (let i = 0; i < numSats; i++) {
        const sx = Math.floor(w * (0.28 + ((i * 0.11 + this.time * 0.018) % 0.65)));
        const sy = Math.floor(groundY * (0.14 + (i % 2) * 0.09));
        // Satellite pixel wings & core
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(sx - 12, sy - 3, 24, 6);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(sx - 4, sy - 5, 8, 10);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sx - 2, sy - 2, 4, 4);

        // Golden microwave energy beam straight to ground rectenna
        ctx.strokeStyle = stats.isOverdrive ? 'rgba(253, 224, 71, 0.55)' : 'rgba(250, 204, 21, 0.24)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx, sy + 5);
        ctx.lineTo(beamTargetX, groundY - 34);
        ctx.stroke();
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

      // Ground caption bar
      ctx.font = '9px "Silkscreen", monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#64748b';
      ctx.fillText(
        `SUB-GRID BUS · HEAT ${Math.round(state.coreHeat)}% ${
          stats.isScram ? '[THERMAL SCRAM!]' : stats.isSweetSpot ? '[SWEET SPOT +BONUS]' : ''
        }`,
        18,
        conduitY + 26
      );
      ctx.textAlign = 'right';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(`CLICK CANVAS OR [SPACE] TO CRANK · CLICK ORBS TO ZAP`, w - 18, conduitY + 26);
    }

    _drawManualGenerator(ctx, state, stats) {
      const { x, y } = this.getCrankAnchor();
      const coilLvl = state.upgrades.copperCoil || 0;
      const kickY = Math.round(this.crankKick * 3);

      // Concrete pad with hazard stripes
      ctx.fillStyle = '#334155';
      ctx.fillRect(x - 42, y - 8, 84, 10);
      ctx.fillStyle = '#f59e0b';
      for (let sx = x - 38; sx < x + 36; sx += 12) {
        ctx.fillRect(sx, y - 6, 6, 4);
      }

      // Base dynamo housing
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x - 32, y - 48 + kickY, 64, 40);
      ctx.fillStyle = '#475569';
      ctx.fillRect(x - 30, y - 46 + kickY, 60, 36);

      if (coilLvl < 7) {
        // TIER 1-2: Copper Coil Hand Crank / Heavy Flywheel Dynamo
        ctx.fillStyle = '#b45309';
        ctx.fillRect(x - 24, y - 40 + kickY, 22, 24);
        ctx.fillStyle = '#f59e0b';
        for (let wy = y - 38 + kickY; wy < y - 18 + kickY; wy += 4) {
          ctx.fillRect(x - 22, wy, 18, 2);
        }

        // Rotating Wheel / Crank Handle on right side
        const cx = x + 12;
        const cy = y - 28 + kickY;
        const radius = coilLvl >= 3 ? 16 : 12;

        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.stroke();

        // Spinning spokes / crank arm
        const hx = Math.round(cx + Math.cos(this.crankAngle) * radius);
        const hy = Math.round(cy + Math.sin(this.crankAngle) * radius);
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(hx, hy);
        ctx.stroke();

        // Wooden grip handle
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(hx - 4, hy - 4, 8, 8);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(cx - 3, cy - 3, 6, 6);

        // Glowing indicator bulb on top
        const bulbGlow = state.rpm > 10 || this.crankSpinVel > 1;
        ctx.fillStyle = '#64748b';
        ctx.fillRect(x - 16, y - 54 + kickY, 8, 8);
        ctx.fillStyle = bulbGlow ? '#fde047' : '#334155';
        ctx.fillRect(x - 18, y - 64 + kickY, 12, 10);
        if (bulbGlow) {
          ctx.fillStyle = 'rgba(253, 224, 71, 0.35)';
          ctx.fillRect(x - 22, y - 68 + kickY, 20, 18);
        }
      } else if (coilLvl < 18) {
        // TIER 3-4: Tesla Coil Tap Tower!
        ctx.fillStyle = '#b45309';
        ctx.fillRect(x - 10, y - 78 + kickY, 20, 32);
        ctx.fillStyle = '#f59e0b';
        for (let ty = y - 76 + kickY; ty < y - 48 + kickY; ty += 5) {
          ctx.fillRect(x - 12, ty, 24, 2);
        }
        // Metallic Toroid Crown
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(x - 22, y - 90 + kickY, 44, 12);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(x - 18, y - 88 + kickY, 36, 4);
        // Live crackling cyan aura
        if (Math.sin(this.time * 18) > -0.3) {
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x - 22, y - 84 + kickY);
          ctx.lineTo(x - 32, y - 76 + kickY);
          ctx.lineTo(x - 24, y - 68 + kickY);
          ctx.moveTo(x + 22, y - 84 + kickY);
          ctx.lineTo(x + 34, y - 74 + kickY);
          ctx.stroke();
        }
      } else {
        // TIER 5-6: Zero-Point Plasma Inductor Core!
        const bob = Math.round(Math.sin(this.time * 5) * 4);
        ctx.fillStyle = '#1e1b4b';
        ctx.fillRect(x - 24, y - 54 + kickY, 48, 44);
        ctx.fillStyle = '#c084fc';
        ctx.fillRect(x - 16, y - 84 + bob, 32, 32);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(x - 10, y - 78 + bob, 20, 20);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x - 5, y - 73 + bob, 10, 10);
        // Spinning orbital pips
        for (let i = 0; i < 4; i++) {
          const a = this.crankAngle * 0.7 + (i * Math.PI) / 2;
          const ox = Math.round(x + Math.cos(a) * 26);
          const oy = Math.round(y - 68 + bob + Math.sin(a) * 14);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(ox - 3, oy - 3, 6, 6);
        }
      }

      // Label plate
      ctx.font = '8px "Silkscreen", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde047';
      ctx.fillText(stats.crankTier.name, x, y + 12);
    }

    _drawGenerators(ctx, w, groundY, state, stats) {
      const g = state.generators;

      // 1. Clockwork Crank Rig (x = 0.27)
      if ((g.crankRig || 0) > 0) {
        const x = Math.floor(w * 0.27);
        ctx.fillStyle = '#78350f';
        ctx.fillRect(x - 14, groundY - 26, 28, 26);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(x - 10, groundY - 22, 20, 14);
        const a = this.time * 5;
        ctx.fillStyle = '#fde047';
        ctx.fillRect(Math.round(x + Math.cos(a) * 8) - 2, Math.round(groundY - 15 + Math.sin(a) * 8) - 2, 5, 5);
        this._drawUnitBadge(ctx, x, groundY - 32, `x${g.crankRig}`, '#f59e0b');
      }

      // 2. Hydro Waterwheel (x = 0.34)
      if ((g.waterwheel || 0) > 0) {
        const x = Math.floor(w * 0.34);
        // Rushing water canal
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(x - 22, groundY - 6, 44, 8);
        ctx.fillStyle = '#7dd3fc';
        ctx.fillRect(x - 18 + (Math.floor(this.time * 30) % 16), groundY - 5, 10, 3);
        // Rotating wooden millwheel
        const cy = groundY - 18;
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(x, cy, 14, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < 6; i++) {
          const a = this.time * 3.2 + (i * Math.PI) / 3;
          ctx.strokeStyle = '#d97706';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x, cy);
          ctx.lineTo(x + Math.cos(a) * 15, cy + Math.sin(a) * 15);
          ctx.stroke();
        }
        this._drawUnitBadge(ctx, x, groundY - 38, `x${g.waterwheel}`, '#38bdf8');
      }

      // 3. Coal Steam Plant (x = 0.42)
      if ((g.coalPlant || 0) > 0) {
        const x = Math.floor(w * 0.42);
        // Twin brick smokestacks
        ctx.fillStyle = '#7f1d1d';
        ctx.fillRect(x - 14, groundY - 58, 9, 32);
        ctx.fillRect(x + 5, groundY - 54, 9, 28);
        ctx.fillStyle = '#991b1b';
        ctx.fillRect(x - 22, groundY - 30, 44, 30);
        // Glowing furnace windows
        const flicker = Math.sin(this.time * 16) > 0 ? '#fde047' : '#f97316';
        ctx.fillStyle = flicker;
        ctx.fillRect(x - 14, groundY - 18, 10, 10);
        ctx.fillRect(x + 4, groundY - 18, 10, 10);
        this._drawUnitBadge(ctx, x, groundY - 64, `x${g.coalPlant}`, '#fb923c');
      }

      // 4. Wind Turbine Farm (x = 0.51)
      if ((g.windFarm || 0) > 0) {
        const x = Math.floor(w * 0.51);
        const rpm = state.weatherId === 'gale' ? 7.5 : 3.2;
        const towers = Math.min(2, g.windFarm);
        for (let t = 0; t < towers; t++) {
          const tx = x + (t === 0 ? -10 : 12);
          const th = t === 0 ? 64 : 52;
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(tx - 2, groundY - th, 4, th);
          const hy = groundY - th;
          for (let b = 0; b < 3; b++) {
            const a = this.time * rpm + t + (b * Math.PI * 2) / 3;
            ctx.strokeStyle = '#f8fafc';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(tx, hy);
            ctx.lineTo(tx + Math.cos(a) * 18, hy + Math.sin(a) * 18);
            ctx.stroke();
          }
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(tx - 3, hy - 3, 6, 6);
        }
        this._drawUnitBadge(ctx, x, groundY - 84, `x${g.windFarm}`, '#e2e8f0');
      }

      // 5. Solar Mirror Array (x = 0.60)
      if ((g.solarArray || 0) > 0) {
        const x = Math.floor(w * 0.6);
        // Heliostat receiver tower
        ctx.fillStyle = '#64748b';
        ctx.fillRect(x - 3, groundY - 46, 6, 46);
        ctx.fillStyle = state.weatherId === 'solar' ? '#ffffff' : '#fde047';
        ctx.fillRect(x - 7, groundY - 54, 14, 10);
        // Angled solar panels
        for (let p = -1; p <= 1; p += 2) {
          const px = x + p * 18;
          ctx.fillStyle = '#1d4ed8';
          ctx.fillRect(px - 10, groundY - 14, 20, 10);
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(px - 8, groundY - 12, 16, 2);
          ctx.fillRect(px - 8, groundY - 8, 16, 2);
        }
        this._drawUnitBadge(ctx, x, groundY - 60, `x${g.solarArray}`, '#fde047');
      }

      // 6. Geothermal Borehole (x = 0.68)
      if ((g.geothermal || 0) > 0) {
        const x = Math.floor(w * 0.68);
        // Glowing magma fissure
        ctx.fillStyle = '#ea580c';
        ctx.fillRect(x - 16, groundY - 4, 32, 6);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(x - 8, groundY - 3, 16, 3);
        // Steel drilling rig
        ctx.fillStyle = '#475569';
        ctx.fillRect(x - 12, groundY - 38, 4, 38);
        ctx.fillRect(x + 8, groundY - 38, 4, 38);
        ctx.fillRect(x - 12, groundY - 38, 24, 5);
        ctx.fillStyle = '#f97316';
        ctx.fillRect(x - 4, groundY - 32, 8, 28);
        this._drawUnitBadge(ctx, x, groundY - 46, `x${g.geothermal}`, '#ef4444');
      }

      // 7. Nuclear Fission Reactor (x = 0.76)
      if ((g.nuclear || 0) > 0) {
        const x = Math.floor(w * 0.76);
        // Twin cooling towers
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(x - 22, groundY - 58, 16, 58);
        ctx.fillRect(x + 6, groundY - 58, 16, 58);
        ctx.fillStyle = '#64748b';
        ctx.fillRect(x - 24, groundY - 14, 20, 14);
        ctx.fillRect(x + 4, groundY - 14, 20, 14);
        // Containment dome glowing Cherenkov cyan/green
        ctx.fillStyle = '#334155';
        ctx.fillRect(x - 9, groundY - 34, 18, 34);
        const pulse = 0.65 + 0.35 * Math.sin(this.time * 4);
        ctx.fillStyle = `rgba(34, 197, 94, ${pulse})`;
        ctx.fillRect(x - 5, groundY - 26, 10, 14);
        this._drawUnitBadge(ctx, x, groundY - 66, `x${g.nuclear}`, '#4ade80');
      }

      // 8. Tokamak Fusion Core (x = 0.84)
      if ((g.fusion || 0) > 0) {
        const x = Math.floor(w * 0.84);
        ctx.fillStyle = '#1e1b4b';
        ctx.fillRect(x - 20, groundY - 36, 40, 36);
        // Glowing plasma torus
        const cy = groundY - 22;
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.ellipse(x, cy, 15, 9, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(x, cy, 15, 9, 0, 0, Math.PI * 2);
        ctx.stroke();
        this._drawUnitBadge(ctx, x, groundY - 46, `x${g.fusion}`, '#c084fc');
      }

      // 9. Antimatter Annihilator + 10. Dyson Rectenna Dish (x = 0.92)
      if ((g.antimatter || 0) > 0 || (g.dyson || 0) > 0) {
        const x = Math.floor(w * 0.92);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(x - 16, groundY - 34, 32, 34);
        if ((g.antimatter || 0) > 0) {
          const bob = Math.round(Math.sin(this.time * 6) * 3);
          ctx.fillStyle = '#f43f5e';
          ctx.fillRect(x - 8, groundY - 56 + bob, 16, 16);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(x - 4, groundY - 52 + bob, 8, 8);
          this._drawUnitBadge(ctx, x, groundY - 68, `x${g.antimatter}`, '#f43f5e');
        }
        if ((g.dyson || 0) > 0) {
          // Ground Dyson Rectenna collector dish
          ctx.fillStyle = '#facc15';
          ctx.fillRect(x - 14, groundY - 36, 28, 4);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(x - 4, groundY - 44, 8, 8);
          this._drawUnitBadge(ctx, x, groundY - 82, `DYSON x${g.dyson}`, '#fde047');
        }
      }
    }

    _drawUnitBadge(ctx, x, y, text, color) {
      ctx.font = 'bold 9px "Silkscreen", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#04070d';
      ctx.fillText(text, x + 1, y + 1);
      ctx.fillStyle = color;
      ctx.fillText(text, x, y);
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
