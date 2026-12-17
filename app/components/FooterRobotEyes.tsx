'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { isTouchOnlyDevice } from '../lib/device';

/**
 * Single pixel-art LED eye arch matching the Hero robot's iconic `happy` eye
 * in RobotHero3D.tsx (`.####.`, `######`, `##..##`, `##..##`).
 */
const HERO_EYE_GRID = [
  '.####.',
  '######',
  '##..##',
  '##..##',
];

/**
 * Generates paired color + emissive textures for a glossy obsidian-black 3D robot
 * eye sphere with the Hero robot's glowing white LED pixel-art eye on the +Z front pole.
 */
function createRobotEyeTextures(): {
  colorMap: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  const w = 1024;
  const h = 512;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const cCtx = colorCanvas.getContext('2d')!;

  const emissiveCanvas = document.createElement('canvas');
  emissiveCanvas.width = w;
  emissiveCanvas.height = h;
  const eCtx = emissiveCanvas.getContext('2d')!;

  // 1. Deep glossy obsidian-black base (matching Hero robot visor)
  cCtx.fillStyle = '#06080d';
  cCtx.fillRect(0, 0, w, h);

  // Subtle unlit LED dot-matrix substrate grid across the black sphere
  const gridStep = 14;
  cCtx.fillStyle = 'rgba(255, 255, 255, 0.026)';
  for (let y = 4; y < h; y += gridStep) {
    for (let x = 4; x < w; x += gridStep) {
      cCtx.fillRect(x, y, 5, 5);
    }
  }

  // Pure black emissive background so only the LED eye glows
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, w, h);

  // 2. Draw Hero-matched glowing pixel-art LED eye centered on +Z front pole (cx, cy)
  const cx = w * 0.5;
  const cy = h * 0.5;
  const cell = 28;
  const gap = 4.2;
  const drawPx = cell - gap;
  const numRows = HERO_EYE_GRID.length;
  const numCols = HERO_EYE_GRID[0].length;
  const startX = cx - (numCols * cell) * 0.5;
  const startY = cy - (numRows * cell) * 0.5;

  const drawLedEye = (ctx: CanvasRenderingContext2D, bloomBlur: number) => {
    ctx.save();
    // Pass 1: Soft optical LED bloom
    ctx.shadowColor = 'rgba(220, 240, 255, 0.92)';
    ctx.shadowBlur = bloomBlur;
    ctx.fillStyle = '#f4faff';
    for (let r = 0; r < numRows; r++) {
      const row = HERO_EYE_GRID[r];
      for (let c = 0; c < numCols; c++) {
        if (row[c] !== '#') continue;
        const px = startX + c * cell + gap * 0.5;
        const py = startY + r * cell + gap * 0.5;
        ctx.fillRect(px, py, drawPx, drawPx);
      }
    }

    // Pass 2: Crisp bright white core for sharp LED pixel definition
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    for (let r = 0; r < numRows; r++) {
      const row = HERO_EYE_GRID[r];
      for (let c = 0; c < numCols; c++) {
        if (row[c] !== '#') continue;
        const px = startX + c * cell + gap * 0.5;
        const py = startY + r * cell + gap * 0.5;
        ctx.fillRect(px, py, drawPx, drawPx);
      }
    }
    ctx.restore();
  };

  drawLedEye(cCtx, 22);
  drawLedEye(eCtx, 26);

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.anisotropy = 4;
  colorMap.needsUpdate = true;

  const emissiveMap = new THREE.CanvasTexture(emissiveCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.anisotropy = 4;
  emissiveMap.needsUpdate = true;

  return { colorMap, emissiveMap };
}

interface EyeSpheresSceneProps {
  containerRef: React.RefObject<HTMLDivElement | null>;
  reducedMotion: boolean;
}

