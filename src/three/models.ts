import * as THREE from 'three';
import { createBrushedMetalTexture, createGridPlateTexture } from './textures';
import type { Model3DType } from '../types';

export interface ModelRuntimeParams {
  paramA: number;
  paramB: number;
  explode: number;
  activeStep: number;
  isPlaying: boolean;
  isDark: boolean;
}

export interface BuiltRig {
  group: THREE.Group;
  interactiveMeshes: THREE.Object3D[];
  animate: (elapsed: number, delta: number, params: ModelRuntimeParams) => void;
  updateTheme: (isDark: boolean) => void;
  dispose: () => void;
}

interface ExplodableItem {
  obj: THREE.Object3D;
  basePos: THREE.Vector3;
  explodeOffset: THREE.Vector3;
}

function registerInteractive(
  mesh: THREE.Object3D,
  label: string,
  info: string,
  list: THREE.Object3D[]
) {
  mesh.userData.partLabel = label;
  mesh.userData.partInfo = info;
  mesh.layers.enable(1);
  list.push(mesh);
}

function createArrowAssembly(color: number, length: number, radius = 0.045): THREE.Group {
  const arrow = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.25,
    metalness: 0.35,
    emissive: color,
    emissiveIntensity: 0.18,
  });
  const shaftLen = Math.max(0.2, length - 0.24);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, shaftLen, 16), mat);
  shaft.position.y = shaftLen / 2;
  shaft.castShadow = true;

  const head = new THREE.Mesh(new THREE.ConeGeometry(radius * 2.3, 0.26, 20), mat);
  head.position.y = shaftLen + 0.13;
  head.castShadow = true;

  arrow.add(shaft, head);
  return arrow;
}

function disposeGroupResources(group: THREE.Group, extraTextures: THREE.Texture[] = []) {
  group.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const m = child as THREE.Mesh;
      m.geometry.dispose();
      if (Array.isArray(m.material)) {
        m.material.forEach((mat) => mat.dispose());
      } else if (m.material) {
        m.material.dispose();
      }
    }
  });
  extraTextures.forEach((t) => t.dispose());
}

