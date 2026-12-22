(function (root) {
  'use strict';

  const VF = (root.VF = root.VF || {});

  /**
   * 16-Bit Pixel-Art Sprite Renderer
   * All sprites are drawn on an integer 2px pixel grid (`P = 2`) with dark
   * outlines (`#080c16`), 3-tone shading (shadow / base / highlight), and
   * crisp frame-driven pixel animation — SNES / GBA Advance Wars style.
   */
  const P = 2; // 2 screen pixels per art pixel
  const INK = '#080c16';

  function makePixelCtx(ctx, ox, oy, scale = 1) {
    const baseX = Math.round(ox);
    const baseY = Math.round(oy);
    const unit = P * scale;

    // Draw filled pixel-grid rectangle (snapped to crisp coordinates)
    const r = (gx, gy, gw, gh, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(
        Math.round(baseX + gx * unit),
        Math.round(baseY + gy * unit),
        Math.max(1, Math.ceil(gw * unit)),
        Math.max(1, Math.ceil(gh * unit))
      );
    };

    // Draw outlined pixel-grid rectangle (1px dark ink border + fill)
    const box = (gx, gy, gw, gh, fill, border = INK) => {
      r(gx, gy, gw, gh, border);
      if (gw > 2 && gh > 2) {
        r(gx + 1, gy + 1, gw - 2, gh - 2, fill);
      }
    };

    // Draw pixel-snapped Bresenham-style line (zero blurry anti-aliasing)
    const line = (x0, y0, x1, y1, color, thick = 1) => {
      ctx.fillStyle = color;
      let ix0 = Math.round(x0);
      let iy0 = Math.round(y0);
      const ix1 = Math.round(x1);
      const iy1 = Math.round(y1);
      const dx = Math.abs(ix1 - ix0);
      const dy = Math.abs(iy1 - iy0);
      const sx = ix0 < ix1 ? 1 : -1;
      const sy = iy0 < iy1 ? 1 : -1;
      let err = dx - dy;
      const tPx = Math.max(1, Math.ceil(thick * unit));
      while (true) {
        ctx.fillRect(Math.round(baseX + ix0 * unit), Math.round(baseY + iy0 * unit), tPx, tPx);
        if (ix0 === ix1 && iy0 === iy1) break;
        const e2 = 2 * err;
        if (e2 > -dy) {
          err -= dy;
          ix0 += sx;
        }
        if (e2 < dx) {
          err += dx;
          iy0 += sy;
        }
      }
    };

    // Draw pixelated circle ring
    const ring = (cx, cy, rad, color) => {
      ctx.fillStyle = color;
      const steps = Math.max(12, Math.round(rad * 7));
      const dot = Math.max(1, Math.ceil(unit));
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const px = Math.round(cx + Math.cos(a) * rad);
        const py = Math.round(cy + Math.sin(a) * rad);
        ctx.fillRect(Math.round(baseX + px * unit), Math.round(baseY + py * unit), dot, dot);
      }
    };

    return { r, box, line, ring, baseX, baseY, unit };
  }

  // ================= FOREGROUND MANUAL GENERATOR (6 EVOLVING TIERS) =================
  function drawManualGenerator(ctx, x, y, state, stats, crankAngle, crankKick, time, scale = 1) {
    const kick = Math.round(crankKick * 1.5);
    const p = makePixelCtx(ctx, x, y, scale);
    const U = p.unit;
    const coilLvl = state.upgrades.copperCoil || 0;
    const active = state.rpm > 5 || crankKick > 0.05 || stats.isOverdrive;

    // Grounded concrete pad with dark outline, rivets, and hazard stripe curb
    p.box(-26, -5, 52, 6, '#334155');
    p.r(-25, -4, 50, 1, '#64748b'); // top bevel
    for (let sx = -23; sx <= 19; sx += 6) {
      p.r(sx, -2, 3, 2, '#f59e0b');
      p.r(sx + 3, -2, 3, 2, '#0f172a');
    }

    // Steel generator plinth with voltmeter gauge on left
    p.box(-22, -25 + kick, 44, 21, '#334155');
    p.r(-21, -24 + kick, 42, 2, '#64748b'); // highlight
    p.r(-21, -6 + kick, 42, 1, '#1e293b'); // shadow
    // Corner rivets
    p.r(-20, -23 + kick, 1, 1, '#cbd5e1');
    p.r(19, -23 + kick, 1, 1, '#cbd5e1');
    p.r(-20, -7 + kick, 1, 1, '#cbd5e1');
    p.r(19, -7 + kick, 1, 1, '#cbd5e1');

    // Analog pixel RPM Voltmeter on front-left of housing
    p.box(-19, -21 + kick, 11, 8, '#090d16');
    p.r(-18, -20 + kick, 9, 5, '#1e293b');
    p.r(-17, -19 + kick, 2, 1, '#4ade80');
    p.r(-14, -20 + kick, 2, 1, '#fde047');
    p.r(-11, -19 + kick, 2, 1, '#ef4444');
    // Moving voltmeter needle driven by live RPM
    const needleAng = Math.PI + (Math.min(100, state.rpm) / 100) * Math.PI;
    const nx = -14 + Math.cos(needleAng) * 3.5;
    const ny = -15 + kick + Math.sin(needleAng) * 3.5;
    p.line(-14, -15 + kick, nx, ny, '#f87171', 1);
    p.r(-14, -15 + kick, 1, 1, '#fde047');

    // Status LEDs under voltmeter
    p.r(-18, -11 + kick, 2, 2, active ? '#4ade80' : '#14532d');
    p.r(-15, -11 + kick, 2, 2, stats.isOverdrive ? '#c084fc' : state.rpm > 65 ? '#fde047' : '#451a03');
    p.r(-12, -11 + kick, 2, 2, stats.isScram ? '#ef4444' : '#38bdf8');

    if (coilLvl < 3) {
      // TIER 1: Classic Hand Crank + Copper Spool + Glowing Edison Filament Bulb
      p.box(-6, -22 + kick, 13, 14, '#92400e');
      for (let wy = -21 + kick; wy <= -10 + kick; wy += 2) {
        p.r(-5, wy, 11, 1, '#f59e0b');
        p.r(-3, wy, 5, 1, '#fde047');
      }
      // Edison Bulb mounted on top
      p.box(-3, -29 + kick, 6, 4, '#64748b');
      p.box(-5, -37 + kick, 10, 9, active ? '#fef08a' : '#1e293b');
      if (active) {
        p.r(-3, -35 + kick, 6, 5, '#ffffff');
        p.r(-1, -34 + kick, 2, 3, '#f59e0b'); // filament
        ctx.fillStyle = 'rgba(253, 224, 71, 0.22)';
        ctx.fillRect(p.baseX - 9 * U, p.baseY + (-41 + kick) * U, 18 * U, 17 * U);
      } else {
        p.r(-2, -34 + kick, 4, 3, '#334155');
      }

      // Rotating Hand Crank Assembly on right side
      const cx = 13;
      const cy = -15 + kick;
      p.box(cx - 4, cy - 4, 8, 8, '#475569');
      p.ring(cx, cy, 6, '#94a3b8');
      const hx = cx + Math.cos(crankAngle) * 7;
      const hy = cy + Math.sin(crankAngle) * 7;
      p.line(cx, cy, hx, hy, INK, 2);
      p.line(cx, cy, hx, hy, '#cbd5e1', 1);
      // Red wooden crank handle grip
      p.box(Math.round(hx) - 2, Math.round(hy) - 2, 5, 5, '#dc2626');
      p.r(Math.round(hx) - 1, Math.round(hy) - 1, 2, 2, '#f87171');
      p.r(cx - 1, cy - 1, 2, 2, '#fde047');
    } else if (coilLvl < 7) {
      // TIER 2: Heavy Iron Flywheel Dynamo with Belt Drive & Copper Brushes
      // Copper Stator Drum
      p.box(-6, -23 + kick, 12, 15, '#b45309');
      for (let wy = -21 + kick; wy <= -10 + kick; wy += 2) {
        p.r(-5, wy, 10, 1, '#fbbf24');
      }
      // Heavy Spoked Flywheel rising above right side
      const cx = 12;
      const cy = -21 + kick;
      p.ring(cx, cy, 10, INK);
      p.ring(cx, cy, 9, '#94a3b8');
      p.ring(cx, cy, 8, '#cbd5e1');
      for (let s = 0; s < 4; s++) {
        const a = crankAngle + (s * Math.PI) / 4;
        p.line(cx - Math.cos(a) * 8, cy - Math.sin(a) * 8, cx + Math.cos(a) * 8, cy + Math.sin(a) * 8, '#64748b', 1);
      }
      p.box(cx - 2, cy - 2, 5, 5, '#f59e0b');
      p.r(cx - 1, cy - 1, 2, 2, '#fde047');
      // Top glowing twin arc lamps
      p.box(-6, -32 + kick, 12, 7, active ? '#38bdf8' : '#1e293b');
      if (active) p.r(-4, -30 + kick, 8, 3, '#e0f2fe');
    } else if (coilLvl < 12) {
      // TIER 3: Interlocking Brass Gearbox Alternator
      const g1x = -1, g1y = -27 + kick;
      const g2x = 12, g2y = -21 + kick;
      // Gear 1 (gold brass)
      p.ring(g1x, g1y, 7, '#b45309');
      p.ring(g1x, g1y, 6, '#f59e0b');
      for (let i = 0; i < 6; i++) {
        const a = crankAngle + (i * Math.PI) / 3;
        p.r(Math.round(g1x + Math.cos(a) * 8) - 1, Math.round(g1y + Math.sin(a) * 8) - 1, 2, 2, '#fde047');
        p.line(g1x, g1y, g1x + Math.cos(a) * 5, g1y + Math.sin(a) * 5, '#fef08a', 1);
      }
      p.box(g1x - 2, g1y - 2, 4, 4, '#334155');
      // Gear 2 (steel counter-rotating)
      p.ring(g2x, g2y, 6, '#475569');
      p.ring(g2x, g2y, 5, '#94a3b8');
      for (let i = 0; i < 6; i++) {
        const a = -crankAngle * 1.2 + (i * Math.PI) / 3;
        p.r(Math.round(g2x + Math.cos(a) * 7) - 1, Math.round(g2y + Math.sin(a) * 7) - 1, 2, 2, '#e2e8f0');
      }
      p.box(g2x - 2, g2y - 2, 4, 4, '#f59e0b');
      // Twin copper alternator drums below
      p.box(-5, -18 + kick, 10, 10, '#d97706');
      p.r(-3, -16 + kick, 6, 6, '#fde047');
    } else if (coilLvl < 18) {
      // TIER 4: High-Voltage Copper Tesla Coil Tap
      // Secondary copper winding column
      p.box(-5, -45 + kick, 10, 21, '#92400e');
      for (let ty = -44 + kick; ty <= -26 + kick; ty += 2) {
        p.r(-4, ty, 8, 1, '#f59e0b');
        p.r(-2, ty, 4, 1, '#fde047');
      }
      // Ceramic Insulator Rings
      p.box(-9, -28 + kick, 18, 3, '#cbd5e1');
      p.box(-8, -32 + kick, 16, 3, '#94a3b8');
      // Toroid Aluminum Crown
      p.box(-14, -52 + kick, 28, 8, '#64748b');
      p.r(-12, -51 + kick, 24, 3, '#cbd5e1');
      p.r(-9, -50 + kick, 18, 2, '#f8fafc');
      // Live crackling Tesla lightning tendrils
      if (Math.sin(time * 22) > -0.5 || active) {
        const j1 = Math.round(Math.sin(time * 31) * 3);
        const j2 = Math.round(Math.cos(time * 27) * 3);
        p.line(-14, -48 + kick, -21, -43 + j1 + kick, '#38bdf8', 1);
        p.line(-21, -43 + j1 + kick, -17, -36 + kick, '#e0f2fe', 1);
        p.line(14, -48 + kick, 22, -44 + j2 + kick, '#38bdf8', 1);
        p.line(22, -44 + j2 + kick, 18, -35 + kick, '#e0f2fe', 1);
      }
      // Energy capacitor spheres on right
      p.box(9, -21 + kick, 10, 12, '#0284c7');
      p.r(11, -19 + kick, 6, 8, '#38bdf8');
      p.r(12, -17 + kick, 3, 4, '#ffffff');
    } else if (coilLvl < 24) {
      // TIER 5: Arc Plasma Inductor (Twin Pylons + Levitating Plasma Ring)
      p.box(-17, -46 + kick, 6, 22, '#334155');
      p.box(11, -46 + kick, 6, 22, '#334155');
      p.r(-16, -45 + kick, 2, 20, '#64748b');
      p.r(12, -45 + kick, 2, 20, '#64748b');
      p.box(-18, -49 + kick, 8, 4, '#c084fc');
      p.box(10, -49 + kick, 8, 4, '#c084fc');
      const bob = Math.round(Math.sin(time * 6) * 2);
      // Glowing plasma core suspended between pylons
      ctx.fillStyle = 'rgba(192, 132, 252, 0.25)';
      ctx.fillRect(p.baseX - 11 * U, p.baseY + (-47 + bob) * U, 22 * U, 20 * U);
      p.ring(0, -37 + bob, 7, '#a855f7');
      p.ring(0, -37 + bob, 5, '#38bdf8');
      p.box(-3, -40 + bob, 6, 6, '#ffffff');
      p.line(-11, -46 + kick, -5, -37 + bob, '#38bdf8', 1);
      p.line(11, -46 + kick, 5, -37 + bob, '#38bdf8', 1);
    } else {
      // TIER 6: Zero-Point Quantum Tap (Floating Golden-Violet Tesseract)
      const bob = Math.round(Math.sin(time * 5) * 2.5);
      p.box(-14, -30 + kick, 28, 6, '#1e1b4b');
      p.r(-12, -29 + kick, 24, 2, '#7e22ce');
      ctx.fillStyle = 'rgba(250, 204, 21, 0.22)';
      ctx.fillRect(p.baseX - 14 * U, p.baseY + (-56 + bob) * U, 28 * U, 26 * U);
      // Outer rotating Containment Ring
      p.ring(0, -43 + bob, 11, '#f59e0b');
      p.ring(0, -43 + bob, 8, '#c084fc');
      p.box(-5, -48 + bob, 10, 10, '#38bdf8');
      p.box(-3, -46 + bob, 6, 6, '#ffffff');
      for (let i = 0; i < 4; i++) {
        const a = crankAngle * 0.8 + (i * Math.PI) / 2;
        const ox = Math.round(Math.cos(a) * 12);
        const oy = Math.round(-43 + bob + Math.sin(a) * 6);
        p.box(ox - 1, oy - 1, 3, 3, '#fde047');
      }
    }
  }

  // ================= 10 DETAILED 16-BIT GENERATOR SPRITES =================

  // 1. Clockwork Crank Rig (Lower Yard)
  function drawCrankRig(ctx, x, y, count, time, scale = 1) {
    const p = makePixelCtx(ctx, x, y, scale);
    // Wooden & riveted iron workbench
    p.box(-15, -5, 30, 5, '#475569');
    p.r(-14, -4, 28, 1, '#94a3b8');
    p.box(-13, -19, 26, 15, '#78350f');
    p.r(-12, -18, 24, 2, '#b45309');
    p.r(-12, -7, 24, 2, '#451a03');

    // Copper Coil Drum on left
    p.box(-11, -17, 9, 10, '#b45309');
    p.r(-10, -15, 7, 1, '#fbbf24');
    p.r(-10, -13, 7, 1, '#fde047');
    p.r(-10, -11, 7, 1, '#fbbf24');

    // Interlocking Animated Brass Cogwheels
    const a = time * 4.2;
    const gx = 4, gy = -14;
    p.ring(gx, gy, 5, '#92400e');
    p.ring(gx, gy, 4, '#f59e0b');
    for (let i = 0; i < 6; i++) {
      const ang = a + (i * Math.PI) / 3;
      p.r(Math.round(gx + Math.cos(ang) * 5.5), Math.round(gy + Math.sin(ang) * 5.5), 1, 1, '#fde047');
    }
    p.r(gx, gy, 1, 1, '#ffffff');

    // Top spring-wound flywheel & indicator spark
    p.box(-5, -24, 10, 6, '#334155');
    p.r(-3, -23, 6, 2, Math.sin(time * 10) > 0 ? '#fde047' : '#f59e0b');
  }

  // 2. Hydro Waterwheel Millhouse (Lower Yard)
  function drawWaterwheel(ctx, x, y, count, time, scale = 1) {
    const p = makePixelCtx(ctx, x, y, scale);

    // Stone Millhouse with pitched slate roof (left-back)
    p.box(-20, -24, 20, 21, '#475569');
    p.r(-19, -23, 18, 2, '#64748b');
    // Pixel brick texture
    p.r(-17, -19, 4, 2, '#334155');
    p.r(-10, -16, 5, 2, '#334155');
    p.r(-16, -12, 4, 2, '#334155');
    // Sloped Roof
    p.box(-22, -27, 24, 4, '#1e3a8a');
    p.box(-19, -30, 18, 4, '#2563eb');
    p.r(-18, -29, 16, 1, '#60a5fa');
    // Warm lit mill window
    p.box(-15, -18, 7, 7, '#fde047');
    p.r(-12, -17, 1, 5, '#78350f');
    p.r(-14, -15, 5, 1, '#78350f');

    // Stone Canal Wall & Animated Rushing Blue Rapids
    p.box(-22, -5, 44, 5, '#1e293b');
    p.r(-21, -4, 42, 3, '#0284c7');
    const waveOff = Math.floor(time * 18) % 8;
    for (let wx = -19 + waveOff; wx < 18; wx += 8) {
      p.r(wx, -4, 4, 1, '#7dd3fc');
      p.r(wx + 2, -2, 3, 1, '#38bdf8');
    }

    // Detailed 8-Paddle Oak & Iron Waterwheel (right side)
    const wx = 8, wy = -13;
    p.ring(wx, wy, 10, INK);
    p.ring(wx, wy, 9, '#78350f');
    p.ring(wx, wy, 8, '#b45309');
    p.ring(wx, wy, 5, '#92400e');
    for (let i = 0; i < 8; i++) {
      const a = time * 2.8 + (i * Math.PI) / 4;
      const sx = wx + Math.cos(a) * 10;
      const sy = wy + Math.sin(a) * 10;
      p.line(wx, wy, sx, sy, '#d97706', 1);
      // Paddle bucket tip
      p.r(Math.round(sx) - 1, Math.round(sy) - 1, 2, 2, '#fde047');
    }
    p.box(wx - 2, wy - 2, 5, 5, '#64748b');
    p.r(wx - 1, wy - 1, 2, 2, '#cbd5e1');

    // Animated water foam splashes at wheel base
    const sp = Math.floor(time * 12) % 3;
    p.r(wx - 6 + sp * 2, -5, 2, 2, '#e0f2fe');
    p.r(wx + 3 - sp, -6, 2, 2, '#bae6fd');
  }

  // 3. Coal Steam Power Plant (Lower Yard)
  function drawCoalPlant(ctx, x, y, count, time, scale = 1) {
    const p = makePixelCtx(ctx, x, y, scale);

    // Twin Banded Brick Smokestacks (behind main hall)
    for (const sx of [-13, 6]) {
      const sh = sx < 0 ? 40 : 36;
      p.box(sx, -sh, 7, sh - 16, '#7f1d1d');
      p.r(sx + 1, -sh + 1, 2, sh - 18, '#b91c1c'); // left lit edge
      p.r(sx + 4, -sh + 1, 2, sh - 18, '#450a0a'); // right shadow
      // Concrete & hazard warning bands
      p.r(sx + 1, -sh + 3, 5, 2, '#e2e8f0');
      p.r(sx + 1, -sh + 7, 5, 2, '#f59e0b');
      p.box(sx - 1, -sh - 1, 9, 3, '#334155'); // chimney rim
    }

    // Concrete Foundation
    p.box(-24, -4, 48, 4, '#334155');
    p.r(-23, -3, 46, 1, '#64748b');

    // Red-Brick Victorian Powerhouse
    p.box(-22, -23, 44, 20, '#991b1b');
    p.r(-21, -22, 42, 2, '#dc2626');
    p.r(-21, -6, 42, 2, '#450a0a');
    // Sawtooth industrial roof & steel pipe manifold
    p.box(-23, -26, 46, 4, '#334155');
    p.r(-22, -25, 44, 1, '#94a3b8');
    p.box(-4, -29, 8, 4, '#475569');
    p.r(-2, -28, 4, 2, '#cbd5e1');

    // 3 Glowing Arched Furnace Windows with Animated Fire Flicker
    const flicker = Math.sin(time * 18) > 0;
    for (const fx of [-16, -4, 8]) {
      p.box(fx, -18, 9, 11, '#450a0a');
      p.r(fx + 1, -17, 7, 9, '#ea580c');
      p.r(fx + 2, -16, 5, 7, flicker ? '#fde047' : '#f97316');
      p.r(fx + 3, -14, 3, 4, '#ffffff');
      // Iron grate bars
      p.r(fx + 4, -17, 1, 9, '#1c1917');
      p.r(fx + 1, -13, 7, 1, '#1c1917');
    }

    // Coal Hopper Pile on right
    p.box(19, -11, 7, 8, '#1e293b');
    p.r(20, -10, 5, 5, '#090d16');
    p.r(21, -9, 2, 2, '#475569');
  }

  // 4. Wind Turbine Farm (Upper Ridge)
  function drawWindFarm(ctx, x, y, count, weatherId, time, scale = 1) {
    const p = makePixelCtx(ctx, x, y, scale);
    const rpm = weatherId === 'gale' ? 7.2 : weatherId === 'storm' ? 5.2 : 2.9;
    const specs = count >= 3
      ? [
          { tx: -16, th: 36, rad: 12, ph: 0 },
          { tx: 0, th: 44, rad: 15, ph: 1.4 },
          { tx: 16, th: 32, rad: 11, ph: 2.7 },
        ]
      : count === 2
      ? [
          { tx: -10, th: 42, rad: 14, ph: 0 },
          { tx: 12, th: 34, rad: 12, ph: 1.6 },
        ]
      : [{ tx: 0, th: 42, rad: 14, ph: 0 }];

    for (const s of specs) {
      // Concrete pedestal
      p.box(s.tx - 4, -4, 8, 4, '#475569');
      // Tapered 16-bit white steel tower (wider base, shaded right side)
      p.box(s.tx - 3, -18, 6, 15, '#cbd5e1');
      p.r(s.tx - 2, -17, 2, 13, '#f8fafc');
      p.r(s.tx + 1, -17, 1, 13, '#94a3b8');
      p.box(s.tx - 2, -s.th, 4, s.th - 16, '#e2e8f0');
      p.r(s.tx - 1, -s.th + 1, 1, s.th - 18, '#ffffff');
      p.r(s.tx + 1, -s.th + 1, 1, s.th - 18, '#94a3b8');

      // Nacelle housing + blinking red aviation beacon
      const hy = -s.th;
      p.box(s.tx - 4, hy - 3, 9, 5, '#cbd5e1');
      p.r(s.tx - 3, hy - 2, 6, 2, '#ffffff');
      p.r(s.tx + 2, hy - 4, 2, 1, Math.sin(time * 5 + s.ph) > 0.2 ? '#ef4444' : '#7f1d1d');

      // 3 Crisp Pixel Rotor Blades with blue-tip accents
      for (let b = 0; b < 3; b++) {
        const a = time * rpm + s.ph + (b * Math.PI * 2) / 3;
        const bx = s.tx + Math.cos(a) * s.rad;
        const by = hy + Math.sin(a) * s.rad;
        p.line(s.tx, hy, bx, by, INK, 2);
        p.line(s.tx, hy, bx, by, '#f8fafc', 1);
        p.r(Math.round(bx), Math.round(by), 1, 1, '#38bdf8');
      }
      // Aerodynamic nose cone
      p.box(s.tx - 2, hy - 2, 4, 4, '#38bdf8');
      p.r(s.tx - 1, hy - 1, 2, 2, '#e0f2fe');
    }
  }

  // 5. Solar Mirror Array & Heliostat Tower (Upper Ridge)
  function drawSolarArray(ctx, x, y, count, weatherId, time, scale = 1) {
    const p = makePixelCtx(ctx, x, y, scale);
    const isFlare = weatherId === 'solar';

    // Central Heliostat Molten-Salt Receiver Tower
    p.box(-5, -30, 10, 27, '#475569');
    p.r(-4, -29, 3, 25, '#94a3b8');
    p.r(2, -29, 2, 25, '#334155');
    // Glowing solar receiver crown
    const glowW = isFlare ? 16 : 12;
    ctx.fillStyle = isFlare ? 'rgba(253, 224, 71, 0.35)' : 'rgba(250, 204, 21, 0.18)';
    ctx.fillRect(p.baseX - (glowW / 2) * p.unit, p.baseY - 40 * p.unit, glowW * p.unit, 14 * p.unit);
    p.box(-5, -37, 10, 8, '#f59e0b');
    p.r(-4, -36, 8, 6, '#fde047');
    p.r(-2, -35, 4, 4, '#ffffff');

    // Angled Photovoltaic Mirror Banks (left & right wings)
    const glintPos = Math.floor(time * 8) % 10;
    for (const px of [-20, -10, 10, 20]) {
      // Support strut
      p.box(px - 1, -7, 3, 7, '#64748b');
      // Tilted PV panel frame
      p.box(px - 5, -14, 10, 8, '#1e3a8a');
      p.r(px - 4, -13, 8, 6, '#2563eb');
      // Grid lines
      p.r(px - 4, -10, 8, 1, '#1e40af');
      p.r(px, -13, 1, 6, '#1e40af');
      // Moving specular sky reflection
      const gx = px - 4 + ((glintPos + Math.abs(px)) % 7);
      p.r(gx, -13, 2, 2, isFlare ? '#fef08a' : '#7dd3fc');
      // Subtle reflected sunbeam up to receiver tower during Solar Flare
      if (isFlare) {
        p.line(px, -14, 0, -33, 'rgba(253, 224, 71, 0.5)', 1);
      }
    }
  }

  // 6. Geothermal Borehole Derrick (Lower Yard)
  function drawGeothermal(ctx, x, y, count, time, scale = 1) {
    const p = makePixelCtx(ctx, x, y, scale);

    // Subterranean Magma Fissure Glowing Under Derrick
    p.box(-20, -4, 40, 5, '#450a0a');
    p.r(-16, -3, 32, 3, '#ea580c');
    p.r(-10, -2, 20, 2, '#f97316');
    const pulse = Math.sin(time * 6) > 0;
    p.r(-6, -2, 12, 1, pulse ? '#fde047' : '#fb923c');

    // Heavy Concrete Collar & Pressurized Steam Tanks
    p.box(-18, -12, 8, 9, '#475569');
    p.r(-17, -11, 2, 7, '#94a3b8');
    p.r(-14, -9, 2, 2, '#ef4444'); // pressure dial
    p.box(10, -12, 8, 9, '#475569');
    p.r(11, -11, 2, 7, '#94a3b8');
    p.r(13, -9, 2, 2, '#facc15');

    // Steel Lattice Derrick Tower with X-Bracing
    p.line(-9, -4, -4, -36, INK, 2);
    p.line(-9, -4, -4, -36, '#94a3b8', 1);
    p.line(9, -4, 4, -36, INK, 2);
    p.line(9, -4, 4, -36, '#64748b', 1);
    // Cross girders
    p.line(-8, -12, 7, -20, '#64748b', 1);
    p.line(8, -12, -7, -20, '#64748b', 1);
    p.line(-6, -22, 5, -30, '#94a3b8', 1);
    p.line(6, -22, -5, -30, '#94a3b8', 1);
    p.box(-6, -38, 12, 4, '#334155');
    p.r(-5, -37, 10, 1, '#f59e0b');

    // Animated Pumping Molten Brine Core Pipe
    const pistonY = Math.round(Math.sin(time * 7) * 2);
    p.box(-3, -34, 6, 30, '#7c2d12');
    p.r(-2, -33, 4, 28, '#f97316');
    p.r(-1, -30 + pistonY, 2, 20, '#fde047');
    p.box(-4, -20 + pistonY, 8, 4, '#cbd5e1');
  }

  // 7. Nuclear Fission Reactor (Upper Ridge — Iconic Twin Hyperbolic Cooling Towers)
  function drawNuclear(ctx, x, y, count, time, scale = 1) {
    const p = makePixelCtx(ctx, x, y, scale);

    // Twin Stepped Hyperbolic Concrete Cooling Towers
    for (const tx of [-15, 15]) {
      // Wide flared base -> pinched waist -> flared top rim
      p.box(tx - 10, -10, 20, 10, '#64748b');
      p.box(tx - 9, -18, 18, 9, '#94a3b8');
      p.box(tx - 8, -26, 16, 9, '#94a3b8');
      p.box(tx - 7, -34, 14, 9, '#cbd5e1');
      p.box(tx - 8, -40, 16, 7, '#cbd5e1');
      // 3-tone cylindrical lighting (bright left, shaded right)
      p.r(tx - 7, -38, 3, 35, '#e2e8f0');
      p.r(tx + 3, -38, 3, 35, '#475569');
      // Red/white aircraft warning stripes near crown
      p.r(tx - 6, -37, 12, 2, '#ef4444');
      p.r(tx - 6, -35, 12, 1, '#f8fafc');
      // Dark interior lip at top
      p.r(tx - 6, -40, 12, 2, '#1e293b');
      // Base support legs
      for (let lx = tx - 8; lx <= tx + 6; lx += 4) {
        p.r(lx, -3, 2, 3, '#1e293b');
      }
    }

    // Armored Concrete Containment Dome (center)
    p.box(-9, -22, 18, 22, '#334155');
    p.box(-7, -26, 14, 5, '#475569');
    p.r(-6, -25, 12, 2, '#94a3b8');

    // Eerie Pulsing Cherenkov-Blue / Uranium-Green Reactor Core Viewport!
    const pulse = 0.65 + 0.35 * Math.sin(time * 4.5);
    ctx.fillStyle = `rgba(34, 197, 94, ${pulse * 0.35})`;
    ctx.fillRect(p.baseX - 7 * p.unit, p.baseY - 21 * p.unit, 14 * p.unit, 15 * p.unit);
    p.box(-5, -19, 10, 11, '#052e16');
    p.r(-4, -18, 8, 9, '#16a34a');
    p.r(-3, -17, 6, 7, '#4ade80');
    p.r(-1, -16, 2, 5, '#bbf7d0');
    // Control rod bars across core window
    p.r(-4, -14, 8, 1, '#090d16');
    p.r(-4, -11, 8, 1, '#090d16');
  }

  // 8. Tokamak Fusion Core (Upper Ridge)
  function drawFusion(ctx, x, y, count, time, scale = 1) {
    const p = makePixelCtx(ctx, x, y, scale);

    // Armored Cryostat Platform + Twin Liquid Helium Tanks
    p.box(-22, -6, 44, 6, '#1e1b4b');
    p.r(-21, -5, 42, 1, '#6366f1');
    p.box(-22, -20, 6, 15, '#334155');
    p.r(-21, -19, 2, 13, '#38bdf8');
    p.box(16, -20, 6, 15, '#334155');
    p.r(17, -19, 2, 13, '#38bdf8');

    // Superconducting Toroidal Reactor Vessel
    p.box(-15, -28, 30, 23, '#312e81');
    p.r(-14, -27, 28, 2, '#6366f1');
    p.box(-12, -32, 24, 5, '#4338ca');
    p.r(-10, -31, 20, 2, '#818cf8');

    // Cutaway Plasma Torus Window with Orbiting Superheated Plasma Sparks
    const cy = -17;
    ctx.fillStyle = 'rgba(192, 132, 252, 0.28)';
    ctx.fillRect(p.baseX - 14 * p.unit, p.baseY + (cy - 8) * p.unit, 28 * p.unit, 16 * p.unit);
    p.box(-12, cy - 6, 24, 12, '#090d16');
    // Outer violet plasma donut
    p.r(-10, cy - 4, 20, 8, '#7e22ce');
    p.r(-9, cy - 3, 18, 6, '#c084fc');
    p.r(-7, cy - 2, 14, 4, '#38bdf8');
    // Central magnetic solenoid pillar
    p.box(-3, cy - 5, 6, 10, '#475569');
    p.r(-2, cy - 4, 2, 8, '#cbd5e1');

    // Cycling incandescent white plasma packets orbiting the torus
    for (let i = 0; i < 3; i++) {
      const a = time * 6 + (i * Math.PI * 2) / 3;
      const px = Math.round(Math.cos(a) * 8.5);
      const py = Math.round(cy + Math.sin(a) * 2.5);
      p.r(px - 1, py, 2, 2, '#ffffff');
    }

    // D-shaped Toroidal Magnet Ribs
    p.r(-11, -27, 2, 21, '#94a3b8');
    p.r(9, -27, 2, 21, '#94a3b8');
  }

  // 9. Antimatter Annihilator (Upper Ridge)
  function drawAntimatter(ctx, x, y, count, time, scale = 1) {
    const p = makePixelCtx(ctx, x, y, scale);
    const bob = Math.round(Math.sin(time * 5.5) * 2);

    // Obsidian Containment Base
    p.box(-17, -7, 34, 7, '#0f172a');
    p.r(-16, -6, 32, 1, '#f43f5e');

    // Twin Angled Magnetic Obelisk Pylons
    p.box(-15, -34, 6, 28, '#1e293b');
    p.r(-14, -33, 2, 26, '#475569');
    p.r(-11, -30, 1, 20, '#38bdf8');
    p.box(9, -34, 6, 28, '#1e293b');
    p.r(10, -33, 2, 26, '#475569');
    p.r(10, -30, 1, 20, '#38bdf8');

    // Glowing Emitter Tips
    p.box(-14, -37, 5, 4, '#e11d48');
    p.box(9, -37, 5, 4, '#e11d48');

    // Levitating Positron Annihilation Orb
    const cy = -24 + bob;
    ctx.fillStyle = 'rgba(244, 63, 94, 0.32)';
    ctx.fillRect(p.baseX - 9 * p.unit, p.baseY + (cy - 9) * p.unit, 18 * p.unit, 18 * p.unit);
    p.ring(0, cy, 7, '#38bdf8');
    p.box(-5, cy - 5, 10, 10, '#be123c');
    p.r(-4, cy - 4, 8, 8, '#fb7185');
    p.r(-2, cy - 2, 4, 4, '#ffffff');

    // Vertical annihilation laser beam down into collector core
    p.r(-1, cy + 5, 2, 18 - bob, '#fda4af');
    p.r(0, cy + 5, 1, 18 - bob, '#ffffff');
    // Containment laser beams from pylons
    p.line(-10, -35, -4, cy, '#38bdf8', 1);
    p.line(10, -35, 4, cy, '#38bdf8', 1);
  }

  // 10. Orbital Dyson Swarm (Satellites in Upper Sky + Ground Rectenna Dish)
  function drawDysonRectenna(ctx, x, y, count, stats, time, scale = 1) {
    const p = makePixelCtx(ctx, x, y, scale);
    // Heavy Parabolic Microwave Receiver Dish
    p.box(-14, -5, 28, 5, '#334155');
    p.box(-4, -14, 8, 10, '#475569');
    p.r(-2, -13, 4, 8, '#94a3b8');
    // Golden Parabolic Collector Bowl
    p.box(-16, -20, 32, 4, '#b45309');
    p.box(-13, -17, 26, 4, '#d97706');
    p.r(-14, -19, 28, 2, '#facc15');
    p.r(-10, -18, 20, 1, '#fef08a');
    // Central Focal Receiver Spire
    p.box(-2, -28, 4, 9, '#cbd5e1');
    const pulse = Math.sin(time * 12) > 0;
    p.box(-3, -31, 6, 4, pulse ? '#ffffff' : '#fde047');
  }

  function drawDysonSatellite(ctx, sx, sy, time, scale = 1) {
    const p = makePixelCtx(ctx, sx, sy, scale);
    // Golden Solar Collector Wings with Blue PV Cells
    p.box(-13, -3, 10, 6, '#1d4ed8');
    p.r(-12, -2, 8, 4, '#38bdf8');
    p.r(-12, 0, 8, 1, '#facc15');
    p.box(3, -3, 10, 6, '#1d4ed8');
    p.r(4, -2, 8, 4, '#38bdf8');
    p.r(4, 0, 8, 1, '#facc15');
    // Central Golden Emitter Core
    p.box(-4, -5, 8, 10, '#d97706');
    p.r(-3, -4, 6, 8, '#facc15');
    p.r(-1, -2, 2, 4, '#ffffff');
    // Blinking orbital telemetry pip
    p.r(0, -6, 1, 1, Math.sin(time * 8 + sx) > 0 ? '#4ade80' : '#0f172a');
  }

  VF.Sprites = {
    drawManualGenerator,
    drawCrankRig,
    drawWaterwheel,
    drawCoalPlant,
    drawWindFarm,
    drawSolarArray,
    drawGeothermal,
    drawNuclear,
    drawFusion,
    drawAntimatter,
    drawDysonRectenna,
    drawDysonSatellite,
  };
})(typeof window !== 'undefined' ? window : globalThis);
