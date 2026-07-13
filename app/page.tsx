"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import bodyparts3dIndex from "./bodyparts3d-index.json";

type AnatomyLayer = "surface" | "muscle" | "skeleton" | "organ" | "vessel";

type AnatomyPart = {
  id: string;
  name: string;
  representationId: string;
  parentId?: string;
  systemId: string;
  system: string;
  layer: AnatomyLayer;
  layerLabel: string;
  layerDepth: number;
  treeDepth: number;
  color: string;
  files: string[];
};

type AnatomyAtlas = {
  source: string;
  assetCount: number;
  partCount: number;
  systems: { id: string; label: string; name: string }[];
  layers: { id: AnatomyLayer; label: string; depth: number; color: string }[];
  parts: AnatomyPart[];
};

const atlas = bodyparts3dIndex as AnatomyAtlas;
const modelBase = "/models/bodyparts3d";
const allParts = atlas.parts.filter((part) => part.files.length > 0);
const initialPartId = allParts.find((part) => part.name === "right femur")?.id || allParts[0].id;
const initialSystemId = atlas.systems.find((system) => system.name === "musculoskeletal system")?.id || atlas.systems[0].id;
const maxRenderedFiles = 80;

function describePart(part: AnatomyPart) {
  return `${part.name}는 BodyParts3D PART-OF 트리의 ${part.system} 계층에 포함된 ${part.layerLabel} 구조입니다. 선택하면 연결된 OBJ polygon mesh를 실제 위치에 렌더링합니다.`;
}

function compactName(name: string) {
  return name.replace(/^right /, "R ").replace(/^left /, "L ");
}

