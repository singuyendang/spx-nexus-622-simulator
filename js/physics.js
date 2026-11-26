// Real-time thermo-mechanical-crystallization & SCADA interlock physics engine
// Based on SPX FLOW Nexus Pilot Plant 622 (Project 5853-DK) specs & SCADA manual

import { RECIPES } from './recipes.js';

export class PilotPlantEngine {
  constructor() {
    this.time = 0; // simulated seconds
    this.running = true;
    this.simSpeed = 1.0;

    // Master equipment states
    this.state = {
      eStop: false,
      recipeId: 'tub_margarine',
      feedSource: 'emulsion', // 'oil' (warm startup oil) | 'emulsion' | 'cip'
      outletRoute: 'bypass',  // 'bypass' (ống màu trắng) | 'resting' (Resting Tube 8.5L)

      // Subsystems ON/OFF
      prepHeaterOn: true,
      prepAgitator1On: true,
      prepAgitator2On: true,
      feedPumpOn: true,       // G1.2020.A03 TopLobe
      hppOn: true,            // G1.2050.A01 HPP P-3-10/35
      co2CompOn: true,        // G1.2070.A01 Bitzer 4MTC-7K
      waterHeaterOn: true,    // G1.2090 A01/A02/A03
      sshe1MotorOn: true,
      sshe1CoolOn: true,
      sshe1HotGas: false,
      prm1MotorOn: true,
      sshe2MotorOn: true,
      sshe2CoolOn: true,
      sshe2HotGas: false,
      prm2MotorOn: true,
      n2On: false,
      cipJogActive: true,     // true during CIP jog window

      // Tank levels (%)
      tank1Level: 76,
      tank2Level: 84,
      activeTank: 2,          // 1 or 2

      // Setpoints
      emulsionTemp: 43,
      meltingPoint: 38,
      hppFlow: 110,           // 25 - 260 L/h
      n2Percent: 0,           // 0 - 20 % v/v
      co2SuctionTemp: -18,    // -20 to 0 °C
      sshe1TempSP: -14,       // °C
      sshe1Rpm: 720,          // 150 - 1200 rpm
      prm1Rpm: 620,           // 150 - 1150 rpm
      sshe2TempSP: -16,
      sshe2Rpm: 720,
      prm2Rpm: 780,
      rotorWaterTemp: 44,     // max 70°C
      prmWaterTemp: 30,       // max 60°C
      rtWaterTemp: 25,        // max 40°C
      homogV1Bar: 4,          // 0 - 18 bar
      homogV2Bar: 4,          // 0 - 25 bar
      cipMode: false,
      cipContinuousRotorTest: false, // to demonstrate CIP interlock warning
    };

    // Live telemetry (Process Variables - PV)
    this.pv = {
      tank1Temp: 43.0,
      tank2Temp: 43.0,
      feedPressure: 2.5,      // bar (2-3 bar required by HPP)
      hppFlowActual: 110.0,   // L/h
      hppFreqHz: 42.3,        // 10-100 Hz
      hppPressure: 24.0,      // PI 400 (0-150 bar)
      n2FlowLnh: 0.0,         // 4.2 - 41.4 ln/h
      safetyValveOpen: false,

      // Temperatures along Right -> Left path
      tInlet: 43.0,           // G1.2050.A03 TI 501
      tSshe1Out: 16.5,        // G1.2050.A03 TIC 500
      tPrm1Out: 18.8,         // G1.2050.A04 TI 500 (latent heat rebound!)
      tSshe2Out: 9.2,         // G1.2050.A05 TIC 500
      tPrm2Out: 10.6,         // G1.2050.A06 TI 500
      tHomogOut: 10.9,        // Slight shear heating across homogenizer
      tFinalOut: 10.9,        // After Resting Tube or White Hose

      // CO2 & Cooling PVs
      co2SuctionBar: 20.8,
      co2DischargeBar: 68.5,
      co2CompHz: 48.0,
      co2Sshe1EvapTemp: -14.0,
      co2Sshe1Bar: 23.6,
      co2Sshe1ValvePct: 58,   // Danfoss CCM10 %
      co2Sshe2EvapTemp: -16.0,
      co2Sshe2Bar: 22.2,
      co2Sshe2ValvePct: 64,
      heatRecoveryKw: 3.4,    // Alfa Laval AXP27 (max 4.6 kW)
      heatRecoveryWaterTemp: 66.5,

      // Motor Loads (Amps) - Max: SSHE=8.5A (4kW), PRM=5.0A (2.2kW), HPP=3.6A (1.5kW)
      sshe1Amps: 4.8,
      prm1Amps: 2.6,
      sshe2Amps: 5.7,
      prm2Amps: 3.1,
      hppAmps: 1.9,

      // Crystallization & Product Quality Metrics
      sfcSshe1: 14.0,         // Solid Fat Content %
      sfcPrm1: 16.5,
      sfcSshe2: 24.0,
      sfcFinal: 24.5,
      betaPrimeRatio: 92,     // % desired β' fine crystals
      homogPressure: 8.0,     // PI 400 at A07 (bar)
      rtPressure: 0.0,        // bar inside Resting Tube (max 15 bar)
      rtResidenceSec: 0,      // seconds in 8.5L resting tube
      whitenessIndex: 35,     // 0-100 (for aerated shortening: >85 = snow-white)
      streakiness: 0,         // 0-100 (0 = smooth/no streaks)
      viscosityPas: 12.0,     // Pa·s apparent viscosity
      textureLabel: 'Mịn mượt, dễ phết (Spreadable)',
      productColorHex: '#f5d76e',

      // Extrusion / Output counter
      totalProducedKg: 0.0,
      blocksCutCount: 0,
      extrusionProgress: 0.0, // 0..1 for 55x55 mm block cutting animation
      cipCycleSec: 0,
    };

    // Active SCADA alarms & event log
    this.alarms = [];
    this.history = []; // last 120 samples for live trend chart
    this.sampleAccum = 0;

    this.applyRecipe('tub_margarine');
  }

