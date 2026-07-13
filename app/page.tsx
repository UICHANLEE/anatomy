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
};

const anatomyParts: AnatomyPart[] = [
  {
    id: "pectoralis-major",
    nameKo: "대흉근",
    nameEn: "Pectoralis major",
    layer: "muscle",
    region: "가슴",
    description: "팔을 몸 앞으로 모으고 안쪽으로 돌리는 큰 가슴 근육입니다. 밀기 동작과 어깨 전면 움직임에 관여합니다.",
    color: "#d84d45",
  },
  {
    id: "deltoid",
    nameKo: "삼각근",
    nameEn: "Deltoid",
    layer: "muscle",
    region: "어깨",
    description: "어깨를 감싸는 근육으로 팔을 들어 올리고 앞뒤로 움직이게 합니다.",
    color: "#f06b4f",
  },
  {
    id: "biceps-brachii",
    nameKo: "상완이두근",
    nameEn: "Biceps brachii",
    layer: "muscle",
    region: "상완 전면",
    description: "팔꿈치를 굽히고 손바닥을 위로 돌리는 데 중요한 위팔 앞쪽 근육입니다.",
    color: "#f08a5d",
  },
  {
    id: "rectus-abdominis",
    nameKo: "복직근",
    nameEn: "Rectus abdominis",
    layer: "muscle",
    region: "복부",
    description: "몸통을 굽히고 복압을 유지하는 복부 중앙 근육입니다.",
    color: "#d94c5c",
  },
  {
    id: "quadriceps",
    nameKo: "대퇴사두근",
    nameEn: "Quadriceps femoris",
    layer: "muscle",
    region: "허벅지 전면",
    description: "무릎을 펴는 대표적인 허벅지 앞쪽 근육군입니다. 걷기, 계단 오르기, 앉았다 일어서기에 중요합니다.",
    color: "#e45a4f",
  },
  {
    id: "gastrocnemius",
    nameKo: "비복근",
    nameEn: "Gastrocnemius",
    layer: "muscle",
    region: "종아리",
    description: "발끝으로 밀어내는 동작과 무릎 굽힘에 관여하는 종아리 뒤쪽 근육입니다.",
    color: "#c94468",
  },
  {
    id: "patellar-ligament",
    nameKo: "슬개인대",
    nameEn: "Patellar ligament",
    layer: "ligament",
    region: "무릎 전면",
    description: "슬개골과 정강뼈를 이어 대퇴사두근의 힘을 무릎 폄 동작으로 전달하는 강한 인대입니다.",
    color: "#f2e3b1",
  },
  {
    id: "achilles-tendon",
    nameKo: "아킬레스건",
    nameEn: "Achilles tendon",
    layer: "ligament",
    region: "발목 후면",
    description: "종아리 근육과 발뒤꿈치뼈를 연결하는 두꺼운 힘줄입니다. 걷기와 점프에서 추진력을 전달합니다.",
    color: "#ead8a0",
  },
  {
    id: "collateral-ligament",
    nameKo: "무릎 측부인대",
    nameEn: "Collateral ligament",
    layer: "ligament",
    region: "무릎 측면",
    description: "무릎이 안쪽이나 바깥쪽으로 과도하게 흔들리지 않도록 잡아 주는 안정화 인대입니다.",
    color: "#f4dca4",
  },
  {
    id: "femur",
    nameKo: "대퇴골",
    nameEn: "Femur",
    layer: "bone",
    region: "허벅지",
    description: "인체에서 가장 긴 뼈로, 엉덩관절과 무릎관절을 연결하며 체중을 지탱합니다.",
    color: "#d7d2c0",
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
  onSelect,
}: {
  selectedId: string;
  visibleLayers: Record<AnatomyLayer, boolean>;
  onSelect: (id: string) => void;
}) {
  const mountRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef({ selectedId, visibleLayers, onSelect });

  useEffect(() => {
    stateRef.current = { selectedId, visibleLayers, onSelect };
  }, [selectedId, visibleLayers, onSelect]);

  useEffect(() => {
    let disposed = false;
    let cleanup = () => {};

    async function boot() {
      const THREE = await import("three");
      if (disposed || !mountRef.current) return;

      const root = mountRef.current;
      const scene = new THREE.Scene();
      scene.background = new THREE.Color("#0b0d0e");

      const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
      camera.position.set(0, 1.45, 8.4);

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
      root.appendChild(renderer.domElement);

      scene.add(new THREE.HemisphereLight("#ffffff", "#18110f", 2.1));
      const key = new THREE.DirectionalLight("#ffffff", 2.4);
      key.position.set(3, 4.5, 4);
      scene.add(key);

      const body = new THREE.Group();
      scene.add(body);

      const pickables: InstanceType<typeof THREE.Mesh>[] = [];
      const meshes = new Map<string, InstanceType<typeof THREE.Mesh>[]>();
      const materials = new Map<string, InstanceType<typeof THREE.MeshStandardMaterial>>();

      const boneMaterial = new THREE.MeshStandardMaterial({ color: "#d7d2c0", roughness: 0.58 });

      const capsule = (partId: string | null, radius: number, length: number, material: InstanceType<typeof THREE.Material>) => {
        const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(radius, length, 10, 18), material);
        if (partId) {
          mesh.userData.partId = partId;
          pickables.push(mesh);
          meshes.set(partId, [...(meshes.get(partId) || []), mesh]);
        }
        return mesh;
      };

      const ellipsoid = (partId: string, color: string, scale: [number, number, number], position: [number, number, number], rotation: [number, number, number] = [0, 0, 0]) => {
        let material = materials.get(partId);
        if (!material) {
          material = new THREE.MeshStandardMaterial({
            color,
            roughness: 0.5,
            metalness: 0.02,
            emissive: color,
            emissiveIntensity: 0.04,
          });
          materials.set(partId, material);
        }
        const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 16), material);
        mesh.scale.set(...scale);
        mesh.position.set(...position);
        mesh.rotation.set(...rotation);
        mesh.userData.partId = partId;
        pickables.push(mesh);
        meshes.set(partId, [...(meshes.get(partId) || []), mesh]);
        return mesh;
      };

      const lineTendon = (partId: string, position: [number, number, number], rotation: [number, number, number], scale: [number, number, number]) => {
        const part = anatomyParts.find((item) => item.id === partId);
        const material = new THREE.MeshStandardMaterial({
          color: part?.color || "#ead8a0",
          roughness: 0.5,
          emissive: part?.color || "#ead8a0",
          emissiveIntensity: 0.1,
        });
        const mesh = capsule(partId, 0.035, 0.5, material);
        mesh.position.set(...position);
        mesh.rotation.set(...rotation);
        mesh.scale.set(...scale);
        return mesh;
      };

      const skeleton = new THREE.Group();
      skeleton.add(capsule("femur", 0.08, 1.35, boneMaterial));
      skeleton.children[0].position.set(-0.28, -1.35, 0);
      skeleton.add(capsule("femur", 0.08, 1.35, boneMaterial));
      skeleton.children[1].position.set(0.28, -1.35, 0);
      const spine = capsule(null, 0.055, 1.8, boneMaterial);
      spine.position.set(0, 0.35, -0.12);
      const pelvis = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.06, 10, 32), boneMaterial);
      pelvis.position.set(0, -0.55, -0.05);
      pelvis.rotation.x = Math.PI / 2;
      skeleton.add(pelvis);
      body.add(skeleton);

      body.add(ellipsoid("pectoralis-major", "#d84d45", [0.38, 0.2, 0.1], [-0.23, 0.7, 0.16], [0, 0.1, -0.1]));
      body.add(ellipsoid("pectoralis-major", "#d84d45", [0.38, 0.2, 0.1], [0.23, 0.7, 0.16], [0, -0.1, 0.1]));
      body.add(ellipsoid("deltoid", "#f06b4f", [0.18, 0.25, 0.16], [-0.66, 0.63, 0.05], [0, 0, -0.25]));
      body.add(ellipsoid("deltoid", "#f06b4f", [0.18, 0.25, 0.16], [0.66, 0.63, 0.05], [0, 0, 0.25]));
      body.add(ellipsoid("biceps-brachii", "#f08a5d", [0.11, 0.42, 0.1], [-0.88, 0.15, 0.13], [0.12, 0, -0.1]));
      body.add(ellipsoid("biceps-brachii", "#f08a5d", [0.11, 0.42, 0.1], [0.88, 0.15, 0.13], [0.12, 0, 0.1]));
      body.add(ellipsoid("rectus-abdominis", "#d94c5c", [0.26, 0.58, 0.09], [0, 0.05, 0.18]));
      body.add(ellipsoid("quadriceps", "#e45a4f", [0.18, 0.62, 0.13], [-0.27, -1.25, 0.15], [0.08, 0, 0.02]));
      body.add(ellipsoid("quadriceps", "#e45a4f", [0.18, 0.62, 0.13], [0.27, -1.25, 0.15], [0.08, 0, -0.02]));
      body.add(ellipsoid("gastrocnemius", "#c94468", [0.14, 0.48, 0.12], [-0.24, -2.55, -0.14], [-0.08, 0, 0.04]));
      body.add(ellipsoid("gastrocnemius", "#c94468", [0.14, 0.48, 0.12], [0.24, -2.55, -0.14], [-0.08, 0, -0.04]));

      body.add(lineTendon("patellar-ligament", [-0.27, -1.9, 0.22], [0, 0, 0], [0.8, 0.55, 0.8]));
      body.add(lineTendon("patellar-ligament", [0.27, -1.9, 0.22], [0, 0, 0], [0.8, 0.55, 0.8]));
      body.add(lineTendon("collateral-ligament", [-0.43, -1.78, 0.02], [0.2, 0, 0.15], [0.75, 0.45, 0.75]));
      body.add(lineTendon("collateral-ligament", [0.43, -1.78, 0.02], [0.2, 0, -0.15], [0.75, 0.45, 0.75]));
      body.add(lineTendon("achilles-tendon", [-0.25, -3.05, -0.22], [0.12, 0, 0.02], [0.85, 0.78, 0.85]));
      body.add(lineTendon("achilles-tendon", [0.25, -3.05, -0.22], [0.12, 0, -0.02], [0.85, 0.78, 0.85]));

      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      let rotationY = -0.15;
      let dragging = false;
      let lastX = 0;

      function resize() {
        const { width, height } = root.getBoundingClientRect();
        renderer.setSize(width, height, false);
        camera.aspect = width / Math.max(1, height);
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
      window.addEventListener("resize", resize);
      resize();

      let frame = 0;
      function render() {
        const { selectedId, visibleLayers } = stateRef.current;
        body.rotation.y = rotationY;

        anatomyParts.forEach((part) => {
          const partMeshes = meshes.get(part.id) || [];
          const visible = visibleLayers[part.layer];
          partMeshes.forEach((mesh) => {
            mesh.visible = visible;
            const material = mesh.material as InstanceType<typeof THREE.MeshStandardMaterial>;
            material.emissiveIntensity = visible && part.id === selectedId ? 0.7 : 0.06;
            mesh.scale.multiplyScalar(1);
          });
        });
        skeleton.visible = visibleLayers.bone;

        renderer.render(scene, camera);
        frame = requestAnimationFrame(render);
      }
      render();

      cleanup = () => {
        cancelAnimationFrame(frame);
        window.removeEventListener("resize", resize);
        renderer.domElement.removeEventListener("pointerdown", onPointerDown);
        renderer.domElement.removeEventListener("pointermove", onPointerMove);
        renderer.domElement.removeEventListener("pointerup", onPointerUp);
        renderer.dispose();
        scene.traverse((object) => {
          const mesh = object as InstanceType<typeof THREE.Mesh>;
          mesh.geometry?.dispose?.();
          const material = mesh.material;
          if (Array.isArray(material)) material.forEach((item) => item.dispose());
          else material?.dispose?.();
        });
        renderer.domElement.remove();
      };
    }

    boot();
    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  return <div ref={mountRef} className="anatomy-canvas" aria-label="3D 인체 해부도" />;
}

