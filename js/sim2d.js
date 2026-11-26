// Interactive 2D SCADA P&ID + Cutaway Process Canvas
// Mirrors the EXACT Right -> Left layout from pilot system.jpg & P&ID 7002-1449

export class Simulator2D {
  constructor(canvas, engine, onSelectEquipment) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.engine = engine;
    this.onSelectEquipment = onSelectEquipment;
    this.hitboxes = [];
    this.hoveredId = null;
    this.selectedId = null;
    this.animPhase = 0;

    // Logical design coordinate system: 1320 x 700
    this.W = 1320;
    this.H = 700;

    this._bindEvents();
  }

  _bindEvents() {
    const getLogicalPos = (evt) => {
      const rect = this.canvas.getBoundingClientRect();
      const x = ((evt.clientX - rect.left) / rect.width) * this.W;
      const y = ((evt.clientY - rect.top) / rect.height) * this.H;
      return { x, y };
    };

    this.canvas.addEventListener('mousemove', (e) => {
      const pos = getLogicalPos(e);
      let hit = null;
      for (const hb of this.hitboxes) {
        if (pos.x >= hb.x && pos.x <= hb.x + hb.w && pos.y >= hb.y && pos.y <= hb.y + hb.h) {
          hit = hb.id;
          break;
        }
      }
      this.hoveredId = hit;
      this.canvas.style.cursor = hit ? 'pointer' : 'default';
    });

    this.canvas.addEventListener('click', (e) => {
      const pos = getLogicalPos(e);
      for (const hb of this.hitboxes) {
        if (pos.x >= hb.x && pos.x <= hb.x + hb.w && pos.y >= hb.y && pos.y <= hb.y + hb.h) {
          this.selectedId = hb.id;
          if (this.onSelectEquipment) this.onSelectEquipment(hb.id);
          break;
        }
      }
    });
  }

  resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = parent.clientWidth;
    const ch = parent.clientHeight;
    if (cw === 0 || ch === 0) return;
    this.canvas.width = Math.floor(cw * dpr);
    this.canvas.height = Math.floor(ch * dpr);
  }

  // Blend temperature / crystallization color along the line
  productColor(stage) {
    const s = this.engine.state;
    const p = this.engine.pv;
    if (s.cipMode) return '#e879f9';
    if (s.feedSource === 'oil') return '#f59e0b';
    switch (stage) {
      case 'emulsion':
        return '#f59e0b'; // warm golden emulsion
      case 'afterSshe1':
        return '#fbbf24'; // supercooled yellow
      case 'afterPrm1':
        return '#fcd34d'; // worked creamy yellow
      case 'afterSshe2':
        return s.n2On && s.n2Percent > 0 ? '#fef3c7' : '#f7d560';
      case 'afterPrm2':
        return s.n2On && s.n2Percent > 0 ? '#fef9c3' : '#f4cf58';
      case 'final':
        return p.productColorHex || '#f5d76e';
      default:
        return '#f59e0b';
    }
  }

  drawPipe(points, color, width, flowSpeed, dashed = false) {
    const ctx = this.ctx;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Outer pipe casing
    ctx.beginPath();
    points.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt[0], pt[1]) : ctx.lineTo(pt[0], pt[1])));
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = width + 4;
    ctx.stroke();

    // Inner pipe fluid
    ctx.beginPath();
    points.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt[0], pt[1]) : ctx.lineTo(pt[0], pt[1])));
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    if (dashed) ctx.setLineDash([7, 5]);
    ctx.stroke();

    // Animated flow beads along pipe
    if (flowSpeed > 0.05) {
      ctx.setLineDash([6, 14]);
      ctx.lineDashOffset = -this.animPhase * flowSpeed * 38;
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = Math.max(2, width * 0.42);
      ctx.stroke();
    }
    ctx.restore();
  }

  roundRect(x, y, w, h, r) {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  drawBadge(x, y, text, bg = '#0f172a', border = '#38bdf8', color = '#e2e8f0') {
    const ctx = this.ctx;
    ctx.save();
    ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
    const tw = ctx.measureText(text).width + 14;
    this.roundRect(x - tw / 2, y - 10, tw, 20, 5);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 0.5);
    ctx.restore();
  }

  drawHitboxOutline(id, x, y, w, h, label) {
    this.hitboxes.push({ id, x, y, w, h });
    const ctx = this.ctx;
    if (this.hoveredId === id || this.selectedId === id) {
      ctx.save();
      this.roundRect(x - 4, y - 4, w + 8, h + 8, 10);
      ctx.strokeStyle = this.selectedId === id ? '#38bdf8' : 'rgba(56,189,248,0.6)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.restore();
    }
  }

  render(dt) {
    const ctx = this.ctx;
    const s = this.engine.state;
    const p = this.engine.pv;

    if (this.engine.running) {
      this.animPhase += dt * this.engine.simSpeed;
    }

    const scaleX = this.canvas.width / this.W;
    const scaleY = this.canvas.height / this.H;
    const scale = Math.min(scaleX, scaleY);
    const offsetX = (this.canvas.width - this.W * scale) / 2;
    const offsetY = (this.canvas.height - this.H * scale) / 2;

    ctx.save();
    ctx.fillStyle = '#0b1120';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    // Subtle engineering grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
    ctx.lineWidth = 1;
    for (let gx = 0; gx <= this.W; gx += 40) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, this.H);
      ctx.stroke();
    }
    for (let gy = 0; gy <= this.H; gy += 40) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(this.W, gy);
      ctx.stroke();
    }

    this.hitboxes = [];

    // Flow direction banner (Right -> Left matching pilot system.jpg)
    ctx.fillStyle = '#64748b';
    ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      '◀ ◀ ◀   CHIỀU DÒNG SẢN PHẨM THỰC TẾ (TỪ PHẢI SANG TRÁI — ĐỐI CHIẾU ẢNH PILOT SYSTEM)   ◀ ◀ ◀',
      this.W / 2,
      22
    );

    const flowVel = p.hppFlowActual > 1 ? Math.max(0.35, p.hppFlowActual / 110) : 0;

    // =========================================================================
    // 1. RIGHT SIDE: PREPARATION UNIT 2×50L (G1.2020.A01 / A02 / A03)
    // =========================================================================
    this._drawPrepUnit(1065, 58, 225, 295, flowVel);

    // =========================================================================
    // 2. BOTTOM-RIGHT: HPP P-3-10/35 (G1.2050.A01) + N2 DOSING
    // =========================================================================
    this._drawHppAndN2(1045, 395, 245, 255, flowVel);

    // Pipe: Prep Unit TopLobe A03 -> HPP A01 Suction
    this.drawPipe(
      [
        [1175, 340],
        [1175, 425],
      ],
      this.productColor('emulsion'),
      9,
      flowVel
    );

    // Pipe: HPP Discharge (+ N2) -> Nexus SSHE 1 Inlet (Rightmost cylinder)
    this.drawPipe(
      [
        [1045, 470],
        [980, 470],
        [980, 225],
        [955, 225],
      ],
      this.productColor('emulsion'),
      9,
      flowVel
    );

    // N2 bubbles inside discharge pipe if N2 is active
    if (p.n2FlowLnh > 0.3 && flowVel > 0) {
      ctx.save();
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 6; i++) {
        const prog = ((this.animPhase * 1.4 + i / 6) % 1);
        const by = 470 - prog * 245;
        ctx.beginPath();
        ctx.arc(980 + Math.sin(prog * 18) * 2.5, by, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // =========================================================================
    // 3. CENTER: NEXUS PILOT PLANT 622 FRAME (4 CYLINDERS RIGHT -> LEFT)
    // =========================================================================
    // Main stainless cabinet backdrop
    ctx.save();
    this.roundRect(365, 62, 600, 340, 14);
    const cabGrad = ctx.createLinearGradient(365, 62, 365, 402);
    cabGrad.addColorStop(0, '#1e293b');
    cabGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = cabGrad;
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.stroke();

    // SPX Header plate + Signal Tower
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 14px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('SPX FLOW  •  NEXUS PILOT PLANT 622  (Cooling → Mixing → Cooling → Mixing)', 382, 86);

    // Signal Tower light (Red=Alarm, Yellow=Warning/HotGas, Green=Running)
    const hasAlarmA = this.engine.alarms.some((a) => a.group === 'A');
    const hasWarnB = this.engine.alarms.some((a) => a.group === 'B');
    const towerX = 936;
    const towerY = 74;
    ctx.fillStyle = hasAlarmA ? '#ef4444' : '#3f1d24';
    ctx.beginPath();
    ctx.arc(towerX - 24, towerY + 6, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = hasWarnB || s.sshe1HotGas || s.sshe2HotGas ? '#f59e0b' : '#3b2f13';
    ctx.beginPath();
    ctx.arc(towerX - 8, towerY + 6, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = !s.eStop && flowVel > 0 ? '#22c55e' : '#143524';
    ctx.beginPath();
    ctx.arc(towerX + 8, towerY + 6, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Inter-cylinder product pipes (Right -> Left)
    // SSHE 1 (A03: x=835..955) -> PRM 1 (A04: x=685..805)
    this.drawPipe([[835, 225], [805, 225]], this.productColor('afterSshe1'), 9, flowVel);
    // PRM 1 (A04: x=685..805) -> SSHE 2 (A05: x=535..655)
    this.drawPipe([[685, 225], [655, 225]], this.productColor('afterPrm1'), 9, flowVel);
    // SSHE 2 (A05: x=535..655) -> PRM 2 (A06: x=385..505)
    this.drawPipe([[535, 225], [505, 225]], this.productColor('afterSshe2'), 9, flowVel);

    // Draw the 4 cylinders from Right to Left
    this._drawSsheModule(835, 112, 120, 268, 1, flowVel); // A03 Cooling 1
    this._drawPrmModule(685, 112, 120, 268, 1, flowVel);  // A04 Mixing 1
    this._drawSsheModule(535, 112, 120, 268, 2, flowVel); // A05 Cooling 2
    this._drawPrmModule(385, 112, 120, 268, 2, flowVel);  // A06 Mixing 2

    // =========================================================================
    // 4. BELOW CENTER: CO2 COMPRESSOR 12kW (G1.2070.A01) & HEAT RECOVERY (G1.2090)
    // =========================================================================
    this._drawCo2AndWaterLoops(365, 435, 600, 215);

    // =========================================================================
    // 5. LEFT SIDE: HOMOGENIZING VALVE 2-STAGE (A07) + RESTING TUBE (A08) / WHITE HOSE
    // =========================================================================
    // Pipe: PRM 2 Out -> Homogenizing Valve A07
    this.drawPipe(
      [
        [385, 225],
        [330, 225],
        [330, 325],
      ],
      this.productColor('afterPrm2'),
      9,
      flowVel
    );

    this._drawHomogenizer(215, 325, 130, 125, flowVel);

    // Pipe: Homogenizer -> Kieselmann V001 Change-Over Valve
    this.drawPipe(
      [
        [215, 385],
        [170, 385],
      ],
      this.productColor('final'),
      9,
      flowVel
    );

    this._drawOutletSection(20, 62, 315, 595, flowVel);

    // =========================================================================
    // 6. LEGEND BAR AT BOTTOM
    // =========================================================================
    this._drawLegend(20, 672);

    ctx.restore();
  }

  _drawPrepUnit(x, y, w, h, flowVel) {
    const ctx = this.ctx;
    const s = this.engine.state;
    const p = this.engine.pv;

    ctx.save();
    this.roundRect(x, y, w, h, 12);
    ctx.fillStyle = '#131d31';
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BỒN TRỘN NHŨ TƯƠNG 2×50L', x + w / 2, y + 18);
    ctx.fillStyle = '#64748b';
    ctx.font = '10px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('G1.2020 • Wila 316L • Áo nước 6 kW', x + w / 2, y + 32);

    // Draw Tank A01 (left) and Tank A02 (right)
    const tanks = [
      { id: 1, tx: x + 18, label: 'A01 Frame', rpm: s.prepAgitator1On ? 120 : 0, lvl: s.tank1Level, temp: p.tank1Temp },
      { id: 2, tx: x + 122, label: 'A02 Rotofoil', rpm: s.prepAgitator2On ? 450 : 0, lvl: s.tank2Level, temp: p.tank2Temp },
    ];

    for (const tk of tanks) {
      const tw = 84;
      const th = 148;
      const ty = y + 58;
      const isActive = s.activeTank === tk.id;

      // Jacket glow if heater on
      if (s.prepHeaterOn) {
        this.roundRect(tk.tx - 4, ty + 14, tw + 8, th - 10, 8);
        ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(249, 115, 22, 0.7)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      // Tank shell
      this.roundRect(tk.tx, ty, tw, th, 8);
      ctx.fillStyle = '#1e293b';
      ctx.fill();
      ctx.strokeStyle = isActive ? '#38bdf8' : '#64748b';
      ctx.lineWidth = isActive ? 2.2 : 1.4;
      ctx.stroke();

      // Liquid level
      const fillH = Math.max(8, ((th - 16) * tk.lvl) / 100);
      ctx.save();
      this.roundRect(tk.tx + 3, ty + th - fillH - 3, tw - 6, fillH, 5);
      ctx.fillStyle = s.cipMode ? 'rgba(232,121,249,0.75)' : 'rgba(245,158,11,0.78)';
      ctx.fill();
      ctx.restore();

      // Agitator motor on top (blue Nord)
      ctx.fillStyle = tk.rpm > 0 && !s.eStop ? '#2563eb' : '#475569';
      this.roundRect(tk.tx + tw / 2 - 11, ty - 16, 22, 16, 4);
      ctx.fill();

      // Agitator shaft & spinning blades
      const cx = tk.tx + tw / 2;
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(cx, ty);
      ctx.lineTo(cx, ty + th - 18);
      ctx.stroke();

      const bladeW = tk.rpm > 0 && !s.eStop ? Math.abs(Math.cos(this.animPhase * (tk.id === 2 ? 9 : 3))) * 26 + 5 : 22;
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - bladeW, ty + th - 26);
      ctx.lineTo(cx + bladeW, ty + th - 26);
      ctx.stroke();
      if (tk.id === 1) {
        // Frame agitator uprights
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cx - bladeW, ty + 35);
        ctx.lineTo(cx - bladeW, ty + th - 26);
        ctx.moveTo(cx + bladeW, ty + 35);
        ctx.lineTo(cx + bladeW, ty + th - 26);
        ctx.stroke();
      }

      // Labels
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 10px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(tk.label, cx, ty + 14);
      ctx.fillText(`${tk.temp.toFixed(1)}°C`, cx, ty + 30);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 10px monospace';
      ctx.fillText(`${Math.round(tk.lvl)}%`, cx, ty + th - 8);
    }

    // Manifold from tanks to TopLobe Feed Pump A03
    this.drawPipe(
      [
        [x + 60, y + 206],
        [x + 60, y + 236],
        [x + 164, y + 236],
        [x + 164, y + 206],
      ],
      this.productColor('emulsion'),
      6,
      flowVel
    );

    // Rotary Lobe Pump A03
    const px = x + 110;
    const py = y + 266;
    ctx.beginPath();
    ctx.arc(px, py, 19, 0, Math.PI * 2);
    ctx.fillStyle = s.feedPumpOn && !s.eStop ? '#0284c7' : '#334155';
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Rotating lobe icon
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(s.feedPumpOn && !s.eStop ? this.animPhase * 4.5 : 0);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(10, 0);
    ctx.moveTo(0, -10);
    ctx.lineTo(0, 10);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 10px "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Bơm cấp A03', px + 26, py - 4);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(`${p.feedPressure.toFixed(1)} bar`, px + 26, py + 11);

    this.drawHitboxOutline('prep', x, y, w, h);
    ctx.restore();
  }

  _drawHppAndN2(x, y, w, h, flowVel) {
    const ctx = this.ctx;
    const s = this.engine.state;
    const p = this.engine.pv;

    ctx.save();
    this.roundRect(x, y, w, h, 12);
    ctx.fillStyle = '#131d31';
    ctx.fill();
    ctx.strokeStyle = p.hppPressure >= 85 ? '#ef4444' : '#475569';
    ctx.lineWidth = p.hppPressure >= 85 ? 2.2 : 1.6;
    ctx.stroke();

    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 12px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BƠM CAO ÁP HPP P-3-10/35', x + w / 2, y + 20);
    ctx.fillStyle = '#64748b';
    ctx.font = '10px "Segoe UI", sans-serif';
    ctx.fillText('G1.2050.A01 • 3 Piston Ø10×35 • Max 120 bar', x + w / 2, y + 34);

    // White pump block (matching real photo!)
    this.roundRect(x + 20, y + 52, 138, 84, 8);
    ctx.fillStyle = '#e2e8f0';
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 3 Reciprocating Pistons animated at 120 deg phase shift
    for (let i = 0; i < 3; i++) {
      const py = y + 66 + i * 24;
      const stroke =
        s.hppOn && !s.eStop ? Math.sin(this.animPhase * (3 + flowVel * 4) + (i * Math.PI * 2) / 3) * 14 : 0;
      ctx.fillStyle = '#334155';
      ctx.fillRect(x + 30, py - 5, 58, 10);
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(x + 48 + stroke, py - 4, 24, 8);
    }

    // Blue Vertical Nord Motor on right of HPP
    this.roundRect(x + 166, y + 48, 56, 90, 8);
    ctx.fillStyle = s.hppOn && !s.eStop ? '#1d4ed8' : '#334155';
    ctx.fill();
    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('1.5 kW', x + 194, y + 84);
    ctx.font = '10px monospace';
    ctx.fillText(`${p.hppFreqHz.toFixed(0)} Hz`, x + 194, y + 100);
    ctx.fillText(`${p.hppAmps.toFixed(1)} A`, x + 194, y + 115);

    // Flow & Pressure telemetry badges
    const pColor = p.hppPressure >= 95 ? '#ef4444' : p.hppPressure >= 85 ? '#f59e0b' : '#38bdf8';
    this.drawBadge(x + 70, y + 154, `${p.hppFlowActual.toFixed(0)} L/h`, '#0f172a', '#22c55e', '#4ade80');
    this.drawBadge(x + 172, y + 154, `PI400: ${p.hppPressure.toFixed(1)} bar`, '#0f172a', pColor, pColor);

    // Safety Valve S001 indicator
    if (p.safetyValveOpen) {
      this.drawBadge(x + 122, y + 178, '⚠ S001 XẢ ÁP 120 BAR!', '#7f1d1d', '#ef4444', '#fecaca');
    }

    // Nitrogen N2 Dosing Unit (Bronkhorst MFC FIC 300)
    this.roundRect(x + 16, y + 188, w - 32, 54, 8);
    ctx.fillStyle = p.n2FlowLnh > 0.2 ? 'rgba(14, 165, 233, 0.16)' : '#0f172a';
    ctx.fill();
    ctx.strokeStyle = p.n2FlowLnh > 0.2 ? '#38bdf8' : '#334155';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // N2 cylinder icon
    this.roundRect(x + 26, y + 196, 18, 38, 6);
    ctx.fillStyle = '#38bdf8';
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 9px sans-serif';
    ctx.fillText('N₂', x + 35, y + 219);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 11px "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Châm khí N₂ (Bronkhorst MFC)', x + 54, y + 207);
    ctx.fillStyle = p.n2FlowLnh > 0.2 ? '#38bdf8' : '#64748b';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(
      p.n2FlowLnh > 0.2 ? `ON • ${s.n2Percent}% (${p.n2FlowLnh.toFixed(1)} ln/h)` : 'OFF • 0.0 ln/h (4.2–41.4 ln/h)',
      x + 54,
      y + 226
    );

    this.drawHitboxOutline('hpp', x, y, w, h);
    ctx.restore();
  }

  _drawSsheModule(x, y, w, h, idx, flowVel) {
    const ctx = this.ctx;
    const s = this.engine.state;
    const p = this.engine.pv;
    const is1 = idx === 1;
    const tag = is1 ? 'A03' : 'A05';
    const motorOn = (is1 ? s.sshe1MotorOn : s.sshe2MotorOn) && !s.eStop && s.cipJogActive;
    const coolOn = (is1 ? s.sshe1CoolOn : s.sshe2CoolOn) && s.co2CompOn && !s.eStop && !s.cipMode;
    const hotGas = is1 ? s.sshe1HotGas : s.sshe2HotGas;
    const rpm = is1 ? s.sshe1Rpm : s.sshe2Rpm;
    const amps = is1 ? p.sshe1Amps : p.sshe2Amps;
    const tOut = is1 ? p.tSshe1Out : p.tSshe2Out;
    const evapT = is1 ? p.co2Sshe1EvapTemp : p.co2Sshe2EvapTemp;
    const valvePct = is1 ? p.co2Sshe1ValvePct : p.co2Sshe2ValvePct;
    const sfc = is1 ? p.sfcSshe1 : p.sfcSshe2;

    ctx.save();
    // Module card
    this.roundRect(x, y, w, h, 10);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.strokeStyle = hotGas ? '#f97316' : coolOn ? '#0284c7' : '#334155';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Header
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 12px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`COOLING ${idx}`, x + w / 2, y + 18);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px monospace';
    ctx.fillText(`${tag} • SSHE Ø60`, x + w / 2, y + 32);

    // Cutaway Cylinder Barrel (vertical representation of cross-section/barrel)
    const bx = x + 16;
    const by = y + 48;
    const bw = w - 32;
    const bh = 128;

    // Outer CO2 cooling jacket
    this.roundRect(bx - 5, by, bw + 10, bh, 8);
    ctx.fillStyle = hotGas
      ? 'rgba(249, 115, 22, 0.35)'
      : coolOn
      ? 'rgba(14, 165, 233, 0.32)'
      : 'rgba(51, 65, 85, 0.35)';
    ctx.fill();
    ctx.strokeStyle = hotGas ? '#fb923c' : coolOn ? '#38bdf8' : '#475569';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Frost/boiling bubbles in CO2 jacket
    if (coolOn) {
      ctx.fillStyle = 'rgba(186, 230, 253, 0.8)';
      for (let i = 0; i < 6; i++) {
        const prog = (this.animPhase * 1.1 + i / 6) % 1;
        const fx = i % 2 === 0 ? bx - 2 : bx + bw + 2;
        const fy = by + bh - prog * bh;
        ctx.beginPath();
        ctx.arc(fx, fy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Inner product chamber (chrome-plated SAF 2205)
    this.roundRect(bx + 4, by + 6, bw - 8, bh - 12, 5);
    ctx.fillStyle = this.productColor(is1 ? 'afterSshe1' : 'afterSshe2');
    ctx.globalAlpha = 0.85;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Heated Rotor Shaft inside center (warm red core!)
    const rcx = x + w / 2;
    this.roundRect(rcx - 12, by + 10, 24, bh - 20, 4);
    ctx.fillStyle = s.waterHeaterOn ? '#ef4444' : '#64748b';
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Animated Floating Scraper Blades sweeping wall!
    const scrapeOffset = motorOn ? Math.sin(this.animPhase * (rpm / 75)) : 0;
    for (let row = 0; row < 4; row++) {
      const sy = by + 22 + row * 26;
      const bladeSpan = 16 + Math.abs(scrapeOffset) * 14;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(rcx - bladeSpan, sy);
      ctx.lineTo(rcx - 11, sy);
      ctx.moveTo(rcx + 11, sy);
      ctx.lineTo(rcx + bladeSpan, sy);
      ctx.stroke();
    }

    // Live telemetry below barrel
    this.drawBadge(x + w / 2, y + 194, `Out: ${tOut.toFixed(1)} °C`, '#1e293b', '#facc15', '#fef08a');
    ctx.fillStyle = coolOn ? '#38bdf8' : hotGas ? '#fb923c' : '#64748b';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      hotGas ? 'HOT GAS DEFROST' : coolOn ? `CO₂ ${evapT.toFixed(1)}°C (${valvePct}%)` : 'COOLING OFF',
      x + w / 2,
      y + 216
    );

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '10px monospace';
    ctx.fillText(
      motorOn ? `${rpm} rpm • ${amps.toFixed(1)} A` : s.cipMode ? 'CIP PAUSE (JOG)' : 'STOPPED',
      x + w / 2,
      y + 233
    );

    // SFC progress bar
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x + 14, y + 244, w - 28, 12);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(x + 14, y + 244, ((w - 28) * Math.min(50, sfc)) / 50, 12);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 9px monospace';
    ctx.fillText(`SFC ${sfc.toFixed(1)}%`, x + w / 2, y + 253);

    this.drawHitboxOutline(is1 ? 'sshe1' : 'sshe2', x, y, w, h);
    ctx.restore();
  }

  _drawPrmModule(x, y, w, h, idx, flowVel) {
    const ctx = this.ctx;
    const s = this.engine.state;
    const p = this.engine.pv;
    const is1 = idx === 1;
    const tag = is1 ? 'A04' : 'A06';
    const motorOn = (is1 ? s.prm1MotorOn : s.prm2MotorOn) && !s.eStop && s.cipJogActive;
    const rpm = is1 ? s.prm1Rpm : s.prm2Rpm;
    const amps = is1 ? p.prm1Amps : p.prm2Amps;
    const tOut = is1 ? p.tPrm1Out : p.tPrm2Out;
    const sfc = is1 ? p.sfcPrm1 : p.sfcFinal;

    ctx.save();
    this.roundRect(x, y, w, h, 10);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.strokeStyle = motorOn ? '#a855f7' : '#334155';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.fillStyle = '#c084fc';
    ctx.font = 'bold 12px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`MIXING ${idx}`, x + w / 2, y + 18);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px monospace';
    ctx.fillText(`${tag} • PRM 3×1L`, x + w / 2, y + 32);

    const bx = x + 16;
    const by = y + 48;
    const bw = w - 32;
    const bh = 128;

    // Warm water jacket (G1.2090.A02)
    this.roundRect(bx - 4, by, bw + 8, bh, 8);
    ctx.fillStyle = s.waterHeaterOn ? 'rgba(249, 115, 22, 0.22)' : 'rgba(51,65,85,0.25)';
    ctx.fill();
    ctx.strokeStyle = s.waterHeaterOn ? '#fb923c' : '#475569';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Product interior
    this.roundRect(bx + 4, by + 6, bw - 8, bh - 12, 5);
    ctx.fillStyle = this.productColor(is1 ? 'afterPrm1' : 'afterPrm2');
    ctx.globalAlpha = 0.88;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Central shaft
    const rcx = x + w / 2;
    ctx.fillStyle = '#475569';
    ctx.fillRect(rcx - 6, by + 10, 12, bh - 20);

    // Stationary wall pins & rotating shaft pins
    const pinShift = motorOn ? Math.sin(this.animPhase * (rpm / 80)) : 0;
    for (let r = 0; r < 5; r++) {
      const py = by + 18 + r * 22;
      // Stationary wall pins
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(bx + 5, py);
      ctx.lineTo(bx + 20, py);
      ctx.moveTo(bx + bw - 5, py);
      ctx.lineTo(bx + bw - 20, py);
      ctx.stroke();

      // Rotating pins on shaft
      const rotSpan = 10 + Math.abs(pinShift) * 18;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(rcx - rotSpan, py + 11);
      ctx.lineTo(rcx + rotSpan, py + 11);
      ctx.stroke();
    }

    // Telemetry
    this.drawBadge(x + w / 2, y + 194, `Out: ${tOut.toFixed(1)} °C`, '#1e293b', '#c084fc', '#e9d5ff');
    ctx.fillStyle = '#f97316';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`Áo nước ${s.prmWaterTemp}°C • +Ẩn nhiệt`, x + w / 2, y + 216);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '10px monospace';
    ctx.fillText(
      motorOn ? `${rpm} rpm • ${amps.toFixed(1)} A` : s.cipMode ? 'CIP PAUSE (JOG)' : 'STOPPED',
      x + w / 2,
      y + 233
    );

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 10px monospace';
    ctx.fillText(`Tinh thể β': ${p.betaPrimeRatio}%`, x + w / 2, y + 253);

    this.drawHitboxOutline(is1 ? 'prm1' : 'prm2', x, y, w, h);
    ctx.restore();
  }

  _drawCo2AndWaterLoops(x, y, w, h) {
    const ctx = this.ctx;
    const s = this.engine.state;
    const p = this.engine.pv;
    const compOn = s.co2CompOn && !s.eStop && !s.cipMode;

    ctx.save();
    this.roundRect(x, y, w, h, 12);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.strokeStyle = compOn ? '#0ea5e9' : '#334155';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 12px "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('HỆ LẠNH CO₂ (R744) 12.1 kW (G1.2070.A01)  &  THU HỒI NHIỆT THẢI (G1.2090)', x + 16, y + 22);

    // CO2 Liquid & Suction vertical pipes up to SSHE 1 & SSHE 2
    const co2Flow = compOn && (s.sshe1CoolOn || s.sshe2CoolOn) ? 0.9 : 0;
    this.drawPipe([[595, 435], [595, 380]], '#0ea5e9', 5, co2Flow);
    this.drawPipe([[895, 435], [895, 380]], '#0ea5e9', 5, co2Flow);

    // Warm Water Heat Recovery vertical pipes up to Rotors & PRMs
    const h2oFlow = s.waterHeaterOn && !s.eStop ? 0.7 : 0;
    this.drawPipe([[745, 435], [745, 380]], '#f97316', 4, h2oFlow, true);
    this.drawPipe([[445, 435], [445, 380]], '#f97316', 4, h2oFlow, true);

    // Bitzer 4MTC-7K Compressor block (classic Bitzer green!)
    this.roundRect(x + 20, y + 46, 175, 118, 10);
    ctx.fillStyle = compOn ? '#15803d' : '#1e293b';
    ctx.fill();
    ctx.strokeStyle = compOn ? '#4ade80' : '#475569';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Bitzer 4MTC-7K', x + 107, y + 68);
    ctx.font = '10px monospace';
    ctx.fillStyle = '#dcfce7';
    ctx.fillText(`R744 • ${p.co2CompHz.toFixed(0)} Hz (30–60Hz)`, x + 107, y + 86);
    ctx.fillText(`Hút LP: ${p.co2SuctionBar.toFixed(1)} bar (${s.co2SuctionTemp}°C)`, x + 107, y + 105);
    ctx.fillText(`Đẩy HP: ${p.co2DischargeBar.toFixed(1)} bar`, x + 107, y + 122);
    ctx.fillStyle = '#bbf7d0';
    ctx.fillText(`Dầu ester BSE 85K • 3.1 kg`, x + 107, y + 144);

    // Condenser W3 (Alfa Laval 20 kW)
    this.roundRect(x + 215, y + 46, 165, 118, 10);
    ctx.fillStyle = '#132136';
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 11px "Segoe UI", sans-serif';
    ctx.fillText('Bình ngưng W3 (20 kW)', x + 297, y + 68);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '10px monospace';
    ctx.fillText('Alfa Laval AXP52-70M', x + 297, y + 86);
    ctx.fillText('Nước lạnh +15/+25°C', x + 297, y + 104);
    ctx.fillText('Bình chứa B3: 12 L', x + 297, y + 122);
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('GWP = 1 • ODP = 0', x + 297, y + 144);

    // Heat Recovery W2 (Alfa Laval 4.5 kW -> Rotor & PRM Water Loops)
    this.roundRect(x + 400, y + 46, 182, 118, 10);
    ctx.fillStyle = '#241815';
    ctx.fill();
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#fdba74';
    ctx.font = 'bold 11px "Segoe UI", sans-serif';
    ctx.fillText('Thu hồi nhiệt W2 (4.5 kW)', x + 491, y + 68);
    ctx.fillStyle = '#fed7aa';
    ctx.font = '10px monospace';
    ctx.fillText(`Thu hồi: ${p.heatRecoveryKw.toFixed(2)} kW`, x + 491, y + 88);
    ctx.fillText(`Nước nóng: ${p.heatRecoveryWaterTemp.toFixed(1)} °C`, x + 491, y + 106);
    ctx.fillText(`Trục SSHE (A01): ${s.rotorWaterTemp}°C`, x + 491, y + 124);
    ctx.fillText(`Áo PRM (A02): ${s.prmWaterTemp}°C`, x + 491, y + 142);

    // Bottom info strip
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      'Nhiệt khí nóng CO₂ được tái sử dụng trực tiếp để gia nhiệt trục Rotor SSHE (chống đóng tảng) & áo PRM — Tiết kiệm năng lượng tối đa',
      x + w / 2,
      y + 190
    );

    this.drawHitboxOutline('co2', x, y, w, h);
    ctx.restore();
  }

  _drawHomogenizer(x, y, w, h, flowVel) {
    const ctx = this.ctx;
    const s = this.engine.state;
    const p = this.engine.pv;

    ctx.save();
    this.roundRect(x, y, w, h, 10);
    ctx.fillStyle = '#131d31';
    ctx.fill();
    ctx.strokeStyle = p.homogPressure > 0.5 ? '#2dd4bf' : '#475569';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = '#5eead4';
    ctx.font = 'bold 11px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('VAN ĐỒNG HÓA 2 CẤP', x + w / 2, y + 18);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '9.5px monospace';
    ctx.fillText('G1.2050.A07 • Max 60 bar', x + w / 2, y + 32);

    // Valve No.1 & Valve No.2 blocks
    this.roundRect(x + 14, y + 44, 46, 30, 5);
    ctx.fillStyle = '#1e293b';
    ctx.fill();
    ctx.strokeStyle = '#2dd4bf';
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 10px monospace';
    ctx.fillText(`V1:${s.homogV1Bar}b`, x + 37, y + 63);

    this.roundRect(x + 70, y + 44, 46, 30, 5);
    ctx.fillStyle = '#1e293b';
    ctx.fill();
    ctx.strokeStyle = '#2dd4bf';
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(`V2:${s.homogV2Bar}b`, x + 93, y + 63);

    // Manometer readout
    this.drawBadge(
      x + w / 2,
      y + 92,
      `PI 400: ${p.homogPressure.toFixed(1)} bar`,
      '#0f172a',
      p.homogPressure >= 12 ? '#2dd4bf' : '#64748b',
      '#ccfbf1'
    );

    if (s.n2On && s.n2Percent > 0 && !s.cipMode) {
      ctx.fillStyle = p.streakiness > 20 ? '#fbbf24' : '#ffffff';
      ctx.font = 'bold 9.5px "Segoe UI", sans-serif';
      ctx.fillText(
        p.streakiness > 20 ? `Độ trắng ${p.whitenessIndex}% (Còn vệt)` : `Trắng tuyết ${p.whitenessIndex}% ✓`,
        x + w / 2,
        y + 114
      );
    }

    this.drawHitboxOutline('homog', x, y, w, h);
    ctx.restore();
  }

  _drawOutletSection(x, y, w, h, flowVel) {
    const ctx = this.ctx;
    const s = this.engine.state;
    const p = this.engine.pv;
    const useResting = s.outletRoute === 'resting';

    ctx.save();
    // Change-over valve V001 (Kieselmann DN25 L-port) at (150, 385)
    const vx = 152;
    const vy = 385;

    // Upper branch: V001 -> Resting Tube 8.5L
    this.drawPipe(
      [
        [vx, vy],
        [vx, 200],
        [295, 200],
      ],
      useResting ? this.productColor('final') : '#334155',
      9,
      useResting ? flowVel : 0
    );

    // Lower branch: V001 -> White Flexible Hose ("Ống màu trắng") -> White Bucket
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(vx, vy);
    ctx.bezierCurveTo(100, 395, 72, 430, 82, 515);
    ctx.strokeStyle = '#f1f5f9'; // White insulation outer sleeve!
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.strokeStyle = !useResting && flowVel > 0 ? this.productColor('final') : '#94a3b8';
    ctx.lineWidth = 8;
    ctx.stroke();
    if (!useResting && flowVel > 0) {
      ctx.setLineDash([6, 12]);
      ctx.lineDashOffset = -this.animPhase * flowVel * 40;
      ctx.strokeStyle = 'rgba(15,23,42,0.45)';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.restore();

    // Label for White Hose
    this.drawBadge(126, 466, 'Ống màu trắng (Bypass)', '#f8fafc', '#94a3b8', '#0f172a');

    // Draw Kieselmann V001 Valve Hub
    ctx.beginPath();
    ctx.arc(vx, vy, 18, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // L-port indicator inside valve
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(vx + 12, vy);
    ctx.lineTo(vx, vy);
    if (useResting) ctx.lineTo(vx, vy - 12);
    else ctx.lineTo(vx - 12, vy);
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 9.5px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('V001', vx, vy + 29);

    // ===============================================================
    // RESTING TUBE 8.5L (G1.2050.A08) at top-left (x=30..310, y=72..270)
    // ===============================================================
    this.roundRect(24, 68, 315, 224, 12);
    ctx.fillStyle = '#131d31';
    ctx.fill();
    ctx.strokeStyle = useResting ? '#facc15' : '#334155';
    ctx.lineWidth = useResting ? 2 : 1.4;
    ctx.stroke();

    ctx.fillStyle = useResting ? '#fde047' : '#94a3b8';
    ctx.font = 'bold 12px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ỐNG NGHỈ RESTING TUBE 8.5 L', 182, 88);
    ctx.fillStyle = '#64748b';
    ctx.font = '10px monospace';
    ctx.fillText('G1.2050.A08 • Ø100×1290mm • Áo nước 3 kW', 182, 102);

    // Resting Tube Horizontal Jacketed Body (Product enters right at x=295, extrudes left at x=62!)
    const rtx = 85;
    const rty = 132;
    const rtw = 215;
    const rth = 58;

    // Warm jacket G1.2090.A03
    this.roundRect(rtx - 4, rty - 5, rtw + 8, rth + 10, 10);
    ctx.fillStyle = s.waterHeaterOn && useResting ? 'rgba(249, 115, 22, 0.28)' : 'rgba(51,65,85,0.3)';
    ctx.fill();
    ctx.strokeStyle = s.waterHeaterOn && useResting ? '#fb923c' : '#475569';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Tube interior
    this.roundRect(rtx, rty, rtw, rth, 6);
    ctx.fillStyle = useResting ? this.productColor('final') : '#1e293b';
    ctx.globalAlpha = useResting ? 0.9 : 0.7;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Internal Coarse & Fine Strainer Screens + Resistance Cone
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(rtx + 150, rty + 2);
    ctx.lineTo(rtx + 150, rty + rth - 2);
    ctx.moveTo(rtx + 75, rty + 2);
    ctx.lineTo(rtx + 75, rty + rth - 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Resistance cone trapezoid near outlet
    ctx.fillStyle = 'rgba(15,23,42,0.35)';
    ctx.beginPath();
    ctx.moveTo(rtx + 75, rty + 4);
    ctx.lineTo(rtx + 24, rty + 18);
    ctx.lineTo(rtx + 24, rty + rth - 18);
    ctx.lineTo(rtx + 75, rty + rth - 4);
    ctx.closePath();
    ctx.fill();

    // Extrusion Head 55x55 mm + animated margarine block being wire-cut!
    ctx.fillStyle = '#64748b';
    ctx.fillRect(rtx - 16, rty + 14, 16, 30);
    if (useResting && flowVel > 0 && !s.cipMode) {
      const barLen = 14 + p.extrusionProgress * 34;
      ctx.fillStyle = p.productColorHex;
      ctx.fillRect(rtx - 16 - barLen, rty + 17, barLen, 24);
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 1;
      ctx.strokeRect(rtx - 16 - barLen, rty + 17, barLen, 24);

      // Manual wire cutter flash when slicing
      const wireY = p.extrusionProgress > 0.88 ? rty + 46 : rty + 8;
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(rtx - 19, wireY);
      ctx.lineTo(rtx - 19, wireY + 14);
      ctx.stroke();
    }

    // Resting Tube Telemetry
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    if (useResting) {
      const minStr = p.rtResidenceSec > 0 ? `${(p.rtResidenceSec / 60).toFixed(1)} phút lưu` : '0 phút';
      this.drawBadge(118, 222, `Áp RT: ${p.rtPressure.toFixed(1)} bar`, '#0f172a', p.rtPressure > 15 ? '#ef4444' : '#facc15', '#fef08a');
      this.drawBadge(248, 222, `Áo nước: ${s.rtWaterTemp}°C`, '#0f172a', '#fb923c', '#fed7aa');
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText(`Đầu đùn 55×55 mm • ${minStr} • Đã cắt: ${p.blocksCutCount} khối`, 182, 250);
      ctx.fillStyle = '#fde047';
      ctx.fillText(`Thành phẩm: ${p.tFinalOut.toFixed(1)}°C | SFC ${p.sfcFinal.toFixed(1)}%`, 182, 272);
    } else {
      ctx.fillStyle = '#64748b';
      ctx.fillText('ĐANG BYPASS — Van V001 hướng sang Ống màu trắng', 182, 232);
      ctx.fillText('(Dùng cho Bơ hộp mềm, Shortening N₂, Bơ lỏng, CIP)', 182, 252);
    }

    // ===============================================================
    // WHITE COLLECTION BUCKET (Xô lấy thành phẩm — giống ảnh thực tế!)
    // ===============================================================
    const bkx = 42;
    const bky = 515;
    // Product stream pouring from white hose into bucket
    if (!useResting && flowVel > 0) {
      ctx.save();
      ctx.strokeStyle = p.productColorHex;
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(82, 515);
      ctx.lineTo(82, 560);
      ctx.stroke();
      ctx.restore();
    }

    // White bucket body
    ctx.beginPath();
    ctx.moveTo(bkx, bky + 20);
    ctx.lineTo(bkx + 82, bky + 20);
    ctx.lineTo(bkx + 74, bky + 110);
    ctx.lineTo(bkx + 8, bky + 110);
    ctx.closePath();
    ctx.fillStyle = '#f8fafc';
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Product fill inside bucket
    const fillFrac = !useResting ? 0.35 + ((p.totalProducedKg * 3) % 0.55) : 0.15;
    ctx.fillStyle = p.productColorHex;
    ctx.fillRect(bkx + 11, bky + 105 - fillFrac * 70, 60, fillFrac * 70);

    // Output Summary Card next to bucket
    this.roundRect(142, 502, 198, 132, 10);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 11px "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('THÀNH PHẨM ĐẦU RA', 154, 522);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 15px monospace';
    ctx.fillText(`${p.tFinalOut.toFixed(1)} °C  |  SFC ${p.sfcFinal.toFixed(1)}%`, 154, 545);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '10.5px "Segoe UI", sans-serif';
    ctx.fillText(`Đường ra: ${useResting ? 'Resting Tube 8.5L' : 'Ống màu trắng'}`, 154, 567);
    ctx.fillText(`Trạng thái:`, 154, 586);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 10.5px "Segoe UI", sans-serif';
    // Wrap texture text neatly
    const tex = p.textureLabel;
    if (tex.length > 28) {
      ctx.fillText(tex.slice(0, 28), 154, 603);
      ctx.fillText(tex.slice(28).trim(), 154, 618);
    } else {
      ctx.fillText(tex, 154, 605);
    }

    this.drawHitboxOutline('resting', 24, 68, 315, 224);
    ctx.restore();
  }

  _drawLegend(x, y) {
    const ctx = this.ctx;
    const items = [
      { c: '#f59e0b', t: 'Nhũ tương / Dầu ấm' },
      { c: '#f5d76e', t: 'Margarine kết tinh (β\')' },
      { c: '#ffffff', t: 'Shortening đánh bông N₂' },
      { c: '#0ea5e9', t: 'Môi chất lạnh CO₂ (R744)' },
      { c: '#f97316', t: 'Nước thu hồi nhiệt / Hot Gas' },
      { c: '#e879f9', t: 'Dung dịch CIP (≤90°C)' },
    ];
    ctx.save();
    let cx = x;
    ctx.font = '11px "Segoe UI", sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    for (const it of items) {
      ctx.fillStyle = it.c;
      ctx.fillRect(cx, y - 5, 14, 10);
      ctx.strokeStyle = '#475569';
      ctx.strokeRect(cx, y - 5, 14, 10);
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(it.t, cx + 20, y);
      cx += ctx.measureText(it.t).width + 44;
    }
    ctx.fillStyle = '#64748b';
    ctx.textAlign = 'right';
    ctx.fillText('Click vào bất kỳ cụm máy nào để xem thông số kỹ thuật thực tế', this.W - 20, y);
    ctx.restore();
  }
}