  applyRecipe(recipeId) {
    const r = RECIPES[recipeId];
    if (!r) return;
    this.state.recipeId = recipeId;
    this.state.outletRoute = r.outletRoute;
    Object.assign(this.state, r.params);

    if (r.params.cipMode) {
      this.state.feedSource = 'cip';
      this.state.co2CompOn = false;
      this.state.sshe1CoolOn = false;
      this.state.sshe2CoolOn = false;
      this.state.sshe1HotGas = false;
      this.state.sshe2HotGas = false;
      this.state.n2On = false;
      this.state.hppOn = true;
      this.state.feedPumpOn = true;
      this.state.sshe1MotorOn = true;
      this.state.sshe2MotorOn = true;
      this.state.prm1MotorOn = true;
      this.state.prm2MotorOn = true;
      this.state.cipContinuousRotorTest = false;
    } else {
      this.state.feedSource = 'emulsion';
      this.state.co2CompOn = true;
      this.state.sshe1CoolOn = true;
      this.state.sshe2CoolOn = true;
      this.state.sshe1HotGas = false;
      this.state.sshe2HotGas = false;
      this.state.hppOn = true;
      this.state.feedPumpOn = true;
      this.state.sshe1MotorOn = true;
      this.state.sshe2MotorOn = true;
      this.state.prm1MotorOn = true;
      this.state.prm2MotorOn = true;
      this.state.n2On = r.params.n2Percent > 0;
    }
    this.state.eStop = false;
    // Reset transient interlock-sensitive PVs before settling into the new recipe
    this.pv.hppPressure = r.params.cipMode ? 5 : 22;
    this.pv.sshe1Amps = 4.2;
    this.pv.sshe2Amps = 4.8;
    this.pv.tInlet = r.params.emulsionTemp;
    this.pv.tank1Temp = r.params.emulsionTemp;
    this.pv.tank2Temp = r.params.emulsionTemp;
    this.pv.tSshe1Out = r.params.cipMode ? r.params.emulsionTemp - 0.6 : r.params.emulsionTemp - 20;
    this.pv.tPrm1Out = this.pv.tSshe1Out + (r.params.cipMode ? -0.3 : 2.2);
    this.pv.tSshe2Out = r.params.cipMode ? this.pv.tPrm1Out - 0.5 : Math.max(8, this.pv.tPrm1Out - 12);
    this.pv.tPrm2Out = this.pv.tSshe2Out + (r.params.cipMode ? -0.3 : 1.6);
    this.pv.tHomogOut = this.pv.tPrm2Out + 0.3;
    this.pv.tFinalOut = this.pv.tHomogOut + 0.3;
    this.pv.co2Sshe1EvapTemp = r.params.sshe1TempSP;
    this.pv.co2Sshe2EvapTemp = r.params.sshe2TempSP;
    this.pv.hppFlowActual = r.params.hppFlow;
    // Fast settle so displays & steady-state trend reflect recipe immediately
    for (let i = 0; i < 24; i++) this.step(0.4);
  }

  triggerEmergencyStop() {
    this.state.eStop = !this.state.eStop;
    if (this.state.eStop) {
      this.state.hppOn = false;
      this.state.feedPumpOn = false;
      this.state.sshe1MotorOn = false;
      this.state.sshe2MotorOn = false;
      this.state.prm1MotorOn = false;
      this.state.prm2MotorOn = false;
      this.state.sshe1CoolOn = false;
      this.state.sshe2CoolOn = false;
      this.state.co2CompOn = false;
      this.state.n2On = false;
    }
  }

  toggleHotGas(stage) {
    if (stage === 1) {
      this.state.sshe1HotGas = !this.state.sshe1HotGas;
      if (this.state.sshe1HotGas) this.state.sshe1CoolOn = false;
    } else {
      this.state.sshe2HotGas = !this.state.sshe2HotGas;
      if (this.state.sshe2HotGas) this.state.sshe2CoolOn = false;
    }
  }