function buildCalculusRig(isSoftwareGl: boolean, maxAnisotropy: number, isDark: boolean): BuiltRig {
  const group = new THREE.Group();
  const interactiveMeshes: THREE.Object3D[] = [];
  const explodables: ExplodableItem[] = [];
  const textures: THREE.Texture[] = [];

  // 1. Calibrated Base Pedestal
  const gridTex = createGridPlateTexture(isDark, maxAnisotropy);
  textures.push(gridTex);
  const baseMat = new THREE.MeshStandardMaterial({
    map: gridTex,
    roughness: 0.72,
    metalness: 0.1,
  });
  const basePlate = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.14, 5.6), baseMat);
  basePlate.position.set(0, 0.07, 0);
  basePlate.receiveShadow = true;
  registerInteractive(basePlate, 'Coordinate Domain Plane', 'Calibrated X-Z input plane (-2.5 to +2.5)', interactiveMeshes);
  group.add(basePlate);
  explodables.push({ obj: basePlate, basePos: basePlate.position.clone(), explodeOffset: new THREE.Vector3(0, -0.5, 0) });

  // 2. Brushed Alloy Frame Ring
  const alloyMat = new THREE.MeshPhysicalMaterial({
    color: 0x334155,
    metalness: 0.85,
    roughness: 0.22,
    clearcoat: 0.6,
  });
  const frame = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.1, 5.8), alloyMat);
  frame.position.set(0, 0.02, 0);
  group.add(frame);

  // 3. Parametric Surface Mesh (36x36 grid)
  const segs = 36;
  const surfGeo = new THREE.PlaneGeometry(4.8, 4.8, segs, segs);
  surfGeo.rotateX(-Math.PI / 2);
  const count = surfGeo.attributes.position.count;
  const colors = new Float32Array(count * 3);
  surfGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const surfMat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.35,
    metalness: 0.15,
    clearcoat: 0.45,
    side: THREE.DoubleSide,
  });
  const surfaceMesh = new THREE.Mesh(surfGeo, surfMat);
  surfaceMesh.position.set(0, 1.35, 0);
  surfaceMesh.castShadow = true;
  surfaceMesh.receiveShadow = true;
  registerInteractive(surfaceMesh, '3D Function Surface z = f(x, y)', 'Height & color gradient map function output values', interactiveMeshes);
  group.add(surfaceMesh);
  explodables.push({ obj: surfaceMesh, basePos: surfaceMesh.position.clone(), explodeOffset: new THREE.Vector3(0, 0.35, 0) });

  // 4. Surface Wireframe Contour Overlay
  const wireMat = new THREE.MeshBasicMaterial({
    color: isDark ? 0x38bdf8 : 0x1d4ed8,
    wireframe: true,
    transparent: true,
    opacity: 0.22,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const wireMesh = new THREE.Mesh(surfGeo, wireMat);
  wireMesh.position.copy(surfaceMesh.position);
  group.add(wireMesh);
  explodables.push({ obj: wireMesh, basePos: wireMesh.position.clone(), explodeOffset: new THREE.Vector3(0, 0.35, 0) });

  // 5. Tangent Plane Disc & Normal Vector
  const tangentGroup = new THREE.Group();
  const tangentMat = new THREE.MeshPhysicalMaterial({
    color: 0xf59e0b,
    roughness: 0.12,
    metalness: 0.05,
    transmission: isSoftwareGl ? 0 : 0.72,
    transparent: true,
    opacity: isSoftwareGl ? 0.45 : 0.85,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const tangentDisc = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.03, 1.3), tangentMat);
  registerInteractive(tangentDisc, 'Tangent Plane Approximation', 'Linear approximation plane defined by partial derivatives ∂z/∂x and ∂z/∂y', interactiveMeshes);
  tangentGroup.add(tangentDisc);

  const normalArrow = createArrowAssembly(0xf59e0b, 1.15, 0.035);
  registerInteractive(normalArrow, 'Surface Normal Vector', 'Perpendicular vector showing surface orientation & gradient direction', interactiveMeshes);
  tangentGroup.add(normalArrow);

  const probeSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 24, 24),
    new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xf59e0b, emissiveIntensity: 0.6, roughness: 0.15 })
  );
  registerInteractive(probeSphere, 'Gradient Probe Point', 'Active evaluation point (x₀, y₀, f(x₀, y₀)) sliding along the curve', interactiveMeshes);
  tangentGroup.add(probeSphere);

  tangentGroup.position.set(0, 1.35, 0);
  group.add(tangentGroup);
  explodables.push({ obj: tangentGroup, basePos: tangentGroup.position.clone(), explodeOffset: new THREE.Vector3(0, 1.05, 0) });

  // 6. Vertical Axis Pole
  const axisMat = new THREE.MeshStandardMaterial({ color: 0x10b981, metalness: 0.5, roughness: 0.25 });
  const zAxis = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 3.1, 12), axisMat);
  zAxis.position.set(0, 1.55, 0);
  registerInteractive(zAxis, 'Output Axis (Z / f(x,y))', 'Vertical axis measuring equation output magnitude', interactiveMeshes);
  group.add(zAxis);

  const evalHeight = (x: number, z: number, a: number, b: number) => {
    return a * 0.28 * Math.sin(x * 1.45 * b) * Math.cos(z * 1.45 * b) + (a - 0.8) * 0.14 * (x * x - z * z * 0.5);
  };

  let lastA = -1;
  let lastB = -1;
  const tmpColor = new THREE.Color();

  const updateSurface = (a: number, b: number) => {
    if (Math.abs(a - lastA) < 0.005 && Math.abs(b - lastB) < 0.005) return;
    lastA = a;
    lastB = b;
    const posAttr = surfGeo.attributes.position as THREE.BufferAttribute;
    const colAttr = surfGeo.attributes.color as THREE.BufferAttribute;
    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vz = posAttr.getZ(i);
      const vy = evalHeight(vx, vz, a, b);
      posAttr.setY(i, vy);
      const norm = THREE.MathUtils.clamp((vy + 1.0) / 2.0, 0, 1);
      tmpColor.setHSL(0.62 - norm * 0.48, 0.78, 0.48 + norm * 0.12);
      colAttr.setXYZ(i, tmpColor.r, tmpColor.g, tmpColor.b);
    }
    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
    surfGeo.computeVertexNormals();
  };

  updateSurface(1.0, 1.0);

  return {
    group,
    interactiveMeshes,
    animate: (elapsed, delta, params) => {
      updateSurface(params.paramA, params.paramB);
      const t = params.isPlaying ? elapsed : params.activeStep * 1.1;
      const px = Math.cos(t * 0.75) * 1.15;
      const pz = Math.sin(t * 0.55) * 1.15;
      const py = evalHeight(px, pz, params.paramA, params.paramB);

      const eps = 0.05;
      const dx = (evalHeight(px + eps, pz, params.paramA, params.paramB) - evalHeight(px - eps, pz, params.paramA, params.paramB)) / (2 * eps);
      const dz = (evalHeight(px, pz + eps, params.paramA, params.paramB) - evalHeight(px, pz - eps, params.paramA, params.paramB)) / (2 * eps);

      const dampFactor = 1 - Math.exp(-8 * delta);
      tangentGroup.position.x = THREE.MathUtils.lerp(tangentGroup.position.x, px, dampFactor);
      tangentGroup.position.z = THREE.MathUtils.lerp(tangentGroup.position.z, pz, dampFactor);
      const targetY = 1.35 + py + params.explode * 1.05;
      tangentGroup.position.y = THREE.MathUtils.lerp(tangentGroup.position.y, targetY, dampFactor);

      const normal = new THREE.Vector3(-dx, 1, -dz).normalize();
      tangentGroup.quaternion.slerp(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal), dampFactor);

      for (const item of explodables) {
        if (item.obj === tangentGroup) continue;
        const tx = item.basePos.x + item.explodeOffset.x * params.explode;
        const ty = item.basePos.y + item.explodeOffset.y * params.explode;
        const tz = item.basePos.z + item.explodeOffset.z * params.explode;
        item.obj.position.x = THREE.MathUtils.damp(item.obj.position.x, tx, 7, delta);
        item.obj.position.y = THREE.MathUtils.damp(item.obj.position.y, ty, 7, delta);
        item.obj.position.z = THREE.MathUtils.damp(item.obj.position.z, tz, 7, delta);
      }
    },
    updateTheme: (dark) => {
      const nextTex = createGridPlateTexture(dark, maxAnisotropy);
      baseMat.map?.dispose();
      baseMat.map = nextTex;
      baseMat.needsUpdate = true;
      textures[0] = nextTex;
      wireMat.color.setHex(dark ? 0x38bdf8 : 0x1d4ed8);
    },
    dispose: () => disposeGroupResources(group, textures),
  };
}

