'use client';

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, useGLTF } from '@react-three/drei';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { isTouchOnlyDevice } from '../lib/device';

export type RobotExpression =
  | 'happy'
  | 'excited'
  | 'laughing'
  | 'angry'
  | 'sleepy'
  | 'sad'
  | 'confused'
  | 'proud'
  | 'surprised';

export interface RobotHero3DProps {
  expression?: RobotExpression;
  trackMouse?: boolean;
  scale?: number;
  framing?: 'full' | 'bust';
  className?: string;
  modelUrl?: string;
}

const DEFAULT_MODEL_URL = '/robot_companion.glb';

// ============================================================
// REFERENCE-MATCHED PIXEL-ART EXPRESSION MATRICES
// Drawn onto the 512x512 recessed curved LED_Screen CanvasTexture
// ============================================================
const EXPRESSION_GRIDS: Record<RobotExpression, { rows: string[]; cell: number; yBias?: number }> = {
  // Happy (^ ^ sleek glowing arches)
  happy: {
    cell: 14,
    yBias: -4,
    rows: [
      '.####.......####.',
      '######.....######',
      '##..##.....##..##',
      '##..##.....##..##',
    ],
  },
  // Excited (^ ^ + open D-smile + twinkling sparkles)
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
  // Laughing (^ ^ + rosy pixel cheeks + wide laughing mouth)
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
  // Angry / Firm (angled fierce eyes + outer accent dots)
  angry: {
    cell: 13,
    yBias: 0,
    rows: [
      '#.............#',
      '..##.......##..',
      '.#####...#####.',
      '.#####...#####.',
      '..####...####..',
      '...##.....##...',
    ],
  },
  // Sleepy (gentle droopy u u half-closed eyes)
  sleepy: {
    cell: 14,
    yBias: 6,
    rows: [
      '##..##.....##..##',
      '######.....######',
      '.####.......####.',
    ],
  },
  // Sad (inward-upward slanted worried brows + drooping eyes)
  sad: {
    cell: 13,
    yBias: 2,
    rows: [
      '....##...##....',
      '...##.....##...',
      '.###.......###.',
      '..###.....###..',
      '..###.....###..',
      '...#.......#...',
    ],
  },
  // Confused / Curious (asymmetric brows + glowing ?)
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
  // Proud / Confident (angled brows + ^ ^ eyes + smirk)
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
  // Surprised (raised arched brows + wide eyes with pupils + small o mouth)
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
};

// Expression-specific subtle head & body posture offsets (organic, restrained)
const EXPRESSION_POSTURE: Record<
  RobotExpression,
  { pitch: number; roll: number; bounce: number; idleLift: number }
> = {
  happy: { pitch: -0.025, roll: 0.0, bounce: 0.0025, idleLift: 0.003 },
  excited: { pitch: -0.052, roll: 0.018, bounce: 0.008, idleLift: 0.006 },
  laughing: { pitch: -0.045, roll: -0.016, bounce: 0.007, idleLift: 0.005 },
  angry: { pitch: 0.045, roll: 0.0, bounce: 0.0, idleLift: -0.003 },
  sleepy: { pitch: 0.068, roll: 0.025, bounce: 0.0, idleLift: -0.006 },
  sad: { pitch: 0.062, roll: -0.022, bounce: 0.0, idleLift: -0.005 },
  confused: { pitch: 0.015, roll: 0.064, bounce: 0.0, idleLift: 0.0 },
  proud: { pitch: -0.048, roll: -0.022, bounce: 0.0, idleLift: 0.005 },
  surprised: { pitch: -0.038, roll: 0.0, bounce: 0.004, idleLift: 0.004 },
};

