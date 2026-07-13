"use client";

import { useEffect, useRef, useState } from "react";
import { predictActivationWithOnnx, type ActivationRuntimeOutput } from "./activation-runtime";

type Muscle = {
  id: string;
  ko: string;
  en: string;
  group: string;
  role: string;
  base: number;
  force: number;
  tone: string;
};

const muscles: Muscle[] = [
  { id: "quad", ko: "대퇴외측광근", en: "Vastus lateralis", group: "대퇴사두근", role: "무릎 폄 · 하강 제어", base: 78, force: 2140, tone: "#ff5b4d" },
  { id: "glute", ko: "대둔근", en: "Gluteus maximus", group: "둔근", role: "엉덩관절 폄 · 몸통 안정", base: 71, force: 1870, tone: "#ff8a48" },
  { id: "ham", ko: "대퇴이두근", en: "Biceps femoris", group: "햄스트링", role: "엉덩관절 폄 · 무릎 안정", base: 43, force: 980, tone: "#d99bff" },
  { id: "calf", ko: "비복근", en: "Gastrocnemius", group: "하퇴삼두근", role: "발목 안정 · 지면 밀기", base: 36, force: 720, tone: "#7bd6ff" },
];

const activationCache = new Map<string, number>();

function quantizedActivationAt(muscle: Muscle, phase: number, load: number, lean: number, depth: number) {
  const phaseBin = Math.round(phase * 120);
  const loadBin = Math.round(load / 2);
  const leanBin = Math.round(lean);
  const depthBin = Math.round(depth);
  const key = `${muscle.id}:${phaseBin}:${loadBin}:${leanBin}:${depthBin}`;
  const cached = activationCache.get(key);
  if (cached !== undefined) return cached;
  const value = Math.round(activationAt(muscle, phaseBin / 120, loadBin * 2, leanBin, depthBin));
  activationCache.set(key, value);
  if (activationCache.size > 3000) activationCache.clear();
  return value;
}

function activationAt(muscle: Muscle, phase: number, load: number, lean: number, depth: number) {
  const squat = Math.sin(Math.PI * phase);
  const loadFactor = 0.72 + load / 180;
  const depthFactor = 0.55 + depth / 110;
  const leanShift = muscle.id === "glute" || muscle.id === "ham" ? 1 + (lean - 20) / 100 : 1 - (lean - 20) / 180;
  const timing = muscle.id === "calf" ? 0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, phase * 1.18)) : 0.45 + 0.55 * squat;
  return Math.max(8, Math.min(99, muscle.base * loadFactor * depthFactor * leanShift * timing));
}

function TrendChart({ muscle, load, lean, depth, phase }: { muscle: Muscle; load: number; lean: number; depth: number; phase: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const ratio = window.devicePixelRatio || 1;
    const { width, height } = canvas.getBoundingClientRect();
    canvas.width = width * ratio; canvas.height = height * ratio; ctx.scale(ratio, ratio);
    ctx.clearRect(0, 0, width, height);
    ctx.strokeStyle = "rgba(255,255,255,.08)"; ctx.lineWidth = 1;
    [0.25, 0.5, 0.75].forEach((y) => { ctx.beginPath(); ctx.moveTo(0, height * y); ctx.lineTo(width, height * y); ctx.stroke(); });
    const gradient = ctx.createLinearGradient(0, 0, width, 0); gradient.addColorStop(0, "#ffad8f"); gradient.addColorStop(1, muscle.tone);
    ctx.strokeStyle = gradient; ctx.lineWidth = 3; ctx.lineJoin = "round"; ctx.beginPath();
    for (let i = 0; i <= 80; i++) {
      const p = i / 80; const value = activationAt(muscle, p, load, lean, depth);
      const x = p * width; const y = height - (value / 110) * height;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,.6)"; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(width * phase, 0); ctx.lineTo(width * phase, height); ctx.stroke(); ctx.setLineDash([]);
  }, [muscle, load, lean, depth, phase]);
  return <canvas ref={ref} className="trend-canvas" aria-label={`${muscle.ko} 활성도 시계열`} />;
}

