"use client";

import { useEffect, useRef, useState } from "react";

type AnatomyLayer = "muscle" | "ligament" | "bone";

type AnatomyPart = {
  id: string;
  nameKo: string;
  nameEn: string;
  layer: AnatomyLayer;
  region: string;
  description: string;
  color: string;
  files: string[];
};

const modelBase = "/models/bodyparts3d";

const anatomyParts: AnatomyPart[] = [
  {
    id: "pectoralis-major",
    nameKo: "대흉근",
    nameEn: "Pectoralis major",
    layer: "muscle",
    region: "가슴",
    description: "가슴 앞쪽의 큰 근육입니다. 팔을 몸 앞으로 모으고 안쪽으로 돌리는 동작에 관여합니다.",
    color: "#d85048",
    files: ["FJ1447.obj", "FJ1447M.obj", "FJ1464.obj", "FJ1464M.obj", "FJ1446.obj", "FJ1446M.obj"],
  },
  {
    id: "deltoid",
    nameKo: "삼각근",
    nameEn: "Deltoid",
    layer: "muscle",
    region: "어깨",
    description: "어깨를 덮는 근육입니다. 팔을 들어 올리고 앞, 옆, 뒤로 움직이는 데 중요한 역할을 합니다.",
    color: "#ef6a50",
    files: ["FJ1468.obj", "FJ1468M.obj", "FJ1467.obj", "FJ1467M.obj", "FJ1513.obj", "FJ1513M.obj"],
  },
  {
    id: "biceps-brachii",
    nameKo: "상완이두근",
    nameEn: "Biceps brachii",
    layer: "muscle",
    region: "상완 전면",
    description: "위팔 앞쪽 근육입니다. 팔꿈치를 굽히고 아래팔을 바깥쪽으로 돌리는 데 관여합니다.",
    color: "#f08a5d",
    files: ["FJ1512.obj", "FJ1512M.obj", "FJ1478.obj", "FJ1478M.obj"],
  },
  {
    id: "quadriceps",
    nameKo: "대퇴사두근",
    nameEn: "Quadriceps femoris",
    layer: "muscle",
    region: "허벅지 전면",
    description: "허벅지 앞쪽의 큰 근육군입니다. 무릎을 펴는 동작과 서기, 걷기, 계단 오르기에 중요합니다.",
    color: "#e45a4f",
    files: ["FJ1442.obj", "FJ1442M.obj", "FJ1443.obj", "FJ1443M.obj", "FJ1441.obj", "FJ1441M.obj"],
  },
  {
    id: "gastrocnemius",
    nameKo: "비복근",
    nameEn: "Gastrocnemius",
    layer: "muscle",
    region: "종아리 후면",
    description: "종아리 뒤쪽의 표층 근육입니다. 발끝으로 밀어내는 동작과 걷기, 달리기에 관여합니다.",
    color: "#c94468",
    files: ["FJ1397.obj", "FJ1397M.obj", "FJ1394.obj", "FJ1394M.obj"],
  },
  {
    id: "calcaneal-tendon",
    nameKo: "종골건 / 아킬레스건",
    nameEn: "Calcaneal tendon",
    layer: "ligament",
    region: "발목 후면",
    description: "종아리 근육과 발뒤꿈치뼈를 연결하는 강한 힘줄입니다. 보행과 점프에서 힘을 전달합니다.",
    color: "#ead8a0",
    files: ["FJ1405.obj", "FJ1405M.obj"],
  },
  {
    id: "long-plantar-ligament",
    nameKo: "장족저인대",
    nameEn: "Long plantar ligament",
    layer: "ligament",
    region: "발바닥",
    description: "발바닥 깊은 곳에서 발의 아치를 지지하는 인대입니다. 체중 부하 시 발 구조 안정에 관여합니다.",
    color: "#f0dca6",
    files: ["FJ1424.obj", "FJ1424M.obj"],
  },
  {
    id: "femur",
    nameKo: "대퇴골",
    nameEn: "Femur",
    layer: "bone",
    region: "허벅지",
    description: "인체에서 가장 긴 뼈입니다. 엉덩관절과 무릎관절을 연결하고 체중을 지탱합니다.",
    color: "#d7d2c0",
    files: ["FJ3365.obj", "FJ3259.obj"],
  },
];

function layerLabel(layer: AnatomyLayer) {
  if (layer === "muscle") return "근육";
  if (layer === "ligament") return "인대/힘줄";
  return "골격";
}