function EyeSpheresScene({ containerRef, reducedMotion }: EyeSpheresSceneProps) {
  const groupRef = useRef<THREE.Group>(null);
  const leftEyeRef = useRef<THREE.Group>(null);
  const rightEyeRef = useRef<THREE.Group>(null);
  const leftLidRef = useRef<THREE.Mesh>(null);
  const rightLidRef = useRef<THREE.Mesh>(null);

  const { colorMap, emissiveMap } = useMemo(() => createRobotEyeTextures(), []);

  useEffect(() => {
    return () => {
      colorMap.dispose();
      emissiveMap.dispose();
    };
  }, [colorMap, emissiveMap]);

  const stateRef = useRef({
    pointerX: 0,
    pointerY: 0,
    pointerActive: false,
    isTouchOnly: false,
    rotY: 0,
    rotX: 0,
    shiftX: 0,
    peekY: 0,
    blinkTimer: 2.8,
    blinkPhase: -1,
  });

  // Full-viewport passive pointer tracking relative to the eyes stage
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

    if (reducedMotion) return;

    let targetNx = 0;
    let targetNy = 0;
    if (st.pointerActive) {
      targetNx = st.pointerX;
      targetNy = st.pointerY;
    } else {
      // Smooth organic idle gaze for touch devices or before mouse moves
      targetNx = Math.sin(t * 0.7) * 0.46;
      targetNy = Math.sin(t * 1.2) * 0.24 - 0.08;
    }

    const follow = 1 - Math.exp(-dt * 10.5);
    // Rotate both glossy black 3D eye spheres directly toward cursor
    st.rotY = THREE.MathUtils.lerp(st.rotY, targetNx * 0.58, follow);
    st.rotX = THREE.MathUtils.lerp(st.rotX, targetNy * 0.42, follow);
    // Subtle horizontal & vertical peek
    st.shiftX = THREE.MathUtils.lerp(st.shiftX, targetNx * 0.08, follow);
    const targetPeek = st.pointerActive ? -targetNy * 0.055 : Math.sin(t * 1.25) * 0.022;
    st.peekY = THREE.MathUtils.lerp(st.peekY, targetPeek, follow);

    if (groupRef.current) {
      groupRef.current.position.x = st.shiftX;
      groupRef.current.position.y = -0.06 + st.peekY;
    }

    const leftYaw = st.rotY + 0.035;
    const rightYaw = st.rotY - 0.035;

    if (leftEyeRef.current) {
      leftEyeRef.current.rotation.y = leftYaw;
      leftEyeRef.current.rotation.x = st.rotX;
    }
    if (rightEyeRef.current) {
      rightEyeRef.current.rotation.y = rightYaw;
      rightEyeRef.current.rotation.x = st.rotX;
    }

    // Natural periodic blink sweeping smoothly over the black spheres
    let blinkAmount = 0;
    if (st.blinkPhase >= 0) {
      st.blinkPhase += dt * 7.5;
      if (st.blinkPhase >= 1) {
        st.blinkPhase = -1;
        st.blinkTimer = 3.0 + Math.random() * 3.5;
      } else {
        blinkAmount = Math.sin(st.blinkPhase * Math.PI);
      }
    } else {
      st.blinkTimer -= dt;
      if (st.blinkTimer <= 0) {
        st.blinkPhase = 0;
      }
    }

    const lidRotX = -Math.PI * 0.56 + blinkAmount * (Math.PI * 0.54);
    if (leftLidRef.current) leftLidRef.current.rotation.x = lidRotX;
    if (rightLidRef.current) rightLidRef.current.rotation.x = lidRotX;
  });

  const eyeRadius = 0.46;
  const eyeGap = 0.5;

  return (
    <group ref={groupRef} position={[0, -0.06, 0]}>
      {/* Left Glossy Black Robot Eye Sphere */}
      <group position={[-eyeGap, 0, 0]}>
        <group ref={leftEyeRef}>
          <mesh rotation={[0, -Math.PI / 2, 0]}>
            <sphereGeometry args={[eyeRadius, 48, 36]} />
            <meshPhysicalMaterial
              map={colorMap}
              emissiveMap={emissiveMap}
              emissive="#eef7ff"
              emissiveIntensity={1.65}
              roughness={0.08}
              metalness={0.18}
              clearcoat={1}
              clearcoatRoughness={0.04}
              reflectivity={0.95}
            />
          </mesh>
        </group>
        <mesh ref={leftLidRef} rotation={[-Math.PI * 0.56, 0, 0]}>
          <sphereGeometry args={[eyeRadius * 1.028, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.54]} />
          <meshStandardMaterial color="#05070b" roughness={0.45} metalness={0.2} side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* Right Glossy Black Robot Eye Sphere */}
      <group position={[eyeGap, 0, 0]}>
        <group ref={rightEyeRef}>
          <mesh rotation={[0, -Math.PI / 2, 0]}>
            <sphereGeometry args={[eyeRadius, 48, 36]} />
            <meshPhysicalMaterial
              map={colorMap}
              emissiveMap={emissiveMap}
              emissive="#eef7ff"
              emissiveIntensity={1.65}
              roughness={0.08}
              metalness={0.18}
              clearcoat={1}
              clearcoatRoughness={0.04}
              reflectivity={0.95}
            />
          </mesh>
        </group>
        <mesh ref={rightLidRef} rotation={[-Math.PI * 0.56, 0, 0]}>
          <sphereGeometry args={[eyeRadius * 1.028, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.54]} />
          <meshStandardMaterial color="#05070b" roughness={0.45} metalness={0.2} side={THREE.DoubleSide} />
        </mesh>
      </group>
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
    <div ref={containerRef} className="if-eyes-stage" aria-hidden="true">
      <div className="if-eyes-canvas-wrap">
        <Canvas
          frameloop={inView ? 'always' : 'never'}
          dpr={[1, 1.5]}
          camera={{ position: [0, 0, 2.65], fov: 32, near: 0.1, far: 20 }}
          gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
        >
          <ambientLight intensity={0.4} color="#dce8f8" />
          <directionalLight position={[-2.2, 2.8, 3.6]} intensity={1.65} color="#ffffff" />
          <directionalLight position={[2.6, 1.6, -2.0]} intensity={0.95} color="#8fb8ff" />
          <Environment resolution={128}>
            <Lightformer
              form="ring"
              intensity={2.4}
              color="#ffffff"
              position={[-0.8, 2.4, 3.0]}
              rotation={[Math.PI / 3.5, -0.2, 0]}
              scale={[3.2, 2.0, 1]}
            />
            <Lightformer
              form="rect"
              intensity={1.35}
              color="#dce8f8"
              position={[0.4, 2.6, -2.8]}
              scale={[4.5, 2.2, 1]}
            />
          </Environment>
          <EyeSpheresScene containerRef={containerRef} reducedMotion={reducedMotion} />
        </Canvas>
      </div>
    </div>
  );
}