export default function Home() {
  const [selectedId, setSelectedId] = useState("pectoralis-major");
  const [visibleLayers, setVisibleLayers] = useState<Record<AnatomyLayer, boolean>>({
    muscle: true,
    ligament: true,
    bone: true,
  });

  const selected = anatomyParts.find((part) => part.id === selectedId) || anatomyParts[0];

  function toggleLayer(layer: AnatomyLayer) {
    setVisibleLayers((current) => ({ ...current, [layer]: !current[layer] }));
  }

  return (
    <main className="anatomy-app">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">A</span>
          <div>
            <strong>ANATOMY VIEWER</strong>
            <small>근육 · 인대 · 골격</small>
          </div>
        </div>

        <section className="panel">
          <h1>인체 해부도</h1>
          <p>부위를 클릭하면 이름과 간단한 설명을 확인할 수 있습니다.</p>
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
          <span>3D ANATOMY</span>
          <b>드래그 회전 · 부위 클릭</b>
        </div>
        <AnatomyRenderer selectedId={selectedId} visibleLayers={visibleLayers} onSelect={setSelectedId} />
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
          </dl>
        </div>
        <p className="notice">교육용 해부도입니다. 실제 진단이나 치료 판단에는 사용할 수 없습니다.</p>
      </aside>
    </main>
  );
}
