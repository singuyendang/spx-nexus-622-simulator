// Main SCADA & Digital Twin Application Controller
// Connects PilotPlantEngine, Simulator2D, Simulator3D, Trend Chart & Operator UI

import { PilotPlantEngine } from './physics.js';
import { RECIPES, RECIPE_ORDER } from './recipes.js';
import { EQUIPMENT_SPECS, SOP_SECTIONS } from './sop-data.js';
import { Simulator2D } from './sim2d.js';
import { Simulator3D } from './sim3d.js';

const engine = new PilotPlantEngine();
let sim2d = null;
let sim3d = null;

// DOM helpers
const $ = (id) => document.getElementById(id);

function initRecipeButtons() {
  const host = $('recipeButtons');
  host.innerHTML = '';
  for (const id of RECIPE_ORDER) {
    const r = RECIPES[id];
    const btn = document.createElement('button');
    btn.className = 'recipe-btn' + (engine.state.recipeId === id ? ' active' : '');
    btn.dataset.recipe = id;
    btn.innerHTML = `<span>${r.shortName}</span><span class="r-tag">${r.badge}</span>`;
    btn.addEventListener('click', () => {
      engine.applyRecipe(id);
      syncUiFromEngine();
      renderRecipeGuide();
      document.querySelectorAll('.recipe-btn').forEach((b) => b.classList.toggle('active', b.dataset.recipe === id));
    });
    host.appendChild(btn);
  }
}

function initQuickEqButtons() {
  const host = $('quickEqButtons');
  host.innerHTML = '';
  const labels = {
    prep: 'Bồn trộn 2×50L',
    hpp: 'Bơm HPP + N₂',
    sshe1: 'SSHE 1 (A03)',
    prm1: 'PRM 1 (A04)',
    sshe2: 'SSHE 2 (A05)',
    prm2: 'PRM 2 (A06)',
    homog: 'Van Đồng hóa',
    resting: 'Resting Tube',
    co2: 'Máy nén CO₂',
  };
  for (const [id, label] of Object.entries(labels)) {
    const btn = document.createElement('button');
    btn.className = 'mini-btn';
    btn.textContent = label;
    btn.addEventListener('click', () => selectEquipment(id, true));
    host.appendChild(btn);
  }
}

function selectEquipment(id, switchTab = true) {
  const spec = EQUIPMENT_SPECS[id];
  if (!spec) return;
  $('inspTag').textContent = spec.tag;
  $('inspName').textContent = spec.name;
  $('inspPos').textContent = `Vị trí thực tế: ${spec.photoPos}`;
  const ul = $('inspSpecs');
  ul.innerHTML = '';
  spec.specs.forEach((line) => {
    const li = document.createElement('li');
    li.textContent = line;
    ul.appendChild(li);
  });
  if (switchTab) {
    document.querySelectorAll('.ptab').forEach((t) => t.classList.toggle('active', t.dataset.ptab === 'inspector'));
    document.querySelectorAll('.ptab-content').forEach((c) => c.classList.toggle('active', c.id === 'ptab-inspector'));
  }
}

function renderRecipeGuide() {
  const r = RECIPES[engine.state.recipeId];
  if (!r) return;
  $('rgBadge').textContent = r.badge;
  $('rgTitle').textContent = r.name;
  $('rgDesc').textContent = r.description;
  $('rgTemp').textContent = `${r.target.outletTempRange[0]} – ${r.target.outletTempRange[1]} °C`;
  $('rgSfc').textContent = `${r.target.sfcRange[0]} – ${r.target.sfcRange[1]} %`;
  $('rgTex').textContent = r.target.texture;
  const ul = $('rgTips');
  ul.innerHTML = '';
  r.sopTips.forEach((t) => {
    const li = document.createElement('li');
    li.textContent = t;
    ul.appendChild(li);
  });
}