// Pre-render the subtle dark LED dot-matrix substrate once onto an offscreen canvas
function createLedSubstrateCanvas(size: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#07090d';
  ctx.fillRect(0, 0, size, size);

  // Subtle dark unlit LED dot-matrix grid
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
  expression: RobotExpression,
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

  // Strictly clamp eye offset inside an ellipse well within the curved visor bezel
  // (Visor opening spans x:[80..432], y:[12..500] on 512px UV space)
  const maxRx = Math.max(20, 152 - totalW * 0.5);
  const maxRy = Math.max(18, 175 - totalH * 0.5);
  const nx = offsetX / maxRx;
  const ny = offsetY / maxRy;
  const rad = Math.hypot(nx, ny);
  const clampScale = rad > 1 ? 1 / rad : 1;
  const cx = size * 0.5 + offsetX * clampScale;
  const cy = size * 0.5 + (spec.yBias ?? 0) + offsetY * clampScale;

  // Subtle sparkle twinkle pulse on excited expression
  const twinkle = expression === 'excited' ? 0.85 + 0.15 * Math.sin(time * 9.0) : 1.0;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1.0 + (1.0 - blinkScaleY) * 0.12, Math.max(0.06, blinkScaleY));

  // Soft controlled LED optical bloom
  ctx.shadowColor = `rgba(225, 242, 255, ${(0.88 * twinkle).toFixed(2)})`;
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#f8fbff';

  const startX = -totalW * 0.5;
  const startY = -totalH * 0.5;

  for (let r = 0; r < numRows; r++) {
    const row = rows[r];
    for (let c = 0; c < numCols; c++) {
      if (row[c] !== '#') continue;
      const px = startX + c * cell + gap * 0.5;
      const py = startY + r * cell + gap * 0.5;
      ctx.fillRect(px, py, drawPx, drawPx);
    }
  }

  // Second crisp bright core pass (zero shadow blur) for sharp LED cell definition
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  for (let r = 0; r < numRows; r++) {
    const row = rows[r];
    for (let c = 0; c < numCols; c++) {
      if (row[c] !== '#') continue;
      const px = startX + c * cell + gap * 0.5;
      const py = startY + r * cell + gap * 0.5;
      ctx.fillRect(px, py, drawPx, drawPx);
    }
  }

  ctx.restore();
}

// ============================================================
// INTERNAL RIGGED ROBOT SCENE COMPONENT
// ============================================================
interface RobotModelProps {
  expression: RobotExpression;
  trackMouse: boolean;
  scale: number;
  framing: 'full' | 'bust';
  modelUrl: string;
  containerRef: React.RefObject<HTMLDivElement | null>;
}

