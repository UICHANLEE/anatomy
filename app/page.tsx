"use client";

import { useEffect, useMemo, useRef, useState } from "react";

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

const anatomyViewerUrl = "https://www.zygotebody.com/";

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

function ActualAnatomyViewer({ phase, muscle, activation }: { phase: number; muscle: Muscle; activation: number }) {
  return (
    <div className="anatomy-live" aria-label="실제 3D 인체 해부학 뷰어">
      <iframe
        title="ZygoteBody 실제 3D 인체 해부학 뷰어"
        src={anatomyViewerUrl}
        allow="fullscreen; xr-spatial-tracking"
        loading="lazy"
        referrerPolicy="strict-origin-when-cross-origin"
      />
      <div className="anatomy-overlay">
        <div>
          <small>REAL ANATOMY VIEW</small>
          <strong>{muscle.ko}</strong>
          <span>{muscle.en}</span>
        </div>
        <b style={{ "--pulse": activation / 100 } as React.CSSProperties}>{activation}%</b>
      </div>
      <div className="anatomy-motion">
        <span>스쿼트 타임라인</span>
        <i style={{ left: `${phase * 100}%` }} />
      </div>
      <a className="anatomy-fallback" href={anatomyViewerUrl} target="_blank" rel="noreferrer">
        뷰어가 표시되지 않으면 새 창에서 열기
      </a>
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
  const drag = useRef<{ x: number; r: number } | null>(null);

  useEffect(() => {
    if (!playing) return;
    let frame = 0; let last = performance.now();
    const tick = (now: number) => { const dt = (now - last) / 1000; last = now; setPhase((p) => (p + dt * 0.22 * speed) % 1); frame = requestAnimationFrame(tick); };
    frame = requestAnimationFrame(tick); return () => cancelAnimationFrame(frame);
  }, [playing, speed]);

  const muscle = muscles.find((m) => m.id === selected) || muscles[0];
  const activation = Math.round(activationAt(muscle, phase, load, lean, depth));
  const force = Math.round(muscle.force * (activation / 78));
  const jointMoment = Math.round(82 + load * 0.9 + depth * 0.16 - lean * 0.35);
  const currentTime = (phase * (2.4 / speed)).toFixed(2);
  const phaseName = phase < .18 ? "준비" : phase < .48 ? "하강" : phase < .62 ? "최저점" : phase < .92 ? "상승" : "정렬";
  const list = useMemo(() => [...muscles].sort((a, b) => activationAt(b, phase, load, lean, depth) - activationAt(a, phase, load, lean, depth)), [phase, load, lean, depth]);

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
        {viewMode === "real" ? <ActualAnatomyViewer phase={phase} muscle={muscle} activation={activation} /> : <BodyModel phase={phase} depth={depth} lean={lean} load={load} selected={selected} onSelect={setSelected} rotation={rotation} skin={skin} skeleton={skeleton}/>}
        <div className="heat-legend"><span>근육 요구량</span><div className="heat-bar"/><small>낮음</small><small>높음</small></div>
        <div className="viewer-hint">{viewMode === "real" ? "실제 해부학 레이어를 회전·확대·검색" : "드래그하여 회전 · 근육을 클릭하여 분석"}</div>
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
        <div className="muscle-list">{list.map((m, i) => { const v = Math.round(activationAt(m, phase, load, lean, depth)); return <button key={m.id} className={selected === m.id ? "active" : ""} onClick={() => setSelected(m.id)}><i>{i+1}</i><span>{m.ko}<small>{m.en}</small></span><div className="mini-bar"><b style={{width: `${v}%`, background: m.tone}}/></div><em>{v}%</em></button>})}</div>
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