function buildPhysicsRig(_isSoftwareGl: boolean, maxAnisotropy: number, _isDark: boolean): BuiltRig {
  const group = new THREE.Group();
  const interactiveMeshes: THREE.Object3D[] = [];
  const explodables: ExplodableItem[] = [];
  const textures: THREE.Texture[] = [];

  const steelTex = createBrushedMetalTexture('#64748b', maxAnisotropy);
  textures.push(steelTex);

  // 1. Machined Base Platform
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.75,
    roughness: 0.3,
  });
  const base = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.24, 2.8), baseMat);
  base.position.set(0, 0.12, 0);
  base.receiveShadow = true;
  base.castShadow = true;
  registerInteractive(base, 'Lab Optical Rail Base', 'Rigid reference frame supporting the inclined plane assembly', interactiveMeshes);
  group.add(base);

  // 2. Hinge Pivot Assembly
  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0xd97706,
    metalness: 0.9,
    roughness: 0.2,
    clearcoat: 0.5,
  });
  const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 2.2, 24), brassMat);
  hinge.rotation.x = Math.PI / 2;
  hinge.position.set(-2.1, 0.34, 0);
  hinge.castShadow = true;
  registerInteractive(hinge, 'Calibrated Angle Pivot (θ)', 'Hinge adjusting incline slope angle θ from 10° to 48°', interactiveMeshes);
  group.add(hinge);

  // 3. Pivoting Ramp Group
  const rampPivot = new THREE.Group();
  rampPivot.position.set(-2.1, 0.34, 0);
  group.add(rampPivot);

  const rampMat = new THREE.MeshStandardMaterial({
    map: steelTex,
    color: 0x94a3b8,
    metalness: 0.6,
    roughness: 0.35,
  });
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.14, 1.8), rampMat);
  ramp.position.set(2.3, 0, 0);
  ramp.castShadow = true;
  ramp.receiveShadow = true;
  registerInteractive(ramp, 'Inclined Track Surface', 'Friction coefficient μ surface along which mass m accelerates', interactiveMeshes);
  rampPivot.add(ramp);

  // 4. Sliding Mass Block + Force Vector Arrows
  const blockGroup = new THREE.Group();
  blockGroup.position.set(2.3, 0.42, 0);
  rampPivot.add(blockGroup);

  const blockMat = new THREE.MeshPhysicalMaterial({
    color: 0x2563eb,
    metalness: 0.25,
    roughness: 0.25,
    clearcoat: 0.8,
  });
  const block = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.66, 0.82), blockMat);
  block.castShadow = true;
  registerInteractive(block, 'Test Mass (m)', 'Rigid body experiencing gravity, normal, and friction forces', interactiveMeshes);
  blockGroup.add(block);

  // Weight Anchor Cap on block
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.12, 20), brassMat);
  cap.position.set(0, 0.39, 0);
  blockGroup.add(cap);

  // Normal Force Vector (+Y in ramp frame)
  const normalVec = createArrowAssembly(0x10b981, 1.35);
  normalVec.position.set(0, 0.45, 0);
  registerInteractive(normalVec, 'Normal Force (N = mg cos θ)', 'Perpendicular support force exerted by the ramp', interactiveMeshes);
  blockGroup.add(normalVec);
  explodables.push({ obj: normalVec, basePos: normalVec.position.clone(), explodeOffset: new THREE.Vector3(0, 0.6, 0) });

  // Friction Force Vector (-X along ramp)
  const frictionVec = createArrowAssembly(0xf59e0b, 1.0);
  frictionVec.rotation.z = Math.PI / 2;
  frictionVec.position.set(-0.45, 0, 0);
  registerInteractive(frictionVec, 'Friction Force (f = μN)', 'Opposes sliding motion parallel to the ramp surface', interactiveMeshes);
  blockGroup.add(frictionVec);
  explodables.push({ obj: frictionVec, basePos: frictionVec.position.clone(), explodeOffset: new THREE.Vector3(-0.5, 0.2, 0) });

  // Net Down-Slope Component (+X along ramp)
  const netVec = createArrowAssembly(0xef4444, 1.25);
  netVec.rotation.z = -Math.PI / 2;
  netVec.position.set(0.45, 0, 0);
  registerInteractive(netVec, 'Parallel Gravity (mg sin θ)', 'Component pulling the mass down the incline', interactiveMeshes);
  blockGroup.add(netVec);
  explodables.push({ obj: netVec, basePos: netVec.position.clone(), explodeOffset: new THREE.Vector3(0.5, 0.2, 0) });

  // Vertical Gravity Vector (world -Y)
  const gravityHolder = new THREE.Group();
  const gravityVec = createArrowAssembly(0x38bdf8, 1.45);
  gravityVec.rotation.z = Math.PI;
  registerInteractive(gravityVec, 'Gravitational Force (W = mg)', 'Always points vertically downward toward Earth center', interactiveMeshes);
  gravityHolder.add(gravityVec);
  blockGroup.add(gravityHolder);

  // 5. Support Piston Rod
  const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.9, 16), rampMat);
  piston.position.set(1.9, 1.0, 0);
  piston.castShadow = true;
  registerInteractive(piston, 'Hydraulic Elevation Strut', 'Supports the inclined plane at the selected angle θ', interactiveMeshes);
  group.add(piston);

  let slidePos = 1.6;

  return {
    group,
    interactiveMeshes,
    animate: (_elapsed, delta, params) => {
      const targetAngle = THREE.MathUtils.clamp(0.2 + params.paramA * 0.35, 0.16, 0.78);
      rampPivot.rotation.z = THREE.MathUtils.damp(rampPivot.rotation.z, targetAngle, 7, delta);
      gravityHolder.rotation.z = -rampPivot.rotation.z;

      const sinT = Math.sin(rampPivot.rotation.z);
      const cosT = Math.cos(rampPivot.rotation.z);
      const mu = THREE.MathUtils.clamp(params.paramB * 0.35, 0.05, 0.7);
      const accel = Math.max(0, sinT - mu * cosT) * 2.2;

      if (params.isPlaying) {
        slidePos += (0.4 + accel) * delta;
        if (slidePos > 3.9) slidePos = 1.0;
      } else {
        slidePos = THREE.MathUtils.damp(slidePos, 1.5 + params.activeStep * 0.45, 6, delta);
      }

      blockGroup.position.x = slidePos;
      normalVec.scale.y = THREE.MathUtils.damp(normalVec.scale.y, 0.65 + cosT * 0.55, 8, delta);
      netVec.scale.y = THREE.MathUtils.damp(netVec.scale.y, 0.45 + sinT * 1.15, 8, delta);
      frictionVec.scale.y = THREE.MathUtils.damp(frictionVec.scale.y, 0.4 + mu * 0.9, 8, delta);

      const tipY = 0.34 + Math.sin(rampPivot.rotation.z) * 4.0;
      piston.scale.y = Math.max(0.25, tipY / 1.9);
      piston.position.y = tipY / 2;
      piston.position.x = -2.1 + Math.cos(rampPivot.rotation.z) * 4.0;

      for (const item of explodables) {
        item.obj.position.x = THREE.MathUtils.damp(item.obj.position.x, item.basePos.x + item.explodeOffset.x * params.explode, 7, delta);
        item.obj.position.y = THREE.MathUtils.damp(item.obj.position.y, item.basePos.y + item.explodeOffset.y * params.explode, 7, delta);
      }
    },
    updateTheme: () => {},
    dispose: () => disposeGroupResources(group, textures),
  };
}

