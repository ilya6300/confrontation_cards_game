import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { PetVisualState } from './PetAvatar';

interface HoloPodium3DProps {
  beamColor: string;
  isHologram?: boolean;
  visualState?: PetVisualState;
  compact?: boolean;
  className?: string;
}

function createBeamGradientTexture(hexColor: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const color = new THREE.Color(hexColor);
    const r = Math.round(color.r * 255);
    const g = Math.round(color.g * 255);
    const b = Math.round(color.b * 255);
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    // Top = transparent, bottom = glowing emitter rim
    grad.addColorStop(0.0, `rgba(${r}, ${g}, ${b}, 0.0)`);
    grad.addColorStop(0.45, `rgba(${r}, ${g}, ${b}, 0.14)`);
    grad.addColorStop(0.85, `rgba(${r}, ${g}, ${b}, 0.42)`);
    grad.addColorStop(1.0, `rgba(${r}, ${g}, ${b}, 0.65)`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 4, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createCoreDiscTexture(hexColor: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const color = new THREE.Color(hexColor);
    const r = Math.round(color.r * 255);
    const g = Math.round(color.g * 255);
    const b = Math.round(color.b * 255);
    const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    grad.addColorStop(0.0, `rgba(255, 255, 255, 0.95)`);
    grad.addColorStop(0.28, `rgba(${r}, ${g}, ${b}, 0.85)`);
    grad.addColorStop(0.68, `rgba(${r}, ${g}, ${b}, 0.25)`);
    grad.addColorStop(1.0, `rgba(${r}, ${g}, ${b}, 0.0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Genuine real-time Three.js 3D octagonal metallic emitter pedestal with
 * glowing plasma core, counter-rotating holo-gimbals, volumetric light cone,
 * and ascending data motes.
 */
export const HoloPodium3D: React.FC<HoloPodium3DProps> = ({
  beamColor,
  isHologram = false,
  visualState = 'idle',
  compact = false,
  className = '',
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const visualStateRef = useRef<PetVisualState>(visualState);
  visualStateRef.current = visualState;
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.pointerEvents = 'none';

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const initW = Math.max(container.clientWidth, 160);
    const initH = Math.max(container.clientHeight, 72);
    renderer.setSize(initW, initH, false);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, initW / initH, 0.1, 30);
    camera.position.set(0, 1.48, 3.85);
    camera.lookAt(0, 0.12, 0);

    const accent = new THREE.Color(beamColor);

    // Lighting
    const ambient = new THREE.AmbientLight(0x9bb8d4, 0.75);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xeef6ff, 1.45);
    keyLight.position.set(2.4, 4.2, 3.1);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(accent, 2.2, 8);
    rimLight.position.set(0, 0.5, 0);
    scene.add(rimLight);

    const backLight = new THREE.DirectionalLight(accent, 0.85);
    backLight.position.set(-2.5, 2.0, -2.5);
    scene.add(backLight);

    // Root podium group
    const root = new THREE.Group();
    root.position.y = -0.22;
    scene.add(root);

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(obj: T): T => {
      disposables.push(obj);
      return obj;
    };

    // 1. Armored Octagonal Base Hull
    const hullMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x162330,
        metalness: 0.84,
        roughness: 0.28,
      })
    );
    const trimMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x263a4d,
        metalness: 0.9,
        roughness: 0.22,
      })
    );
    const emissiveMat = track(
      new THREE.MeshStandardMaterial({
        color: accent,
        emissive: accent,
        emissiveIntensity: isHologram ? 1.55 : 1.2,
        roughness: 0.2,
        metalness: 0.3,
      })
    );

    const lowerBaseGeo = track(new THREE.CylinderGeometry(1.16, 1.32, 0.18, 8));
    const lowerBase = new THREE.Mesh(lowerBaseGeo, hullMat);
    lowerBase.position.y = -0.05;
    root.add(lowerBase);

    const upperCollarGeo = track(new THREE.CylinderGeometry(0.92, 1.12, 0.11, 8));
    const upperCollar = new THREE.Mesh(upperCollarGeo, trimMat);
    upperCollar.position.y = 0.095;
    root.add(upperCollar);

    // 8 Radial Armored Clamps + Corner Indicator Strips
    const strutGeo = track(new THREE.BoxGeometry(0.11, 0.17, 0.22));
    const ledGeo = track(new THREE.BoxGeometry(0.055, 0.035, 0.08));
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4 + Math.PI / 8;
      const radius = 1.07;
      const strut = new THREE.Mesh(strutGeo, trimMat);
      strut.position.set(Math.sin(angle) * radius, 0.03, Math.cos(angle) * radius);
      strut.rotation.y = angle;
      root.add(strut);

      const led = new THREE.Mesh(ledGeo, emissiveMat);
      led.position.set(Math.sin(angle) * (radius + 0.07), 0.06, Math.cos(angle) * (radius + 0.07));
      led.rotation.y = angle;
      root.add(led);
    }

    // 2. Beveled Emitter Ring & Glowing Energy Core Disc
    const innerRimGeo = track(new THREE.TorusGeometry(0.82, 0.042, 12, 36));
    const innerRim = new THREE.Mesh(innerRimGeo, trimMat);
    innerRim.rotation.x = Math.PI / 2;
    innerRim.position.y = 0.155;
    root.add(innerRim);

    const glowingRimGeo = track(new THREE.TorusGeometry(0.76, 0.016, 10, 36));
    const glowingRim = new THREE.Mesh(glowingRimGeo, emissiveMat);
    glowingRim.rotation.x = Math.PI / 2;
    glowingRim.position.y = 0.16;
    root.add(glowingRim);

    const coreTex = track(createCoreDiscTexture(beamColor));
    const coreMat = track(
      new THREE.MeshBasicMaterial({
        map: coreTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const coreGeo = track(new THREE.CircleGeometry(0.75, 32));
    const coreDisc = new THREE.Mesh(coreGeo, coreMat);
    coreDisc.rotation.x = -Math.PI / 2;
    coreDisc.position.y = 0.162;
    root.add(coreDisc);

    // 3. Counter-Rotating 3D Holographic Calibration Rings
    const holoRingMat = track(
      new THREE.MeshBasicMaterial({
        color: accent,
        transparent: true,
        opacity: isHologram ? 0.72 : 0.56,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );

    // Outer segmented orbital arcs
    const arcGroup1 = new THREE.Group();
    arcGroup1.position.y = 0.24;
    const arcGeo1 = track(new THREE.TorusGeometry(0.98, 0.014, 8, 36, Math.PI * 0.74));
    for (let k = 0; k < 2; k++) {
      const arc = new THREE.Mesh(arcGeo1, holoRingMat);
      arc.rotation.x = Math.PI / 2;
      arc.rotation.z = k * Math.PI;
      arcGroup1.add(arc);
    }
    root.add(arcGroup1);

    // Middle tilted holo-gimbal
    const arcGroup2 = new THREE.Group();
    arcGroup2.position.y = 0.42;
    arcGroup2.rotation.x = 0.12;
    arcGroup2.rotation.z = -0.07;
    const arcGeo2 = track(new THREE.TorusGeometry(0.84, 0.011, 8, 32, Math.PI * 0.55));
    for (let k = 0; k < 3; k++) {
      const arc = new THREE.Mesh(arcGeo2, holoRingMat);
      arc.rotation.x = Math.PI / 2;
      arc.rotation.z = (k * Math.PI * 2) / 3;
      arcGroup2.add(arc);
    }
    root.add(arcGroup2);

    // 4. Volumetric Upward Projection Light Cone
    const beamTex = track(createBeamGradientTexture(beamColor));
    const beamMat = track(
      new THREE.MeshBasicMaterial({
        map: beamTex,
        transparent: true,
        opacity: isHologram ? 0.65 : 0.46,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const beamGeo = track(new THREE.CylinderGeometry(1.06, 0.74, 1.15, 32, 1, true));
    const beamCone = new THREE.Mesh(beamGeo, beamMat);
    beamCone.position.y = 0.72;
    root.add(beamCone);

    // 5. Rising 3D Holographic Particles
    const particleCount = 26;
    const positions = new Float32Array(particleCount * 3);
    const speeds = new Float32Array(particleCount);
    for (let i = 0; i < particleCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const rad = 0.18 + Math.random() * 0.58;
      positions[i * 3] = Math.cos(angle) * rad;
      positions[i * 3 + 1] = 0.18 + Math.random() * 1.05;
      positions[i * 3 + 2] = Math.sin(angle) * rad;
      speeds[i] = 0.25 + Math.random() * 0.4;
    }
    const particleGeo = track(new THREE.BufferGeometry());
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const particleMat = track(
      new THREE.PointsMaterial({
        color: accent,
        size: 0.055,
        transparent: true,
        opacity: isHologram ? 0.88 : 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const particles = new THREE.Points(particleGeo, particleMat);
    root.add(particles);

    // ResizeObserver for crisp responsive scaling
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(Math.round(entry.contentRect.width), 64);
        const h = Math.max(Math.round(entry.contentRect.height), 40);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer?.setSize(w, h, false);
      }
    });
    ro.observe(container);

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      const vState = visualStateRef.current;
      const speedMult = vState === 'attack' ? 2.8 : vState === 'happy' ? 2.0 : 1.0;

      arcGroup1.rotation.y += dt * 0.65 * speedMult;
      arcGroup2.rotation.y -= dt * 0.92 * speedMult;
      root.rotation.y = Math.sin(elapsed * 0.45) * 0.08;

      const pulse = 0.85 + Math.sin(elapsed * 3.4 * speedMult) * 0.18;
      emissiveMat.emissiveIntensity = (isHologram ? 1.5 : 1.15) * pulse * (vState === 'idle' ? 1 : 1.3);
      rimLight.intensity = 2.0 * pulse;

      // Advance particles upward
      const posAttr = particleGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < particleCount; i++) {
        let y = posAttr.getY(i) + dt * speeds[i] * speedMult;
        if (y > 1.25) {
          y = 0.16;
          const a = Math.random() * Math.PI * 2;
          const r = 0.16 + Math.random() * 0.56;
          posAttr.setX(i, Math.cos(a) * r);
          posAttr.setZ(i, Math.sin(a) * r);
        }
        posAttr.setY(i, y);
      }
      posAttr.needsUpdate = true;

      renderer?.render(scene, camera);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      for (const d of disposables) {
        try {
          d.dispose();
        } catch {
          // ignore
        }
      }
      if (renderer) {
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      }
    };
  }, [beamColor, isHologram]);

  const sizeCls = compact
    ? 'w-36 h-16 sm:w-44 sm:h-20 landscape-sm:w-32 landscape-sm:h-14'
    : 'w-44 h-20 sm:w-52 sm:h-24 landscape-sm:w-36 landscape-sm:h-16';

  if (webglFailed) {
    return (
      <div
        aria-hidden="true"
        className={`relative flex items-center justify-center pointer-events-none ${sizeCls} ${className}`}
      >
        <div
          className="w-[82%] h-7 rounded-full border bg-gradient-to-b from-[#1e2d3b] via-[#0e1720] to-[#070b10]"
          style={{
            borderColor: `${beamColor}aa`,
            boxShadow: `0 6px 18px rgba(0,0,0,0.9), inset 0 1px 8px ${beamColor}88`,
          }}
        />
      </div>
    );
  }

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className={`relative pointer-events-none select-none ${sizeCls} ${className}`}
    />
  );
};
