"use client";

import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { C, Commit, Label, Pipe, Plinth, Stage, type SceneProps } from "./PipelineScene";

type Status = "idle" | "ok" | "warn" | "bad";

// The tool-use loop: the customer talks to your app; your app talks to Claude and, through MCP, to your data.
const NODES = {
  user: new THREE.Vector3(-9, 0.6, 0),
  app: new THREE.Vector3(-4, 0.6, 0),
  model: new THREE.Vector3(3, 0.6, -4),
  mcp: new THREE.Vector3(2, 0.6, 4),
  db: new THREE.Vector3(8, 0.6, 4),
};
const LINKS: [keyof typeof NODES, keyof typeof NODES][] = [["user", "app"], ["app", "model"], ["app", "mcp"], ["mcp", "db"]];

function StatusLight({ status, y }: { status: Status; y: number }) {
  const c = status === "ok" ? C.ok : status === "bad" ? C.bad : status === "warn" ? C.gold : C.idle;
  return (
    <>
      <mesh position={[0, y, 0]}>
        <sphereGeometry args={[0.2, 20, 14]} />
        <meshStandardMaterial color={c} emissive={status === "idle" ? "#000000" : c} emissiveIntensity={0.9} />
      </mesh>
      {status !== "idle" && <pointLight position={[0, y, 0]} color={c} intensity={2} distance={3} />}
    </>
  );
}

function Customer() {
  return (
    <group>
      <Plinth r={1.2} />
      <RoundedBox args={[1.9, 1.2, 0.3]} radius={0.12} position={[0, 1.3, 0]} castShadow><meshStandardMaterial color={C.sky} emissive="#1d5a8a" emissiveIntensity={0.4} /></RoundedBox>
      <mesh position={[-0.5, 0.6, 0]} rotation={[0, 0, Math.PI]}><coneGeometry args={[0.2, 0.35, 3]} /><meshStandardMaterial color={C.sky} /></mesh>
      {[-0.45, 0, 0.45].map((x) => <mesh key={x} position={[x, 1.3, 0.17]}><sphereGeometry args={[0.1, 12, 8]} /><meshStandardMaterial color={C.ink} /></mesh>)}
    </group>
  );
}

function App() {
  return (
    <group>
      <Plinth r={1.3} />
      {[0.55, 1.15, 1.75].map((y) => (
        <group key={y}>
          <RoundedBox args={[1.8, 0.5, 1.3]} radius={0.06} position={[0, y, 0]} castShadow><meshStandardMaterial color={C.dark} /></RoundedBox>
          <mesh position={[0.6, y, 0.66]}><sphereGeometry args={[0.07, 10, 8]} /><meshStandardMaterial color={C.ok} emissive={C.ok} emissiveIntensity={0.8} /></mesh>
        </group>
      ))}
    </group>
  );
}

/** The LLM: a slowly turning core of many faces, one token at a time. */
function Model() {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => { if (ref.current) ref.current.rotation.y += dt * 0.35; });
  return (
    <group>
      <Plinth r={1.4} />
      <group ref={ref} position={[0, 1.7, 0]}>
        <mesh castShadow><icosahedronGeometry args={[1, 1]} /><meshStandardMaterial color="#2b4a63" emissive={C.sky} emissiveIntensity={0.25} flatShading /></mesh>
        <mesh><icosahedronGeometry args={[1.08, 1]} /><meshBasicMaterial color={C.sky} wireframe transparent opacity={0.35} /></mesh>
      </group>
    </group>
  );
}

/** The MCP server: one box, one socket per tool it exposes. */
function McpServer() {
  return (
    <group>
      <Plinth r={1.2} />
      <RoundedBox args={[1.7, 1.1, 1.3]} radius={0.08} position={[0, 0.8, 0]} castShadow><meshStandardMaterial color={C.metal} /></RoundedBox>
      {[-0.5, 0, 0.5].map((x) => (
        <mesh key={x} position={[x, 1.5, 0]} castShadow><cylinderGeometry args={[0.15, 0.15, 0.3, 16]} /><meshStandardMaterial color={C.gold} /></mesh>
      ))}
    </group>
  );
}

function Database() {
  return (
    <group>
      <Plinth r={1.1} />
      {[0.55, 1.05, 1.55].map((y) => (
        <mesh key={y} position={[0, y, 0]} castShadow><cylinderGeometry args={[0.8, 0.8, 0.4, 32]} /><meshStandardMaterial color={C.dark} /></mesh>
      ))}
      <mesh position={[0, 1.76, 0]}><cylinderGeometry args={[0.8, 0.8, 0.02, 32]} /><meshStandardMaterial color={C.sky} emissive={C.sky} emissiveIntensity={0.3} /></mesh>
    </group>
  );
}

const PARTS: Record<keyof typeof NODES, { el: React.ReactNode; label: string; y: number }> = {
  user: { el: <Customer />, label: "Customer", y: 2.4 },
  app: { el: <App />, label: "Your app (MCP client)", y: 2.6 },
  model: { el: <Model />, label: "Claude (LLM)", y: 3.3 },
  mcp: { el: <McpServer />, label: "MCP server", y: 2.4 },
  db: { el: <Database />, label: "Orders DB", y: 2.4 },
};

export default function AgentScene({ run, onEvent, onDone, shown }: SceneProps & { shown: number }) {
  const pos = useMemo(() => NODES as Record<string, THREE.Vector3>, []);
  const seen = run ? run.events.slice(0, shown) : [];
  const status = (k: string): Status => {
    const e = [...seen].reverse().find((x) => x.node === k);
    return !e ? "idle" : e.ok === 0 ? "bad" : e.ok === 2 ? "warn" : "ok";
  };

  return (
    <Stage>
      {LINKS.map(([a, b]) => <Pipe key={a + b} from={NODES[a].clone().setY(0.15)} to={NODES[b].clone().setY(0.15)} />)}
      {(Object.keys(NODES) as (keyof typeof NODES)[]).map((k) => {
        const s = status(k);
        const p = PARTS[k];
        return (
          <group key={k} position={NODES[k].clone().setY(0)}>
            {p.el}
            <StatusLight status={s} y={p.y - 0.45} />
            <Label y={p.y} color={s === "ok" ? C.ok : s === "bad" ? C.bad : s === "warn" ? C.gold : C.ink}>{p.label}</Label>
          </group>
        );
      })}
      <Commit run={run} pos={pos} onEvent={onEvent} onDone={onDone} />
    </Stage>
  );
}
