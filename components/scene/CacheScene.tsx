"use client";

import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { Bubble, C, Commit, Label, Pipe, Plinth, Stage, type SceneProps } from "./PipelineScene";

type NodeId = "user" | "server" | "llm" | "db" | "docs" | "cache";
const AT: Record<NodeId, [number, number, number]> = {
  user: [-6.5, 0, 1], server: [-1.5, 0, 1], llm: [4, 0, 1], db: [-1.5, 0, -3.8], docs: [3.4, 0, -3.8], cache: [-1.5, 0, 5.4],
};
const NAMES: Record<NodeId, string> = { user: "User app", server: "Your server", llm: "LLM", db: "Vector DB", docs: "HR documents", cache: "Semantic cache" };
const LABEL_Y: Record<NodeId, number> = { user: 2.7, server: 2.9, llm: 3.8, db: 2.6, docs: 1.4, cache: 2.6 };
const v = (k: NodeId, y = 0.55) => new THREE.Vector3(AT[k][0], y, AT[k][2]);

function Phone() {
  return (
    <group>
      <Plinth />
      <group position={[0, 1.35, 0]} rotation={[0, 0.5, 0]}>
        <RoundedBox args={[1.1, 2, 0.16]} radius={0.06} castShadow><meshStandardMaterial color={C.dark} metalness={0.5} /></RoundedBox>
        <mesh position={[0, 0, 0.085]}><planeGeometry args={[0.95, 1.75]} /><meshStandardMaterial color={C.sky} emissive="#2c6ea8" emissiveIntensity={0.8} /></mesh>
        {[0, 1, 2].map((i) => <mesh key={i} position={[-0.1, 0.5 - i * 0.3, 0.09]}><planeGeometry args={[0.6 - i * 0.12, 0.12]} /><meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.5} /></mesh>)}
      </group>
    </group>
  );
}

function Server() {
  return (
    <group>
      <Plinth r={1.3} />
      <RoundedBox args={[1.7, 2.2, 1.3]} radius={0.07} position={[0, 1.35, 0]} castShadow><meshStandardMaterial color={C.metal} /></RoundedBox>
      {[0, 1, 2, 3].map((i) => <mesh key={i} position={[0, 0.6 + i * 0.45, 0.66]}><boxGeometry args={[1.4, 0.1, 0.02]} /><meshStandardMaterial color={C.ok} emissive={C.ok} emissiveIntensity={1} /></mesh>)}
    </group>
  );
}

function Llm() {
  const core = useRef<THREE.Mesh>(null);
  const ring = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => {
    if (core.current) { core.current.rotation.y += dt * 0.6; core.current.rotation.x += dt * 0.25; }
    if (ring.current) ring.current.rotation.z += dt * 0.8;
  });
  return (
    <group>
      <Plinth r={1.2} />
      <mesh position={[0, 0.75, 0]}><cylinderGeometry args={[0.35, 0.5, 1, 24]} /><meshStandardMaterial color={C.plinth} /></mesh>
      <mesh ref={core} position={[0, 2.2, 0]} castShadow><icosahedronGeometry args={[1, 1]} /><meshStandardMaterial color="#ff5a3c" emissive="#ff5a3c" emissiveIntensity={0.45} flatShading /></mesh>
      <mesh ref={ring} position={[0, 2.2, 0]} rotation={[1.2, 0, 0]}><torusGeometry args={[1.45, 0.05, 8, 64]} /><meshStandardMaterial color={C.gold} emissive={C.gold} emissiveIntensity={0.8} /></mesh>
    </group>
  );
}

function VectorDb() {
  return (
    <group>
      <Plinth r={1.2} />
      {[0, 1, 2].map((i) => (
        <group key={i}>
          <mesh position={[0, 0.6 + i * 0.62, 0]} castShadow><cylinderGeometry args={[0.9, 0.9, 0.55, 40]} /><meshStandardMaterial color={C.sky} emissive="#1d5a8a" emissiveIntensity={0.5} /></mesh>
          <mesh position={[0, 0.88 + i * 0.62, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.9, 0.03, 6, 40]} /><meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.4} /></mesh>
        </group>
      ))}
    </group>
  );
}

function Docs({ flash }: { flash: boolean }) {
  const top = useRef<THREE.Mesh>(null);
  useFrame((state) => { if (top.current) top.current.position.y = 0.75 + (flash ? Math.abs(Math.sin(state.clock.elapsedTime * 4)) * 0.35 : 0); });
  return (
    <group>
      <Plinth />
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} ref={i === 4 ? top : undefined} position={[0, 0.35 + i * 0.1, 0]} rotation={[0, (i - 2) * 0.12, 0]} castShadow>
          <boxGeometry args={[1.2, 0.08, 1.55]} /><meshStandardMaterial color={i === 4 && flash ? C.bad : i % 2 ? "#f2efe6" : "#ffffff"} />
        </mesh>
      ))}
    </group>
  );
}

