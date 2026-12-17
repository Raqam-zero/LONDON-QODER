'use client';

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, useGLTF } from '@react-three/drei';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { isTouchOnlyDevice } from '../lib/device';

export type ContactRobotVariant = 'head' | 'visor' | 'full';

type MiniExpression = 'happy' | 'excited' | 'proud' | 'surprised' | 'confused' | 'laughing';

const EXPRESSIONS_CYCLE: MiniExpression[] = [
  'happy',
  'excited',
  'proud',
  'laughing',
  'surprised',
  'confused',
];

const DEFAULT_EXPR_BY_VARIANT: Record<ContactRobotVariant, MiniExpression> = {
  head: 'happy',
  visor: 'excited',
  full: 'proud',
};

const EXPRESSION_GRIDS: Record<MiniExpression, { rows: string[]; cell: number; yBias?: number }> = {
  happy: {
    cell: 14,
    yBias: -4,
    rows: ['.####.......####.', '######.....######', '##..##.....##..##', '##..##.....##..##'],
  },
  excited: {
    cell: 11,
    yBias: 2,
    rows: [
      '...................#..',
      '..................###.',
      '...................#..',
      '....##.......##.......',
      '...####.....####......',
      '..##..##...##..##.....',
      '.#....................',
      '###.....#######.......',
      '.#......#.....#.......',
      '........##...##.......',
      '.........#####........',
      '..........###.........',
    ],
  },
  proud: {
    cell: 12,
    yBias: 2,
    rows: [
      '###.........###',
      '..##.......##..',
      '.####.....####.',
      '##..##...##..##',
      '##..##...##..##',
      '..........##...',
      '.....######....',
    ],
  },
  laughing: {
    cell: 12,
    yBias: 4,
    rows: [
      '...###.......###...',
      '..#####.....#####..',
      '..##.##.....##.##..',
      '.#...............#.',
      '##....#######....##',
      '......#######......',
      '......##...##......',
      '.......#####.......',
      '........###........',
    ],
  },
  surprised: {
    cell: 11,
    yBias: 2,
    rows: [
      '..###.......###..',
      '.#...#.....#...#.',
      '.................',
      '..###.......###..',
      '.#####.....#####.',
      '.##.##.....##.##.',
      '.##.##.....##.##.',
      '.#####.....#####.',
      '..###.......###..',
      '.......###.......',
      '......#...#......',
      '.......###.......',
    ],
  },
  confused: {
    cell: 11,
    yBias: -4,
    rows: [
      '.................##..',
      '................#..#.',
      '..................#..',
      '..###............#...',
      '.##..#...............',
      '...........######.#..',
      '..###................',
      '.#####......####.....',
      '.#####......####.....',
      '.#####......####.....',
      '..###................',
    ],
  },
};

const MODEL_URL = '/robot_companion.glb';

const HIDDEN_PARTS: Record<ContactRobotVariant, Set<string>> = {
  // Section 1: Floating sculpted robot head + collar only
  head: new Set(['Arched_Legs', 'Pelvis_Bridge', 'Foot_Rubber_Soles']),
  // Section 2: Macro close-up on the head & glowing LED visor
  visor: new Set(['Arched_Legs', 'Pelvis_Bridge', 'Foot_Rubber_Soles', 'Neck_Collar']),
  // Section 3: Full articulated companion robot
  full: new Set(),
};

const CAMERA_BY_VARIANT: Record<ContactRobotVariant, { pos: [number, number, number]; fov: number }> = {
  head: { pos: [0.08, 0.05, 1.38], fov: 30 },
  visor: { pos: [0, 0.04, 1.12], fov: 28 },
  full: { pos: [-0.1, 0.06, 2.12], fov: 32 },
};

function createLedSubstrateCanvas(size: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#07090d';
  ctx.fillRect(0, 0, size, size);

  const step = 8;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.028)';
  for (let y = 2; y < size; y += step) {
    for (let x = 2; x < size; x += step) {
      ctx.fillRect(x, y, 4, 4);
    }
  }
  return c;
}