function AnatomyRenderer({
  parts,
  selectedId,
  visibleLayers,
  zoom,
  onSelect,
}: {
  parts: AnatomyPart[];
  selectedId: string;
  visibleLayers: Record<AnatomyLayer, boolean>;
  zoom: number;
  onSelect: (id: string) => void;
}) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [loadStatus, setLoadStatus] = useState({ loaded: 0, total: 0, failed: 0 });
  const stateRef = useRef({ selectedId, visibleLayers, zoom, onSelect });

  useEffect(() => {
    stateRef.current = { selectedId, visibleLayers, zoom, onSelect };
  }, [selectedId, visibleLayers, zoom, onSelect]);

  useEffect(() => {
    let disposed = false;
    let cleanup = () => {};

    async function boot() {
      const THREE = await import("three");
      const { OBJLoader } = await import("three/examples/jsm/loaders/OBJLoader.js");
      if (disposed || !mountRef.current) return;

      const root = mountRef.current;
      const scene = new THREE.Scene();
      scene.background = new THREE.Color("#090b0c");

      const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
      camera.position.set(0, 0, 8);

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
      root.appendChild(renderer.domElement);

      scene.add(new THREE.HemisphereLight("#ffffff", "#18110f", 2.2));
      const key = new THREE.DirectionalLight("#ffffff", 2.7);
      key.position.set(3, 5, 4);
      scene.add(key);

      const modelRoot = new THREE.Group();
      scene.add(modelRoot);

      const loader = new OBJLoader();
      const pickables: InstanceType<typeof THREE.Mesh>[] = [];
      const meshes = new Map<string, InstanceType<typeof THREE.Mesh>[]>();
      const materials = new Map<string, InstanceType<typeof THREE.MeshStandardMaterial>>();
      const totalFiles = parts.reduce((sum, part) => sum + part.files.length, 0);
      setLoadStatus({ loaded: 0, total: totalFiles, failed: 0 });

      function materialFor(part: AnatomyPart) {
        let material = materials.get(part.id);
        if (!material) {
          material = new THREE.MeshStandardMaterial({
            color: part.color,
            emissive: part.color,
            emissiveIntensity: 0.08,
            roughness: part.layer === "skeleton" ? 0.62 : 0.48,
            metalness: 0.02,
            transparent: true,
            opacity: part.layer === "skeleton" ? 0.82 : 0.74,
          });
          materials.set(part.id, material);
        }
        return material;
      }

      async function loadPart(part: AnatomyPart) {
        const material = materialFor(part);
        for (const file of part.files) {
          if (disposed) return;
          try {
            const object = await loader.loadAsync(`${modelBase}/${file}`);
            object.traverse((child) => {
              const mesh = child as InstanceType<typeof THREE.Mesh>;
              if (!mesh.isMesh) return;
              mesh.material = material;
              mesh.userData.partId = part.id;
              mesh.geometry.computeVertexNormals();
              pickables.push(mesh);
              meshes.set(part.id, [...(meshes.get(part.id) || []), mesh]);
            });
            object.rotation.x = -Math.PI / 2;
            object.scale.setScalar(0.012);
            modelRoot.add(object);
            setLoadStatus((current) => ({ ...current, loaded: current.loaded + 1 }));
          } catch {
            setLoadStatus((current) => ({ ...current, loaded: current.loaded + 1, failed: current.failed + 1 }));
          }
        }
      }

      for (const part of parts) {
        await loadPart(part);
      }
      if (disposed) return;

      let modelRadius = 3;
      const box = new THREE.Box3().setFromObject(modelRoot);
      const center = new THREE.Vector3();
      box.getCenter(center);
      modelRoot.position.sub(center);
      modelRoot.position.y -= 0.25;
      const centeredBox = new THREE.Box3().setFromObject(modelRoot);
      const sphere = new THREE.Sphere();
      centeredBox.getBoundingSphere(sphere);
      modelRadius = Math.max(sphere.radius, 1);

      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      let rotationY = -0.08;
      let dragging = false;
      let moved = false;
      let lastX = 0;

      function fitCamera() {
        const { width, height } = root.getBoundingClientRect();
        if (width <= 0 || height <= 0) return;
        renderer.setSize(width, height, false);
        camera.aspect = width / Math.max(1, height);
        const verticalFov = THREE.MathUtils.degToRad(camera.fov);
        const horizontalFov = 2 * Math.atan(Math.tan(verticalFov / 2) * camera.aspect);
        const verticalDistance = modelRadius / Math.sin(verticalFov / 2);
        const horizontalDistance = modelRadius / Math.sin(horizontalFov / 2);
        const distance = Math.max(verticalDistance, horizontalDistance) * 1.08 / stateRef.current.zoom;
        camera.position.set(0, 0.05, distance);
        camera.lookAt(0, 0, 0);
        camera.updateProjectionMatrix();
      }

      function selectFromPointer(event: PointerEvent) {
        const bounds = renderer.domElement.getBoundingClientRect();
        pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
        pointer.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hit = raycaster.intersectObjects(pickables, false)[0]?.object;
        if (hit?.userData.partId) stateRef.current.onSelect(hit.userData.partId);
      }

      function onPointerDown(event: PointerEvent) {
        dragging = true;
        moved = false;
        lastX = event.clientX;
        renderer.domElement.setPointerCapture(event.pointerId);
      }

      function onPointerMove(event: PointerEvent) {
        if (!dragging) return;
        const delta = event.clientX - lastX;
        if (Math.abs(delta) > 2) moved = true;
        rotationY += delta * 0.008;
        lastX = event.clientX;
      }

      function onPointerUp(event: PointerEvent) {
        dragging = false;
        if (!moved) selectFromPointer(event);
      }

      renderer.domElement.addEventListener("pointerdown", onPointerDown);
      renderer.domElement.addEventListener("pointermove", onPointerMove);
      renderer.domElement.addEventListener("pointerup", onPointerUp);
      window.addEventListener("resize", fitCamera);
      const resizeObserver = new ResizeObserver(fitCamera);
      resizeObserver.observe(root);
      fitCamera();

      let frame = 0;
      let lastZoom = stateRef.current.zoom;
      function render() {
        const { selectedId, visibleLayers, zoom } = stateRef.current;
        modelRoot.rotation.y = rotationY;

        parts.forEach((part) => {
          const visible = visibleLayers[part.layer];
          const partMeshes = meshes.get(part.id) || [];
          const material = materials.get(part.id);
          if (material) {
            material.emissiveIntensity = visible && part.id === selectedId ? 0.82 : 0.08;
            material.opacity = part.id === selectedId ? 1 : part.layer === "skeleton" ? 0.68 : 0.58;
          }
          partMeshes.forEach((mesh) => {
            mesh.visible = visible;
          });
        });

        if (lastZoom !== zoom) {
          lastZoom = zoom;
          fitCamera();
        }
        renderer.render(scene, camera);
        frame = requestAnimationFrame(render);
      }
      render();

      cleanup = () => {
        cancelAnimationFrame(frame);
        window.removeEventListener("resize", fitCamera);
        resizeObserver.disconnect();
        renderer.domElement.removeEventListener("pointerdown", onPointerDown);
        renderer.domElement.removeEventListener("pointermove", onPointerMove);
        renderer.domElement.removeEventListener("pointerup", onPointerUp);
        renderer.dispose();
        scene.traverse((object) => {
          const mesh = object as InstanceType<typeof THREE.Mesh>;
          mesh.geometry?.dispose?.();
        });
        materials.forEach((material) => material.dispose());
        renderer.domElement.remove();
      };
    }

    boot();
    return () => {
      disposed = true;
      cleanup();
    };
  }, [parts]);

  const loading = loadStatus.total > 0 && loadStatus.loaded < loadStatus.total;

  return (
    <div ref={mountRef} className="anatomy-canvas" aria-label="BodyParts3D 전체 인체 해부 모델">
      {loading && (
        <div className="load-overlay">
          <strong>해부 모델 로딩 중</strong>
          <span>
            {loadStatus.loaded} / {loadStatus.total} OBJ
          </span>
          <small>처음 열 때는 모델 파일을 브라우저가 내려받는 시간이 필요합니다.</small>
        </div>
      )}
    </div>
  );
}