function Cache({ stale }: { stale: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => { if (ref.current) { ref.current.rotation.y += dt * 0.6; ref.current.rotation.x += dt * 0.25; } });
  const c = stale ? C.bad : C.gold;
  return (
    <group>
      <Plinth />
      <mesh ref={ref} position={[0, 1.5, 0]} castShadow><octahedronGeometry args={[0.85, 0]} /><meshStandardMaterial color={c} emissive={stale ? "#ff3b20" : "#ffb020"} emissiveIntensity={0.55} flatShading /></mesh>
      <mesh position={[0, 0.55, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.95, 0.03, 8, 48]} /><meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.8} /></mesh>
    </group>
  );
}

const PART: Record<NodeId, (p: { stale: boolean; flash: boolean }) => React.ReactNode> = {
  user: () => <Phone />, server: () => <Server />, llm: () => <Llm />, db: () => <VectorDb />,
  docs: ({ flash }) => <Docs flash={flash} />, cache: ({ stale }) => <Cache stale={stale} />,
};

type Packet = { pts: THREE.Vector3[]; segs: number[]; len: number; d: number; speed: number; color: string };

function Traffic({ hitPercent, nodes, stale }: { hitPercent: number; nodes: NodeId[]; stale: boolean }) {
  const POOL = 14;
  const meshes = useRef<(THREE.Mesh | null)[]>([]);
  const packets = useRef<(Packet | null)[]>(Array(POOL).fill(null));
  const timer = useRef(0);
  const still = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const paths = useMemo(() => {
    const has = (k: NodeId) => nodes.includes(k);
    const viaDb: NodeId[] = has("db") ? ["server", "db", "server"] : ["server"];
    const hit: NodeId[] = ["user", "server", "cache", "server", "user"];
    const miss: NodeId[] = has("cache") ? ["user", "server", "cache", ...viaDb, "llm", "server", "user"] : ["user", ...viaDb, "llm", "server", "user"];
    return { hit, miss };
  }, [nodes.join(",")]);

  useFrame((_, dt) => {
    if (still) return;
    timer.current -= dt;
    if (timer.current <= 0) {
      timer.current = 0.45;
      const slot = packets.current.findIndex((p) => !p);
      if (slot >= 0) {
        const hit = nodes.includes("cache") && Math.random() * 100 < hitPercent;
        const pts = (hit ? paths.hit : paths.miss).map((k) => v(k));
        const segs = pts.slice(1).map((p, i) => p.distanceTo(pts[i]));
        packets.current[slot] = { pts, segs, len: segs.reduce((a, b) => a + b, 0), d: 0, speed: hit ? 11 : 6, color: hit ? (stale ? C.bad : C.gold) : C.sky };
      }
    }
    packets.current.forEach((p, i) => {
      const m = meshes.current[i];
      if (!m) return;
      if (!p) { m.visible = false; return; }
      p.d += dt * p.speed;
      if (p.d >= p.len) { packets.current[i] = null; m.visible = false; return; }
      let d = p.d, k = 0;
      while (k < p.segs.length && d > p.segs[k]) { d -= p.segs[k]; k++; }
      const f = d / p.segs[k];
      m.visible = true;
      m.position.lerpVectors(p.pts[k], p.pts[k + 1], f);
      m.position.y += Math.sin(f * Math.PI) * 0.18;
      (m.material as THREE.MeshBasicMaterial).color.set(p.color);
    });
  });

  return <>{Array.from({ length: POOL }, (_, i) => <mesh key={i} ref={(el) => { meshes.current[i] = el; }} visible={false}><sphereGeometry args={[0.2, 14, 10]} /><meshBasicMaterial color={C.sky} /></mesh>)}</>;
}

export default function CacheScene({ run, onEvent, onDone, setup = {}, say }: SceneProps & { shown: number }) {
  const nodes = ((setup.nodes as NodeId[] | undefined) ?? ["user", "server", "llm", "cache"]).filter((k) => k in AT);
  const traffic = setup.traffic as number | undefined;
  const stale = !!setup.stale;
  const flash = !!setup.docsChanged;
  const pos = useMemo(() => Object.fromEntries((Object.keys(AT) as NodeId[]).map((k) => [k, v(k, 0.6)])), []);
  const links: [NodeId, NodeId][] = ([["user", "server"], ["server", "llm"], ["server", "db"], ["docs", "db"], ["server", "cache"]] as [NodeId, NodeId][]).filter(([a, b]) => nodes.includes(a) && nodes.includes(b));

  return (
    <Stage>
      {links.map(([a, b]) => <Pipe key={a + b} from={v(a, 0.15)} to={v(b, 0.15)} />)}
      {nodes.map((k) => (
        <group key={k} position={AT[k]}>
          {PART[k]({ stale, flash })}
          <Label y={LABEL_Y[k]} color={k === "cache" && stale ? C.bad : k === "docs" && flash ? C.bad : C.ink}>{NAMES[k]}{k === "cache" && stale ? " · stale" : k === "docs" && flash ? " · changed" : ""}</Label>
        </group>
      ))}
      {traffic !== undefined && <Traffic hitPercent={traffic} nodes={nodes} stale={stale} />}
      {say && <Bubble text={say.text} bad={say.bad} at={[AT.user[0], 3.6, AT.user[2]]} />}
      <Commit run={run} pos={pos} onEvent={onEvent} onDone={onDone} />
    </Stage>
  );
}