function drawLedFace(
  ctx: CanvasRenderingContext2D,
  substrate: HTMLCanvasElement,
  expression: MiniExpression,
  offsetX: number,
  offsetY: number,
  blinkScaleY: number,
  time: number,
) {
  const size = ctx.canvas.width;
  ctx.clearRect(0, 0, size, size);
  ctx.drawImage(substrate, 0, 0);

  const spec = EXPRESSION_GRIDS[expression] || EXPRESSION_GRIDS.happy;
  const rows = spec.rows;
  const numRows = rows.length;
  const numCols = rows[0].length;
  const cell = spec.cell;
  const gap = Math.max(1.5, cell * 0.14);
  const drawPx = cell - gap;
  const totalW = numCols * cell;
  const totalH = numRows * cell;

  const maxRx = Math.max(20, 152 - totalW * 0.5);
  const maxRy = Math.max(18, 175 - totalH * 0.5);
  const nx = offsetX / maxRx;
  const ny = offsetY / maxRy;
  const rad = Math.hypot(nx, ny);
  const clampScale = rad > 1 ? 1 / rad : 1;
  const cx = size * 0.5 + offsetX * clampScale;
  const cy = size * 0.5 + (spec.yBias ?? 0) + offsetY * clampScale;
  const twinkle = expression === 'excited' ? 0.85 + 0.15 * Math.sin(time * 9.0) : 1.0;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1.0 + (1.0 - blinkScaleY) * 0.12, Math.max(0.06, blinkScaleY));

  ctx.shadowColor = `rgba(225, 242, 255, ${(0.88 * twinkle).toFixed(2)})`;
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#f8fbff';

  const startX = -totalW * 0.5;
  const startY = -totalH * 0.5;

  for (let r = 0; r < numRows; r++) {
    const row = rows[r];
    for (let c = 0; c < numCols; c++) {
      if (row[c] !== '#') continue;
      ctx.fillRect(startX + c * cell + gap * 0.5, startY + r * cell + gap * 0.5, drawPx, drawPx);
    }
  }

  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  for (let r = 0; r < numRows; r++) {
    const row = rows[r];
    for (let c = 0; c < numCols; c++) {
      if (row[c] !== '#') continue;
      ctx.fillRect(startX + c * cell + gap * 0.5, startY + r * cell + gap * 0.5, drawPx, drawPx);
    }
  }
  ctx.restore();
}