const RobotModel: React.FC<RobotModelProps> = ({
  expression,
  trackMouse,
  scale,
  framing,
  modelUrl,
  containerRef,
}) => {
  const gltf = useGLTF(modelUrl);

  // Clone with SkeletonUtils so multiple instances work independently
  const robotScene = useMemo(() => cloneSkinned(gltf.scene), [gltf.scene]);

  // Dynamic 512x512 LED CanvasTexture stored in a ref (safe to mutate at 60fps under React 19)
  const ledRef = useRef<{
    canvas: HTMLCanvasElement;
    ctx: CanvasRenderingContext2D;
    substrate: HTMLCanvasElement;
    texture: THREE.CanvasTexture;
  } | null>(null);

  // References to articulated bones in the GLB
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

  // Pointer & animation state (mutable ref -> zero React re-renders at 60fps!)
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
    posturePitch: 0,
    postureRoll: 0,
    postureLift: 0,
    blinkTimer: 2.8,
    blinkPhase: -1, // -1 = open, 0..1 = blinking
    activeExpr: expression,
    pendingExpr: expression,
  });

  // Trigger a smooth natural blink transition whenever `expression` prop changes
  useEffect(() => {
    const st = animState.current;
    if (st.activeExpr !== expression) {
      st.pendingExpr = expression;
      if (st.blinkPhase < 0) {
        st.blinkPhase = 0; // initiate quick natural blink to swap expression cleanly
      }
    }
  }, [expression]);

  // Bind materials, find named nodes (`Head`, `Neck`, `Pelvis`, `Visor_Glass`, `LED_Screen`), and configure shadows
  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;
    const substrate = createLedSubstrateCanvas(512);
    const texture = new THREE.CanvasTexture(canvas);
    texture.flipY = false; // glTF UV (0,0) = top-left matches HTML canvas (0,0)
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
      emissiveIntensity: 1.45,
      roughness: 0.52,
      metalness: 0.0,
    });

    bonesRef.current.pelvis = null;
    bonesRef.current.neck = null;
    bonesRef.current.head = null;

    robotScene.traverse(obj => {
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
        mesh.castShadow = mesh.name !== 'Visor_Glass' && mesh.name !== 'LED_Screen';
        mesh.receiveShadow = mesh.name !== 'Visor_Glass';

        if (mesh.name === 'Visor_Glass') {
          mesh.material = glassMat;
          mesh.renderOrder = 3;
        } else if (mesh.name === 'LED_Screen') {
          mesh.material = ledMat;
          mesh.renderOrder = 1;
        }
      }
    });

    // Draw initial expression frame immediately
    drawLedFace(ctx, substrate, animState.current.activeExpr, 0, 0, 1, 0);
    texture.needsUpdate = true;

    return () => {
      ledRef.current = null;
      glassMat.dispose();
      ledMat.dispose();
      texture.dispose();
    };
  }, [robotScene]);

  // Full-viewport cursor tracking relative to the robot's screen position
  // Uses isTouchOnlyDevice() so hybrid touchscreen laptops still track mouse/trackpad cleanly
  useEffect(() => {
    const st = animState.current;
    st.isTouchOnly = isTouchOnlyDevice();

    if (!trackMouse || st.isTouchOnly) {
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
        const centerX = rect.left + rect.width * 0.5;
        const centerY = rect.top + rect.height * 0.44;
        const spanX = Math.max(window.innerWidth * 0.42, rect.width * 0.9);
        const spanY = Math.max(window.innerHeight * 0.42, rect.height * 0.85);
        st.pointerX = THREE.MathUtils.clamp((e.clientX - centerX) / spanX, -1, 1);
        st.pointerY = THREE.MathUtils.clamp((e.clientY - centerY) / spanY, -1, 1);
      } else {
        const w = Math.max(1, window.innerWidth);
        const h = Math.max(1, window.innerHeight);
        st.pointerX = THREE.MathUtils.clamp((e.clientX / w) * 2 - 1, -1, 1);
        st.pointerY = THREE.MathUtils.clamp((e.clientY / h) * 2 - 1, -1, 1);
      }
      st.pointerActive = true;
    };

    const onPointerLeave = () => {
      st.pointerActive = false;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.documentElement.addEventListener('mouseleave', onPointerLeave, { passive: true });
    window.addEventListener('blur', onPointerLeave);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      document.documentElement.removeEventListener('mouseleave', onPointerLeave);
      window.removeEventListener('blur', onPointerLeave);
    };
  }, [trackMouse, containerRef]);

  // 60fps organic idle + additive damped mouse follow + live LED eye canvas
  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const st = animState.current;
    const bones = bonesRef.current;

    // 1. Blink state machine (every ~3.5-5.5s, plus swaps pending expression at closed midpoint)
    let blinkScaleY = 1.0;
    if (st.blinkPhase >= 0) {
      st.blinkPhase += delta * 6.5; // ~0.15s crisp natural blink
      if (st.blinkPhase >= 0.5 && st.activeExpr !== st.pendingExpr) {
        st.activeExpr = st.pendingExpr;
      }
      if (st.blinkPhase >= 1.0) {
        st.blinkPhase = -1;
        st.blinkTimer = 3.2 + Math.random() * 2.4;
      } else {
        const tri = st.blinkPhase < 0.5 ? st.blinkPhase * 2 : (1 - st.blinkPhase) * 2;
        blinkScaleY = 1.0 - tri * 0.92;
      }
    } else {
      st.blinkTimer -= delta;
      if (st.blinkTimer <= 0) {
        st.blinkPhase = 0;
      }
    }

    // 2. Target gaze: cursor when active, otherwise gentle organic idle look-around
    const usePointer = trackMouse && st.pointerActive && !st.isTouchOnly;
    const idleLookX = Math.sin(t * 0.55) * 0.42 + Math.sin(t * 1.15) * 0.16;
    const idleLookY = Math.sin(t * 0.42 + 0.8) * 0.22;

    const targetGazeX = usePointer ? st.pointerX : idleLookX;
    const targetGazeY = usePointer ? st.pointerY : idleLookY;

    // Eyes track faster & crisper than the head (natural eye-lead / head-lag!)
    const eyeLerp = 1 - Math.exp(-13.0 * delta);
    st.eyeX = THREE.MathUtils.lerp(st.eyeX, targetGazeX * 52, eyeLerp);
    st.eyeY = THREE.MathUtils.lerp(st.eyeY, targetGazeY * 30, eyeLerp);

    // Additive head follow clamped cleanly to natural ±19° yaw and ±10° pitch
    const maxYawRad = THREE.MathUtils.degToRad(19);
    const maxPitchRad = THREE.MathUtils.degToRad(10);
    const desiredYaw = THREE.MathUtils.clamp(
      (usePointer ? st.pointerX : idleLookX * 0.55) * maxYawRad,
      -maxYawRad,
      maxYawRad,
    );
    const desiredPitch = THREE.MathUtils.clamp(
      (usePointer ? st.pointerY : idleLookY * 0.45) * maxPitchRad,
      -maxPitchRad,
      maxPitchRad,
    );

    const headLerp = 1 - Math.exp(-5.8 * delta);
    st.headYaw = THREE.MathUtils.lerp(st.headYaw, desiredYaw, headLerp);
    st.headPitch = THREE.MathUtils.lerp(st.headPitch, desiredPitch, headLerp);
    st.pelvisYaw = THREE.MathUtils.lerp(st.pelvisYaw, desiredYaw * 0.32, 1 - Math.exp(-3.6 * delta));

    // Smoothly blend expression-driven posture offsets
    const targetPosture = EXPRESSION_POSTURE[st.activeExpr] || EXPRESSION_POSTURE.happy;
    const postureLerp = 1 - Math.exp(-4.0 * delta);
    st.posturePitch = THREE.MathUtils.lerp(st.posturePitch, targetPosture.pitch, postureLerp);
    st.postureRoll = THREE.MathUtils.lerp(st.postureRoll, targetPosture.roll, postureLerp);
    st.postureLift = THREE.MathUtils.lerp(st.postureLift, targetPosture.idleLift, postureLerp);

    // 3. Rhythmic breathing (~1.4cm vertical micro-bob), weight shifting & subtle energetic micro-bounce
    const breathWave = Math.sin(t * 2.1); // ~3s organic breathing period
    const breathY = -0.007 * (0.5 - 0.5 * Math.cos(t * 2.1));
    const energyBounce =
      targetPosture.bounce > 0 ? Math.abs(Math.sin(t * 5.2)) * targetPosture.bounce : 0;

    // Gentle weight shift over grounded rubber soles
    const weightX = Math.sin(t * 0.68) * 0.0065 + (usePointer ? st.pointerX * 0.008 : 0);
    const pelvisRoll = -weightX * 2.0;

    if (bones.pelvis) {
      bones.pelvis.position.set(
        bones.pelvisBasePos.x + weightX,
        bones.pelvisBasePos.y + breathY + energyBounce + st.postureLift,
        bones.pelvisBasePos.z,
      );
      bones.pelvis.rotation.set(0, st.pelvisYaw, pelvisRoll);
    }

    // Mechanical cushioning & counter-dampening at the neck joint
    if (bones.neck) {
      bones.neck.position.set(
        bones.neckBasePos.x,
        bones.neckBasePos.y - 0.002 * (0.5 - 0.5 * Math.cos(t * 2.1 - 0.45)),
        bones.neckBasePos.z,
      );
      bones.neck.rotation.set(0.008 * breathWave, st.pelvisYaw * 0.3, -pelvisRoll * 0.35);
    }

    // Layered ADDITIVE head motion: idle breathing nod + expression tilt + damped mouse follow!
    if (bones.head) {
      const idleRoll = Math.sin(t * 0.72 + 0.6) * 0.024;
      const idlePitch = Math.sin(t * 2.1 - 0.5) * 0.012;
      bones.head.rotation.set(
        st.headPitch + st.posturePitch + idlePitch,
        st.headYaw,
        st.postureRoll + idleRoll - st.headYaw * 0.14,
      );
    }

    // 4. Redraw recessed LED matrix CanvasTexture smoothly
    const led = ledRef.current;
    if (led) {
      drawLedFace(led.ctx, led.substrate, st.activeExpr, st.eyeX, st.eyeY, blinkScaleY, t);
      led.texture.needsUpdate = true;
    }
  });

  const isBust = framing === 'bust';
  const groupY = isBust ? -0.58 * scale : -0.45 * scale;
  const effectiveScale = isBust ? scale : scale;

  // Grounded heroic framing (or oversized bust portrait rising from below)
  return (
    <group position={[0, groupY, 0]} scale={effectiveScale}>
      <primitive object={robotScene} />
      {!isBust && (
        <ContactShadows
          position={[0, 0.001, 0]}
          opacity={0.34}
          scale={1.85}
          blur={2.6}
          far={1.1}
          resolution={256}
          color="#090d14"
        />
      )}
    </group>
  );
};