function buildChemistryRig(isSoftwareGl: boolean, _maxAnisotropy: number, _isDark: boolean): BuiltRig {
  const group = new THREE.Group();
  const interactiveMeshes: THREE.Object3D[] = [];
  const explodables: ExplodableItem[] = [];

  // 1. Atomic Pedestal Base
  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 1.7, 0.22, 32),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.75, roughness: 0.28 })
  );
  pedestal.position.set(0, 0.11, 0);
  pedestal.receiveShadow = true;
  group.add(pedestal);

  // 2. Nucleus Cluster (Protons + Neutrons)
  const nucleusGroup = new THREE.Group();
  nucleusGroup.position.set(0, 2.0, 0);
  group.add(nucleusGroup);

  const protonMat = new THREE.MeshPhysicalMaterial({
    color: 0xef4444,
    roughness: 0.22,
    metalness: 0.15,
    clearcoat: 0.8,
  });
  const neutronMat = new THREE.MeshPhysicalMaterial({
    color: 0x64748b,
    roughness: 0.5,
    metalness: 0.2,
  });

  const offsets = [
    [0, 0, 0],
    [0.2, 0.16, 0.1],
    [-0.18, 0.15, -0.14],
    [0.14, -0.19, -0.12],
    [-0.17, -0.15, 0.18],
    [0.0, 0.22, -0.16],
    [0.19, -0.05, 0.2],
  ];
  offsets.forEach(([x, y, z], idx) => {
    const nucleon = new THREE.Mesh(new THREE.SphereGeometry(0.21, 24, 24), idx % 2 === 0 ? protonMat : neutronMat);
    nucleon.position.set(x, y, z);
    nucleon.castShadow = true;
    registerInteractive(
      nucleon,
      idx % 2 === 0 ? 'Proton (+1 Charge)' : 'Neutron (Neutral Mass)',
      'Bound inside the atomic nucleus by the strong nuclear force',
      interactiveMeshes
    );
    nucleusGroup.add(nucleon);
    explodables.push({
      obj: nucleon,
      basePos: nucleon.position.clone(),
      explodeOffset: new THREE.Vector3(x * 2.2, y * 2.2, z * 2.2),
    });
  });

  // 3. Three Orbital Shells & Electrons
  const shellConfigs = [
    { radius: 1.15, tiltX: 0.35, tiltZ: 0.2, speed: 2.1, electrons: 2, color: 0x38bdf8, label: 'K-Shell (n=1 Orbital)' },
    { radius: 1.85, tiltX: -0.55, tiltZ: 0.45, speed: 1.35, electrons: 4, color: 0x3b82f6, label: 'L-Shell (n=2 Valence)' },
    { radius: 2.45, tiltX: 0.8, tiltZ: -0.6, speed: 0.9, electrons: 3, color: 0x10b981, label: 'M-Shell (n=3 Excited)' },
  ];

  const electronGroups: Array<{ orbit: THREE.Group; speed: number; radius: number; nodes: THREE.Mesh[] }> = [];

  shellConfigs.forEach((cfg, idx) => {
    const orbitGroup = new THREE.Group();
    orbitGroup.position.set(0, 2.0, 0);
    orbitGroup.rotation.set(cfg.tiltX, 0, cfg.tiltZ);
    group.add(orbitGroup);

    const ringMat = new THREE.MeshPhysicalMaterial({
      color: cfg.color,
      roughness: 0.15,
      metalness: 0.7,
      transmission: isSoftwareGl ? 0 : 0.35,
      transparent: true,
      opacity: 0.82,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(cfg.radius, 0.028, 16, 80), ringMat);
    ring.rotation.x = Math.PI / 2;
    registerInteractive(ring, cfg.label, `Quantized energy shell at radius r = ${(idx + 1) * 0.53} Å`, interactiveMeshes);
    orbitGroup.add(ring);

    const nodes: THREE.Mesh[] = [];
    for (let e = 0; e < cfg.electrons; e++) {
      const eMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: cfg.color,
        emissiveIntensity: 0.85,
        roughness: 0.1,
      });
      const electron = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 20), eMat);
      registerInteractive(electron, `Electron (${cfg.label})`, 'Negatively charged lepton orbiting in quantized energy state', interactiveMeshes);
      orbitGroup.add(electron);
      nodes.push(electron);
    }

    explodables.push({
      obj: orbitGroup,
      basePos: orbitGroup.position.clone(),
      explodeOffset: new THREE.Vector3(0, (idx - 1) * 0.8, 0),
    });

    electronGroups.push({ orbit: orbitGroup, speed: cfg.speed, radius: cfg.radius, nodes });
  });

  return {
    group,
    interactiveMeshes,
    animate: (elapsed, delta, params) => {
      const t = params.isPlaying ? elapsed * params.paramB : params.activeStep * 0.9;
      nucleusGroup.rotation.y = t * 0.45;
      nucleusGroup.rotation.x = Math.sin(t * 0.4) * 0.2;

      electronGroups.forEach((eg, idx) => {
        const scale = 0.75 + params.paramA * 0.28;
        eg.orbit.scale.setScalar(THREE.MathUtils.damp(eg.orbit.scale.x, scale, 7, delta));
        eg.orbit.rotation.y = t * (0.2 + idx * 0.12);
        eg.nodes.forEach((el, eIdx) => {
          const angle = t * eg.speed + (eIdx * Math.PI * 2) / eg.nodes.length;
          el.position.set(Math.cos(angle) * eg.radius, 0, Math.sin(angle) * eg.radius);
        });
      });

      for (const item of explodables) {
        item.obj.position.x = THREE.MathUtils.damp(item.obj.position.x, item.basePos.x + item.explodeOffset.x * params.explode, 7, delta);
        item.obj.position.y = THREE.MathUtils.damp(item.obj.position.y, item.basePos.y + item.explodeOffset.y * params.explode, 7, delta);
        item.obj.position.z = THREE.MathUtils.damp(item.obj.position.z, item.basePos.z + item.explodeOffset.z * params.explode, 7, delta);
      }
    },
    updateTheme: () => {},
    dispose: () => disposeGroupResources(group),
  };
}

