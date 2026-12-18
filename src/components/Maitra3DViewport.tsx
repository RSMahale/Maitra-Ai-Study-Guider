import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import type { Model3DType } from '../types';
import { buildModelRig, type BuiltRig, type ModelRuntimeParams } from '../three/models';
import { createContactShadowTexture } from '../three/textures';

interface Maitra3DViewportProps {
  modelType: Model3DType;
  onSelectModel?: (model: Model3DType) => void;
  paramA: number;
  paramB: number;
  explode: number;
  activeStep: number;
  onChangeParamA?: (val: number) => void;
  onChangeParamB?: (val: number) => void;
  onChangeExplode?: (val: number) => void;
  isDark: boolean;
  caption?: string;
  compact?: boolean;
}

const MODEL_OPTIONS: Array<{ id: Model3DType; label: string }> = [
  { id: 'calculus', label: 'Calculus 3D' },
  { id: 'physics', label: 'Physics Rig' },
  { id: 'chemistry', label: 'Atom Orbitals' },
  { id: 'geometry', label: 'Solid Geometry' },
  { id: 'astronomy', label: 'Orbital Mechanics' },
];

const PARAM_LABELS: Record<Model3DType, { a: string; b: string }> = {
  calculus: { a: 'Amplitude', b: 'Frequency' },
  physics: { a: 'Ramp Angle θ', b: 'Friction μ' },
  chemistry: { a: 'Orbital Scale', b: 'Spin Speed' },
  geometry: { a: 'Polyhedron Scale', b: 'Rotation Speed' },
  astronomy: { a: 'Orbit Eccentricity', b: 'Time Speed' },
};