  // Approximate CO2 saturation pressure (bar abs) for T in [-30, +30]°C
  co2SatPressure(tempC) {
    const t = Math.max(-30, Math.min(30, tempC));
    // Accurate empirical fit for R744 saturation curve
    return 34.85 * Math.exp(0.0292 * t);
  }

  lerp(curr, target, rate) {
    return curr + (target - curr) * Math.min(1, rate);
  }

  step(dt) {
    if (!this.running) return;
    const h = dt * this.simSpeed;
    this.time += h;

    const s = this.state;
    const p = this.pv;
    const alarms = [];

    // 1. E-Stop check
    if (s.eStop) {
      alarms.push({
        group: 'A',
        code: 'E-STOP',
        text: 'EMERGENCY STOP ĐANG KÍCH HOẠT — Toàn bộ động cơ & van lạnh đã ngắt!',
      });
    }

    // 2. CIP Jog Cycle (TI-1056-02: 10s ON every 180s -> scaled 4s ON / 12s OFF in sim so user sees it clearly)
    if (s.cipMode) {
      p.cipCycleSec = (p.cipCycleSec + h) % 16;
      s.cipJogActive = s.cipContinuousRotorTest ? true : p.cipCycleSec < 4.5;
      if (s.emulsionTemp > 90) {
        alarms.push({
          group: 'A',
          code: 'CIP-TEMP',
          text: `QUÁ NHIỆT CIP (${s.emulsionTemp.toFixed(1)}°C > 90°C) — Nguy cơ hỏng O-ring làm kín môi chất CO₂!`,
        });
      }
      if (s.cipContinuousRotorTest) {
        alarms.push({
          group: 'B',
          code: 'CIP-JOG',
          text: 'CẢNH BÁO CIP: Không chạy rotor liên tục khi CIP — Phải dùng chế độ Jog (10s mỗi 3 phút) tránh mòn mạ crôm!',
        });
      }
    } else {
      s.cipJogActive = true;
    }

    // 3. Preparation Tanks & Feed Pump (G1.2020)
    const targetTankTemp = s.prepHeaterOn ? s.emulsionTemp : 26;
    p.tank1Temp = this.lerp(p.tank1Temp, targetTankTemp, h * 0.4);
    p.tank2Temp = this.lerp(p.tank2Temp, targetTankTemp, h * 0.4);

    // Feed pressure (TopLobe G1.2020.A03)
    const targetFeedP = s.feedPumpOn && !s.eStop ? 2.5 + (s.hppFlow / 260) * 0.4 : 0.0;
    p.feedPressure = this.lerp(p.feedPressure, targetFeedP, h * 1.2);

    // Tank level slowly drains & auto-refills in pilot loop
    if (s.hppOn && !s.eStop) {
      const drainRate = (s.hppFlow / 3600) * 2.0 * h; // % per sec visual
      if (s.activeTank === 2) {
        s.tank2Level -= drainRate;
        if (s.tank2Level < 18) {
          s.activeTank = 1;
          s.tank2Level = 88;
        }
      } else {
        s.tank1Level -= drainRate;
        if (s.tank1Level < 18) {
          s.activeTank = 2;
          s.tank1Level = 88;
        }
      }
    }

    // 4. HPP P-3-10/35 (G1.2050.A01) + Operational Interlocks
    const flowActive = s.hppOn && !s.eStop && s.feedPumpOn;
    if (s.hppOn && !s.feedPumpOn && !s.eStop) {
      alarms.push({
        group: 'B',
        code: 'HPP-FEED',
        text: 'Áp suất đầu hút HPP thấp (< 2 bar) — Cần bật bơm cấp TopLobe G1.2020.A03 chống xâm thực!',
      });
    }
    const targetFlow = flowActive ? s.hppFlow : 0;
    p.hppFlowActual = this.lerp(p.hppFlowActual, targetFlow, h * 1.5);
    p.hppFreqHz = (p.hppFlowActual / 260) * 100;

    // N2 Mass Flow Controller (Bronkhorst 4.2 - 41.4 ln/h)
    const n2Active = s.n2On && flowActive && !s.cipMode && s.n2Percent > 0;
    const targetN2Flow = n2Active ? Math.min(41.4, (p.hppFlowActual * s.n2Percent) / 100) : 0;
    p.n2FlowLnh = this.lerp(p.n2FlowLnh, targetN2Flow, h * 1.4);

    // 5. CO2 Refrigeration Plant (G1.2070.A01 Bitzer 4MTC-7K)
    const compActive = s.co2CompOn && !s.eStop && !s.cipMode;
    const targetSuctionBar = compActive ? this.co2SatPressure(s.co2SuctionTemp) : 45.0;
    p.co2SuctionBar = this.lerp(p.co2SuctionBar, targetSuctionBar, h * 0.8);

    // Check SSHE cooling setpoint vs suction rule (2-10°C above suction)
    if (compActive && (s.sshe1CoolOn || s.sshe2CoolOn)) {
      if (s.sshe1CoolOn && s.sshe1TempSP < s.co2SuctionTemp + 1.5) {
        alarms.push({
          group: 'B',
          code: 'CO2-DT1',
          text: `SSHE 1 Evap (${s.sshe1TempSP}°C) quá sát nhiệt hút máy nén (${s.co2SuctionTemp}°C) — Nên cao hơn 2–10°C.`,
        });
      }
      if (s.sshe2CoolOn && s.sshe2TempSP < s.co2SuctionTemp + 1.5) {
        alarms.push({
          group: 'B',
          code: 'CO2-DT2',
          text: `SSHE 2 Evap (${s.sshe2TempSP}°C) quá sát nhiệt hút máy nén (${s.co2SuctionTemp}°C) — Nên cao hơn 2–10°C.`,
        });
      }
    }

    // 6. Thermal & Crystallization Profile along Right -> Left
    const tInTarget = s.activeTank === 2 ? p.tank2Temp : p.tank1Temp;
    p.tInlet = this.lerp(p.tInlet, tInTarget, h * 0.8);

    // Cooling effective flags (require HPP ON + Motor ON + Comp ON)
    const sshe1CoolingActive =
      compActive && s.sshe1CoolOn && !s.sshe1HotGas && flowActive && s.sshe1MotorOn && !s.cipMode;
    const sshe2CoolingActive =
      compActive && s.sshe2CoolOn && !s.sshe2HotGas && flowActive && s.sshe2MotorOn && !s.cipMode;

    // Dry-run warning if SSHE motor on without HPP
    if ((s.sshe1MotorOn || s.sshe2MotorOn) && !flowActive && !s.eStop && !s.cipMode) {
      alarms.push({
        group: 'B',
        code: 'DRY-RUN',
        text: 'CẢNH BÁO CHẠY KHÔ: Không chạy rotor SSHE khi chưa có dầu/nhũ tương (bảo vệ phớt Tungsten Carbide)!',
      });
    }

    // Effective evaporation temps in jackets
    const evap1Target = sshe1CoolingActive
      ? Math.max(s.co2SuctionTemp, s.sshe1TempSP)
      : s.sshe1HotGas
      ? 35.0
      : 18.0;
    const evap2Target = sshe2CoolingActive
      ? Math.max(s.co2SuctionTemp, s.sshe2TempSP)
      : s.sshe2HotGas
      ? 35.0
      : 18.0;

    p.co2Sshe1EvapTemp = this.lerp(p.co2Sshe1EvapTemp, evap1Target, h * 0.7);
    p.co2Sshe2EvapTemp = this.lerp(p.co2Sshe2EvapTemp, evap2Target, h * 0.7);
    p.co2Sshe1Bar = this.co2SatPressure(Math.min(28, p.co2Sshe1EvapTemp));
    p.co2Sshe2Bar = this.co2SatPressure(Math.min(28, p.co2Sshe2EvapTemp));

    // Heat transfer model in SSHE 1 & SSHE 2 (NTU-effectiveness method on 0.034 m² SAF 2205 barrels)
    const density = s.cipMode ? 1.0 : 0.92; // kg/L
    const massFlowKgS = Math.max(0.005, (p.hppFlowActual * density) / 3600); // kg/s
    // Effective specific heat includes latent heat of crystallization for higher hard-stock (Tm)
    const hardStockBias = s.cipMode ? 0 : Math.max(0, (s.meltingPoint - 34) / 11); // 0 (liquid) .. 1 (puff pastry)
    const cpEff = s.cipMode ? 4.18 : 2.65 + hardStockBias * 0.95; // kJ/(kg·K)
    const capRate = massFlowKgS * cpEff; // kW/K

    // Scrape efficiency rises with RPM^0.38; wall film U scales gently with flow^0.35 and inversely with hard-stock viscosity
    const scrapeEff1 = s.sshe1MotorOn ? 0.55 + 0.45 * Math.pow(s.sshe1Rpm / 700, 0.38) : 0.15;
    const scrapeEff2 = s.sshe2MotorOn ? 0.55 + 0.45 * Math.pow(s.sshe2Rpm / 700, 0.38) : 0.15;
    const flowFilmFactor = Math.pow(Math.max(25, p.hppFlowActual) / 110, 0.50);
    const hardFilm1 = 1.0 - hardStockBias * 0.28; // higher viscosity boundary layer for hard-stock fats
    const hardFilm2 = 1.0 - hardStockBias * 0.32;

    let t1Target, tPrm1Target, t2Target, tPrm2Target, tHomogTarget, tFinalTarget;
    let sfc1 = 0, sfcPrm1 = 0, sfc2 = 0, sfcFinal = 0;

    if (s.cipMode) {
      // CIP thermal loss is minor
      t1Target = p.tInlet - 0.6;
      tPrm1Target = t1Target - 0.3;
      t2Target = tPrm1Target - 0.5;
      tPrm2Target = t2Target - 0.3;
      tHomogTarget = tPrm2Target;
      tFinalTarget = tHomogTarget - 0.4;
      p.co2Sshe1ValvePct = 0;
      p.co2Sshe2ValvePct = 0;
      p.co2CompHz = 0;
      p.heatRecoveryKw = 0;
    } else {
      // SSHE 1 (A03): NTU effectiveness model capped at 5.5 kW/tube CO2 evaporator rating
      let q1 = 0;
      if (sshe1CoolingActive) {
        const ua1 = 0.058 * scrapeEff1 * flowFilmFactor * hardFilm1;
        const eff1 = 1 - Math.exp(-ua1 / capRate);
        const dT1 = Math.max(0, p.tInlet - p.co2Sshe1EvapTemp);
        q1 = Math.min(5.5, eff1 * capRate * dT1);
        const rotorHeat1 = s.waterHeaterOn ? Math.max(0, (s.rotorWaterTemp - 35) * 0.008) : 0;
        const drop1 = Math.max(0, (q1 - rotorHeat1) / capRate);
        t1Target = Math.max(p.co2Sshe1EvapTemp + 6, p.tInlet - drop1);
      } else if (s.sshe1HotGas) {
        // Hot gas defrost warms tube gently toward 35°C
        const effHg = 1 - Math.exp(-0.018 / capRate);
        t1Target = p.tInlet + effHg * (35.0 - p.tInlet);
      } else {
        t1Target = p.tInlet - 0.5;
      }

      // Solid Fat Content after SSHE 1 (nucleation)
      const supercool1 = Math.max(0, s.meltingPoint - t1Target);
      sfc1 = Math.min(32, supercool1 * (0.55 + hardStockBias * 0.22));

      // PRM 1 (A04): Latent heat of crystallization release + mechanical shear work
      const prm1Work = s.prm1MotorOn ? (s.prm1Rpm / 1000) * 1.15 : 0;
      const latent1 = sfc1 > 2 ? Math.min(2.6, sfc1 * 0.11) : 0;
      const jacketBias1 = s.waterHeaterOn ? (s.prmWaterTemp - t1Target) * 0.025 : 0;
      tPrm1Target = t1Target + latent1 + prm1Work + jacketBias1;
      sfcPrm1 = Math.min(36, sfc1 + (s.prm1MotorOn ? 2.0 : 1.0));

      // SSHE 2 (A05): Second chilling stage
      let q2 = 0;
      if (sshe2CoolingActive) {
        const ua2 = 0.052 * scrapeEff2 * flowFilmFactor * hardFilm2;
        const eff2 = 1 - Math.exp(-ua2 / capRate);
        const dT2 = Math.max(0, tPrm1Target - p.co2Sshe2EvapTemp);
        q2 = Math.min(5.5, eff2 * capRate * dT2);
        const rotorHeat2 = s.waterHeaterOn ? Math.max(0, (s.rotorWaterTemp - 35) * 0.007) : 0;
        const drop2 = Math.max(0, (q2 - rotorHeat2) / capRate);
        t2Target = Math.max(Math.max(3, p.co2Sshe2EvapTemp + 7), tPrm1Target - drop2);
      } else if (s.sshe2HotGas) {
        const effHg = 1 - Math.exp(-0.018 / capRate);
        t2Target = tPrm1Target + effHg * (35.0 - tPrm1Target);
      } else {
        t2Target = tPrm1Target - 0.4;
      }

      const supercool2 = Math.max(0, s.meltingPoint - t2Target);
      sfc2 = Math.min(46, Math.max(sfcPrm1, supercool2 * (0.68 + hardStockBias * 0.46)));

      // PRM 2 (A06): Final texturizing & temperature stabilization
      const prm2Work = s.prm2MotorOn ? (s.prm2Rpm / 1000) * 1.25 : 0;
      const latent2 = Math.max(0, sfc2 - sfcPrm1) * 0.14;
      const jacketBias2 = s.waterHeaterOn ? (s.prmWaterTemp - t2Target) * 0.03 : 0;
      tPrm2Target = t2Target + latent2 + prm2Work + jacketBias2;

      // Homogenizing Valve 2-stage (A07): Slight Joule-Thomson / shear temp rise (~0.035°C/bar)
      const totalHomogBar = s.homogV1Bar + s.homogV2Bar;
      tHomogTarget = tPrm2Target + totalHomogBar * 0.035;

      // Resting Tube 8.5L (A08) vs White Hose Bypass
      if (s.outletRoute === 'resting') {
        const resSec = p.hppFlowActual > 1 ? (8.5 / p.hppFlowActual) * 3600 : 0;
        p.rtResidenceSec = resSec;
        // Post-crystallization releases small latent heat (+0.8 to +1.8°C) + warm jacket equilibrium
        const postCryst = Math.min(6.0, (resSec / 300) * 3.5);
        sfcFinal = Math.min(50, sfc2 + postCryst);
        tFinalTarget = tHomogTarget + postCryst * 0.24 + (s.rtWaterTemp - tHomogTarget) * 0.045;
      } else {
        p.rtResidenceSec = 0;
        // High PRM speed softens/breaks rigid network slightly
        sfcFinal = Math.max(0, sfc2 - (s.prm2Rpm > 850 ? 4.5 : 0));
        tFinalTarget = tHomogTarget + 0.15;
      }

      // CO2 Compressor Load & Heat Recovery W2 (Alfa Laval AXP27, max 4.6 kW)
      const totalCoolKw = (sshe1CoolingActive ? q1 : 0) + (sshe2CoolingActive ? q2 : 0);
      p.co2Sshe1ValvePct = sshe1CoolingActive ? Math.min(100, Math.round((q1 / 5.5) * 95)) : 0;
      p.co2Sshe2ValvePct = sshe2CoolingActive ? Math.min(100, Math.round((q2 / 5.5) * 95)) : 0;
      p.co2CompHz = compActive ? Math.min(60, Math.max(30, 30 + (totalCoolKw / 11.3) * 30)) : 0;
      p.co2DischargeBar = compActive ? this.lerp(p.co2DischargeBar, 64 + (totalCoolKw / 11.3) * 14, h * 0.7) : 45;
      p.heatRecoveryKw = compActive ? Math.min(4.6, totalCoolKw * 0.42) : 0;
      p.heatRecoveryWaterTemp = compActive
        ? this.lerp(p.heatRecoveryWaterTemp, 58 + p.heatRecoveryKw * 2.5, h * 0.5)
        : this.lerp(p.heatRecoveryWaterTemp, 35, h * 0.3);
    }

    p.tSshe1Out = this.lerp(p.tSshe1Out, t1Target, h * 0.8);
    p.tPrm1Out = this.lerp(p.tPrm1Out, tPrm1Target, h * 0.8);
    p.tSshe2Out = this.lerp(p.tSshe2Out, t2Target, h * 0.8);
    p.tPrm2Out = this.lerp(p.tPrm2Out, tPrm2Target, h * 0.8);
    p.tHomogOut = this.lerp(p.tHomogOut, tHomogTarget, h * 0.8);
    p.tFinalOut = this.lerp(p.tFinalOut, tFinalTarget, h * 0.8);

    p.sfcSshe1 = this.lerp(p.sfcSshe1, sfc1, h * 0.8);
    p.sfcPrm1 = this.lerp(p.sfcPrm1, sfcPrm1, h * 0.8);
    p.sfcSshe2 = this.lerp(p.sfcSshe2, sfc2, h * 0.8);
    p.sfcFinal = this.lerp(p.sfcFinal, sfcFinal, h * 0.8);

    // 7. Pressure, Viscosity & Motor Loads (Amps) + Authentic SCADA Interlocks!
    const totalHomogBar = s.cipMode ? 0 : s.homogV1Bar + s.homogV2Bar;
    p.homogPressure = flowActive ? this.lerp(p.homogPressure, totalHomogBar, h * 1.4) : 0;

    // Apparent viscosity rises strongly with SFC and low temp, drops with PRM working
    const coldPenalty = !s.cipMode && s.rotorWaterTemp < s.meltingPoint + 1 ? 1.65 : 1.0;
    const freezePenalty = !s.cipMode && p.tSshe2Out < 6.0 ? 1.0 + (6.0 - p.tSshe2Out) * 0.18 : 1.0;
    const visc = s.cipMode
      ? 0.8
      : Math.max(1.5, (2.0 + Math.pow(p.sfcFinal / 10, 1.95) * 2.8) * coldPenalty * (1 - Math.min(0.35, s.prm2Rpm / 2800)));
    p.viscosityPas = this.lerp(p.viscosityPas, visc, h * 0.8);

    // Resting Tube pressure drop (max 15 bar!)
    const rtFrictionFactor = Math.max(0.45, 1.4 - (s.rtWaterTemp - 18) * 0.04);
    const rtDrop =
      flowActive && s.outletRoute === 'resting' && !s.cipMode
        ? Math.min(20, (p.sfcFinal * 0.24 + (p.hppFlowActual / 100) * 2.2) * rtFrictionFactor)
        : 0;
    p.rtPressure = this.lerp(p.rtPressure, rtDrop, h * 1.0);

    if (p.rtPressure > 15.0) {
      alarms.push({
        group: 'A',
        code: 'RT-OVERP',
        text: `Áp suất Resting Tube cao (${p.rtPressure.toFixed(1)} bar > 15 bar) — Hãy tăng nhiệt áo nước Resting Tube (G1.2090.A03) hoặc giảm lưu lượng!`,
      });
    }

    // Total HPP Discharge Pressure (PI 400)
    const pipeAndSsheDrop = flowActive
      ? (s.cipMode ? 4.5 : 8.0 + p.sfcSshe2 * 0.65 * coldPenalty + (p.hppFlowActual / 260) * 10)
      : 0;
    const targetHppP = flowActive ? Math.min(125, pipeAndSsheDrop + totalHomogBar + rtDrop) : 0;
    p.hppPressure = this.lerp(p.hppPressure, targetHppP, h * 1.1);

    // HPP Pressure SCADA Interlocks (85 Warning / 95 Stop Cooling / 105 Stop HPP / 120 Safety Valve)
    p.safetyValveOpen = p.hppPressure >= 120;
    if (p.hppPressure >= 120) {
      alarms.push({
        group: 'A',
        code: 'S001-120',
        text: 'VAN AN TOÀN CƠ S001 (120 bar) ĐÃ XẢ! Quá áp cực đại tại bơm cao áp HPP.',
      });
    }
    if (p.hppPressure >= 105) {
      s.hppOn = false;
      s.sshe1CoolOn = false;
      s.sshe2CoolOn = false;
      alarms.push({
        group: 'A',
        code: 'HPP-STOP',
        text: `LIÊN ĐỘNG DỪNG HPP (PI 400 = ${p.hppPressure.toFixed(1)} bar ≥ 105 bar) — Đã tự động dừng bơm cao áp!`,
      });
    } else if (p.hppPressure >= 95) {
      s.sshe1CoolOn = false;
      s.sshe2CoolOn = false;
      s.sshe1HotGas = true;
      s.sshe2HotGas = true;
      alarms.push({
        group: 'A',
        code: 'COOL-STOP',
        text: `LIÊN ĐỘNG NGẮT LẠNH (PI 400 = ${p.hppPressure.toFixed(1)} bar ≥ 95 bar) — Đã tự chuyển sang Hot Gas!`,
      });
    } else if (p.hppPressure >= 85) {
      alarms.push({
        group: 'B',
        code: 'P-WARN',
        text: `CẢNH BÁO ÁP CAO HPP (${p.hppPressure.toFixed(1)} bar ≥ 85 bar) — Kiểm tra nhiệt làm lạnh hoặc van đồng hóa.`,
      });
    }

    // Rotor water temp warning
    if (!s.cipMode && s.rotorWaterTemp < s.meltingPoint + 2 && flowActive) {
      alarms.push({
        group: 'B',
        code: 'ROTOR-H2O',
        text: `Nhiệt nước gia nhiệt trục rotor (${s.rotorWaterTemp}°C) thấp hơn chuẩn Tm+5°C (${s.meltingPoint + 5}°C) — Nguy cơ bám tảng mỡ trên trục!`,
      });
    }

    // Motor Currents (Amps)
    const sshe1Moving = s.sshe1MotorOn && !s.eStop && s.cipJogActive;
    const sshe2Moving = s.sshe2MotorOn && !s.eStop && s.cipJogActive;
    const prm1Moving = s.prm1MotorOn && !s.eStop && s.cipJogActive;
    const prm2Moving = s.prm2MotorOn && !s.eStop && s.cipJogActive;

    const a1Target = sshe1Moving
      ? Math.min(9.0, 2.0 + (s.sshe1Rpm / 1200) * 1.3 + p.sfcSshe1 * 0.085 * coldPenalty)
      : 0;
    const a2Target = sshe2Moving
      ? Math.min(9.2, 2.1 + (s.sshe2Rpm / 1200) * 1.3 + p.sfcSshe2 * 0.095 * coldPenalty * freezePenalty)
      : 0;
    const p1Target = prm1Moving ? Math.min(5.2, 1.1 + (s.prm1Rpm / 1150) * 1.0 + p.sfcPrm1 * 0.06) : 0;
    const p2Target = prm2Moving ? Math.min(5.2, 1.1 + (s.prm2Rpm / 1150) * 1.0 + p.sfcFinal * 0.065) : 0;
    const hppATarget = flowActive ? 0.9 + (p.hppPressure / 120) * 2.4 + (p.hppFlowActual / 260) * 0.4 : 0;

    p.sshe1Amps = this.lerp(p.sshe1Amps, a1Target, h * 1.2);
    p.sshe2Amps = this.lerp(p.sshe2Amps, a2Target, h * 1.2);
    p.prm1Amps = this.lerp(p.prm1Amps, p1Target, h * 1.2);
    p.prm2Amps = this.lerp(p.prm2Amps, p2Target, h * 1.2);
    p.hppAmps = this.lerp(p.hppAmps, hppATarget, h * 1.2);

    // Cooler Motor Max Load Interlock (8.48 A nominal max -> cut cooling if ≥ 8.3 A)
    if (p.sshe1Amps >= 8.3 && s.sshe1CoolOn) {
      s.sshe1CoolOn = false;
      s.sshe1HotGas = true;
      alarms.push({
        group: 'A',
        code: 'TORQ-A03',
        text: 'HIGH TORQUE SSHE 1 (≥ 8.3 A) — PLC tự động cắt lạnh CO₂ chống đóng băng kẹt trục!',
      });
    }
    if (p.sshe2Amps >= 8.3 && s.sshe2CoolOn) {
      s.sshe2CoolOn = false;
      s.sshe2HotGas = true;
      alarms.push({
        group: 'A',
        code: 'TORQ-A05',
        text: 'HIGH TORQUE SSHE 2 (≥ 8.3 A) — PLC tự động cắt lạnh CO₂ chống đóng băng kẹt trục!',
      });
    }

    // 8. Product Quality, Whiteness (Aerated Shortening Doc 26.240GB) & Color
    if (s.cipMode) {
      p.betaPrimeRatio = 0;
      p.whitenessIndex = 0;
      p.streakiness = 0;
      p.textureLabel = 'Dung dịch CIP kiềm 1% (60–80°C)';
      p.productColorHex = '#e879f9';
    } else if (s.feedSource === 'oil') {
      p.betaPrimeRatio = 0;
      p.whitenessIndex = 0;
      p.streakiness = 0;
      p.textureLabel = 'Dầu thực vật ấm (Đuổi khí & làm ấm)';
      p.productColorHex = '#f59e0b';
    } else {
      // Crystal β' ratio optimized by proper scraping + PRM kneading
      const scrapeScore = s.sshe1MotorOn && s.sshe2MotorOn ? 55 : 20;
      const prmScore = s.prm1MotorOn || s.prm2MotorOn ? 40 : 15;
      p.betaPrimeRatio = Math.min(99, Math.round(scrapeScore + prmScore - Math.max(0, p.tFinalOut - 24) * 1.5));

      if (n2Active) {
        // Aerated shortening whiteness depends on N2% AND 2-stage homogenizing pressure (12->14->20->22 bar)
        const n2Factor = Math.min(1, s.n2Percent / 12);
        const homogFactor = Math.min(1, p.homogPressure / 22);
        p.whitenessIndex = Math.round(35 + 65 * n2Factor * (0.35 + 0.65 * homogFactor));
        p.streakiness = Math.max(0, Math.round((1 - homogFactor) * 85));
        if (p.homogPressure < 12) {
          p.textureLabel = 'Shortening có vệt (Cần tăng Van No.2 → 12–20 bar)';
          p.productColorHex = '#fef3c7';
        } else if (p.homogPressure < 20) {
          p.textureLabel = 'Trắng sáng (Gần đạt — có thể tăng lên 20–22 bar)';
          p.productColorHex = '#f8fafc';
        } else {
          p.textureLabel = 'Trắng tuyết đồng nhất (Snow-white, không vệt)';
          p.productColorHex = '#ffffff';
        }
      } else {
        p.whitenessIndex = Math.round(20 + p.sfcFinal * 0.8);
        p.streakiness = 0;
        if (s.outletRoute === 'resting') {
          if (p.sfcFinal > 33) {
            p.textureLabel = 'Bơ khối dẻo dai (Đùn vuông 55×55 mm)';
            p.productColorHex = '#eab543';
          } else if (p.sfcFinal > 22) {
            p.textureLabel = 'Bơ khối mịn chắc (Đùn vuông 55×55 mm)';
            p.productColorHex = '#f2c94c';
          } else {
            p.textureLabel = 'Còn hơi mềm — cần giảm nhiệt lạnh thêm';
            p.productColorHex = '#fde047';
          }
        } else {
          if (p.sfcFinal < 15) {
            p.textureLabel = 'Bơ lỏng sệt đồng nhất (Pourable)';
            p.productColorHex = '#fde047';
          } else {
            p.textureLabel = 'Bơ hộp mềm mịn, dễ phết (Spreadable)';
            p.productColorHex = '#f5d76e';
          }
        }
      }
    }

    // 9. Production Output & Extrusion Bar Animation
    if (flowActive && !s.cipMode) {
      const kgStep = (p.hppFlowActual * 0.92 / 3600) * h;
      p.totalProducedKg += kgStep;
      if (s.outletRoute === 'resting') {
        p.extrusionProgress += (p.hppFlowActual / 100) * 0.14 * h;
        if (p.extrusionProgress >= 1.0) {
          p.extrusionProgress -= 1.0;
          p.blocksCutCount += 1;
        }
      }
    }

    this.alarms = alarms;

    // 10. Trend History sampling (every 0.5s sim time)
    this.sampleAccum += h;
    if (this.sampleAccum >= 0.5) {
      this.sampleAccum = 0;
      this.history.push({
        t: this.time,
        tIn: p.tInlet,
        tS1: p.tSshe1Out,
        tP1: p.tPrm1Out,
        tS2: p.tSshe2Out,
        tP2: p.tPrm2Out,
        tOut: p.tFinalOut,
        press: p.hppPressure,
        sfc: p.sfcFinal,
      });
      if (this.history.length > 100) this.history.shift();
    }
  }
}