function initSopModal() {
  const tabsHost = $('sopTabs');
  const bodyHost = $('sopBody');
  let activeSec = SOP_SECTIONS[0].id;

  const renderBody = () => {
    const sec = SOP_SECTIONS.find((s) => s.id === activeSec);
    if (!sec) return;
    bodyHost.innerHTML = '';
    sec.items.forEach((it) => {
      const div = document.createElement('div');
      div.className = 'sop-card';
      div.innerHTML = `<h4>${it.heading}</h4><p>${it.body}</p>`;
      bodyHost.appendChild(div);
    });
  };

  tabsHost.innerHTML = '';
  SOP_SECTIONS.forEach((sec) => {
    const btn = document.createElement('button');
    btn.className = 'mini-btn' + (sec.id === activeSec ? ' active' : '');
    btn.textContent = sec.title;
    btn.addEventListener('click', () => {
      activeSec = sec.id;
      tabsHost.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b === btn));
      renderBody();
    });
    tabsHost.appendChild(btn);
  });
  renderBody();

  $('btnSopModal').addEventListener('click', () => $('sopModal').classList.remove('hidden'));
  $('btnCloseSop').addEventListener('click', () => $('sopModal').classList.add('hidden'));
  $('sopModal').addEventListener('click', (e) => {
    if (e.target === $('sopModal')) $('sopModal').classList.add('hidden');
  });
}

function bindControls() {
  // View mode switcher (2D+3D / 2D / 3D)
  document.querySelectorAll('.view-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.view;
      document.querySelectorAll('.view-btn').forEach((b) => b.classList.toggle('active', b === btn));
      const grid = $('viewportGrid');
      grid.className = `viewport-grid mode-${mode}`;
      setTimeout(() => {
        if (sim2d) sim2d.resize();
        if (sim3d) sim3d.resize();
      }, 40);
    });
  });

  // Panel tabs
  document.querySelectorAll('.ptab').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.ptab;
      document.querySelectorAll('.ptab').forEach((b) => b.classList.toggle('active', b === btn));
      document.querySelectorAll('.ptab-content').forEach((c) => c.classList.toggle('active', c.id === `ptab-${target}`));
    });
  });

  // Play / Pause
  $('btnPlayPause').addEventListener('click', () => {
    engine.running = !engine.running;
    $('btnPlayPause').textContent = engine.running ? '⏸ Tạm dừng' : '▶ Tiếp tục';
  });

  // Emergency Stop
  $('btnEStop').addEventListener('click', () => {
    engine.triggerEmergencyStop();
    syncUiFromEngine();
  });

  // 3D X-Ray Cutaway & Camera Presets
  $('btnXray').addEventListener('click', () => {
    if (!sim3d) return;
    sim3d.setXray(!sim3d.xray);
    $('btnXray').classList.toggle('active', sim3d.xray);
  });
  $('camPreset').addEventListener('change', (e) => {
    if (sim3d) sim3d.setCameraPreset(e.target.value);
  });

  // Outlet Route Toggle (Kieselmann V001)
  $('btnRouteBypass').addEventListener('click', () => {
    engine.state.outletRoute = 'bypass';
    syncUiFromEngine();
  });
  $('btnRouteResting').addEventListener('click', () => {
    engine.state.outletRoute = 'resting';
    syncUiFromEngine();
  });

  // Checkboxes
  const bindChk = (id, key) => {
    $(id).addEventListener('change', (e) => {
      engine.state[key] = e.target.checked;
      if (key === 'sshe1CoolOn' && e.target.checked) engine.state.sshe1HotGas = false;
      if (key === 'sshe2CoolOn' && e.target.checked) engine.state.sshe2HotGas = false;
      syncUiFromEngine();
    });
  };
  bindChk('chkFeedPump', 'feedPumpOn');
  bindChk('chkHpp', 'hppOn');
  bindChk('chkCo2', 'co2CompOn');
  bindChk('chkWater', 'waterHeaterOn');
  bindChk('chkSshe1Cool', 'sshe1CoolOn');
  bindChk('chkSshe2Cool', 'sshe2CoolOn');
  bindChk('chkN2', 'n2On');
  bindChk('chkCipCont', 'cipContinuousRotorTest');

  // Hot Gas buttons
  $('btnHotGas1').addEventListener('click', () => {
    engine.toggleHotGas(1);
    syncUiFromEngine();
  });
  $('btnHotGas2').addEventListener('click', () => {
    engine.toggleHotGas(2);
    syncUiFromEngine();
  });

  // Sliders
  const bindSlider = (slId, valId, key, unit) => {
    const sl = $(slId);
    sl.addEventListener('input', () => {
      const v = Number(sl.value);
      engine.state[key] = v;
      if (key === 'n2Percent' && v > 0 && !engine.state.cipMode) {
        engine.state.n2On = true;
        $('chkN2').checked = true;
      }
      $(valId).textContent = `${v} ${unit}`;
    });
  };
  bindSlider('slEmulsionTemp', 'valEmulsionTemp', 'emulsionTemp', '°C');
  bindSlider('slHppFlow', 'valHppFlow', 'hppFlow', 'L/h');
  bindSlider('slN2Pct', 'valN2Pct', 'n2Percent', '%');
  bindSlider('slCo2Suction', 'valCo2Suction', 'co2SuctionTemp', '°C');
  bindSlider('slSshe1Temp', 'valSshe1Temp', 'sshe1TempSP', '°C');
  bindSlider('slSshe1Rpm', 'valSshe1Rpm', 'sshe1Rpm', 'rpm');
  bindSlider('slPrm1Rpm', 'valPrm1Rpm', 'prm1Rpm', 'rpm');
  bindSlider('slSshe2Temp', 'valSshe2Temp', 'sshe2TempSP', '°C');
  bindSlider('slSshe2Rpm', 'valSshe2Rpm', 'sshe2Rpm', 'rpm');
  bindSlider('slPrm2Rpm', 'valPrm2Rpm', 'prm2Rpm', 'rpm');
  bindSlider('slRotorWater', 'valRotorWater', 'rotorWaterTemp', '°C');
  bindSlider('slHomogV2', 'valHomogV2', 'homogV2Bar', 'bar');
  bindSlider('slHomogV1', 'valHomogV1', 'homogV1Bar', 'bar');
  bindSlider('slRtWater', 'valRtWater', 'rtWaterTemp', '°C');
}