function RobotPartModel({
  variant,
  expression,
  pulseCount,
  containerRef,
}: {
  variant: ContactRobotVariant;
  expression: MiniExpression;
  pulseCount: number;
  containerRef: React.RefObject<HTMLDivElement | null>;
}) {
  const gltf = useGLTF(MODEL_URL);
  const robotScene = useMemo(() => cloneSkinned(gltf.scene), [gltf.scene]);
  const groupRef = useRef<THREE.Group>(null);

  const ledRef = useRef<{
    canvas: HTMLCanvasElement;
    ctx: CanvasRenderingContext2D;
    substrate: HTMLCanvasElement;
    texture: THREE.CanvasTexture;
  } | null>(null);

  const bonesRef = useRef<{
    pelvis: THREE.Object3D | null;
    neck: THREE.Object3D | null;
    head: THREE.Object3D | null;
    pelvisBasePos: THREE.Vector3;
    neckBasePos: THREE.Vector3;
  }>({
    pelvis: null,
    neck: null,
    head: null,
    pelvisBasePos: new THREE.Vector3(0, 0.245, 0),
    neckBasePos: new THREE.Vector3(0, 0.077, 0),
  });

  const animState = useRef({
    pointerX: 0,
    pointerY: 0,
    pointerActive: false,
    isTouchOnly: false,
    eyeX: 0,
    eyeY: 0,
    headYaw: 0,
    headPitch: 0,
    pelvisYaw: 0,
    popScale: 1,
    blinkTimer: 2.6,
    blinkPhase: -1,
    activeExpr: expression,
    pendingExpr: expression,
  });

  useEffect(() => {
    const st = animState.current;
    if (st.activeExpr !== expression) {
      st.pendingExpr = expression;
      if (st.blinkPhase < 0) st.blinkPhase = 0;
    }
  }, [expression]);

  useEffect(() => {
    if (pulseCount === 0) return;
    animState.current.popScale = 1.07;
  }, [pulseCount]);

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
      color: new THREE.Color('#070a10'),
      roughness: 0.05,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      ior: 1.5,
      reflectivity: 0.9,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
    });

    const ledMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#101318'),
      map: texture,
      emissive: new THREE.Color('#ffffff'),
      emissiveMap: texture,
      emissiveIntensity: variant === 'visor' ? 1.7 : 1.45,
      roughness: 0.52,
      metalness: 0.0,
    });

    const hidden = HIDDEN_PARTS[variant];
    bonesRef.current.pelvis = null;
    bonesRef.current.neck = null;
    bonesRef.current.head = null;

    robotScene.traverse(obj => {
      if (hidden.has(obj.name)) {
        obj.visible = false;
      } else {
        obj.visible = true;
      }

      if (obj.name === 'Pelvis') {
        bonesRef.current.pelvis = obj;
        bonesRef.current.pelvisBasePos.copy(obj.position);
      } else if (obj.name === 'Neck') {
        bonesRef.current.neck = obj;
        bonesRef.current.neckBasePos.copy(obj.position);
      } else if (obj.name === 'Head') {
        bonesRef.current.head = obj;
      }

      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = mesh.visible && mesh.name !== 'Visor_Glass' && mesh.name !== 'LED_Screen';
        mesh.receiveShadow = mesh.visible && mesh.name !== 'Visor_Glass';

        if (mesh.name === 'Visor_Glass') {
          mesh.material = glassMat;
          mesh.renderOrder = 3;
        } else if (mesh.name === 'LED_Screen') {
          mesh.material = ledMat;
          mesh.renderOrder = 1;
        }
      }
    });

    drawLedFace(ctx, substrate, animState.current.activeExpr, 0, 0, 1, 0);
    texture.needsUpdate = true;

    return () => {
      ledRef.current = null;
      glassMat.dispose();
      ledMat.dispose();
      texture.dispose();
    };
  }, [robotScene, variant]);

  useEffect(() => {
    const st = animState.current;
    st.isTouchOnly = isTouchOnlyDevice();
    if (st.isTouchOnly) {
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
        const spanX = Math.max(window.innerWidth * 0.4, rect.width * 1.1);
        const spanY = Math.max(window.innerHeight * 0.4, rect.height * 1.1);
        st.pointerX = THREE.MathUtils.clamp((e.clientX - cx) / spanX, -1, 1);
        st.pointerY = THREE.MathUtils.clamp((e.clientY - cy) / spanY, -1, 1);
      }
      st.pointerActive = true;
    };

    const onPointerLeave = () => {
      st.pointerActive = false;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.documentElement.addEventListener('mouseleave', onPointerLeave, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      document.documentElement.removeEventListener('mouseleave', onPointerLeave);
    };
  }, [containerRef]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const st = animState.current;
    const bones = bonesRef.current;

    let blinkScaleY = 1.0;
    if (st.blinkPhase >= 0) {
      st.blinkPhase += delta * 6.5;
      if (st.blinkPhase >= 0.5 && st.activeExpr !== st.pendingExpr) {
        st.activeExpr = st.pendingExpr;
      }
      if (st.blinkPhase >= 1.0) {
        st.blinkPhase = -1;
        st.blinkTimer = 3.0 + Math.random() * 2.6;
      } else {
        const tri = st.blinkPhase < 0.5 ? st.blinkPhase * 2 : (1 - st.blinkPhase) * 2;
        blinkScaleY = 1.0 - tri * 0.92;
      }
    } else {
      st.blinkTimer -= delta;
      if (st.blinkTimer <= 0) st.blinkPhase = 0;
    }

    const usePointer = st.pointerActive && !st.isTouchOnly;
    const idleLookX = Math.sin(t * 0.58) * 0.42;
    const idleLookY = Math.sin(t * 0.44 + 0.6) * 0.2;
    const targetGazeX = usePointer ? st.pointerX : idleLookX;
    const targetGazeY = usePointer ? st.pointerY : idleLookY;

    const eyeLerp = 1 - Math.exp(-12.5 * delta);
    st.eyeX = THREE.MathUtils.lerp(st.eyeX, targetGazeX * 50, eyeLerp);
    st.eyeY = THREE.MathUtils.lerp(st.eyeY, targetGazeY * 28, eyeLerp);

    const maxYawRad = THREE.MathUtils.degToRad(20);
    const maxPitchRad = THREE.MathUtils.degToRad(11);
    const desiredYaw = THREE.MathUtils.clamp((usePointer ? st.pointerX : idleLookX * 0.6) * maxYawRad, -maxYawRad, maxYawRad);
    const desiredPitch = THREE.MathUtils.clamp((usePointer ? st.pointerY : idleLookY * 0.45) * maxPitchRad, -maxPitchRad, maxPitchRad);

    const headLerp = 1 - Math.exp(-5.8 * delta);
    st.headYaw = THREE.MathUtils.lerp(st.headYaw, desiredYaw, headLerp);
    st.headPitch = THREE.MathUtils.lerp(st.headPitch, desiredPitch, headLerp);
    st.pelvisYaw = THREE.MathUtils.lerp(st.pelvisYaw, desiredYaw * 0.3, 1 - Math.exp(-3.6 * delta));
    st.popScale = THREE.MathUtils.lerp(st.popScale, 1, 1 - Math.exp(-10 * delta));

    const floatY = variant === 'full' ? -0.006 * (0.5 - 0.5 * Math.cos(t * 2.1)) : Math.sin(t * 1.9) * 0.022;

    if (bones.pelvis) {
      bones.pelvis.position.y = bones.pelvisBasePos.y + floatY;
      bones.pelvis.rotation.y = st.pelvisYaw;
      bones.pelvis.rotation.z = Math.sin(t * 0.9) * 0.015;
    }

    if (bones.head) {
      bones.head.rotation.y = st.headYaw;
      bones.head.rotation.x = st.headPitch;
      bones.head.rotation.z = Math.sin(t * 0.8) * 0.022;
    }

    if (groupRef.current) {
      groupRef.current.scale.setScalar(st.popScale);
    }

    const led = ledRef.current;
    if (led) {
      drawLedFace(led.ctx, led.substrate, st.activeExpr, st.eyeX, st.eyeY, blinkScaleY, t);
      led.texture.needsUpdate = true;
    }
  });

  const baseY = variant === 'full' ? -0.44 : -0.54;
  const baseRotY = variant === 'head' ? -0.14 : variant === 'full' ? 0.14 : 0;

  return (
    <group ref={groupRef}>
      <group position={[0, baseY, 0]} rotation={[0, baseRotY, 0]}>
        <primitive object={robotScene} />
        {variant !== 'visor' && (
          <ContactShadows
            position={[0, variant === 'full' ? 0.001 : 0.24, 0]}
            opacity={variant === 'full' ? 0.28 : 0.18}
            scale={variant === 'full' ? 1.65 : 1.1}
            blur={2.8}
            far={1.2}
            resolution={256}
            color="#090d14"
          />
        )}
      </group>
    </group>
  );
}

