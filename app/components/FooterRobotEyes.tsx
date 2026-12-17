'use client';

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Lightformer, useGLTF } from '@react-three/drei';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { isTouchOnlyDevice } from '../lib/device';

const MODEL_URL = '/robot_companion.glb';

// Expressive pixel-art robot eyes matching RobotHero3D's LED matrix aesthetic
const EYE_GRID_ROWS = [
  '.####.......####.',
  '######.....######',
  '##..##.....##..##',
  '##..##.....##..##',
];

function createLedSubstrateCanvas(size: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#06080c';
  ctx.fillRect(0, 0, size, size);

  const step = 8;
  ctx.fillStyle = 'rgba(184, 199, 217, 0.04)';
  for (let y = 2; y < size; y += step) {
    for (let x = 2; x < size; x += step) {
      ctx.fillRect(x, y, 4, 4);
    }
  }
  return c;
}

function drawFooterLedEyes(
  ctx: CanvasRenderingContext2D,
  substrate: HTMLCanvasElement,
  offsetX: number,
  offsetY: number,
  blinkScaleY: number,
) {
  const size = ctx.canvas.width;
  ctx.clearRect(0, 0, size, size);
  ctx.drawImage(substrate, 0, 0);

  const numRows = EYE_GRID_ROWS.length;
  const numCols = EYE_GRID_ROWS[0].length;
  const cell = 16;
  const gap = 2.2;
  const drawPx = cell - gap;

  const totalW = numCols * cell;
  const totalH = numRows * cell;

  // Clamp gaze offset cleanly inside the curved LED_Screen UV opening
  const maxRx = Math.max(24, 152 - totalW * 0.5);
  const maxRy = Math.max(20, 168 - totalH * 0.5);
  const nx = offsetX / maxRx;
  const ny = offsetY / maxRy;
  const rad = Math.hypot(nx, ny);
  const clampScale = rad > 1 ? 1 / rad : 1;

  const cx = size * 0.5 + offsetX * clampScale;
  const cy = size * 0.48 + offsetY * clampScale;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1.0 + (1.0 - blinkScaleY) * 0.14, Math.max(0.06, blinkScaleY));

  // Soft optical LED bloom matching site palette (#eef5ff / #b8c7d9)
  ctx.shadowColor = 'rgba(184, 214, 255, 0.92)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#eef5ff';

  const startX = -totalW * 0.5;
  const startY = -totalH * 0.5;

  for (let r = 0; r < numRows; r++) {
    const row = EYE_GRID_ROWS[r];
    for (let c = 0; c < numCols; c++) {
      if (row[c] !== '#') continue;
      const px = startX + c * cell + gap * 0.5;
      const py = startY + r * cell + gap * 0.5;
      ctx.fillRect(px, py, drawPx, drawPx);
    }
  }

  // Crisp bright inner core pass
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  for (let r = 0; r < numRows; r++) {
    const row = EYE_GRID_ROWS[r];
    for (let c = 0; c < numCols; c++) {
      if (row[c] !== '#') continue;
      const px = startX + c * cell + gap * 0.5;
      const py = startY + r * cell + gap * 0.5;
      ctx.fillRect(px, py, drawPx, drawPx);
    }
  }

  ctx.restore();
}

interface IsolatedEyesModelProps {
  containerRef: React.RefObject<HTMLDivElement | null>;
  reducedMotion: boolean;
}