function syncUiFromEngine() {
  const s = engine.state;
  $('btnEStop').classList.toggle('active', s.eStop);
  $('btnEStop').textContent = s.eStop ? '🔄 RESET E-STOP' : '🛑 E-STOP';

  $('btnRouteBypass').classList.toggle('active', s.outletRoute === 'bypass');
  $('btnRouteResting').classList.toggle('active', s.outletRoute === 'resting');

  $('chkFeedPump').checked = s.feedPumpOn;
  $('chkHpp').checked = s.hppOn;
  $('chkCo2').checked = s.co2CompOn;
  $('chkWater').checked = s.waterHeaterOn;
  $('chkSshe1Cool').checked = s.sshe1CoolOn;
  $('chkSshe2Cool').checked = s.sshe2CoolOn;
  $('chkN2').checked = s.n2On;
  $('chkCipCont').checked = s.cipContinuousRotorTest;

  $('btnHotGas1').classList.toggle('active', s.sshe1HotGas);
  $('btnHotGas2').classList.toggle('active', s.sshe2HotGas);
  $('cipExtraControls').classList.toggle('hidden', !s.cipMode);

  const setSl = (slId, valId, val, unit) => {
    $(slId).value = val;
    $(valId).textContent = `${val} ${unit}`;
  };
  setSl('slEmulsionTemp', 'valEmulsionTemp', s.emulsionTemp, '°C');
  setSl('slHppFlow', 'valHppFlow', s.hppFlow, 'L/h');
  setSl('slN2Pct', 'valN2Pct', s.n2Percent, '%');
  setSl('slCo2Suction', 'valCo2Suction', s.co2SuctionTemp, '°C');
  setSl('slSshe1Temp', 'valSshe1Temp', s.sshe1TempSP, '°C');
  setSl('slSshe1Rpm', 'valSshe1Rpm', s.sshe1Rpm, 'rpm');
  setSl('slPrm1Rpm', 'valPrm1Rpm', s.prm1Rpm, 'rpm');
  setSl('slSshe2Temp', 'valSshe2Temp', s.sshe2TempSP, '°C');
  setSl('slSshe2Rpm', 'valSshe2Rpm', s.sshe2Rpm, 'rpm');
  setSl('slPrm2Rpm', 'valPrm2Rpm', s.prm2Rpm, 'rpm');
  setSl('slRotorWater', 'valRotorWater', s.rotorWaterTemp, '°C');
  setSl('slHomogV2', 'valHomogV2', s.homogV2Bar, 'bar');
  setSl('slHomogV1', 'valHomogV1', s.homogV1Bar, 'bar');
  setSl('slRtWater', 'valRtWater', s.rtWaterTemp, '°C');
}