const _raycaster = new THREE.Raycaster();
const _pointer = new THREE.Vector2();
const _targetCamPos = new THREE.Vector3();
const _targetCamLook = new THREE.Vector3(0, 1.5, 0);

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const Maitra3DViewport: React.FC<Maitra3DViewportProps> = ({
  modelType,
  onSelectModel,
  paramA,
  paramB,
  explode,
  activeStep,
  onChangeParamA,
  onChangeParamB,
  onChangeExplode,
  isDark,
  caption,
  compact = false,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [inspectedPart, setInspectedPart] = useState<{ label: string; info: string } | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const paramsRef = useRef<ModelRuntimeParams>({
    paramA,
    paramB,
    explode,
    activeStep,
    isPlaying,
    isDark,
  });

  useEffect(() => {
    paramsRef.current = { paramA, paramB, explode, activeStep, isPlaying, isDark };
  }, [paramA, paramB, explode, activeStep, isPlaying, isDark]);

  const cameraPresetRef = useRef<{ pos: [number, number, number]; look: [number, number, number]; active: boolean }>({
    pos: [5.2, 4.0, 5.8],
    look: [0, 1.45, 0],
    active: false,
  });

  const sceneRefs = useRef<{
    scene?: THREE.Scene;
    rig?: BuiltRig;
    renderer?: THREE.WebGLRenderer;
    camera?: THREE.PerspectiveCamera;
    controls?: OrbitControls;
    isSoftwareGl: boolean;
    maxAnisotropy: number;
    contactMat?: THREE.MeshBasicMaterial;
  }>({
    isSoftwareGl: false,
    maxAnisotropy: 1,
  });

  // Keyboard shortcut 'H' to toggle bottom control dock
  useEffect(() => {
    if (compact) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.key.toLowerCase() === 'h') {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [compact]);

  // Initialize Three.js Scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 560;
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const maxAnisotropy = isSoftwareGl ? 1 : Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const scene = new THREE.Scene();
    const bgHex = paramsRef.current.isDark ? 0x090d16 : 0xf1f5f9;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.032);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(5.2, 4.0, 5.8);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.45, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 3.2;
    controls.maxDistance = 14;
    controls.maxPolarAngle = Math.PI * 0.49;

    controls.addEventListener('start', () => {
      cameraPresetRef.current.active = false;
    });

    // Three-point Studio Lighting + Hemisphere fill
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x334155, 0.75);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.75);
    keyLight.position.set(5.5, 8.5, 5.5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 25;
    keyLight.shadow.camera.left = -5.5;
    keyLight.shadow.camera.right = 5.5;
    keyLight.shadow.camera.top = 5.5;
    keyLight.shadow.camera.bottom = -5.5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.85);
    rimLight.position.set(-5, 4, -5);
    scene.add(rimLight);

    // Contact shadow grounding plane
    const shadowTex = createContactShadowTexture();
    const contactMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: paramsRef.current.isDark ? 0.55 : 0.35,
      depthWrite: false,
    });
    const contactPlane = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 7.2), contactMat);
    contactPlane.rotation.x = -Math.PI / 2;
    contactPlane.position.y = -0.02;
    scene.add(contactPlane);

    // Build initial rig
    const initialRig = buildModelRig(modelType, isSoftwareGl, maxAnisotropy, paramsRef.current.isDark);
    scene.add(initialRig.group);

    sceneRefs.current = {
      scene,
      rig: initialRig,
      renderer,
      camera,
      controls,
      isSoftwareGl,
      maxAnisotropy,
      contactMat,
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycaster for interactive part inspection
    _raycaster.layers.set(1);
    let lastHoverTime = 0;

    const updatePointer = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerMove = (ev: PointerEvent) => {
      if (compact) return;
      const now = performance.now();
      if (now - lastHoverTime < 60) return;
      lastHoverTime = now;
      const rig = sceneRefs.current.rig;
      if (!rig) return;
      updatePointer(ev);
      _raycaster.setFromCamera(_pointer, camera);
      const hits = _raycaster.intersectObjects(rig.interactiveMeshes, true);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    const onClick = (ev: MouseEvent) => {
      if (compact) return;
      const rig = sceneRefs.current.rig;
      if (!rig) return;
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_pointer, camera);
      const hits = _raycaster.intersectObjects(rig.interactiveMeshes, true);
      if (hits.length > 0) {
        let obj: THREE.Object3D | null = hits[0].object;
        while (obj && !obj.userData?.partLabel) {
          obj = obj.parent;
        }
        if (obj?.userData?.partLabel) {
          setInspectedPart({
            label: String(obj.userData.partLabel),
            info: String(obj.userData.partInfo || ''),
          });
        }
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('click', onClick);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        const h = entry.contentRect.height;
        if (w > 0 && h > 0) {
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        }
      }
    });
    resizeObserver.observe(container);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const poll = () => {
        if (disposed) return;
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      if (cameraPresetRef.current.active) {
        const [px, py, pz] = cameraPresetRef.current.pos;
        const [lx, ly, lz] = cameraPresetRef.current.look;
        _targetCamPos.set(px, py, pz);
        _targetCamLook.set(lx, ly, lz);
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetCamPos.x, 6, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetCamPos.y, 6, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetCamPos.z, 6, delta);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetCamLook.x, 6, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetCamLook.y, 6, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetCamLook.z, 6, delta);
        if (camera.position.distanceTo(_targetCamPos) < 0.03) {
          cameraPresetRef.current.active = false;
        }
      }

      controls.update();
      sceneRefs.current.rig?.animate(elapsed, delta, paramsRef.current);
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('click', onClick);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      sceneRefs.current.rig?.dispose();
      contactPlane.geometry.dispose();
      contactMat.dispose();
      shadowTex.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, []);

  // Swap 3D model rig cleanly when modelType changes
  useEffect(() => {
    const { scene, rig, isSoftwareGl, maxAnisotropy } = sceneRefs.current;
    if (!scene) return;
    if (rig) {
      scene.remove(rig.group);
      rig.dispose();
    }
    const nextRig = buildModelRig(modelType, isSoftwareGl, maxAnisotropy, paramsRef.current.isDark);
    scene.add(nextRig.group);
    sceneRefs.current.rig = nextRig;
    setInspectedPart(null);
  }, [modelType]);

  // Synchronize scene background, fog, and contact shadow on Light/Dark toggle
  useEffect(() => {
    const { scene, rig, contactMat } = sceneRefs.current;
    if (!scene) return;
    const bgHex = isDark ? 0x090d16 : 0xf1f5f9;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.032);
    if (contactMat) {
      contactMat.opacity = isDark ? 0.55 : 0.35;
    }
    rig?.updateTheme(isDark);
  }, [isDark]);

  const setCameraPreset = (pos: [number, number, number], look: [number, number, number] = [0, 1.45, 0]) => {
    cameraPresetRef.current = { pos, look, active: true };
  };

  const labels = PARAM_LABELS[modelType];

  return (
    <div className="relative w-full h-full overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950">
      <div ref={mountRef} className="w-full h-full" />

      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-900/90 text-white p-6 text-center">
          <p className="text-sm font-medium">3D graphics context interrupted. Reloading scene...</p>
        </div>
      )}

      {/* Minimal Top-Left Interactive Model Switcher & Inspected Part Callout */}
      {!compact && (
        <div className="pointer-events-none absolute top-4 left-4 right-4 flex flex-wrap items-start justify-between gap-3">
          <div className="pointer-events-auto flex flex-wrap items-center gap-1 p-1 rounded-xl bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 shadow-sm">
            {MODEL_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSelectModel?.(opt.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  modelType === opt.id
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {inspectedPart ? (
            <div className="pointer-events-auto max-w-xs rounded-xl bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-bold text-blue-600 dark:text-blue-400">
                  {inspectedPart.label}
                </span>
                <button
                  type="button"
                  onClick={() => setInspectedPart(null)}
                  className="text-xs text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                >
                  Close
                </button>
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {inspectedPart.info}
              </p>
            </div>
          ) : caption ? (
            <div className="pointer-events-auto max-w-xs rounded-xl bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 px-3.5 py-2 shadow-sm">
              <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                {caption}
              </p>
            </div>
          ) : null}
        </div>
      )}

      {/* Collapsible Bottom Control Dock (Zero Viewport Occlusion) */}
      {!compact && (
        <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 w-[min(780px,94%)] flex flex-col items-center">
          <button
            type="button"
            onClick={() => setDockCollapsed((prev) => !prev)}
            className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 rounded-t-lg rounded-b-md bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 px-3 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-xs hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{dockCollapsed ? 'Show Controls' : 'Hide Controls'}</span>
            {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {!dockCollapsed && (
            <div className="pointer-events-auto w-full rounded-xl bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 px-4 py-3 shadow-lg">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsPlaying((p) => !p)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{isPlaying ? 'Pause' : 'Play'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCameraPreset([5.2, 4.0, 5.8])}
                    title="Reset Camera"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-4 flex-1 justify-center">
                  <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200">
                    <span className="whitespace-nowrap">Explode: {Math.round(explode * 100)}%</span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.02}
                      value={explode}
                      onChange={(e) => onChangeExplode?.(parseFloat(e.target.value))}
                      className="w-20 accent-blue-600 cursor-pointer"
                    />
                  </label>

                  <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200">
                    <span className="whitespace-nowrap">{labels.a}: {paramA.toFixed(1)}</span>
                    <input
                      type="range"
                      min={0.3}
                      max={2.0}
                      step={0.1}
                      value={paramA}
                      onChange={(e) => onChangeParamA?.(parseFloat(e.target.value))}
                      className="w-20 accent-blue-600 cursor-pointer"
                    />
                  </label>

                  <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200">
                    <span className="whitespace-nowrap">{labels.b}: {paramB.toFixed(1)}</span>
                    <input
                      type="range"
                      min={0.2}
                      max={2.0}
                      step={0.1}
                      value={paramB}
                      onChange={(e) => onChangeParamB?.(parseFloat(e.target.value))}
                      className="w-20 accent-blue-600 cursor-pointer"
                    />
                  </label>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setCameraPreset([0.1, 7.6, 0.1])}
                    className="px-2.5 py-1 rounded-md text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    Top
                  </button>
                  <button
                    type="button"
                    onClick={() => setCameraPreset([7.2, 1.8, 0.1])}
                    className="px-2.5 py-1 rounded-md text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    Side
                  </button>
                  <button
                    type="button"
                    onClick={() => setCameraPreset([5.2, 4.0, 5.8])}
                    className="px-2.5 py-1 rounded-md text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    Isometric
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
