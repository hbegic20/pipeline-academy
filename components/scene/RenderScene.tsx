"use client";

import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import type { RenderComp } from "@/lib/simulators/render";
import { Bubble, C, Commit, Label, Laptop, Pipe, Plinth, Stage, type SceneProps } from "./PipelineScene";

const X = { browser: -5, server: 1.5, db: 6.5 };
const MAX_COMPONENTS = 6;

function Zone({ x, color }: { x: number; color: string }) {
  return (
    <mesh position={[x, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[3.6, 48]} />
      <meshBasicMaterial color={color} transparent opacity={0.1} />
    </mesh>
  );
}

function NextServer() {
  return (
    <group>
      <Plinth r={1.3} />
      <RoundedBox args={[1.7, 2.2, 1.3]} radius={0.07} position={[0, 1.35, 0]} castShadow><meshStandardMaterial color={C.dark} /></RoundedBox>
      <mesh position={[0, 1.85, 0.66]} rotation={[0, 0, Math.PI / 2]}><circleGeometry args={[0.45, 3]} /><meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.6} /></mesh>
      {[0, 1].map((i) => <mesh key={i} position={[0, 0.75 + i * 0.35, 0.66]}><boxGeometry args={[1.4, 0.08, 0.02]} /><meshStandardMaterial color={C.ok} emissive={C.ok} emissiveIntensity={1} /></mesh>)}
    </group>
  );
}

function Database() {
  return (
    <group>
      <Plinth r={1.2} />
      {[0, 1, 2].map((i) => <mesh key={i} position={[0, 0.55 + i * 0.58, 0]} castShadow><cylinderGeometry args={[0.85, 0.85, 0.5, 40]} /><meshStandardMaterial color={C.sky} emissive="#1d5a8a" emissiveIntensity={0.5} /></mesh>)}
    </group>
  );
}

function Cube({ target, size, color, err }: { target: THREE.Vector3; size: number; color: string; err?: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  const placed = useRef(false);
  useFrame((state, dt) => {
    const m = ref.current;
    if (!m) return;
    if (!placed.current) { m.position.copy(target); placed.current = true; }
    m.position.lerp(target, Math.min(1, dt * 4));
    if (err) m.position.x += Math.sin(state.clock.elapsedTime * 40) * 0.03;
    m.rotation.y += dt * 0.7;
  });
  return (
    <mesh ref={ref} castShadow>
      <boxGeometry args={[size, size, size]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.35} />
    </mesh>
  );
}

export default function RenderScene({ run, onEvent, onDone, setup = {}, say }: SceneProps & { shown: number }) {
  const comps = (setup.components as RenderComp[] | undefined) ?? [];
  const pos = useMemo(() => ({
    browser: new THREE.Vector3(X.browser, 0.6, 0),
    server: new THREE.Vector3(X.server, 0.6, 0),
    db: new THREE.Vector3(X.db, 0.6, 0),
  }), []);

  const placed = useMemo(() => {
    const count = { s: 0, c: 0 };
    return comps.map((c) => {
      const i = count[c.side]++;
      const bx = c.side === "c" ? X.browser : X.server;
      const by = c.side === "c" ? 3.3 : 3.5;
      return { ...c, row: i % 2, target: new THREE.Vector3(bx + ((i % 3) - 1) * 1.6, by + Math.floor(i / 3) * 1.1, 0.2) };
    });
  }, [JSON.stringify(comps)]);

  const anyClient = comps.some((c) => c.side === "c");

  return (
    <Stage>
      <Zone x={X.browser} color={C.gold} />
      <Zone x={X.server} color={C.sky} />
      <Pipe from={new THREE.Vector3(X.browser, 0.15, 0)} to={new THREE.Vector3(X.server, 0.15, 0)} />
      <Pipe from={new THREE.Vector3(X.server, 0.15, 0)} to={new THREE.Vector3(X.db, 0.15, 0)} />
      <group position={[X.browser, 0, 0]}><Laptop /><group position={[0, 0, 1.8]}><Label y={0.2}>Browser</Label></group></group>
      <group position={[X.server, 0, 0]}><NextServer /><Label y={2.9}>Next.js server</Label></group>
      <group position={[X.db, 0, 0]}><Database /><Label y={2.6}>Database</Label></group>
      {placed.map((c) => (
        <Cube key={c.id} target={c.target} size={0.45 + Math.min(c.kb, 30) / 60} color={c.err ? C.bad : c.side === "c" ? C.gold : C.sky} err={c.err} />
      ))}
      {Array.from({ length: MAX_COMPONENTS }, (_, i) => {
        const c = placed[i];
        return (
          <group key={`lab-${i}`} position={c ? [c.target.x, c.target.y + 0.55 + c.row * 0.4, c.target.z] : [0, 0, 0]}>
            <Label hidden={!c} y={0} color={c?.err ? C.bad : c?.side === "c" ? C.gold : C.sky}>{c ? `<${c.id}>` : ""}</Label>
          </group>
        );
      })}
      <Bubble say={say} at={[X.browser, anyClient ? 5.2 : 4, 0]} />
      <Commit run={run} pos={pos} onEvent={onEvent} onDone={onDone} />
    </Stage>
  );
}