function buildGeometryRig(isSoftwareGl: boolean, _maxAnisotropy: number, _isDark: boolean): BuiltRig {
  const group = new THREE.Group();
  const interactiveMeshes: THREE.Object3D[] = [];
  const explodables: ExplodableItem[] = [];

  // 1. Base Plinth
  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(1.75, 1.95, 0.22, 6),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.35 })
  );
  plinth.position.set(0, 0.11, 0);
  plinth.receiveShadow = true;
  group.add(plinth);

  const assembly = new THREE.Group();
  assembly.position.set(0, 1.95, 0);
  group.add(assembly);

  // 2. Outer Glass Cube Frame
  const glassCubeMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    roughness: 0.08,
    metalness: 0.05,
    transmission: isSoftwareGl ? 0 : 0.88,
    transparent: true,
    opacity: isSoftwareGl ? 0.32 : 0.9,
    ior: 1.5,
    thickness: 0.6,
    depthWrite: false,
  });
  const cubeGeo = new THREE.BoxGeometry(2.3, 2.3, 2.3);
  const glassCube = new THREE.Mesh(cubeGeo, glassCubeMat);
  glassCube.renderOrder = 2;
  registerInteractive(glassCube, 'Bounding Cube (V = s³)', 'Outer hexahedron showing side length s and spatial volume', interactiveMeshes);
  assembly.add(glassCube);

  const edgeLines = new THREE.LineSegments(
    new THREE.EdgesGeometry(cubeGeo),
    new THREE.LineBasicMaterial({ color: 0x0284c7 })
  );
  assembly.add(edgeLines);

  // 3. Inscribed Octahedron (Dual Solid)
  const octMat = new THREE.MeshPhysicalMaterial({
    color: 0xf59e0b,
    metalness: 0.88,
    roughness: 0.18,
    clearcoat: 0.7,
  });
  const octahedron = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), octMat);
  octahedron.castShadow = true;
  registerInteractive(octahedron, 'Dual Inscribed Octahedron', '8 triangular faces formed by connecting the face centers of the cube', interactiveMeshes);
  assembly.add(octahedron);
  explodables.push({ obj: octahedron, basePos: new THREE.Vector3(), explodeOffset: new THREE.Vector3(0, 1.35, 0) });

  // 4. Inner Core Sphere (Inscribed Radius r)
  const coreSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.62, 32, 32),
    new THREE.MeshPhysicalMaterial({ color: 0x10b981, metalness: 0.3, roughness: 0.25, clearcoat: 1.0 })
  );
  registerInteractive(coreSphere, 'Inscribed Sphere (V = 4/3 πr³)', 'Maximum sphere tangent to every face of the surrounding polyhedron', interactiveMeshes);
  assembly.add(coreSphere);
  explodables.push({ obj: coreSphere, basePos: new THREE.Vector3(), explodeOffset: new THREE.Vector3(0, -1.15, 0) });

  // 5. Cross-Section Diagonal Plane
  const slicePlane = new THREE.Mesh(
    new THREE.PlaneGeometry(3.0, 2.3),
    new THREE.MeshStandardMaterial({
      color: 0xec4899,
      roughness: 0.3,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  slicePlane.rotation.y = Math.PI / 4;
  registerInteractive(slicePlane, 'Diagonal Cross-Section (√2 × s)', 'Plane slicing diagonally through opposite cube edges', interactiveMeshes);
  assembly.add(slicePlane);
  explodables.push({ obj: slicePlane, basePos: new THREE.Vector3(), explodeOffset: new THREE.Vector3(1.1, 0, 1.1) });

  // 6. 8 Corner Vertex Nodes (InstancedMesh)
  const vertexSphere = new THREE.SphereGeometry(0.11, 16, 16);
  const vertexMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, metalness: 0.7, roughness: 0.2 });
  const vertexNodes = new THREE.InstancedMesh(vertexSphere, vertexMat, 8);
  const dummy = new THREE.Object3D();
  let idx = 0;
  for (const sx of [-1.15, 1.15]) {
    for (const sy of [-1.15, 1.15]) {
      for (const sz of [-1.15, 1.15]) {
        dummy.position.set(sx, sy, sz);
        dummy.updateMatrix();
        vertexNodes.setMatrixAt(idx++, dummy.matrix);
      }
    }
  }
  vertexNodes.instanceMatrix.needsUpdate = true;
  vertexNodes.computeBoundingSphere();
  assembly.add(vertexNodes);

  return {
    group,
    interactiveMeshes,
    animate: (elapsed, delta, params) => {
      const t = params.isPlaying ? elapsed * params.paramB * 0.6 : params.activeStep * 0.7;
      assembly.rotation.y = t;
      assembly.rotation.x = Math.sin(t * 0.5) * 0.22;
      const s = 0.75 + params.paramA * 0.25;
      assembly.scale.setScalar(THREE.MathUtils.damp(assembly.scale.x, s, 7, delta));

      for (const item of explodables) {
        item.obj.position.x = THREE.MathUtils.damp(item.obj.position.x, item.basePos.x + item.explodeOffset.x * params.explode, 7, delta);
        item.obj.position.y = THREE.MathUtils.damp(item.obj.position.y, item.basePos.y + item.explodeOffset.y * params.explode, 7, delta);
        item.obj.position.z = THREE.MathUtils.damp(item.obj.position.z, item.basePos.z + item.explodeOffset.z * params.explode, 7, delta);
      }
    },
    updateTheme: () => {},
    dispose: () => disposeGroupResources(group),
  };
}