// Automatically adjusts camera distance so the robot never clips horizontally or awkwardly across any viewport aspect ratio
const ResponsiveCameraRig: React.FC<{ scale: number; framing: 'full' | 'bust' }> = ({ scale, framing }) => {
  const { camera, size } = useThree();

  useEffect(() => {
    if (!(camera instanceof THREE.PerspectiveCamera)) return;
    const width = Math.max(1, size.width);
    const height = Math.max(1, size.height);
    const aspect = width / height;
    const halfVtan = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));

    if (framing === 'bust') {
      // Exact GLB bounds shifted by -0.58: head X=-0.50..+0.50, head Y=-0.216..+0.42, neck Y=-0.264..-0.21
      const isPortrait = aspect < 1.05;
      const halfH = (isPortrait ? 0.48 : 0.44) * scale;
      const halfW = (isPortrait ? 0.505 : 0.55) * scale;
      const frontOffset = (isPortrait ? 0.34 : 0.38) * scale;
      const distY = halfH / halfVtan + frontOffset;
      const distX = halfW / (halfVtan * aspect) + frontOffset;
      const targetZ = Math.max(distY, distX);
      // On portrait screens keep the head framed high and prominent near the headline
      const lookY = isPortrait ? 0.04 * scale : -0.02 * scale;

      camera.position.set(0, lookY, targetZ);
      camera.lookAt(0, lookY, 0);
      camera.updateProjectionMatrix();
      return;
    }

    // Full-body bounding envelope including head rotation & breathing headroom + front depth offset
    const halfH = 0.58 * scale;
    const halfW = 0.62 * scale;
    const frontOffset = 0.55 * scale;

    const distY = halfH / halfVtan + frontOffset;
    const distX = halfW / (halfVtan * aspect) + frontOffset;
    const targetZ = Math.max(2.55 * scale, distY, distX);

    camera.position.set(0, 0.02 * scale, targetZ);
    camera.lookAt(0, 0.02 * scale, 0);
    camera.updateProjectionMatrix();
  }, [camera, size.width, size.height, scale, framing]);

  return null;
};

