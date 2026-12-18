"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import type { Contradiction, EvidenceItem } from "@/lib/types";

interface ForensicScene4DProps {
  evidence: EvidenceItem[];
  contradictions: Contradiction[];
  selectedEvidenceId: string | null;
  onSelectEvidence: (id: string) => void;
}

export default function ForensicScene4D({
  evidence,
  contradictions,
  selectedEvidenceId,
  onSelectEvidence,
}: ForensicScene4DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [timeSpeed, setTimeSpeed] = useState<number>(1);
  const timeSpeedRef = useRef<number>(1);
  const selectedIdRef = useRef<string | null>(selectedEvidenceId);
  const onSelectRef = useRef(onSelectEvidence);

  useEffect(() => {
    timeSpeedRef.current = timeSpeed;
  }, [timeSpeed]);

  useEffect(() => {
    selectedIdRef.current = selectedEvidenceId;
  }, [selectedEvidenceId]);

  useEffect(() => {
    onSelectRef.current = onSelectEvidence;
  }, [onSelectEvidence]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 960;
    const height = container.clientHeight || 400;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
    camera.position.set(0, 1.1, 8.1);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      return;
    }
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // 1. Minimalist Monochrome Geodesic Core
    const coreGeo = new THREE.IcosahedronGeometry(1.32, 2);
    const coreWire = new THREE.WireframeGeometry(coreGeo);
    const coreMat = new THREE.LineBasicMaterial({
      color: 0xf5f5f7,
      transparent: true,
      opacity: 0.16,
    });
    const coreLines = new THREE.LineSegments(coreWire, coreMat);
    rootGroup.add(coreLines);

    const innerGeo = new THREE.SphereGeometry(0.55, 32, 32);
    const innerMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.08,
    });
    const innerSphere = new THREE.Mesh(innerGeo, innerMat);
    rootGroup.add(innerSphere);

    const ringGeo = new THREE.RingGeometry(2.86, 2.88, 128);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.12,
    });
    const eqRing = new THREE.Mesh(ringGeo, ringMat);
    eqRing.rotation.x = Math.PI / 2.25;
    rootGroup.add(eqRing);

    // 2. 4D Time-Rippling Starfield (1,100 particles: cool silver + coral-orange #FF4D2E accents)
    const particleCount = 1100;
    const pPositions = new Float32Array(particleCount * 3);
    const basePositions = new Float32Array(particleCount * 3);
    const pColors = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount; i++) {
      const radius = 2.1 + Math.random() * 4.6;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const x = radius * Math.sin(phi) * Math.cos(theta);
      const y = radius * Math.cos(phi) * 0.62;
      const z = radius * Math.sin(phi) * Math.sin(theta);

      pPositions[i * 3] = x;
      pPositions[i * 3 + 1] = y;
      pPositions[i * 3 + 2] = z;
      basePositions[i * 3] = x;
      basePositions[i * 3 + 1] = y;
      basePositions[i * 3 + 2] = z;

      const isCoral = Math.random() > 0.88;
      pColors[i * 3] = isCoral ? 1.0 : 0.78;
      pColors[i * 3 + 1] = isCoral ? 0.3 : 0.8;
      pColors[i * 3 + 2] = isCoral ? 0.18 : 0.84;
    }

    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute("position", new THREE.BufferAttribute(pPositions, 3));
    particleGeo.setAttribute("color", new THREE.BufferAttribute(pColors, 3));
    const particleMat = new THREE.PointsMaterial({
      size: 0.036,
      vertexColors: true,
      transparent: true,
      opacity: 0.62,
    });
    rootGroup.add(new THREE.Points(particleGeo, particleMat));

    // 3. Evidence Satellite Nodes
    const nodeMeshes: Array<{
      mesh: THREE.Mesh;
      halo: THREE.Mesh;
      item: EvidenceItem;
    }> = [];

    const nodePositions = new Map<string, THREE.Vector3>();
    const total = Math.max(1, evidence.length);

    evidence.forEach((item, idx) => {
      const angle = (idx / total) * Math.PI * 2;
      const radius = 2.86;
      const yOffset = Math.sin(idx * 1.7) * 0.6;

      const isConflict = item.status === "Contradicted";
      const color = isConflict ? 0xff4d2e : item.status === "Verified" ? 0xe4e4e7 : 0xf59e0b;

      const nodeGeo = new THREE.SphereGeometry(isConflict ? 0.21 : 0.16, 24, 24);
      const nodeMat = new THREE.MeshBasicMaterial({ color });
      const mesh = new THREE.Mesh(nodeGeo, nodeMat);
      mesh.userData = { evidenceId: item.id };

      const haloGeo = new THREE.RingGeometry(0.26, 0.32, 32);
      const haloMat = new THREE.MeshBasicMaterial({
        color: item.id === selectedIdRef.current ? 0xffffff : color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: item.id === selectedIdRef.current ? 0.95 : 0.35,
      });
      const halo = new THREE.Mesh(haloGeo, haloMat);
      mesh.add(halo);

      const pos = new THREE.Vector3(Math.cos(angle) * radius, yOffset, Math.sin(angle) * radius);
      mesh.position.copy(pos);
      nodePositions.set(item.id, pos);
      rootGroup.add(mesh);

      const spokeGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), pos]);
      const spokeMat = new THREE.LineBasicMaterial({
        color: isConflict ? 0xff4d2e : 0xffffff,
        transparent: true,
        opacity: isConflict ? 0.45 : 0.12,
      });
      rootGroup.add(new THREE.Line(spokeGeo, spokeMat));

      nodeMeshes.push({ mesh, halo, item });
    });

    // 4. 3D Curved Coral-Orange Contradiction Arcs (#FF4D2E)
    const conflictPulses: Array<{
      curve: THREE.QuadraticBezierCurve3;
      orb: THREE.Mesh;
      offset: number;
    }> = [];

    contradictions.forEach((con, idx) => {
      const pA = nodePositions.get(con.claimA.sourceId);
      const pB = nodePositions.get(con.claimB.sourceId);
      if (!pA || !pB) return;

      const mid = new THREE.Vector3().addVectors(pA, pB).multiplyScalar(0.5);
      mid.y += 1.35 + idx * 0.25;

      const curve = new THREE.QuadraticBezierCurve3(pA, mid, pB);
      const points = curve.getPoints(48);
      const arcGeo = new THREE.BufferGeometry().setFromPoints(points);
      const arcMat = new THREE.LineBasicMaterial({
        color: 0xff4d2e,
        transparent: true,
        opacity: 0.92,
      });
      rootGroup.add(new THREE.Line(arcGeo, arcMat));

      const orbGeo = new THREE.SphereGeometry(0.075, 16, 16);
      const orbMat = new THREE.MeshBasicMaterial({ color: 0xffa08c });
      const orb = new THREE.Mesh(orbGeo, orbMat);
      rootGroup.add(orb);
      conflictPulses.push({ curve, orb, offset: idx * 0.33 });
    });

    // Mouse Parallax & Click Raycasting
    let targetRotX = 0.12;
    let targetRotY = 0;
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    function onPointerMove(e: PointerEvent) {
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      targetRotY = nx * 0.45;
      targetRotX = 0.12 + ny * 0.22;
    }

    function onClick(e: MouseEvent) {
      if (!container) return;
      const rect = container.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(nodeMeshes.map((n) => n.mesh));
      if (hits.length > 0) {
        const hitId = hits[0].object.userData?.evidenceId as string | undefined;
        if (hitId) onSelectRef.current(hitId);
      }
    }

    container.addEventListener("pointermove", onPointerMove);
    container.addEventListener("click", onClick);

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || 960;
      const h = container.clientHeight || 400;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    let rafId = 0;
    let simTime = 0;
    let lastTs = performance.now();

    function animate(now: number) {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      simTime += dt * timeSpeedRef.current;

      coreLines.rotation.y = simTime * 0.2;
      coreLines.rotation.x = Math.sin(simTime * 0.25) * 0.12;
      innerSphere.scale.setScalar(1 + Math.sin(simTime * 2) * 0.05);

      const posAttr = particleGeo.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < particleCount; i++) {
        const bx = basePositions[i * 3];
        const by = basePositions[i * 3 + 1];
        const bz = basePositions[i * 3 + 2];
        const wave = Math.sin(simTime * 1.3 + bx * 0.75 + bz * 0.75) * 0.13;
        posAttr.setXYZ(i, bx, by + wave, bz);
      }
      posAttr.needsUpdate = true;

      rootGroup.rotation.y += (targetRotY + simTime * 0.07 - rootGroup.rotation.y) * 0.05;
      rootGroup.rotation.x += (targetRotX - rootGroup.rotation.x) * 0.05;

      nodeMeshes.forEach(({ mesh, halo, item }, idx) => {
        halo.lookAt(camera.position);
        const isSelected = item.id === selectedIdRef.current;
        const isConflict = item.status === "Contradicted";
        const pulse = isConflict || isSelected ? 1 + Math.sin(simTime * 4 + idx) * 0.14 : 1;
        mesh.scale.setScalar(isSelected ? 1.35 * pulse : pulse);
        const haloMat = halo.material as THREE.MeshBasicMaterial;
        haloMat.color.setHex(isSelected ? 0xffffff : isConflict ? 0xff4d2e : 0xa1a1aa);
        haloMat.opacity = isSelected ? 0.98 : 0.35;
      });

      conflictPulses.forEach(({ curve, orb, offset }) => {
        const t = (simTime * 0.45 + offset) % 1;
        curve.getPointAt(t, orb.position);
      });

      renderer.render(scene, camera);
    }

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      container.removeEventListener("pointermove", onPointerMove);
      container.removeEventListener("click", onClick);
      renderer.dispose();
    };
  }, [evidence, contradictions]);

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-[#0B0B0D] overflow-hidden">
      {/* Minimal macOS-style Studio Chrome */}
      <div className="px-4 py-2.5 border-b border-white/[0.07] bg-[#111113] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
            <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
            <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
          </div>
          <span className="text-[11px] font-mono text-[#737378]">
            evidex.studio // sector-7-topology
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/[0.05] border border-white/[0.09] text-[10px] font-mono uppercase tracking-[0.08em] text-[#F5F5F7]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#FF4D2E] animate-pulse" />
            4D ENGINE LIVE
          </span>
          <div className="flex items-center gap-2 text-[10px] font-mono text-[#737378]">
            <span>PHASE</span>
            <input
              type="range"
              min={0.2}
              max={3}
              step={0.2}
              value={timeSpeed}
              onChange={(e) => setTimeSpeed(parseFloat(e.target.value))}
              className="w-20 accent-[#FAFAFA] cursor-pointer"
            />
            <span className="text-[#F5F5F7] tnum w-7 text-right">{timeSpeed.toFixed(1)}x</span>
          </div>
        </div>
      </div>

      {/* Three.js Viewport */}
      <div className="relative w-full h-[340px] sm:h-[390px] bg-[#060607]">
        <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

        <div className="pointer-events-none absolute bottom-3.5 left-4 flex items-center gap-4 text-[10px] font-mono uppercase tracking-[0.08em] text-[#737378]">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#E4E4E7]" /> VERIFIED
          </span>
          <span className="flex items-center gap-1.5 text-[#FF4D2E]">
            <span className="w-2 h-2 rounded-full bg-[#FF4D2E]" /> CONTRADICTION ARC
          </span>
          <span className="hidden sm:inline">CLICK ANY 3D NODE TO INSPECT</span>
        </div>
      </div>
    </div>
  );
}
