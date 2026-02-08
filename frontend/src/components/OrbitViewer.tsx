"use client";

import { useEffect, useRef, useState } from "react";
import type { NormalizedAsteroid } from "@/lib/api";

interface OrbitViewerProps {
  asteroid: NormalizedAsteroid;
  className?: string;
}

export default function OrbitViewer({ asteroid, className = "" }: OrbitViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const orbit = asteroid?.orbit;
    const elements = orbit?.elements;
    if (!containerRef.current || !orbit || !elements) return;
    let cancelled = false;
    setError(null);
    const container = containerRef.current;
    (async () => {
      try {
        const Three = await import("three");
        const { OrbitControls } = await import("three/examples/jsm/controls/OrbitControls.js");

        const { a, e, i, om, w, ma } = elements;
        const semiMajor = (a?.value ?? 1) as number;
        const ecc = (e?.value ?? 0) as number;
        const inc = ((i?.value ?? 0) * Math.PI) / 180;
        const omega = ((om?.value ?? 0) * Math.PI) / 180;
        const wVal = ((w?.value ?? 0) * Math.PI) / 180;
        const M = ((ma?.value ?? 0) * Math.PI) / 180;

        const scene = new Three.Scene();
        scene.background = new Three.Color(0x0b0d12);
        const camera = new Three.PerspectiveCamera(
          50,
          container.clientWidth / container.clientHeight,
          0.001,
          100
        );
        camera.position.set(0.8, 0.6, 0.8);
        const renderer = new Three.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setSize(container.clientWidth, container.clientHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        container.innerHTML = "";
        container.appendChild(renderer.domElement);

        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.05;
        controls.minDistance = 0.1;
        controls.maxDistance = 5;

        // Sun at origin
        const sunGeom = new Three.SphereGeometry(0.04, 32, 32);
        const sunMat = new Three.MeshBasicMaterial({ color: 0xffcc00 });
        const sun = new Three.Mesh(sunGeom, sunMat);
        scene.add(sun);

        // Scale: 1 unit = 1 AU. Use log scale for visibility: r_display = scale * log(1 + r_au)
        const scale = 0.5;
        const toDisplay = (au: number) => scale * Math.log1p(Math.max(0, au));

        // Earth orbit (circle ~1 AU)
        const earthOrbit = new Three.EllipseCurve(0, 0, toDisplay(1), toDisplay(1), 0, 2 * Math.PI, false, 0);
        const earthPoints = earthOrbit.getPoints(64);
        const earthGeom = new Three.BufferGeometry().setFromPoints(
          earthPoints.map((p) => new Three.Vector3(p.x, 0, p.y))
        );
        const earthLine = new Three.Line(earthGeom, new Three.LineBasicMaterial({ color: 0x4488ff }));
        scene.add(earthLine);
        const earth = new Three.Mesh(
          new Three.SphereGeometry(0.015, 16, 16),
          new Three.MeshBasicMaterial({ color: 0x4488ff })
        );
        earth.position.set(toDisplay(1), 0, 0);
        scene.add(earth);

        // Asteroid orbit (Keplerian ellipse in ecliptic plane then apply inclination/Omega/omega)
        const b = semiMajor * Math.sqrt(1 - ecc * ecc);
        const curve = new Three.EllipseCurve(0, 0, toDisplay(semiMajor), toDisplay(b), 0, 2 * Math.PI, false, 0);
        const points = curve.getPoints(128).map((p) => {
          const v = new Three.Vector3(p.x, 0, p.y);
          v.applyEuler(new Three.Euler(inc, omega, wVal, "XYZ"));
          return v;
        });
        const orbitGeom = new Three.BufferGeometry().setFromPoints(points);
        const orbitLine = new Three.Line(
          orbitGeom,
          new Three.LineBasicMaterial({ color: 0xff6644 })
        );
        scene.add(orbitLine);

        // Asteroid position (mean anomaly -> approximate position)
        const E = M + ecc * Math.sin(M);
        const x = semiMajor * (Math.cos(E) - ecc);
        const y = semiMajor * Math.sqrt(1 - ecc * ecc) * Math.sin(E);
        const pos = new Three.Vector3(x, 0, y)
          .applyEuler(new Three.Euler(inc, omega, wVal, "XYZ"));
        const astMesh = new Three.Mesh(
          new Three.SphereGeometry(0.02, 16, 16),
          new Three.MeshBasicMaterial({ color: 0xff6644 })
        );
        astMesh.position.set(toDisplay(pos.x), toDisplay(pos.y), toDisplay(pos.z));
        scene.add(astMesh);

        const onResize = () => {
          if (!container) return;
          camera.aspect = container.clientWidth / container.clientHeight;
          camera.updateProjectionMatrix();
          renderer.setSize(container.clientWidth, container.clientHeight);
        };
        window.addEventListener("resize", onResize);

        const animate = () => {
          if (cancelled) return;
          requestAnimationFrame(animate);
          controls.update();
          renderer.render(scene, camera);
        };
        animate();
        setLoaded(true);

        return () => {
          cancelled = true;
          window.removeEventListener("resize", onResize);
          renderer.dispose();
          orbitGeom.dispose();
          earthGeom.dispose();
        };
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load 3D");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [asteroid]);

  if (error) {
    return (
      <div className={`rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 ${className}`}>
        <p className="text-[var(--muted)]">3D orbit unavailable: {error}</p>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden rounded-lg border border-[var(--border)] bg-black ${className}`}>
      <div ref={containerRef} className="h-full min-h-[320px] w-full" />
      {!loaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-[var(--background)]">
          <span className="text-[var(--muted)]">Loading 3D...</span>
        </div>
      )}
    </div>
  );
}