function buildAstronomyRig(_isSoftwareGl: boolean, _maxAnisotropy: number, _isDark: boolean): BuiltRig {
  const group = new THREE.Group();
  const interactiveMeshes: THREE.Object3D[] = [];
  const explodables: ExplodableItem[] = [];

  const orreryCenter = new THREE.Group();
  orreryCenter.position.set(0, 1.85, 0);
  group.add(orreryCenter);

  // 1. Central Star
  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(0.58, 32, 32),
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.95,
      roughness: 0.25,
    })
  );
  registerInteractive(sun, 'Central Star (Focal Mass M)', 'Gravitational center at one focus of each elliptical orbit', interactiveMeshes);
  orreryCenter.add(sun);

  const coronaRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.75, 0.02, 12, 64),
    new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.55 })
  );
  coronaRing.rotation.x = Math.PI / 2;
  orreryCenter.add(coronaRing);

  // 2. Three Planetary Orbits
  const planets = [
    { a: 1.2, b: 1.05, size: 0.16, color: 0x38bdf8, speed: 1.8, name: 'Inner Planet (Fast Orbit)', info: 'Smaller semi-major axis yields shorter orbital period (Kepler 3rd Law)' },
    { a: 1.95, b: 1.65, size: 0.24, color: 0x10b981, speed: 1.05, name: 'Habitable Planet + Moon', info: 'Sweeps equal orbital areas in equal times (Kepler 2nd Law)' },
    { a: 2.75, b: 2.35, size: 0.3, color: 0xf97316, speed: 0.62, name: 'Outer Ringed Giant', info: 'Planetary ring system held within Roche gravitational limit' },
  ];

  const planetAnchors: Array<{ mesh: THREE.Group; a: number; b: number; speed: number; moon?: THREE.Mesh }> = [];

  planets.forEach((p, idx) => {
    const orbitPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 72; i++) {
      const ang = (i / 72) * Math.PI * 2;
      orbitPts.push(new THREE.Vector3(Math.cos(ang) * p.a, 0, Math.sin(ang) * p.b));
    }
    const orbitLine = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(orbitPts),
      new THREE.LineBasicMaterial({ color: p.color, transparent: true, opacity: 0.45 })
    );
    orreryCenter.add(orbitLine);

    const pGroup = new THREE.Group();
    const pSphere = new THREE.Mesh(
      new THREE.SphereGeometry(p.size, 24, 24),
      new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.45, metalness: 0.15 })
    );
    pSphere.castShadow = true;
    registerInteractive(pSphere, p.name, p.info, interactiveMeshes);
    pGroup.add(pSphere);

    let moon: THREE.Mesh | undefined;
    if (idx === 1) {
      moon = new THREE.Mesh(
        new THREE.SphereGeometry(0.07, 16, 16),
        new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.7 })
      );
      registerInteractive(moon, 'Natural Satellite (Moon)', 'Orbits host planet via mutual gravitational attraction', interactiveMeshes);
      pGroup.add(moon);
    }

    if (idx === 2) {
      const saturnRing = new THREE.Mesh(
        new THREE.RingGeometry(0.38, 0.56, 36),
        new THREE.MeshStandardMaterial({ color: 0xfdba74, roughness: 0.6, side: THREE.DoubleSide })
      );
      saturnRing.rotation.x = Math.PI / 2.4;
      pGroup.add(saturnRing);
    }

    orreryCenter.add(pGroup);
    explodables.push({
      obj: orbitLine,
      basePos: new THREE.Vector3(),
      explodeOffset: new THREE.Vector3(0, (idx - 1) * 0.55, 0),
    });
    planetAnchors.push({ mesh: pGroup, a: p.a, b: p.b, speed: p.speed, moon });
  });

  // 3. Starfield InstancedMesh
  const starGeo = new THREE.SphereGeometry(0.028, 8, 8);
  const starMat = new THREE.MeshBasicMaterial({ color: 0x94a3b8 });
  const stars = new THREE.InstancedMesh(starGeo, starMat, 48);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 48; i++) {
    const theta = i * 2.39996;
    const rad = 3.2 + (i % 5) * 0.45;
    dummy.position.set(Math.cos(theta) * rad, ((i % 7) - 3) * 0.55, Math.sin(theta) * rad);
    dummy.updateMatrix();
    stars.setMatrixAt(i, dummy.matrix);
  }
  stars.instanceMatrix.needsUpdate = true;
  stars.computeBoundingSphere();
  orreryCenter.add(stars);

  return {
    group,
    interactiveMeshes,
    animate: (elapsed, delta, params) => {
      const t = params.isPlaying ? elapsed * params.paramB : params.activeStep * 1.1;
      sun.rotation.y = t * 0.35;
      const eccScale = 0.8 + params.paramA * 0.22;

      planetAnchors.forEach((pa, idx) => {
        const ang = t * pa.speed;
        const yOff = (idx - 1) * 0.55 * params.explode;
        pa.mesh.position.set(
          Math.cos(ang) * pa.a * eccScale,
          THREE.MathUtils.damp(pa.mesh.position.y, yOff, 7, delta),
          Math.sin(ang) * pa.b
        );
        if (pa.moon) {
          pa.moon.position.set(Math.cos(t * 4.2) * 0.44, 0.05, Math.sin(t * 4.2) * 0.44);
        }
      });

      for (const item of explodables) {
        item.obj.position.y = THREE.MathUtils.damp(item.obj.position.y, item.explodeOffset.y * params.explode, 7, delta);
        item.obj.scale.x = THREE.MathUtils.damp(item.obj.scale.x, eccScale, 7, delta);
      }
    },
    updateTheme: () => {},
    dispose: () => disposeGroupResources(group),
  };
}

export function buildModelRig(
  type: Model3DType,
  isSoftwareGl: boolean,
  maxAnisotropy: number,
  isDark: boolean
): BuiltRig {
  switch (type) {
    case 'physics':
      return buildPhysicsRig(isSoftwareGl, maxAnisotropy, isDark);
    case 'chemistry':
      return buildChemistryRig(isSoftwareGl, maxAnisotropy, isDark);
    case 'geometry':
      return buildGeometryRig(isSoftwareGl, maxAnisotropy, isDark);
    case 'astronomy':
      return buildAstronomyRig(isSoftwareGl, maxAnisotropy, isDark);
    case 'calculus':
    default:
      return buildCalculusRig(isSoftwareGl, maxAnisotropy, isDark);
  }
}
