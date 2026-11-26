// Interactive 3D Digital Twin of SPX FLOW Nexus Pilot Plant 622 (Project 5853-DK)
// Built with Three.js — Accurately reproduces pilot system.jpg (Right -> Left layout)
// Features: OrbitControls, X-Ray Cutaway Mode, Rotating Scrapers & Pin Rotors,
// Animated 3-Piston HPP, CO2 Compressor Skid, 2-Stage Homogenizer, Resting Tube 8.5L & White Hose!

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export class Simulator3D {
  constructor(container, engine, onSelectEquipment) {
    this.container = container;
    this.engine = engine;
    this.onSelectEquipment = onSelectEquipment;
    this.xray = false;
    this.animTime = 0;

    // Animated object references
    this.parts = {
      agitator1: null,
      agitator2: null,
      hppPistons: [],
      ssheRotors: [],
      prmRotors: [],
      ssheJackets: [],
      ssheShells: [],
      prmShells: [],
      cabinetPanels: [],
      signalLights: {},
      flowParticles: [],
      extrudedBar: null,
      wireCutter: null,
      whiteStream: null,
      bucketFill: null,
      tank1Liquid: null,
      tank2Liquid: null,
      valveIndicator: null,
    };

    this.clickableMeshes = [];
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();

    this._initScene();
    this._buildLabRoom();
    this._buildPrepUnit();
    this._buildHppAndN2();
    this._buildNexusCabinet();
    this._buildCo2Skid();
    this._buildHomogenizerAndTable();
    this._buildRestingTubeAndWhiteHose();
    this._buildPipingAndParticles();
    this._bindInteraction();
    this.setCameraPreset('overview');
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0b1220);
    this.scene.fog = new THREE.Fog(0x0b1220, 14, 30);

    const w = Math.max(300, this.container.clientWidth);
    const h = Math.max(240, this.container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 60);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.03;
    this.controls.minDistance = 1.4;
    this.controls.maxDistance = 15;

    // Clean industrial studio lighting
    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 0.9);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xffffff, 1.45);
    key.position.set(4.5, 8.5, 6.5);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -6.5;
    key.shadow.camera.right = 6.5;
    key.shadow.camera.top = 5;
    key.shadow.camera.bottom = -5;
    this.scene.add(key);

    const fill = new THREE.DirectionalLight(0x7dd3fc, 0.55);
    fill.position.set(-5, 4, -4);
    this.scene.add(fill);

    // Reusable PBR Materials
    this.mats = {
      steel: new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.78, roughness: 0.28 }),
      steelDark: new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.72, roughness: 0.35 }),
      steelCabinet: new THREE.MeshStandardMaterial({
        color: 0xb8c4d0,
        metalness: 0.74,
        roughness: 0.3,
        transparent: true,
        opacity: 1.0,
      }),
      nordBlue: new THREE.MeshStandardMaterial({ color: 0x1d4ed8, metalness: 0.45, roughness: 0.38 }),
      hppWhite: new THREE.MeshStandardMaterial({ color: 0xe8e6dc, metalness: 0.25, roughness: 0.45 }),
      bitzerGreen: new THREE.MeshStandardMaterial({ color: 0x16a34a, metalness: 0.4, roughness: 0.4 }),
      whiteHose: new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.05, roughness: 0.7 }),
      co2Cold: new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        emissive: 0x0369a1,
        emissiveIntensity: 0.45,
        transparent: true,
        opacity: 0.42,
      }),
      warmRed: new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0x991b1b,
        emissiveIntensity: 0.5,
      }),
      warmOrange: new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0xc2410c,
        emissiveIntensity: 0.35,
        transparent: true,
        opacity: 0.35,
      }),
      product: new THREE.MeshStandardMaterial({ color: 0xf5d76e, metalness: 0.05, roughness: 0.35 }),
      emulsion: new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.08, roughness: 0.28 }),
      blackScreen: new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.3, roughness: 0.2 }),
    };
  }

  _tagClickable(obj, eqId) {
    obj.traverse((child) => {
      if (child.isMesh) {
        child.userData.eqId = eqId;
        this.clickableMeshes.push(child);
      }
    });
  }

  _buildLabRoom() {
    // Tiled clean lab floor
    const floorGeo = new THREE.PlaneGeometry(18, 12);
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x162033, roughness: 0.65, metalness: 0.1 });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);

    const grid = new THREE.GridHelper(16, 32, 0x334155, 0x1e293b);
    grid.position.y = 0.002;
    this.scene.add(grid);

    // Subtle lab back wall
    const wall = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 4.4),
      new THREE.MeshStandardMaterial({ color: 0x111a2d, roughness: 0.85 })
    );
    wall.position.set(0, 2.2, -2.1);
    wall.receiveShadow = true;
    this.scene.add(wall);

    // Vertical CO2 utility pipes behind Nexus (just like pilot system.jpg!)
    for (const px of [-0.08, 0.08]) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 3.8, 16), this.mats.steelDark);
      pipe.position.set(px, 1.9, -1.45);
      this.scene.add(pipe);
    }
  }

  _buildPrepUnit() {
    // Right side: 2x 50L Jacketed Prep Tanks + TopLobe Pump + HMI Monitor (x = +2.75 .. +4.15)
    const g = new THREE.Group();
    g.position.set(3.35, 0, -0.1);

    // Wheeled stainless skid frame
    const skid = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.12, 0.95), this.mats.steel);
    skid.position.set(0, 0.16, 0);
    skid.castShadow = true;
    skid.receiveShadow = true;
    g.add(skid);

    // 4 caster wheels
    for (const wx of [-0.65, 0.65]) {
      for (const wz of [-0.36, 0.36]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 16), this.mats.steelDark);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(wx, 0.06, wz);
        g.add(wheel);
      }
    }

    // Twin 50L Tanks (A01 left on skid, A02 right on skid)
    const tankPositions = [-0.38, 0.38];
    tankPositions.forEach((tx, idx) => {
      // Tank outer stainless shell (translucent top window in X-ray)
      const shellMat = this.mats.steel.clone();
      shellMat.transparent = true;
      shellMat.opacity = 0.88;
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.72, 24), shellMat);
      tank.position.set(tx, 0.64, 0);
      tank.castShadow = true;
      g.add(tank);
      this.parts.cabinetPanels.push(tank);

      // Liquid emulsion inside
      const liq = new THREE.Mesh(
        new THREE.CylinderGeometry(0.23, 0.23, 0.52, 20),
        this.mats.emulsion.clone()
      );
      liq.position.set(tx, 0.56, 0);
      g.add(liq);
      if (idx === 0) this.parts.tank1Liquid = liq;
      else this.parts.tank2Liquid = liq;

      // Blue Nord agitator motor on top
      const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.24, 16), this.mats.nordBlue);
      motor.position.set(tx, 1.14, 0);
      motor.castShadow = true;
      g.add(motor);

      // Spinning agitator shaft + blades
      const agGroup = new THREE.Group();
      agGroup.position.set(tx, 0.65, 0);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.62, 10), this.mats.steelDark);
      agGroup.add(shaft);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.03), this.mats.steel);
      blade.position.y = -0.22;
      agGroup.add(blade);
      g.add(agGroup);
      if (idx === 0) this.parts.agitator1 = agGroup;
      else this.parts.agitator2 = agGroup;
    });

    // TopLobe Rotary Feed Pump A03 mounted on front of skid
    const lobePump = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.18, 20), this.mats.steelDark);
    lobePump.rotation.z = Math.PI / 2;
    lobePump.position.set(-0.25, 0.34, 0.35);
    g.add(lobePump);

    // Touchscreen HMI Monitor on stainless arm (matching pilot system.jpg!)
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.35, 12), this.mats.steel);
    arm.position.set(-0.92, 0.85, 0.18);
    g.add(arm);
    const monitor = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.46, 0.05), this.mats.blackScreen);
    monitor.position.set(-0.92, 1.48, 0.24);
    monitor.castShadow = true;
    g.add(monitor);
    // Glowing SCADA mimic face on monitor
    const screenFace = new THREE.Mesh(
      new THREE.PlaneGeometry(0.7, 0.4),
      new THREE.MeshBasicMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.25 })
    );
    screenFace.position.set(-0.92, 1.48, 0.268);
    g.add(screenFace);

    this._tagClickable(g, 'prep');
    this.scene.add(g);
  }

  _buildHppAndN2() {
    // Front-right: White HPP P-3-10/35 + Vertical Blue Nord Motor + N2 cylinder
    const g = new THREE.Group();
    g.position.set(3.25, 0, 1.35);

    // White HPP Crankcase Body
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.34, 0.46), this.mats.hppWhite);
    body.position.set(-0.08, 0.32, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // 4 feet
    for (const fx of [-0.36, 0.2]) {
      for (const fz of [-0.18, 0.18]) {
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.15, 12), this.mats.steelDark);
        foot.position.set(fx, 0.075, fz);
        g.add(foot);
      }
    }

    // Stainless Valve Block on left face + 3 animated pistons
    const valveBlock = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.38), this.mats.steel);
    valveBlock.position.set(-0.5, 0.32, 0);
    valveBlock.castShadow = true;
    g.add(valveBlock);

    for (let i = 0; i < 3; i++) {
      const pz = -0.11 + i * 0.11;
      const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.18, 12), this.mats.steelDark);
      piston.rotation.z = Math.PI / 2;
      piston.position.set(-0.41, 0.32, pz);
      g.add(piston);
      this.parts.hppPistons.push(piston);
    }

    // Vertical Blue Nord Motor (1.5 kW) on right side (exact photo match!)
    const gear = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 0.24), this.mats.nordBlue);
    gear.position.set(0.36, 0.34, 0);
    gear.castShadow = true;
    g.add(gear);
    const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.48, 20), this.mats.nordBlue);
    motor.position.set(0.36, 0.72, 0);
    motor.castShadow = true;
    g.add(motor);

    // Pressure gauge PI 400
    const gauge = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 18), this.mats.whiteHose);
    gauge.rotation.x = Math.PI / 2;
    gauge.position.set(-0.5, 0.56, 0.12);
    g.add(gauge);

    // N2 Gas Bottle next to HPP
    const n2Cyl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.085, 0.78, 18),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.4, roughness: 0.35 })
    );
    n2Cyl.position.set(-0.78, 0.39, -0.35);
    n2Cyl.castShadow = true;
    g.add(n2Cyl);

    this._tagClickable(g, 'hpp');
    this.scene.add(g);
  }

  _buildNexusCabinet() {
    // Center: SPX FLOW Nexus Pilot Plant 622 (2.2m wide x 1.05m tall table + rear backsplash)
    const g = new THREE.Group();
    g.position.set(0, 0, 0);

    // Main Cabinet Enclosure (becomes translucent in X-Ray mode to reveal CO2 compressor!)
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.86, 1.18), this.mats.steelCabinet);
    cab.position.set(0, 0.56, 0);
    cab.castShadow = true;
    cab.receiveShadow = true;
    g.add(cab);
    this.parts.cabinetPanels.push(cab);

    // Table top slab
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.92, 0.06, 1.26), this.mats.steel);
    top.position.set(0, 1.01, 0);
    top.castShadow = true;
    top.receiveShadow = true;
    g.add(top);

    // Rear instrument backsplash wall
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(2.86, 0.52, 0.12), this.mats.steel);
    backWall.position.set(0, 1.3, -0.32);
    backWall.castShadow = true;
    g.add(backWall);

    // 4 Adjustable stainless legs
    for (const lx of [-1.32, 0, 1.32]) {
      for (const lz of [-0.52, 0.52]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.15, 12), this.mats.steel);
        leg.position.set(lx, 0.075, lz);
        g.add(leg);
      }
    }

    // Overhead Stainless Cable Bridge + Signal Tower (exact match to pilot system.jpg!)
    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.92, 0.08), this.mats.steel);
    postL.position.set(-1.35, 1.85, -0.2);
    g.add(postL);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.09, 0.1), this.mats.steel);
    beam.position.set(0.08, 2.3, -0.2);
    g.add(beam);
    const postR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.92, 0.08), this.mats.steel);
    postR.position.set(1.5, 2.75, -0.2);
    g.add(postR);

    // Signal Tower (Red / Amber / Green) on right side of overhead bridge
    const towerBase = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.06, 12), this.mats.steelDark);
    towerBase.position.set(1.05, 2.38, -0.2);
    g.add(towerBase);

    const makeLight = (yOff, hex) => {
      const m = new THREE.MeshStandardMaterial({
        color: hex,
        emissive: hex,
        emissiveIntensity: 0.15,
      });
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.075, 16), m);
      mesh.position.set(1.05, 2.45 + yOff, -0.2);
      g.add(mesh);
      return m;
    };
    this.parts.signalLights.green = makeLight(0, 0x22c55e);
    this.parts.signalLights.amber = makeLight(0.08, 0xf59e0b);
    this.parts.signalLights.red = makeLight(0.16, 0xef4444);

    // 4 Protruding Horizontal Cylinders from RIGHT -> LEFT:
    // x = +1.05 (SSHE 1), +0.35 (PRM 1), -0.35 (SSHE 2), -1.05 (PRM 2)
    const moduleConfigs = [
      { id: 'sshe1', type: 'sshe', x: 1.05 },
      { id: 'prm1', type: 'prm', x: 0.35 },
      { id: 'sshe2', type: 'sshe', x: -0.35 },
      { id: 'prm2', type: 'prm', x: -1.05 },
    ];

    for (const mc of moduleConfigs) {
      const mg = new THREE.Group();
      mg.position.set(mc.x, 1.24, 0.14);

      // Rear Blue Nord Motor behind backsplash
      const mLen = mc.type === 'sshe' ? 0.42 : 0.34;
      const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, mLen, 18), this.mats.nordBlue);
      motor.rotation.x = Math.PI / 2;
      motor.position.set(0, 0, -0.68);
      motor.castShadow = true;
      mg.add(motor);

      // Cylinder Pedestal mount
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.22, 16), this.mats.steelDark);
      ped.position.set(0, -0.14, 0.02);
      mg.add(ped);

      if (mc.type === 'sshe') {
        // Outer stainless shell (becomes transparent in X-Ray mode)
        const outerMat = this.mats.steel.clone();
        outerMat.transparent = true;
        outerMat.opacity = 1.0;
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.62, 24), outerMat);
        barrel.rotation.x = Math.PI / 2;
        barrel.castShadow = true;
        mg.add(barrel);
        this.parts.ssheShells.push(outerMat);

        // CO2 Cooling Jacket sleeve (blue when cooling, orange when Hot Gas)
        const jMat = this.mats.co2Cold.clone();
        const jacket = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.118, 0.54, 20), jMat);
        jacket.rotation.x = Math.PI / 2;
        mg.add(jacket);
        this.parts.ssheJackets.push(jMat);

        // Internal Heated Rotor + Floating Scraper Blades!
        const rotorGroup = new THREE.Group();
        const core = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.52, 16), this.mats.warmRed);
        core.rotation.x = Math.PI / 2;
        rotorGroup.add(core);

        for (let b = 0; b < 2; b++) {
          const blade = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.045, 0.48), this.mats.steelDark);
          blade.position.y = b === 0 ? 0.072 : -0.072;
          rotorGroup.add(blade);
        }
        mg.add(rotorGroup);
        this.parts.ssheRotors.push(rotorGroup);
      } else {
        // PRM (Pin Rotor Machine) — slightly longer sleek housing
        const outerMat = this.mats.steel.clone();
        outerMat.transparent = true;
        outerMat.opacity = 1.0;
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.72, 24), outerMat);
        barrel.rotation.x = Math.PI / 2;
        barrel.position.z = 0.05;
        barrel.castShadow = true;
        mg.add(barrel);
        this.parts.prmShells.push(outerMat);

        // Warm jacket inside
        const jacket = new THREE.Mesh(new THREE.CylinderGeometry(0.106, 0.106, 0.64, 18), this.mats.warmOrange);
        jacket.rotation.x = Math.PI / 2;
        jacket.position.z = 0.05;
        mg.add(jacket);

        // Rotating Pin Rotor Shaft with radial pins!
        const prmGroup = new THREE.Group();
        prmGroup.position.z = 0.05;
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.62, 14), this.mats.steelDark);
        shaft.rotation.x = Math.PI / 2;
        prmGroup.add(shaft);

        for (let pIdx = 0; pIdx < 6; pIdx++) {
          const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 8), this.mats.whiteHose);
          pin.position.z = -0.24 + pIdx * 0.095;
          pin.rotation.z = (pIdx * Math.PI) / 3;
          prmGroup.add(pin);
        }
        mg.add(prmGroup);
        this.parts.prmRotors.push(prmGroup);
      }

      // Front Flange End-Cap with 4 bolts
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.142, 0.142, 0.04, 20), this.mats.steelDark);
      cap.rotation.x = Math.PI / 2;
      cap.position.z = mc.type === 'sshe' ? 0.32 : 0.42;
      mg.add(cap);

      this._tagClickable(mg, mc.id);
      g.add(mg);
    }

    this.scene.add(g);
  }

  _buildCo2Skid() {
    // Underneath Nexus cabinet: Bitzer 4MTC-7K (green), Receiver, Alfa Laval Condenser & Heat Recovery W2
    const g = new THREE.Group();
    g.position.set(0, 0.22, -0.05);

    // Bitzer 4MTC-7K Compressor (green!)
    const comp = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.42, 0.44), this.mats.bitzerGreen);
    comp.position.set(0.55, 0.22, 0);
    g.add(comp);

    // 12L High Pressure Receiver B3
    const rec = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.72, 18), this.mats.steelDark);
    rec.rotation.z = Math.PI / 2;
    rec.position.set(-0.45, 0.16, 0.22);
    g.add(rec);

    // Alfa Laval Condenser W3 (20 kW)
    const cond = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.48, 0.26), this.mats.steel);
    cond.position.set(-0.98, 0.28, -0.18);
    g.add(cond);

    // Alfa Laval Heat Recovery W2 (4.5 kW — orange accent!)
    const hr = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.38, 0.22), this.mats.warmRed);
    hr.position.set(-0.45, 0.28, -0.25);
    g.add(hr);

    this._tagClickable(g, 'co2');
    this.scene.add(g);
  }

  _buildHomogenizerAndTable() {
    // Left stainless steel side table + 2-Stage Homogenizing Valve A07 (exact photo position!)
    const g = new THREE.Group();
    g.position.set(-2.35, 0, 0.25);

    // Stainless side table cabinet
    const table = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.74, 0.82), this.mats.steel);
    table.position.set(0, 0.45, 0);
    table.castShadow = true;
    table.receiveShadow = true;
    g.add(table);

    for (const tx of [-0.5, 0.5]) {
      for (const tz of [-0.34, 0.34]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.12, 10), this.mats.steelDark);
        leg.position.set(tx, 0.06, tz);
        g.add(leg);
      }
    }

    // 2-Stage Homogenizing Valve Assembly (Valve No.1 & No.2 + T-handles + Pressure gauge)
    const v1 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.26, 16), this.mats.steelDark);
    v1.rotation.z = Math.PI / 2;
    v1.position.set(0.05, 0.94, 0.12);
    g.add(v1);
    const h1 = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 10), this.mats.steel);
    h1.position.set(0.22, 0.94, 0.12);
    g.add(h1);

    const v2 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.26, 16), this.mats.steelDark);
    v2.rotation.z = Math.PI / 2;
    v2.position.set(-0.08, 0.94, -0.05);
    g.add(v2);
    const h2 = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 10), this.mats.steel);
    h2.position.set(-0.24, 0.94, -0.05);
    g.add(h2);

    // Upright Manometer PI 400
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 18), this.mats.whiteHose);
    dial.rotation.x = Math.PI / 2;
    dial.position.set(0.14, 1.12, 0.12);
    g.add(dial);

    this._tagClickable(g, 'homog');
    this.scene.add(g);
  }

  _buildRestingTubeAndWhiteHose() {
    // Far Left: Resting Tube 8.5L (Ø100 x 1290 mm) + Extrusion Head + White Insulated Hose + White Bucket!
    const g = new THREE.Group();
    g.position.set(-3.15, 0, -0.25);

    // Resting Tube Support Stand
    for (const sx of [-0.4, 0.4]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.24, 12), this.mats.steelDark);
      post.position.set(sx, 0.62, 0);
      g.add(post);
    }

    // Horizontal Jacketed Resting Tube (Ø100 x 1290 mm)
    const rtTube = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 1.32, 24), this.mats.steel);
    rtTube.rotation.z = Math.PI / 2;
    rtTube.position.set(0, 1.28, 0);
    rtTube.castShadow = true;
    g.add(rtTube);

    // Flange rings along resting tube
    for (const fx of [-0.45, 0.08, 0.52]) {
      const fl = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.03, 20), this.mats.steelDark);
      fl.rotation.z = Math.PI / 2;
      fl.position.set(fx, 1.28, 0);
      g.add(fl);
    }

    // Square Extrusion Head 55x55 mm on far left end
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.11), this.mats.steelDark);
    head.position.set(-0.72, 1.28, 0);
    g.add(head);

    // Animated Extruded 55x55 mm Margarine Block!
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.075, 0.075), this.mats.product);
    bar.position.set(-0.92, 1.28, 0);
    bar.castShadow = true;
    g.add(bar);
    this.parts.extrudedBar = bar;

    // Manual Wire Cutter handle frame
    const cutter = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.18, 0.14), this.mats.warmRed);
    cutter.position.set(-0.81, 1.38, 0);
    g.add(cutter);
    this.parts.wireCutter = cutter;

    // Kieselmann V001 Change-over valve hub
    const vHub = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 16), this.mats.nordBlue);
    vHub.position.set(0.65, 1.02, 0.35);
    g.add(vHub);
    this.parts.valveIndicator = vHub;

    // WHITE INSULATED FLEXIBLE HOSE ("Ống màu trắng") curving down into White Bucket!
    const hoseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.65, 1.02, 0.35),
      new THREE.Vector3(-0.22, 1.08, 0.45),
      new THREE.Vector3(-0.68, 0.96, 0.42),
      new THREE.Vector3(-0.78, 0.56, 0.32),
    ]);
    const hoseGeo = new THREE.TubeGeometry(hoseCurve, 32, 0.045, 14, false);
    const hoseMesh = new THREE.Mesh(hoseGeo, this.mats.whiteHose);
    hoseMesh.castShadow = true;
    g.add(hoseMesh);

    // White collection bucket on the floor (exact photo match!)
    const bucket = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.18, 0.44, 24, 1, true),
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, side: THREE.DoubleSide, roughness: 0.5 })
    );
    bucket.position.set(-0.78, 0.22, 0.32);
    bucket.castShadow = true;
    g.add(bucket);

    // Product fill inside bucket
    const fill = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.17, 0.24, 20), this.mats.product);
    fill.position.set(-0.78, 0.14, 0.32);
    g.add(fill);
    this.parts.bucketFill = fill;

    // Animated stream pouring from white hose into bucket
    const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.34, 12), this.mats.product);
    stream.position.set(-0.78, 0.38, 0.32);
    g.add(stream);
    this.parts.whiteStream = stream;

    this._tagClickable(g, 'resting');
    this.scene.add(g);
  }

  _buildPipingAndParticles() {
    // High-pressure flexible hoses connecting Right -> Left (Prep -> HPP -> SSHE1 -> PRM1 -> SSHE2 -> PRM2 -> Homog)
    const pipePaths = [
      // Prep -> HPP
      [new THREE.Vector3(3.1, 0.34, 0.25), new THREE.Vector3(3.1, 0.32, 0.8), new THREE.Vector3(2.85, 0.32, 1.35)],
      // HPP -> SSHE 1
      [new THREE.Vector3(2.65, 0.32, 1.35), new THREE.Vector3(1.8, 0.45, 0.9), new THREE.Vector3(1.05, 1.24, 0.48)],
      // SSHE 1 -> PRM 1
      [new THREE.Vector3(1.05, 1.24, 0.48), new THREE.Vector3(0.7, 1.48, 0.62), new THREE.Vector3(0.35, 1.24, 0.56)],
      // PRM 1 -> SSHE 2
      [new THREE.Vector3(0.35, 1.24, 0.56), new THREE.Vector3(0.0, 1.48, 0.62), new THREE.Vector3(-0.35, 1.24, 0.48)],
      // SSHE 2 -> PRM 2
      [new THREE.Vector3(-0.35, 1.24, 0.48), new THREE.Vector3(-0.7, 1.48, 0.62), new THREE.Vector3(-1.05, 1.24, 0.56)],
      // PRM 2 -> Homogenizer
      [new THREE.Vector3(-1.05, 1.24, 0.56), new THREE.Vector3(-1.72, 1.15, 0.48), new THREE.Vector3(-2.22, 0.94, 0.37)],
    ];

    const pipeMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.82, roughness: 0.25 });
    for (const pts of pipePaths) {
      const curve = new THREE.CatmullRomCurve3(pts);
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 22, 0.022, 10, false), pipeMat);
      mesh.castShadow = true;
      this.scene.add(mesh);
    }

    // Master continuous particle spline from Prep -> Homogenizer -> V001
    this.mainSpline = new THREE.CatmullRomCurve3([
      new THREE.Vector3(3.35, 0.34, 0.25),
      new THREE.Vector3(2.85, 0.32, 1.35),
      new THREE.Vector3(1.85, 0.55, 0.85),
      new THREE.Vector3(1.05, 1.24, 0.48),
      new THREE.Vector3(0.7, 1.48, 0.62),
      new THREE.Vector3(0.35, 1.24, 0.56),
      new THREE.Vector3(0.0, 1.48, 0.62),
      new THREE.Vector3(-0.35, 1.24, 0.48),
      new THREE.Vector3(-0.7, 1.48, 0.62),
      new THREE.Vector3(-1.05, 1.24, 0.56),
      new THREE.Vector3(-1.75, 1.15, 0.48),
      new THREE.Vector3(-2.35, 0.94, 0.35),
      new THREE.Vector3(-2.5, 1.02, 0.1),
    ]);

    // Glowing product flow particles travelling Right -> Left
    const pGeo = new THREE.SphereGeometry(0.036, 10, 10);
    for (let i = 0; i < 34; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
      const sphere = new THREE.Mesh(pGeo, mat);
      this.scene.add(sphere);
      this.parts.flowParticles.push({ mesh: sphere, mat, offset: i / 34 });
    }
  }

  _bindInteraction() {
    let downX = 0;
    let downY = 0;
    this.renderer.domElement.addEventListener('pointerdown', (e) => {
      downX = e.clientX;
      downY = e.clientY;
    });
    this.renderer.domElement.addEventListener('pointerup', (e) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hits = this.raycaster.intersectObjects(this.clickableMeshes, false);
      if (hits.length > 0 && hits[0].object.userData.eqId) {
        if (this.onSelectEquipment) this.onSelectEquipment(hits[0].object.userData.eqId);
      }
    });
  }

  setXray(enabled) {
    this.xray = enabled;
    const shellOp = enabled ? 0.24 : 1.0;
    const cabOp = enabled ? 0.22 : 1.0;
    this.parts.ssheShells.forEach((m) => (m.opacity = shellOp));
    this.parts.prmShells.forEach((m) => (m.opacity = shellOp));
    this.parts.cabinetPanels.forEach((mesh) => {
      if (mesh.material) mesh.material.opacity = cabOp;
    });
  }

  setCameraPreset(preset) {
    const map = {
      overview: { pos: [0.3, 2.35, 6.9], target: [0.1, 0.95, 0.1] },
      prep: { pos: [4.6, 1.9, 3.6], target: [3.2, 0.75, 0.45] },
      nexus: { pos: [0.1, 1.85, 3.1], target: [0.0, 1.2, 0.1] },
      outlet: { pos: [-3.2, 1.75, 3.1], target: [-2.85, 0.95, 0.05] },
      co2: { pos: [0.2, 1.45, -3.5], target: [0.0, 0.65, -0.05] },
    };
    const cfg = map[preset] || map.overview;
    this.camera.position.set(...cfg.pos);
    this.controls.target.set(...cfg.target);
    this.controls.update();
  }

  resize() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (w === 0 || h === 0) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  render(dt) {
    const s = this.engine.state;
    const p = this.engine.pv;
    if (this.engine.running) this.animTime += dt * this.engine.simSpeed;

    const flowVel = p.hppFlowActual > 1 ? Math.max(0.3, p.hppFlowActual / 110) : 0;

    // 1. Agitators & Tank Liquid Levels
    if (!s.eStop && s.prepAgitator1On && this.parts.agitator1) {
      this.parts.agitator1.rotation.y += dt * 4.0;
    }
    if (!s.eStop && s.prepAgitator2On && this.parts.agitator2) {
      this.parts.agitator2.rotation.y += dt * 11.0;
    }
    if (this.parts.tank1Liquid) {
      const sc1 = Math.max(0.2, s.tank1Level / 100);
      this.parts.tank1Liquid.scale.y = sc1;
      this.parts.tank1Liquid.material.color.set(s.cipMode ? '#e879f9' : '#f59e0b');
    }
    if (this.parts.tank2Liquid) {
      const sc2 = Math.max(0.2, s.tank2Level / 100);
      this.parts.tank2Liquid.scale.y = sc2;
      this.parts.tank2Liquid.material.color.set(s.cipMode ? '#e879f9' : '#f59e0b');
    }

    // 2. HPP 3-Piston Crankshaft animation
    this.parts.hppPistons.forEach((pist, i) => {
      const stroke =
        s.hppOn && !s.eStop ? Math.sin(this.animTime * (4 + flowVel * 4) + (i * Math.PI * 2) / 3) * 0.04 : 0;
      pist.position.x = -0.41 + stroke;
    });

    // 3. SSHE Rotors, Scraper Blades & CO2 / Hot Gas Jackets
    this.parts.ssheRotors.forEach((rot, idx) => {
      const on = (idx === 0 ? s.sshe1MotorOn : s.sshe2MotorOn) && !s.eStop && s.cipJogActive;
      const rpm = idx === 0 ? s.sshe1Rpm : s.sshe2Rpm;
      if (on) rot.rotation.z -= dt * (rpm / 60) * 0.8;
    });
    this.parts.ssheJackets.forEach((jMat, idx) => {
      const cool = (idx === 0 ? s.sshe1CoolOn : s.sshe2CoolOn) && s.co2CompOn && !s.eStop && !s.cipMode;
      const hot = idx === 0 ? s.sshe1HotGas : s.sshe2HotGas;
      if (hot) {
        jMat.color.setHex(0xf97316);
        jMat.emissive.setHex(0xc2410c);
        jMat.opacity = 0.55;
      } else if (cool) {
        jMat.color.setHex(0x0ea5e9);
        jMat.emissive.setHex(0x0284c7);
        jMat.opacity = 0.48;
      } else {
        jMat.color.setHex(0x475569);
        jMat.emissive.setHex(0x000000);
        jMat.opacity = 0.2;
      }
    });

    // 4. PRM Pin Rotors
    this.parts.prmRotors.forEach((rot, idx) => {
      const on = (idx === 0 ? s.prm1MotorOn : s.prm2MotorOn) && !s.eStop && s.cipJogActive;
      const rpm = idx === 0 ? s.prm1Rpm : s.prm2Rpm;
      if (on) rot.rotation.z -= dt * (rpm / 60) * 0.7;
    });

    // 5. Overhead Signal Tower Lights
    const hasCrit = this.engine.alarms.some((a) => a.group === 'A');
    const hasWarn = this.engine.alarms.some((a) => a.group === 'B') || s.sshe1HotGas || s.sshe2HotGas;
    this.parts.signalLights.red.emissiveIntensity = hasCrit ? 1.8 : 0.08;
    this.parts.signalLights.amber.emissiveIntensity = hasWarn ? 1.5 : 0.08;
    this.parts.signalLights.green.emissiveIntensity = !s.eStop && flowVel > 0 ? 1.5 : 0.08;

    // 6. Product color & Outlet Routing (Resting Tube Extrusion vs White Hose Pouring)
    this.mats.product.color.set(p.productColorHex || '#f5d76e');
    const useResting = s.outletRoute === 'resting';

    if (this.parts.extrudedBar) {
      this.parts.extrudedBar.visible = useResting && flowVel > 0 && !s.cipMode;
      const extScale = 0.35 + p.extrusionProgress * 1.1;
      this.parts.extrudedBar.scale.x = extScale;
      this.parts.extrudedBar.position.x = -0.8 - extScale * 0.14;
    }
    if (this.parts.wireCutter) {
      this.parts.wireCutter.position.y = useResting && p.extrusionProgress > 0.88 ? 1.24 : 1.38;
    }
    if (this.parts.whiteStream) {
      this.parts.whiteStream.visible = !useResting && flowVel > 0;
    }
    if (this.parts.bucketFill) {
      const bScale = !useResting ? 0.5 + ((p.totalProducedKg * 3) % 0.85) : 0.25;
      this.parts.bucketFill.scale.y = bScale;
      this.parts.bucketFill.position.y = 0.04 + bScale * 0.11;
    }

    // 7. Animated Product Particles along Right -> Left 3D Spline
    const startCol = new THREE.Color(s.cipMode ? '#e879f9' : '#f59e0b');
    const endCol = new THREE.Color(p.productColorHex || '#f5d76e');
    for (const fp of this.parts.flowParticles) {
      fp.mesh.visible = flowVel > 0.05;
      if (flowVel > 0.05) {
        const raw = fp.offset + this.animTime * flowVel * 0.14;
        const u = Number.isFinite(raw) ? ((raw % 1) + 1) % 1 : fp.offset;
        this.mainSpline.getPointAt(Math.min(0.9999, u), fp.mesh.position);
        fp.mat.color.copy(startCol).lerp(endCol, u);
      }
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }
}