function IsolatedEyesModel({ containerRef, reducedMotion }: IsolatedEyesModelProps) {
  const gltf = useGLTF(MODEL_URL);
  const clonedScene = useMemo(() => cloneSkinned(gltf.scene), [gltf.scene]);
  const pivotRef = useRef<THREE.Group>(null);

  const ledRef = useRef<{
    canvas: HTMLCanvasElement;
    ctx: CanvasRenderingContext2D;
    substrate: HTMLCanvasElement;
    texture: THREE.CanvasTexture;
  } | null>(null);

  const stateRef = useRef({
    pointerX: 0,
    pointerY: 0,
    pointerActive: false,
    isTouchOnly: false,
    eyeX: 0,
    eyeY: 0,
    rotY: 0,
    rotX: 0,
    peekY: 0,
    blinkTimer: 3.1,
    blinkPhase: -1,
  });

  // Isolate ONLY the LED_Screen and Visor_Glass meshes from robot_companion.glb
  // and compute exact centering offset so the visor eyes sit dead-center
  const centerOffset = useMemo(() => {
    const box = new THREE.Box3();
    clonedScene.updateMatrixWorld(true);
    clonedScene.traverse(obj => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const keep = mesh.name === 'LED_Screen' || mesh.name === 'Visor_Glass';
        mesh.visible = keep;
        if (keep) {
          box.expandByObject(mesh);
        }
      }
    });
    const center = new THREE.Vector3();
    if (!box.isEmpty()) {
      box.getCenter(center);
    }
    return center;
  }, [clonedScene]);

  // Bind custom CanvasTexture LED screen + physical dark glass visor material
  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;
    const substrate = createLedSubstrateCanvas(512);
    const texture = new THREE.CanvasTexture(canvas);
    texture.flipY = false;
    texture.wrapS = THREE.ClampToEdgeWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    ledRef.current = { canvas, ctx, substrate, texture };

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#070b14'),
      roughness: 0.06,
      metalness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      ior: 1.5,
      reflectivity: 0.92,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });

    const ledMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#0a0e18'),
      map: texture,
      emissive: new THREE.Color('#dbeaff'),
      emissiveMap: texture,
      emissiveIntensity: 1.55,
      roughness: 0.48,
      metalness: 0.0,
    });

    clonedScene.traverse(obj => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        if (mesh.name === 'Visor_Glass') {
          mesh.material = glassMat;
          mesh.renderOrder = 3;
        } else if (mesh.name === 'LED_Screen') {
          mesh.material = ledMat;
          mesh.renderOrder = 1;
        }
      }
    });

    drawFooterLedEyes(ctx, substrate, 0, 0, 1);
    texture.needsUpdate = true;

    return () => {
      ledRef.current = null;
      glassMat.dispose();
      ledMat.dispose();
      texture.dispose();
    };
  }, [clonedScene]);

  // Real-time cursor tracking relative to the footer eyes container
  useEffect(() => {
    const st = stateRef.current;
    st.isTouchOnly = isTouchOnlyDevice();

    if (reducedMotion || st.isTouchOnly) {
      st.pointerActive = false;
      return;
    }

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        st.pointerActive = false;
        return;
      }
      const rect = containerRef.current?.getBoundingClientRect();
      if (rect && rect.width > 0 && rect.height > 0) {
        const cx = rect.left + rect.width * 0.5;
        const cy = rect.top + rect.height * 0.5;
        const spanX = Math.max(window.innerWidth * 0.42, rect.width * 1.1);
        const spanY = Math.max(window.innerHeight * 0.45, rect.height * 1.4);
        st.pointerX = THREE.MathUtils.clamp((e.clientX - cx) / spanX, -1, 1);
        st.pointerY = THREE.MathUtils.clamp((e.clientY - cy) / spanY, -1, 1);
      } else {
        st.pointerX = (e.clientX / window.innerWidth) * 2 - 1;
        st.pointerY = (e.clientY / window.innerHeight) * 2 - 1;
      }
      st.pointerActive = true;
    };

    const onPointerLeave = () => {
      st.pointerActive = false;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerleave', onPointerLeave, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [containerRef, reducedMotion]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.getElapsedTime();
    const st = stateRef.current;
    const led = ledRef.current;

    if (reducedMotion) return;

    // Target gaze: live mouse tracking on desktop, gentle figure-8 idle gaze on touch/idle
    let targetNx = 0;
    let targetNy = 0;
    if (st.pointerActive) {
      targetNx = st.pointerX;
      targetNy = st.pointerY;
    } else {
      targetNx = Math.sin(t * 0.65) * 0.42;
      targetNy = Math.sin(t * 1.15) * 0.22 - 0.06;
    }

    const follow = 1 - Math.exp(-dt * 9.5);
    st.eyeX = THREE.MathUtils.lerp(st.eyeX, targetNx * 72, follow);
    st.eyeY = THREE.MathUtils.lerp(st.eyeY, targetNy * 52, follow);
    st.rotY = THREE.MathUtils.lerp(st.rotY, targetNx * 0.34, follow);
    st.rotX = THREE.MathUtils.lerp(st.rotX, targetNy * 0.2, follow);
    // Subtle vertical peek upward when cursor looks above the footer (matching interactive-footer-7 feel)
    const targetPeek = st.pointerActive ? -targetNy * 0.018 : Math.sin(t * 1.2) * 0.008;
    st.peekY = THREE.MathUtils.lerp(st.peekY, targetPeek, follow);

    if (pivotRef.current) {
      pivotRef.current.rotation.y = st.rotY;
      pivotRef.current.rotation.x = st.rotX;
      pivotRef.current.position.y = st.peekY;
    }

    // Natural periodic blink
    let blinkScaleY = 1;
    if (st.blinkPhase >= 0) {
      st.blinkPhase += dt * 7.2;
      if (st.blinkPhase >= 1) {
        st.blinkPhase = -1;
        st.blinkTimer = 3.2 + Math.random() * 3.4;
      } else {
        blinkScaleY = 1 - Math.sin(st.blinkPhase * Math.PI);
      }
    } else {
      st.blinkTimer -= dt;
      if (st.blinkTimer <= 0) {
        st.blinkPhase = 0;
      }
    }

    if (led) {
      drawFooterLedEyes(led.ctx, led.substrate, st.eyeX, st.eyeY, blinkScaleY);
      led.texture.needsUpdate = true;
    }
  });

  return (
    <group ref={pivotRef} scale={2.02} position={[0, -0.02, 0]}>
      <primitive
        object={clonedScene}
        position={[-centerOffset.x, -centerOffset.y, -centerOffset.z]}
      />
    </group>
  );
}