function updateTelemetryDom() {
  const s = engine.state;
  const p = engine.pv;

  // Clock
  const mins = String(Math.floor(engine.time / 60)).padStart(2, '0');
  const secs = String(Math.floor(engine.time % 60)).padStart(2, '0');
  $('simClock').textContent = `SIM ${mins}:${secs}`;

  // Alarm bar
  const bar = $('alarmBar');
  const crit = engine.alarms.find((a) => a.group === 'A');
  const warn = engine.alarms.find((a) => a.group === 'B');
  if (crit) {
    bar.className = 'alarm-bar crit';
    $('alarmText').textContent = `[ALARM A • ${crit.code}] ${crit.text}`;
  } else if (warn) {
    bar.className = 'alarm-bar warn';
    $('alarmText').textContent = `[CẢNH BÁO B • ${warn.code}] ${warn.text}`;
  } else {
    bar.className = 'alarm-bar ok';
    $('alarmText').textContent = s.cipMode
      ? `CHẾ ĐỘ CIP TI-1056-02 (${s.cipJogActive ? 'ROTOR ĐANG JOG' : 'ROTOR ĐANG NGHỈ'}) — Nhiệt ${p.tInlet.toFixed(1)}°C ≤ 90°C, An toàn lớp mạ crôm.`
      : 'HỆ THỐNG HOẠT ĐỘNG ỔN ĐỊNH — Tất cả khóa liên động SCADA (Áp suất, Dòng mô-tơ, CO₂, Nhiệt độ) bình thường.';
  }

  // KPI cards
  $('kpiFlow').innerHTML = `${p.hppFlowActual.toFixed(0)} <span>L/h</span>`;
  $('kpiFeedP').textContent = `Áp hút TopLobe: ${p.feedPressure.toFixed(1)} bar | ${p.hppFreqHz.toFixed(0)} Hz`;

  $('kpiPress').innerHTML = `${p.hppPressure.toFixed(1)} <span>bar</span>`;
  $('kpiPress').style.color = p.hppPressure >= 95 ? '#ef4444' : p.hppPressure >= 85 ? '#f59e0b' : '#f8fafc';

  $('kpiTempOut').innerHTML = `${p.tFinalOut.toFixed(1)} <span>°C</span>`;
  $('kpiTempPath').textContent = `${p.tInlet.toFixed(0)}°→${p.tSshe1Out.toFixed(0)}°→${p.tPrm1Out.toFixed(0)}°→${p.tSshe2Out.toFixed(0)}°→${p.tFinalOut.toFixed(1)}°C`;

  $('kpiSfc').innerHTML = `${p.sfcFinal.toFixed(1)} <span>%</span>`;
  $('kpiTexture').textContent = p.textureLabel;

  $('kpiHeatRec').innerHTML = `${p.heatRecoveryKw.toFixed(2)} <span>kW</span>`;
  $('kpiCo2Info').textContent = `Bitzer R744 • ${p.co2CompHz.toFixed(0)} Hz • Nước ${p.heatRecoveryWaterTemp.toFixed(0)}°C`;
}