function AnatomyRenderer({
  selectedId,
  visibleLayers,
  zoom,
  onSelect,
}: {
  selectedId: string;
  visibleLayers: Record<AnatomyLayer, boolean>;
  zoom: number;
  onSelect: (id: string) => void;
}) {
  const mountRef = useRef<HTMLDivElement>(null);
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

      function materialFor(part: AnatomyPart) {
        let material = materials.get(part.id);
        if (!material) {
          material = new THREE.MeshStandardMaterial({
            color: part.color,
            emissive: part.color,
            emissiveIntensity: 0.08,
            roughness: part.layer === "bone" ? 0.62 : 0.48,
            metalness: 0.02,
            transparent: part.layer !== "bone",
            opacity: part.layer === "bone" ? 0.92 : 0.88,
          });
          materials.set(part.id, material);
        }
        return material;
      }

      async function loadPart(part: AnatomyPart) {
        const material = materialFor(part);
        await Promise.all(part.files.map(async (file) => {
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
        }));
      }

      await Promise.all(anatomyParts.map(loadPart));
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
        selectFromPointer(event);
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

        anatomyParts.forEach((part) => {
          const visible = visibleLayers[part.layer];
          const partMeshes = meshes.get(part.id) || [];
          const material = materials.get(part.id);
          if (material) {
            material.emissiveIntensity = visible && part.id === selectedId ? 0.78 : 0.08;
            material.opacity = part.id === selectedId ? 1 : part.layer === "bone" ? 0.78 : 0.72;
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
  }, []);

  return <div ref={mountRef} className="anatomy-canvas" aria-label="BodyParts3D 실제 인체 해부 모델" />;
}

export default function Home() {
  const [selectedId, setSelectedId] = useState("pectoralis-major");
  const [zoom, setZoom] = useState(1);
  const [visibleLayers, setVisibleLayers] = useState<Record<AnatomyLayer, boolean>>({
    muscle: true,
    ligament: true,
    bone: true,
  });

  const selected = anatomyParts.find((part) => part.id === selectedId) || anatomyParts[0];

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
            <strong>ANATOMY MODEL</strong>
            <small>BodyParts3D 실제 OBJ</small>
          </div>
        </div>

        <section className="panel">
          <h1>실제 인체 해부 모델</h1>
          <p>BodyParts3D의 공개 polygon 데이터를 로드합니다. 근육과 인대/힘줄을 클릭하면 이름과 설명을 확인할 수 있습니다.</p>
          <div className="layer-toggles" aria-label="해부 레이어">
            {(["muscle", "ligament", "bone"] as AnatomyLayer[]).map((layer) => (
              <button key={layer} className={visibleLayers[layer] ? "active" : ""} onClick={() => toggleLayer(layer)}>
                {layerLabel(layer)}
              </button>
            ))}
          </div>
        </section>

        <section className="part-list" aria-label="해부 부위 목록">
          {anatomyParts.map((part) => (
            <button key={part.id} className={part.id === selectedId ? "selected" : ""} onClick={() => setSelectedId(part.id)}>
              <i style={{ background: part.color }} />
              <span>
                {part.nameKo}
                <small>{part.nameEn}</small>
              </span>
              <em>{layerLabel(part.layer)}</em>
            </button>
          ))}
        </section>
      </aside>

      <section className="viewer">
        <div className="viewer-top">
          <span>BODYParts3D ANATOMY</span>
          <div className="viewer-actions" aria-label="모델 크기 조정">
            <b>드래그 회전 · 부위 클릭</b>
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
        <AnatomyRenderer selectedId={selectedId} visibleLayers={visibleLayers} zoom={zoom} onSelect={setSelectedId} />
      </section>

      <aside className="details">
        <div className="detail-card">
          <span className="layer-badge">{layerLabel(selected.layer)}</span>
          <h2>{selected.nameKo}</h2>
          <p className="latin">{selected.nameEn}</p>
          <dl>
            <div>
              <dt>부위</dt>
              <dd>{selected.region}</dd>
            </div>
            <div>
              <dt>설명</dt>
              <dd>{selected.description}</dd>
            </div>
            <div>
              <dt>모델 출처</dt>
              <dd>BodyParts3D polygon data, DBCLS. CC BY-SA 2.1 JP.</dd>
            </div>
          </dl>
        </div>
        <p className="notice">교육용 해부 모델입니다. 의료 진단 또는 치료 판단에 사용할 수 없습니다.</p>
      </aside>
    </main>
  );
}
