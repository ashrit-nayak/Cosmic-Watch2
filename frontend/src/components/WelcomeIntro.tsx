"use client";

import { useEffect, useRef, useState } from "react";

const INTRO_DURATION_MS = 2000;

export default function WelcomeIntro({ onComplete }: { onComplete: () => void }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [fadeOut, setFadeOut] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let removeTimerId: ReturnType<typeof setTimeout>;
    let dispose: (() => void) | null = null;
    const container = containerRef.current;
    if (!container) return;

    const timeoutId = setTimeout(() => {
      if (cancelled) return;
      setFadeOut(true);
      removeTimerId = setTimeout(() => {
        if (!cancelled) onComplete();
      }, 500);
    }, INTRO_DURATION_MS);

    (async () => {
      try {
        const Three = await import("three");

        const scene = new Three.Scene();
        scene.background = new Three.Color(0x0b0d12);
        const camera = new Three.PerspectiveCamera(
          60,
          container.clientWidth / container.clientHeight,
          0.1,
          100
        );
        camera.position.set(0, 0, 3);
        const renderer = new Three.WebGLRenderer({ antialias: true, alpha: false });
        renderer.setSize(container.clientWidth, container.clientHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        container.innerHTML = "";
        container.appendChild(renderer.domElement);

        // Stars
        const starGeom = new Three.BufferGeometry();
        const starCount = 800;
        const positions = new Float32Array(starCount * 3);
        for (let i = 0; i < starCount * 3; i += 3) {
          positions[i] = (Math.random() - 0.5) * 20;
          positions[i + 1] = (Math.random() - 0.5) * 20;
          positions[i + 2] = (Math.random() - 0.5) * 20;
        }
        starGeom.setAttribute("position", new Three.BufferAttribute(positions, 3));
        const stars = new Three.Points(
          starGeom,
          new Three.PointsMaterial({ color: 0xffffff, size: 0.04, transparent: true, opacity: 0.9 })
        );
        scene.add(stars);

        // Central sphere (planet/asteroid style)
        const sphereGeom = new Three.SphereGeometry(0.35, 48, 48);
        const sphereMat = new Three.MeshStandardMaterial({
          color: 0x2a3142,
          emissive: 0x4a9eff,
          emissiveIntensity: 0.15,
          metalness: 0.3,
          roughness: 0.7,
        });
        const sphere = new Three.Mesh(sphereGeom, sphereMat);
        scene.add(sphere);

        // Ring around sphere
        const ringGeom = new Three.RingGeometry(0.5, 0.58, 64);
        const ringMat = new Three.MeshBasicMaterial({
          color: 0x4a9eff,
          transparent: true,
          opacity: 0.4,
          side: Three.DoubleSide,
        });
        const ring = new Three.Mesh(ringGeom, ringMat);
        ring.rotation.x = -Math.PI / 2.2;
        scene.add(ring);

        const light = new Three.DirectionalLight(0xffffff, 1);
        light.position.set(2, 2, 2);
        scene.add(light);
        scene.add(new Three.AmbientLight(0x4466aa, 0.4));

        const onResize = () => {
          if (!container?.parentElement) return;
          camera.aspect = container.clientWidth / container.clientHeight;
          camera.updateProjectionMatrix();
          renderer.setSize(container.clientWidth, container.clientHeight);
        };
        window.addEventListener("resize", onResize);

        const animate = () => {
          if (cancelled) return;
          requestAnimationFrame(animate);
          const time = performance.now() * 0.001;
          sphere.rotation.y = time * 0.4;
          ring.rotation.z = time * 0.2;
          stars.rotation.y = time * 0.02;
          renderer.render(scene, camera);
        };
        animate();

        dispose = () => {
          window.removeEventListener("resize", onResize);
          renderer.dispose();
          starGeom.dispose();
          sphereGeom.dispose();
          ringGeom.dispose();
        };
      } catch {
        if (!cancelled) onComplete();
      }
    })();

    return () => {
      cancelled = true;
      clearTimeout(timeoutId);
      clearTimeout(removeTimerId);
      dispose?.();
    };
  }, [onComplete]);

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[var(--background)]"
      aria-hidden="true"
    >
      <div
        ref={containerRef}
        className={`absolute inset-0 transition-opacity duration-500 ${fadeOut ? "opacity-0" : "opacity-100"}`}
      />
      <div
        className={`relative z-10 flex flex-col items-center justify-center gap-3 transition-opacity duration-500 ${
          fadeOut ? "opacity-0" : "opacity-100"
        }`}
      >
        <h1 className="text-4xl font-bold tracking-tight text-white drop-shadow-lg sm:text-5xl md:text-6xl">
          Cosmic Watch
        </h1>
        <p className="text-center text-lg text-[var(--muted)] sm:text-xl">
          Interstellar Asteroid Tracker & Risk Analyzer
        </p>
      </div>
    </div>
  );
}