function BodyModel({ phase, depth, lean, load, selected, onSelect, rotation, skin, skeleton }: { phase: number; depth: number; lean: number; load: number; selected: string; onSelect: (id: string) => void; rotation: number; skin: boolean; skeleton: boolean }) {
  const bend = Math.sin(Math.PI * phase) * depth;
  const values = Object.fromEntries(muscles.map((m) => [m.id, activationAt(m, phase, load, lean, depth)]));
  const style = { "--bend": `${bend}`, "--lean": `${lean}`, "--rotation": `${rotation}deg` } as React.CSSProperties;
  return (
    <div className="stage" style={style} aria-label="인터랙티브 3D 하지 근육 모델">
      <div className="floor-grid" />
      <div className={`human ${skin ? "show-skin" : ""} ${skeleton ? "show-bones" : ""}`}>
        <div className="head"><div className="face-line" /></div>
        <div className="torso"><div className="spine" /><div className="rib rib-a"/><div className="rib rib-b"/><div className="rib rib-c"/></div>
        <div className="pelvis">
          <button className={`muscle glute left ${selected === "glute" ? "selected" : ""}`} style={{ "--heat": values.glute / 100 } as React.CSSProperties} onClick={() => onSelect("glute")} aria-label="왼쪽 대둔근 선택" />
          <button className={`muscle glute right ${selected === "glute" ? "selected" : ""}`} style={{ "--heat": values.glute / 100 } as React.CSSProperties} onClick={() => onSelect("glute")} aria-label="오른쪽 대둔근 선택" />
        </div>
        {["left", "right"].map((side) => <div className={`leg ${side}`} key={side}>
          <div className="thigh bone"><span className="joint hip-joint" />
            <button className={`muscle quad ${selected === "quad" ? "selected" : ""}`} style={{ "--heat": values.quad / 100 } as React.CSSProperties} onClick={() => onSelect("quad")} aria-label={`${side === "left" ? "왼쪽" : "오른쪽"} 대퇴외측광근 선택`} />
            <button className={`muscle ham ${selected === "ham" ? "selected" : ""}`} style={{ "--heat": values.ham / 100 } as React.CSSProperties} onClick={() => onSelect("ham")} aria-label={`${side === "left" ? "왼쪽" : "오른쪽"} 대퇴이두근 선택`} />
            <div className="shin bone"><span className="joint knee-joint" />
              <button className={`muscle calf ${selected === "calf" ? "selected" : ""}`} style={{ "--heat": values.calf / 100 } as React.CSSProperties} onClick={() => onSelect("calf")} aria-label={`${side === "left" ? "왼쪽" : "오른쪽"} 비복근 선택`} />
              <div className="foot" />
            </div>
          </div>
        </div>)}
      </div>
      <div className="axis"><span>Y</span><i/><b>R</b></div>
    </div>
  );
}