export default function ContactRobotPart({
  variant,
  className = '',
  dark = false,
}: {
  variant: ContactRobotVariant;
  className?: string;
  dark?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const [exprIndex, setExprIndex] = useState(() =>
    Math.max(0, EXPRESSIONS_CYCLE.indexOf(DEFAULT_EXPR_BY_VARIANT[variant])),
  );
  const [pulseCount, setPulseCount] = useState(0);

  const expression = EXPRESSIONS_CYCLE[exprIndex];
  const cam = CAMERA_BY_VARIANT[variant];

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      const t = setTimeout(() => setInView(true), 0);
      return () => clearTimeout(t);
    }
    const observer = new IntersectionObserver(
      entries => {
        setInView(Boolean(entries[0]?.isIntersecting));
      },
      { rootMargin: '150px 0px 150px 0px', threshold: 0.01 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const cycleExpression = () => {
    setExprIndex(current => (current + 1) % EXPRESSIONS_CYCLE.length);
    setPulseCount(c => c + 1);
  };

  return (
    <div
      ref={containerRef}
      className={`contact-robot-stage contact-robot-stage--${variant}${dark ? ' is-dark' : ''}${className ? ` ${className}` : ''}`}
    >
      <Canvas
        frameloop={inView ? 'always' : 'never'}
        shadows
        dpr={[1, 2]}
        camera={{ position: cam.pos, fov: cam.fov, near: 0.1, far: 20 }}
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: dark ? 1.12 : 1.04,
        }}
        style={{ width: '100%', height: '100%', background: 'transparent' }}
      >
        <ambientLight intensity={dark ? 0.34 : 0.4} color="#eef3f8" />
        <directionalLight
          position={[-2.4, 2.8, 2.4]}
          intensity={dark ? 1.9 : 1.7}
          color="#fffdf9"
          castShadow
          shadow-mapSize={[512, 512]}
          shadow-bias={-0.0004}
        />
        <directionalLight position={[2.4, 1.4, -1.8]} intensity={dark ? 1.05 : 0.72} color="#dce8f8" />
        <directionalLight position={[0, 2.4, -2.5]} intensity={dark ? 1.35 : 0.92} color="#eef4ff" />

        <Environment resolution={128} frames={1}>
          <Lightformer
            form="ring"
            intensity={2.4}
            color="#ffffff"
            position={[-0.7, 2.2, 2.2]}
            rotation={[Math.PI / 3.2, -0.25, 0]}
            scale={[2.6, 1.6, 1]}
          />
          <Lightformer
            form="rect"
            intensity={1.55}
            color="#f4f8ff"
            position={[-3.2, 1.5, 1.2]}
            rotation={[0, Math.PI / 2.4, 0]}
            scale={[3.5, 2.5, 1]}
          />
          <Lightformer
            form="rect"
            intensity={1.25}
            color="#dce8f6"
            position={[0.4, 2.4, -3.0]}
            scale={[4.0, 2.0, 1]}
          />
        </Environment>

        <Suspense fallback={null}>
          <RobotPartModel
            variant={variant}
            expression={expression}
            pulseCount={pulseCount}
            containerRef={containerRef}
          />
        </Suspense>
      </Canvas>
      <button
        type="button"
        className="contact-robot-trigger"
        onClick={cycleExpression}
        aria-label={`Robot expression: ${expression}. Click to change expression`}
      />
    </div>
  );
}

useGLTF.preload(MODEL_URL);