export default function Home() {
  const [selectedId, setSelectedId] = useState(initialPartId);
  const [activeSystemId, setActiveSystemId] = useState(initialSystemId);
  const [depth, setDepth] = useState(3);
  const [query, setQuery] = useState("");
  const [zoom, setZoom] = useState(1);
  const [visibleLayers, setVisibleLayers] = useState<Record<AnatomyLayer, boolean>>({
    surface: true,
    muscle: true,
    skeleton: true,
    organ: true,
    vessel: true,
  });

  const selected = allParts.find((part) => part.id === selectedId) || allParts[0];
  const selectedSystem = atlas.systems.find((system) => system.id === activeSystemId);
  const normalizedQuery = query.trim().toLowerCase();

  const catalogParts = useMemo(() => {
    return allParts
      .filter((part) => activeSystemId === "all" || part.systemId === activeSystemId)
      .filter((part) => !normalizedQuery || `${part.name} ${part.system} ${part.layerLabel}`.toLowerCase().includes(normalizedQuery))
      .sort((a, b) => a.treeDepth - b.treeDepth || a.name.localeCompare(b.name))
      .slice(0, 180);
  }, [activeSystemId, normalizedQuery]);

  const renderParts = useMemo(() => {
    const candidates = allParts
      .filter((part) => part.layerDepth <= depth)
      .filter((part) => activeSystemId === "all" || part.systemId === activeSystemId)
      .sort((a, b) => a.treeDepth - b.treeDepth || a.files.length - b.files.length);

    const chosen = new Map<string, AnatomyPart>();
    let fileBudget = maxRenderedFiles;

    function addPart(part: AnatomyPart) {
      if (chosen.has(part.id) || fileBudget <= 0) return;
      const files = part.files.slice(0, Math.max(1, Math.min(part.files.length, fileBudget)));
      if (files.length === 0) return;
      chosen.set(part.id, { ...part, files });
      fileBudget -= files.length;
    }

    addPart(selected);
    for (const part of candidates) addPart(part);
    return Array.from(chosen.values());
  }, [activeSystemId, depth, selected]);

  const renderedFileCount = renderParts.reduce((sum, part) => sum + part.files.length, 0);

  function toggleLayer(layer: AnatomyLayer) {
    setVisibleLayers((current) => ({ ...current, [layer]: !current[layer] }));
  }

  function adjustZoom(nextZoom: number) {
    setZoom(Math.min(1.8, Math.max(0.55, Number(nextZoom.toFixed(2)))));
  }

  return (
    <main className="anatomy-app">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">A</span>
          <div>
            <strong>FULL ANATOMY ATLAS</strong>
            <small>{atlas.partCount.toLocaleString()} parts · {atlas.assetCount.toLocaleString()} OBJ</small>
          </div>
        </div>

        <section className="panel">
          <h1>전체 인체 해부 모델</h1>
          <p>BodyParts3D PART-OF 트리 전체를 반영했습니다. 해부 시스템과 깊이 단계를 바꾸면 겹겹이 쌓인 구조를 단계별로 확인할 수 있습니다.</p>

          <label className="search-box">
            <span>부위 검색</span>
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="heart, femur, pectoralis..." />
          </label>

          <div className="depth-control" aria-label="해부 깊이 단계">
            {atlas.layers.map((layer) => (
              <button key={layer.id} className={depth >= layer.depth ? "active" : ""} onClick={() => setDepth(layer.depth)}>
                <i style={{ background: layer.color }} />
                {layer.depth}. {layer.label}
              </button>
            ))}
          </div>

          <div className="layer-toggles" aria-label="레이어 표시">
            {atlas.layers.map((layer) => (
              <button key={layer.id} className={visibleLayers[layer.id] ? "active" : ""} onClick={() => toggleLayer(layer.id)}>
                {layer.label}
              </button>
            ))}
          </div>
        </section>

        <section className="system-list" aria-label="해부 시스템">
          <button className={activeSystemId === "all" ? "active" : ""} onClick={() => setActiveSystemId("all")}>
            전체 시스템
          </button>
          {atlas.systems.map((system) => (
            <button key={system.id} className={system.id === activeSystemId ? "active" : ""} onClick={() => setActiveSystemId(system.id)}>
              {system.label}
              <small>{system.name}</small>
            </button>
          ))}
        </section>

        <section className="part-list" aria-label="해부 부위 목록">
          {catalogParts.map((part) => (
            <button key={part.id} className={part.id === selectedId ? "selected" : ""} onClick={() => setSelectedId(part.id)}>
              <i style={{ background: part.color }} />
              <span>
                {compactName(part.name)}
                <small>{part.system} · {part.files.length} OBJ</small>
              </span>
              <em>{part.layerLabel}</em>
            </button>
          ))}
        </section>
      </aside>

      <section className="viewer">
        <div className="viewer-top">
          <span>{selectedSystem ? selectedSystem.name.toUpperCase() : "ALL SYSTEMS"}</span>
          <div className="viewer-actions" aria-label="모델 크기 조정">
            <b>{renderParts.length} parts · {renderedFileCount} OBJ 렌더링</b>
            <button type="button" onClick={() => adjustZoom(zoom - 0.12)} aria-label="모델 축소">
              −
            </button>
            <output aria-label="현재 모델 배율">{Math.round(zoom * 100)}%</output>
            <button type="button" onClick={() => adjustZoom(zoom + 0.12)} aria-label="모델 확대">
              ＋
            </button>
            <button type="button" onClick={() => adjustZoom(1)}>
              맞춤
            </button>
          </div>
        </div>
        <AnatomyRenderer
          key={`${activeSystemId}-${depth}-${selectedId}`}
          parts={renderParts}
          selectedId={selectedId}
          visibleLayers={visibleLayers}
          zoom={zoom}
          onSelect={setSelectedId}
        />
      </section>

      <aside className="details">
        <div className="detail-card">
          <span className="layer-badge">{selected.layerLabel}</span>
          <h2>{compactName(selected.name)}</h2>
          <p className="latin">{selected.id} · {selected.representationId}</p>
          <dl>
            <div>
              <dt>시스템</dt>
              <dd>{selected.system}</dd>
            </div>
            <div>
              <dt>설명</dt>
              <dd>{describePart(selected)}</dd>
            </div>
            <div>
              <dt>렌더링 상태</dt>
              <dd>
                현재 단계 {depth}까지 표시하며, 성능 보호를 위해 한 번에 최대 {maxRenderedFiles}개 OBJ만 로드합니다. 선택 부위는 항상 우선 로드됩니다.
              </dd>
            </div>
            <div>
              <dt>모델 출처</dt>
              <dd>BodyParts3D 4.0 PART-OF Tree polygon data, DBCLS. CC BY-SA 2.1 JP.</dd>
            </div>
          </dl>
        </div>
        <p className="notice">교육용 해부 모델입니다. 의료 진단 또는 치료 판단에 사용할 수 없습니다.</p>
      </aside>
    </main>
  );
}