// ============================================================
// PUBLIC PLUG-AND-PLAY HERO COMPONENT
// ============================================================
export const RobotHero3D: React.FC<RobotHero3DProps> = ({
  expression = 'happy',
  trackMouse = true,
  scale = 1,
  framing = 'full',
  className = '',
  modelUrl = DEFAULT_MODEL_URL,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      entries => {
        setInView(Boolean(entries[0]?.isIntersecting));
      },
      { threshold: 0.01 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const initialZ = framing === 'bust' ? 1.88 * scale : 2.55 * scale;
  const initialY = framing === 'bust' ? 0.04 * scale : 0.02 * scale;

  return (
    <div
      ref={containerRef}
      className={className}
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        pointerEvents: 'none', // Never hijacks page scroll or blocks Hero buttons
        userSelect: 'none',
      }}
      aria-label="Interactive 3D companion robot"
    >
      <Canvas
        frameloop={inView ? 'always' : 'demand'}
        shadows
        dpr={[1, 2]}
        camera={{ position: [0, initialY, initialZ], fov: 33, near: 0.1, far: 25 }}
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.04,
        }}
        style={{ width: '100%', height: '100%', background: 'transparent' }}
      >
        <ResponsiveCameraRig scale={scale} framing={framing} />
        {/* High-Key Softbox Studio Lighting matching cool obsidian/titanium palette */}
        <ambientLight intensity={0.3} color="#eef3f8" />
        <directionalLight
          position={[-2.6, 2.8, 2.2]}
          intensity={1.78}
          color="#fffdf9"
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-bias={-0.0004}
        />
        <directionalLight position={[2.4, 1.4, -1.8]} intensity={0.62} color="#dce8f8" />
        <directionalLight position={[0.0, 2.4, -2.5]} intensity={0.92} color="#eef4ff" />

        {/* Procedural Self-Contained Studio HDRI Softbox Reflections (Zero external HDR URLs) */}
        <Environment resolution={256} frames={1}>
          {/* Curved top-front-left studio window reflection on the glossy curved visor dome */}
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
          {/* Subtle cool rim reflection */}
          <Lightformer
            form="rect"
            intensity={1.2}
            color="#dce8f6"
            position={[0.4, 2.4, -3.0]}
            rotation={[0, 0, 0]}
            scale={[4.0, 2.0, 1]}
          />
          {/* Dark right-side negative-fill card for natural 3D shadow volume */}
          <Lightformer
            form="rect"
            intensity={0.05}
            color="#0b0e14"
            position={[3.0, 0.5, 0.5]}
            rotation={[0, -Math.PI / 2, 0]}
            scale={[4.0, 4.0, 1]}
          />
        </Environment>

        <Suspense fallback={null}>
          <RobotModel
            expression={expression}
            trackMouse={trackMouse}
            scale={scale}
            framing={framing}
            modelUrl={modelUrl}
            containerRef={containerRef}
          />
        </Suspense>
      </Canvas>
    </div>
  );
};

useGLTF.preload(DEFAULT_MODEL_URL);

export default RobotHero3D;