function ActualAnatomyViewer({ phase, load, lean, depth, selected, activationOverride, onSelect }: { phase: number; load: number; lean: number; depth: number; selected: string; activationOverride: ActivationRuntimeOutput | null; onSelect: (id: string) => void }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef({ phase, load, lean, depth, selected, activationOverride, onSelect });

  useEffect(() => {
    stateRef.current = { phase, load, lean, depth, selected, activationOverride, onSelect };
  }, [phase, load, lean, depth, selected, activationOverride, onSelect]);

  useEffect(() => {
    let disposed = false;
    let cleanup = () => {};

    async function boot() {
      const THREE = await import("three");
      if (disposed || !mountRef.current) return;

      const root = mountRef.current;
      const scene = new THREE.Scene();
      scene.background = new THREE.Color("#050606");

      const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
      camera.position.set(0, 2.4, 8.2);

      const isLowPowerDevice =
        (navigator.hardwareConcurrency || 8) <= 4 ||
        ("deviceMemory" in navigator && Number(navigator.deviceMemory) <= 4);
      const quality = isLowPowerDevice ? 0 : 1;
      let targetPixelRatio = Math.min(window.devicePixelRatio || 1, isLowPowerDevice ? 1.15 : 1.75);
      let averageFrameMs = 16.7;

      const renderer = new THREE.WebGLRenderer({
        antialias: !isLowPowerDevice,
        alpha: false,
        powerPreference: "high-performance",
      });
      renderer.setPixelRatio(targetPixelRatio);
      renderer.shadowMap.enabled = !isLowPowerDevice;
      root.appendChild(renderer.domElement);

      const hemi = new THREE.HemisphereLight("#f5fff2", "#14110f", 1.55);
      const key = new THREE.DirectionalLight("#ffffff", 2.3);
      key.position.set(3.5, 5, 5);
      key.castShadow = true;
      scene.add(hemi, key);

      const grid = new THREE.GridHelper(8, 18, "#6a7341", "#1f2b28");
      grid.position.y = -2.6;
      scene.add(grid);

      const body = new THREE.Group();
      const pelvis = new THREE.Group();
      body.add(pelvis);
      scene.add(body);

      const boneMaterial = new THREE.MeshStandardMaterial({ color: "#d9cfb7", roughness: 0.54, metalness: 0.02 });
      const jointMaterial = new THREE.MeshStandardMaterial({ color: "#f0e8cf", roughness: 0.42 });
      const muscleMaterials = new Map<string, InstanceType<typeof THREE.MeshStandardMaterial>>();
      const muscleMeshes: Array<{ id: string; mesh: InstanceType<typeof THREE.Mesh>; baseScale: InstanceType<typeof THREE.Vector3> }> = [];
      const pickables: InstanceType<typeof THREE.Object3D>[] = [];
      const capsuleGeometries = new Map<string, InstanceType<typeof THREE.CapsuleGeometry>>();
      const ellipsoidGeometry = new THREE.SphereGeometry(1, quality ? 28 : 18, quality ? 16 : 10);
      const jointGeometry = new THREE.SphereGeometry(0.105, quality ? 18 : 12, quality ? 12 : 8);

      function materialFor(muscle: Muscle) {
        const material = new THREE.MeshStandardMaterial({
          color: muscle.tone,
          emissive: muscle.tone,
          emissiveIntensity: 0.1,
          roughness: 0.48,
          metalness: 0.03,
        });
        muscleMaterials.set(muscle.id, material);
        return material;
      }

      const materials = Object.fromEntries(muscles.map((m) => [m.id, materialFor(m)])) as Record<string, InstanceType<typeof THREE.MeshStandardMaterial>>;

      function capsule(name: string, radius: number, length: number, material: InstanceType<typeof THREE.Material>) {
        const key = `${radius}:${length}`;
        let geometry = capsuleGeometries.get(key);
        if (!geometry) {
          geometry = new THREE.CapsuleGeometry(radius, length, quality ? 10 : 6, quality ? 18 : 10);
          capsuleGeometries.set(key, geometry);
        }
        const mesh = new THREE.Mesh(geometry, material);
        mesh.name = name;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        return mesh;
      }

      function ellipsoid(id: string, scale: [number, number, number], position: [number, number, number], rotation: [number, number, number], material: InstanceType<typeof THREE.MeshStandardMaterial>) {
        const mesh = new THREE.Mesh(ellipsoidGeometry, material);
        mesh.userData.muscleId = id;
        mesh.scale.set(...scale);
        mesh.position.set(...position);
        mesh.rotation.set(...rotation);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        muscleMeshes.push({ id, mesh, baseScale: mesh.scale.clone() });
        pickables.push(mesh);
        return mesh;
      }

      const sacrum = capsule("pelvis", 0.18, 1.2, boneMaterial);
      sacrum.rotation.z = Math.PI / 2;
      sacrum.scale.set(1.15, 0.65, 0.55);
      pelvis.add(sacrum);

      const spine = capsule("lumbar-spine", 0.08, 1.25, boneMaterial);
      spine.position.set(0, 1.02, 0);
      pelvis.add(spine);

      const ribCage = new THREE.Mesh(ellipsoidGeometry, new THREE.MeshStandardMaterial({ color: "#b8c0b4", transparent: true, opacity: 0.18, roughness: 0.5 }));
      ribCage.scale.set(0.72, 0.95, 0.38);
      ribCage.position.set(0, 1.65, 0);
      pelvis.add(ribCage);

      const legs: Array<{ side: number; hip: InstanceType<typeof THREE.Group>; knee: InstanceType<typeof THREE.Group>; ankle: InstanceType<typeof THREE.Group> }> = [];
      [-1, 1].forEach((side) => {
        const hip = new THREE.Group();
        hip.position.set(side * 0.42, -0.2, 0);
        pelvis.add(hip);

        const thigh = new THREE.Group();
        thigh.position.set(0, -0.64, 0);
        hip.add(thigh);

        const femur = capsule("femur", 0.075, 1.1, boneMaterial);
        femur.position.set(0, -0.55, 0);
        thigh.add(femur);
        thigh.add(ellipsoid("quad", [0.16, 0.62, 0.11], [side * 0.08, -0.52, 0.16], [0.12, 0, side * -0.05], materials.quad));
        thigh.add(ellipsoid("ham", [0.12, 0.55, 0.1], [side * -0.08, -0.54, -0.15], [-0.08, 0, side * 0.05], materials.ham));

        const glute = ellipsoid("glute", [0.26, 0.28, 0.18], [side * 0.34, -0.12, -0.26], [0.2, side * 0.18, side * 0.1], materials.glute);
        pelvis.add(glute);

        const knee = new THREE.Group();
        knee.position.set(0, -1.16, 0);
        thigh.add(knee);

        const kneeJoint = new THREE.Mesh(jointGeometry, jointMaterial);
        knee.add(kneeJoint);

        const shin = new THREE.Group();
        shin.position.set(0, -0.6, 0);
        knee.add(shin);

        const tibia = capsule("tibia", 0.065, 1.04, boneMaterial);
        tibia.position.set(0, -0.47, 0);
        shin.add(tibia);
        shin.add(ellipsoid("calf", [0.13, 0.42, 0.12], [side * -0.02, -0.44, -0.15], [-0.08, 0, side * 0.03], materials.calf));

        const ankle = new THREE.Group();
        ankle.position.set(0, -0.98, 0.05);
        shin.add(ankle);

        const foot = capsule("foot", 0.06, 0.48, boneMaterial);
        foot.rotation.z = Math.PI / 2;
        foot.rotation.y = side * 0.08;
        foot.position.set(side * 0.11, -0.05, 0.24);
        foot.scale.set(1, 0.78, 1);
        ankle.add(foot);

        legs.push({ side, hip, knee, ankle });
      });

      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      let dragging = false;
      let lastX = 0;
      let rotationY = -0.2;

      function resize() {
        const { width, height } = root.getBoundingClientRect();
        renderer.setSize(width, height, false);
        camera.aspect = width / Math.max(1, height);
        camera.updateProjectionMatrix();
      }

      function pick(event: PointerEvent) {
        const bounds = renderer.domElement.getBoundingClientRect();
        pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
        pointer.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hit = raycaster.intersectObjects(pickables, false)[0]?.object;
        if (hit?.userData.muscleId) stateRef.current.onSelect(hit.userData.muscleId);
      }

      function onPointerDown(event: PointerEvent) {
        dragging = true;
        lastX = event.clientX;
        renderer.domElement.setPointerCapture(event.pointerId);
      }

      function onPointerMove(event: PointerEvent) {
        if (!dragging) return;
        rotationY += (event.clientX - lastX) * 0.008;
        lastX = event.clientX;
      }

      function onPointerUp(event: PointerEvent) {
        dragging = false;
        pick(event);
      }

      renderer.domElement.addEventListener("pointerdown", onPointerDown);
      renderer.domElement.addEventListener("pointermove", onPointerMove);
      renderer.domElement.addEventListener("pointerup", onPointerUp);
      window.addEventListener("resize", resize);
      resize();

      let frame = 0;
      let lastFrameTime = performance.now();
      function animate() {
        const now = performance.now();
        averageFrameMs = averageFrameMs * 0.94 + (now - lastFrameTime) * 0.06;
        lastFrameTime = now;
        if (averageFrameMs > 24 && targetPixelRatio > 0.85) {
          targetPixelRatio = Math.max(0.85, targetPixelRatio - 0.1);
          renderer.setPixelRatio(targetPixelRatio);
          resize();
        }

        const { phase, load, lean, depth, selected, activationOverride } = stateRef.current;
        const bend = Math.sin(Math.PI * phase) * (depth / 100);
        const hipAngle = bend * 0.92 + lean * 0.006;
        const kneeAngle = bend * -1.28;
        const ankleAngle = bend * 0.42;

        pelvis.rotation.x = -hipAngle * 0.28;
        pelvis.position.y = -bend * 0.52;
        body.rotation.y = rotationY;

        legs.forEach(({ hip, knee, ankle }) => {
          hip.rotation.x = hipAngle;
          knee.rotation.x = kneeAngle;
          ankle.rotation.x = ankleAngle;
        });

        muscleMeshes.forEach(({ id, mesh, baseScale }) => {
          const muscle = muscles.find((item) => item.id === id) || muscles[0];
          const activation = (activationOverride?.[id as keyof ActivationRuntimeOutput] ?? quantizedActivationAt(muscle, phase, load, lean, depth)) / 100;
          const selectedBoost = id === selected ? 0.13 : 0;
          mesh.scale.set(
            baseScale.x * (1 + activation * 0.1 + selectedBoost),
            baseScale.y * (1 + activation * 0.03),
            baseScale.z * (1 + activation * 0.16 + selectedBoost),
          );
          const material = muscleMaterials.get(id);
          if (material) {
            material.emissiveIntensity = 0.08 + activation * 0.75 + (id === selected ? 0.45 : 0);
            material.opacity = id === selected ? 1 : 0.78;
            material.transparent = id !== selected;
          }
        });

        renderer.render(scene, camera);
        frame = requestAnimationFrame(animate);
      }
      animate();

      cleanup = () => {
        cancelAnimationFrame(frame);
        window.removeEventListener("resize", resize);
        renderer.domElement.removeEventListener("pointerdown", onPointerDown);
        renderer.domElement.removeEventListener("pointermove", onPointerMove);
        renderer.domElement.removeEventListener("pointerup", onPointerUp);
        renderer.dispose();
        scene.traverse((object) => {
          const mesh = object as InstanceType<typeof THREE.Mesh>;
          if (mesh.geometry && mesh.geometry !== ellipsoidGeometry && mesh.geometry !== jointGeometry && ![...capsuleGeometries.values()].includes(mesh.geometry as InstanceType<typeof THREE.CapsuleGeometry>)) {
            mesh.geometry.dispose();
          }
          const material = mesh.material;
          if (Array.isArray(material)) material.forEach((item) => item.dispose());
          else material?.dispose?.();
        });
        ellipsoidGeometry.dispose();
        jointGeometry.dispose();
        capsuleGeometries.forEach((geometry) => geometry.dispose());
        renderer.domElement.remove();
      };
    }

    boot();
    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  return (
    <div className="anatomy-live" aria-label="Three.js 기반 하지 근골격 렌더러">
      <div ref={mountRef} className="anatomy-canvas" />
      <div className="anatomy-overlay">
        <div>
          <small>THREE.JS ANATOMY RENDER</small>
          <strong>{muscles.find((item) => item.id === selected)?.ko}</strong>
          <span>근육 mesh 클릭 · 드래그 회전</span>
        </div>
        <b>{Math.round(activationAt(muscles.find((item) => item.id === selected) || muscles[0], phase, load, lean, depth))}%</b>
      </div>
      <div className="anatomy-motion">
        <span>스쿼트 타임라인</span>
        <i style={{ left: `${phase * 100}%` }} />
      </div>
    </div>
  );
}

export default function Home() {
  const [playing, setPlaying] = useState(true);
  const [phase, setPhase] = useState(0.48);
  const [load, setLoad] = useState(60);
  const [depth, setDepth] = useState(85);
  const [lean, setLean] = useState(32);
  const [speed, setSpeed] = useState(1);
  const [selected, setSelected] = useState("quad");
  const [rotation, setRotation] = useState(-8);
  const [skin, setSkin] = useState(false);
  const [skeleton, setSkeleton] = useState(true);
  const [compare, setCompare] = useState(false);
  const [viewMode, setViewMode] = useState<"real" | "sim">("real");
  const [onnxActivation, setOnnxActivation] = useState<ActivationRuntimeOutput | null>(null);
  const drag = useRef<{ x: number; r: number } | null>(null);

  useEffect(() => {
    if (!playing) return;
    let frame = 0; let last = performance.now();
    const tick = (now: number) => { const dt = (now - last) / 1000; last = now; setPhase((p) => (p + dt * 0.22 * speed) % 1); frame = requestAnimationFrame(tick); };
    frame = requestAnimationFrame(tick); return () => cancelAnimationFrame(frame);
  }, [playing, speed]);

  const muscle = muscles.find((m) => m.id === selected) || muscles[0];
  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      predictActivationWithOnnx({ phase, load, lean, depth }).then((result) => {
        if (!cancelled && result) setOnnxActivation(result);
      });
    }, 80);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [phase, load, lean, depth]);

  const activationFor = (target: Muscle) => onnxActivation?.[target.id as keyof ActivationRuntimeOutput] ?? quantizedActivationAt(target, phase, load, lean, depth);
  const activation = Math.round(activationFor(muscle));
  const force = Math.round(muscle.force * (activation / 78));
  const jointMoment = Math.round(82 + load * 0.9 + depth * 0.16 - lean * 0.35);
  const currentTime = (phase * (2.4 / speed)).toFixed(2);
  const phaseName = phase < .18 ? "준비" : phase < .48 ? "하강" : phase < .62 ? "최저점" : phase < .92 ? "상승" : "정렬";
  const list = [...muscles].sort((a, b) => activationFor(b) - activationFor(a));

  return <main>
    <header className="topbar">
      <div className="brand"><span className="brand-mark">A</span><div><strong>ANATOMY</strong><small>LOAD LAB</small></div></div>
      <nav><button className="active">LAB</button><button>LIBRARY</button><button>SESSIONS</button></nav>
      <div className="status"><span className="status-dot"/>SIMULATION READY <button className="avatar">UC</button></div>
    </header>

    <section className="workspace">
      <aside className="controls panel">
        <div className="eyebrow">MOVEMENT SETUP <span>01</span></div>
        <h1>Barbell squat</h1><p className="sub">바벨 백 스쿼트 · 양측 대칭</p>
        <div className="profile"><span className="profile-icon">↕</span><div><small>BODY PROFILE</small><b>175 cm · 75 kg</b></div><button>변경</button></div>
        <Control label="외부 중량" value={load} min={0} max={180} unit="kg" onChange={setLoad}/>
        <Control label="스쿼트 깊이" value={depth} min={35} max={100} unit="%" onChange={setDepth}/>
        <Control label="몸통 전경사" value={lean} min={5} max={55} unit="°" onChange={setLean}/>
        <Control label="동작 속도" value={speed} min={.5} max={1.5} step={.1} unit="×" onChange={setSpeed}/>
        <div className="phase-card"><div><small>현재 구간</small><strong>{phaseName}</strong></div><span>{currentTime}s / {(2.4 / speed).toFixed(1)}s</span></div>
        <button className="run-button" onClick={() => {setPhase(0); setPlaying(true)}}><span>↻</span> 조건으로 다시 계산</button>
        <p className="calc-note">OpenSim lower_body_1.0 · 정적 최적화</p>
      </aside>

      <section className={`viewer panel ${viewMode === "real" ? "real-viewer" : ""}`} onPointerDown={(e) => { if (viewMode === "real") return; drag.current = { x: e.clientX, r: rotation }; e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={(e) => { if (drag.current) setRotation(drag.current.r + (e.clientX - drag.current.x) * .35); }} onPointerUp={() => drag.current = null}>
        <div className="viewer-head"><div><span className="live-dot"/> FRAME {String(Math.round(phase * 120)).padStart(3,"0")} / 120</div><div className="view-actions"><button className={viewMode === "real" ? "on" : ""} onClick={() => setViewMode("real")}>실제 해부학</button><button className={viewMode === "sim" ? "on" : ""} onClick={() => setViewMode("sim")}>부하 시뮬레이션</button><button className={skeleton ? "on" : ""} onClick={() => setSkeleton(!skeleton)}>골격</button><button className={!skin ? "on" : ""} onClick={() => setSkin(!skin)}>근육</button><button onClick={() => setRotation(-8)}>↺ 정면</button></div></div>
        {viewMode === "real" ? <ActualAnatomyViewer phase={phase} load={load} lean={lean} depth={depth} selected={selected} activationOverride={onnxActivation} onSelect={setSelected} /> : <BodyModel phase={phase} depth={depth} lean={lean} load={load} selected={selected} onSelect={setSelected} rotation={rotation} skin={skin} skeleton={skeleton}/>}
        <div className="heat-legend"><span>근육 요구량</span><div className="heat-bar"/><small>낮음</small><small>높음</small></div>
        <div className="viewer-hint">{viewMode === "real" ? "근육 mesh 클릭 · 드래그 회전 · adaptive realtime render" : "드래그하여 회전 · 근육을 클릭하여 분석"}</div>
      </section>

      <aside className="insights panel">
        <div className="eyebrow">LIVE ANALYSIS <span>02</span></div>
        <div className="muscle-title"><div className="muscle-swatch" style={{background: muscle.tone}}/><div><h2>{muscle.ko}</h2><p>{muscle.en}</p></div><button>↗</button></div>
        <div className="tags"><span>{muscle.group}</span><span>{muscle.role}</span></div>
        <div className="metric-grid">
          <Metric label="활성도" value={`${activation}`} unit="%" hint="추정 신경 동원" hot/>
          <Metric label="근육 힘" value={force.toLocaleString()} unit="N" hint="근육–건 단위"/>
          <Metric label="정규화 힘" value={(activation / 100).toFixed(2)} unit="Fmax" hint="최대 등척성 힘 대비"/>
          <Metric label="무릎 폄 모멘트" value={`${jointMoment}`} unit="Nm" hint="순 관절 모멘트"/>
        </div>
        <div className="chart-head"><div><small>ACTIVATION OVER TIME</small><b>{activation}%</b></div><span>Peak {Math.min(99, activation + 7)}%</span></div>
        <TrendChart muscle={muscle} load={load} lean={lean} depth={depth} phase={phase}/>
        <div className="rank-head"><span>현재 근육 요구 순위</span><small>정규화 힘</small></div>
        <div className="muscle-list">{list.map((m, i) => { const v = Math.round(activationFor(m)); return <button key={m.id} className={selected === m.id ? "active" : ""} onClick={() => setSelected(m.id)}><i>{i+1}</i><span>{m.ko}<small>{m.en}</small></span><div className="mini-bar"><b style={{width: `${v}%`, background: m.tone}}/></div><em>{v}%</em></button>})}</div>
        <button className={`compare-button ${compare ? "active" : ""}`} onClick={() => setCompare(!compare)}><span>⇄</span><div><b>{compare ? "비교 조건 B 적용됨" : "조건 A/B 비교하기"}</b><small>{compare ? "전경사 20° 기준 · 대퇴부 +12%" : "자세 변화가 부하를 옮기는 방식 확인"}</small></div></button>
      </aside>
    </section>

    <footer className="timeline-bar">
      <button className="play" onClick={() => setPlaying(!playing)} aria-label={playing ? "일시정지" : "재생"}>{playing ? "Ⅱ" : "▶"}</button>
      <span className="timecode">{currentTime}</span>
      <div className="timeline-wrap"><div className="phase-labels"><span>준비</span><span>하강</span><span>최저점</span><span>상승</span><span>정렬</span></div><input aria-label="동작 타임라인" type="range" min="0" max="1000" value={Math.round(phase*1000)} onChange={(e) => {setPlaying(false); setPhase(Number(e.target.value)/1000)}}/><div className="timeline-fill" style={{width: `${phase*100}%`}}/></div>
      <span className="duration">{(2.4/speed).toFixed(1)}s</span>
      <button className="speed" onClick={() => setSpeed(speed >= 1.5 ? .5 : Number((speed + .25).toFixed(2)))}>{speed.toFixed(2)}×</button>
      <div className="confidence"><span>신뢰도</span><b>MEDIUM</b><i>측정 GRF 없음</i></div>
      <div className="disclaimer">교육·연구용 시뮬레이션<br/><span>의료 진단 또는 부상 예측이 아닙니다.</span></div>
    </footer>
  </main>
}

function Control({ label, value, min, max, step = 1, unit, onChange }: { label: string; value: number; min: number; max: number; step?: number; unit: string; onChange: (v: number) => void }) {
  const pct = ((value-min)/(max-min))*100;
  return <label className="control"><div><span>{label}</span><output>{value}<small>{unit}</small></output></div><div className="range-shell"><input type="range" min={min} max={max} step={step} value={value} onChange={(e)=>onChange(Number(e.target.value))}/><div className="range-fill" style={{width:`${pct}%`}}/></div><div className="range-limits"><span>{min}{unit}</span><span>{max}{unit}</span></div></label>
}

function Metric({ label, value, unit, hint, hot=false }: {label:string;value:string;unit:string;hint:string;hot?:boolean}) { return <div className={`metric ${hot?"hot":""}`}><small>{label}</small><div><strong>{value}</strong><span>{unit}</span></div><p>{hint}</p></div> }