function drawTrendChart() {
  const canvas = $('trendCanvas');
  const parent = canvas.parentElement;
  if (!parent) return;
  const w = parent.clientWidth - 20;
  const h = Math.max(60, parent.clientHeight - 28);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#091020';
  ctx.fillRect(0, 0, w, h);

  // Grid lines
  ctx.strokeStyle = 'rgba(148,163,184,0.12)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    const gy = (h * i) / 4;
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(w, gy);
    ctx.stroke();
  }

  const hist = engine.history;
  if (hist.length < 2) return;

  const series = [
    { key: 'tIn', color: '#f59e0b', max: 100 },
    { key: 'tS1', color: '#38bdf8', max: 100 },
    { key: 'tP1', color: '#c084fc', max: 100 },
    { key: 'tS2', color: '#22d3ee', max: 100 },
    { key: 'tOut', color: '#4ade80', max: 100 },
    { key: 'press', color: '#ef4444', max: 120 },
  ];

  for (const s of series) {
    ctx.beginPath();
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 1.6;
    hist.forEach((pt, idx) => {
      const px = (idx / Math.max(1, hist.length - 1)) * w;
      const py = h - (Math.max(0, Math.min(s.max, pt[s.key])) / s.max) * (h - 8) - 4;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
  }
}

// Deep-link support: ?recipe=table_block&view=3d&cam=nexus&xray=1&sop=1
function applyUrlParams() {
  const q = new URLSearchParams(window.location.search);
  const recipe = q.get('recipe');
  if (recipe && RECIPES[recipe]) {
    const btn = document.querySelector(`.recipe-btn[data-recipe="${recipe}"]`);
    if (btn) btn.click();
  }
  const view = q.get('view');
  if (view) {
    const btn = document.querySelector(`.view-btn[data-view="${view}"]`);
    if (btn) btn.click();
  }
  const cam = q.get('cam');
  if (cam && sim3d) {
    $('camPreset').value = cam;
    sim3d.setCameraPreset(cam);
  }
  if (q.get('xray') === '1' && sim3d) {
    sim3d.setXray(true);
    $('btnXray').classList.add('active');
  }
  if (q.get('sop') === '1') $('sopModal').classList.remove('hidden');
}

function bootstrap() {
  initRecipeButtons();
  initQuickEqButtons();
  initSopModal();
  bindControls();
  syncUiFromEngine();
  renderRecipeGuide();
  selectEquipment('sshe1', false);

  // Initialize 2D SCADA Canvas
  sim2d = new Simulator2D($('canvas2d'), engine, (eqId) => selectEquipment(eqId, true));
  sim2d.resize();

  // Initialize 3D Three.js Digital Twin
  try {
    sim3d = new Simulator3D($('container3d'), engine, (eqId) => selectEquipment(eqId, true));
    sim3d.resize();
  } catch (err) {
    console.error('3D WebGL init error:', err);
    const fb = $('webglFallback');
    fb.classList.remove('hidden');
    fb.textContent = `Không thể khởi tạo WebGL 3D (${err.message}). Chế độ 2D SCADA vẫn hoạt động bình thường.`;
  }

  window.addEventListener('resize', () => {
    if (sim2d) sim2d.resize();
    if (sim3d) sim3d.resize();
  });

  applyUrlParams();

  // Main animation loop
  let lastTs = performance.now();
  let uiAccum = 0;

  function tick(now) {
    // rAF timestamps can precede the performance.now() captured at boot -> clamp to avoid negative dt
    const dt = Math.max(0, Math.min(0.1, (now - lastTs) / 1000));
    lastTs = now;

    engine.step(dt);
    if (sim2d) sim2d.render(dt);
    if (sim3d) sim3d.render(dt);

    uiAccum += dt;
    if (uiAccum >= 0.12) {
      uiAccum = 0;
      updateTelemetryDom();
      drawTrendChart();
      // Keep interlock-triggered switches in sync (e.g., auto cut cooling / stop HPP)
      $('chkHpp').checked = engine.state.hppOn;
      $('chkSshe1Cool').checked = engine.state.sshe1CoolOn;
      $('chkSshe2Cool').checked = engine.state.sshe2CoolOn;
      $('btnHotGas1').classList.toggle('active', engine.state.sshe1HotGas);
      $('btnHotGas2').classList.toggle('active', engine.state.sshe2HotGas);
    }

    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

bootstrap();