export default function FooterRobotEyes() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  // Only render the WebGL loop while the footer is near or inside the viewport
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      const t = setTimeout(() => setInView(true), 0);
      return () => clearTimeout(t);
    }
    const observer = new IntersectionObserver(
      entries => {
        for (const entry of entries) {
          setInView(entry.isIntersecting);
        }
      },
      { rootMargin: '200px 0px 200px 0px', threshold: 0.01 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      className="if-eyes-stage"
      aria-hidden="true"
    >
      <div className="if-eyes-canvas-wrap">
        <Canvas
          frameloop={inView ? 'always' : 'never'}
          dpr={[1, 1.5]}
          camera={{ position: [0, 0.02, 1.28], fov: 30, near: 0.1, far: 20 }}
          gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
        >
          <ambientLight intensity={0.45} />
          <directionalLight position={[2, 3, 4]} intensity={1.1} color="#dce8f8" />
          <directionalLight position={[-2, -1, 2]} intensity={0.45} color="#4d6fa8" />
          <Environment resolution={128}>
            <Lightformer
              form="ring"
              intensity={1.6}
              color="#dce8f8"
              position={[0, 3, 4]}
              scale={4}
            />
            <Lightformer
              form="rect"
              intensity={0.9}
              color="#5a7fb8"
              position={[-4, 0, 2]}
              scale={[3, 6, 1]}
            />
          </Environment>
          <Suspense fallback={null}>
            <IsolatedEyesModel containerRef={containerRef} reducedMotion={reducedMotion} />
          </Suspense>
        </Canvas>
      </div>
    </div>
  );
}
