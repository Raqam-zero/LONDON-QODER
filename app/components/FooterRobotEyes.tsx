'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { isTouchOnlyDevice } from '../lib/device';

/**
 * Generates a high-resolution procedural eyeball texture matching the RAQAM ZERO
 * pearl-titanium & cobalt-blue design system (#e8eff7 sclera, #2b4e96 / #5c8df0 iris).
 * Oriented so UV center (0.5, 0.5) sits on the +Z front pole when sphere is rotated -PI/2 on Y.
 */
function createEyeballTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // 1. Pearl-titanium sclera base (matches robot shell & site palette)
  const scleraGrad = ctx.createRadialGradient(w * 0.5, h * 0.5, 10, w * 0.5, h * 0.5, h * 0.62);
  scleraGrad.addColorStop(0, '#f4f8fd');
  scleraGrad.addColorStop(0.45, '#e2ebf5');
  scleraGrad.addColorStop(0.78, '#b8c7d9');
  scleraGrad.addColorStop(1, '#7e8fa6');
  ctx.fillStyle = scleraGrad;
  ctx.fillRect(0, 0, w, h);

  const cx = w * 0.5;
  const cy = h * 0.5;
  const irisR = 112;

  // 2. Soft limbal ambient shadow around iris
  const limbalShadow = ctx.createRadialGradient(cx, cy, irisR * 0.85, cx, cy, irisR * 1.25);
  limbalShadow.addColorStop(0, 'rgba(11, 27, 74, 0.34)');
  limbalShadow.addColorStop(0.6, 'rgba(11, 27, 74, 0.12)');
  limbalShadow.addColorStop(1, 'rgba(11, 27, 74, 0)');
  ctx.fillStyle = limbalShadow;
  ctx.beginPath();
  ctx.arc(cx, cy, irisR * 1.25, 0, Math.PI * 2);
  ctx.fill();

  // 3. Cobalt-to-ice-blue iris base
  const irisGrad = ctx.createRadialGradient(cx, cy, 18, cx, cy, irisR);
  irisGrad.addColorStop(0, '#070b14');
  irisGrad.addColorStop(0.38, '#1a3878');
  irisGrad.addColorStop(0.68, '#3b6fd4');
  irisGrad.addColorStop(0.88, '#7eaef8');
  irisGrad.addColorStop(0.95, '#18326b');
  irisGrad.addColorStop(1, '#091228');
  ctx.fillStyle = irisGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, irisR, 0, Math.PI * 2);
  ctx.fill();

  // 4. Radial iris fibers (subtle crisp detail like interactive-footer-7)
  ctx.save();
  ctx.translate(cx, cy);
  const fiberCount = 64;
  for (let i = 0; i < fiberCount; i++) {
    const angle = (i / fiberCount) * Math.PI * 2;
    const inner = 44 + (i % 3) * 5;
    const outer = irisR - 8 - (i % 2) * 6;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(219, 234, 255, 0.24)' : 'rgba(11, 27, 74, 0.28)';
    ctx.lineWidth = i % 3 === 0 ? 2.2 : 1.3;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
    ctx.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer);
    ctx.stroke();
  }
  ctx.restore();

  // 5. Inner luminous collar ring around pupil
  ctx.strokeStyle = 'rgba(219, 234, 255, 0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 50, 0, Math.PI * 2);
  ctx.stroke();

  // 6. Deep dark pupil
  const pupilGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 46);
  pupilGrad.addColorStop(0, '#020408');
  pupilGrad.addColorStop(0.84, '#050810');
  pupilGrad.addColorStop(1, 'rgba(5, 8, 16, 0.7)');
  ctx.fillStyle = pupilGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 46, 0, Math.PI * 2);
  ctx.fill();

  // 7. Crisp dual specular catchlights
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.beginPath();
  ctx.ellipse(cx - 26, cy - 26, 15, 11, -Math.PI / 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(219, 234, 255, 0.65)';
  ctx.beginPath();
  ctx.arc(cx + 22, cy + 20, 6.5, 0, Math.PI * 2);
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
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

  const eyeTexture = useMemo(() => createEyeballTexture(), []);

  useEffect(() => {
    return () => {
      eyeTexture.dispose();
    };
  }, [eyeTexture]);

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
    // Rotate both 3D eyeball spheres directly toward cursor
    st.rotY = THREE.MathUtils.lerp(st.rotY, targetNx * 0.58, follow);
    st.rotX = THREE.MathUtils.lerp(st.rotX, targetNy * 0.42, follow);
    // Subtle horizontal & vertical peek matching interactive-footer-7 feel
    st.shiftX = THREE.MathUtils.lerp(st.shiftX, targetNx * 0.08, follow);
    const targetPeek = st.pointerActive ? -targetNy * 0.055 : Math.sin(t * 1.25) * 0.022;
    st.peekY = THREE.MathUtils.lerp(st.peekY, targetPeek, follow);

    if (groupRef.current) {
      groupRef.current.position.x = st.shiftX;
      groupRef.current.position.y = -0.06 + st.peekY;
    }

    // Slight natural convergence when looking near center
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

    // Natural periodic blink with dark eyelids sweeping smoothly over the spheres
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

    // Rotate upper eyelid hemisphere down over the eye during blink
    const lidRotX = -Math.PI * 0.56 + blinkAmount * (Math.PI * 0.54);
    if (leftLidRef.current) leftLidRef.current.rotation.x = lidRotX;
    if (rightLidRef.current) rightLidRef.current.rotation.x = lidRotX;
  });

  const eyeRadius = 0.46;
  const eyeGap = 0.5;

  return (
    <group ref={groupRef} position={[0, -0.06, 0]}>
      {/* Left Eyeball Sphere */}
      <group position={[-eyeGap, 0, 0]}>
        <group ref={leftEyeRef}>
          {/* Rotate sphere -PI/2 on Y so equirectangular UV center (0.5, 0.5) faces +Z */}
          <mesh rotation={[0, -Math.PI / 2, 0]}>
            <sphereGeometry args={[eyeRadius, 48, 36]} />
            <meshPhysicalMaterial
              map={eyeTexture}
              roughness={0.08}
              metalness={0.05}
              clearcoat={1}
              clearcoatRoughness={0.05}
              reflectivity={0.95}
            />
          </mesh>
        </group>
        {/* Subtle dark eyelid shell for natural blinking */}
        <mesh ref={leftLidRef} rotation={[-Math.PI * 0.56, 0, 0]}>
          <sphereGeometry args={[eyeRadius * 1.028, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.54]} />
          <meshStandardMaterial color="#0b101c" roughness={0.65} metalness={0.2} side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* Right Eyeball Sphere */}
      <group position={[eyeGap, 0, 0]}>
        <group ref={rightEyeRef}>
          <mesh rotation={[0, -Math.PI / 2, 0]}>
            <sphereGeometry args={[eyeRadius, 48, 36]} />
            <meshPhysicalMaterial
              map={eyeTexture}
              roughness={0.08}
              metalness={0.05}
              clearcoat={1}
              clearcoatRoughness={0.05}
              reflectivity={0.95}
            />
          </mesh>
        </group>
        <mesh ref={rightLidRef} rotation={[-Math.PI * 0.56, 0, 0]}>
          <sphereGeometry args={[eyeRadius * 1.028, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.54]} />
          <meshStandardMaterial color="#0b101c" roughness={0.65} metalness={0.2} side={THREE.DoubleSide} />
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
          <ambientLight intensity={0.65} />
          <directionalLight position={[2.5, 3.5, 4.5]} intensity={1.45} color="#eef5ff" />
          <directionalLight position={[-3, -1.5, 2.5]} intensity={0.65} color="#5c8df0" />
          <Environment resolution={128}>
            <Lightformer
              form="ring"
              intensity={1.5}
              color="#eef5ff"
              position={[0, 3, 4]}
              scale={4}
            />
            <Lightformer
              form="rect"
              intensity={1.0}
              color="#5c8df0"
              position={[-4, 1, 2]}
              scale={[3, 6, 1]}
            />
          </Environment>
          <EyeSpheresScene containerRef={containerRef} reducedMotion={reducedMotion} />
        </Canvas>
      </div>
    </div>
  );
}
