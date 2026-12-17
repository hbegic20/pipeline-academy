"use client";

import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { imageMb, LAYERS, type LayerId } from "@/lib/simulators/docker";
import { Bubble, C, Commit, Label, Pipe, Stage, type SceneProps } from "./PipelineScene";

const TOWER_X = -4.5;
const MAX_LAYERS = 10;
const MAX_CONTAINERS = 3;
const layerHeight = (mb: number) => 0.22 + mb / 420;

function Layer({ y, h, color, state, delay }: { y: number; h: number; color: string; state: "idle" | "cached" | "rebuilt" | "bad"; delay: number }) {
  const ref = useRef<THREE.Group>(null);
  const t = useRef(-delay);
  const still = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  useFrame((_, dt) => {
    if (!ref.current) return;
    t.current += dt;
    const k = still ? 1 : Math.max(0, Math.min(1, t.current * 2.5));
    ref.current.position.y = y + (1 - k) * 6;
    ref.current.visible = k > 0;
  });
  const glow = state === "cached" ? C.ok : state === "rebuilt" ? C.gold : state === "bad" ? C.bad : color;
  return (
    <group ref={ref} position={[TOWER_X, y, 0]}>
      <RoundedBox args={[2.6, h, 2.6]} radius={0.05} castShadow receiveShadow>
        <meshStandardMaterial color={state === "bad" ? C.bad : color} emissive={glow} emissiveIntensity={state === "idle" ? 0.12 : 0.55} />
      </RoundedBox>
    </group>
  );
}

function Container({ x, z, color, fat, delay }: { x: number; z: number; color: string; fat?: boolean; delay: number }) {
  const ref = useRef<THREE.Group>(null);
  const t = useRef(-delay);
  useFrame((_, dt) => {
    if (!ref.current) return;
    t.current += dt;
    const k = Math.max(0.01, Math.min(1, t.current * 2.5));
    ref.current.scale.setScalar(1 - Math.pow(1 - k, 3));
  });
  const w = fat ? 2 : 1.5;
  return (
    <group ref={ref} position={[x, 0.3, z]} scale={0.01}>
      <RoundedBox args={[w, 1, 0.95]} radius={0.04} position={[0, 0.5, 0]} castShadow><meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.15} /></RoundedBox>
      {Array.from({ length: 6 }, (_, r) => (
        <mesh key={r} position={[-w / 2 + 0.15 + (r * (w - 0.3)) / 5, 0.5, 0]}><boxGeometry args={[0.05, 1.02, 0.97]} /><meshStandardMaterial color="#0e1620" /></mesh>
      ))}
    </group>
  );
}

function Database() {
  return (
    <group>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[0, 0.6 + i * 0.52, 0]} castShadow><cylinderGeometry args={[0.7, 0.7, 0.45, 32]} /><meshStandardMaterial color={C.sky} emissive="#1d5a8a" emissiveIntensity={0.5} /></mesh>
      ))}
    </group>
  );
}

export default function DockerScene({ run, shown, onEvent, onDone, setup = {}, say }: SceneProps & { shown: number }) {
  const layers = ((setup.layers as string[] | undefined) ?? ["from", "workdir", "pkg", "ci", "src", "build", "cmd"]).filter((id) => id in LAYERS) as LayerId[];
  const containers = (setup.containers as number | undefined) ?? 2;
  const fat = !!setup.fat;
  const withDb = !!setup.db;

  const stack = useMemo(() => {
    let y = 0.3;
    return layers.map((id) => {
      const h = layerHeight(LAYERS[id].mb);
      const item = { id, y: y + h / 2, h };
      y += h + 0.04;
      return item;
    });
  }, [layers.join(",")]);
  const top = stack.length ? stack[stack.length - 1].y + stack[stack.length - 1].h / 2 : 0.3;
  const labelY = useMemo(() => {
    let last = -Infinity;
    return stack.map((l) => { last = Math.max(l.y, last + 0.55); return last; });
  }, [stack]);

  const cPos = useMemo(() => Array.from({ length: containers }, (_, i) => [2.6 + (i % 3) * 2.1, i < 3 ? -0.4 : 1.6] as [number, number]), [containers]);
  const pos = useMemo(() => {
    const p: Record<string, THREE.Vector3> = {};
    stack.forEach((l, i) => { p[`L${i}`] = new THREE.Vector3(TOWER_X + 1.9, l.y, 1.4); });
    p.img = new THREE.Vector3(TOWER_X, top + 0.6, 0);
    p.host = new THREE.Vector3(4.6, 0.8, 1.8);
    cPos.forEach(([x, z], i) => { p[`C${i}`] = new THREE.Vector3(x, 1.6, z); });
    p.db = new THREE.Vector3(6.6, 1.6, -2.2);
    return p;
  }, [stack, top, cPos]);

  const seen = run ? run.events.slice(0, shown) : [];
  const layerState = (i: number) => {
    const e = [...seen].reverse().find((x) => x.node === `L${i}` && x.title !== "Code change");
    if (!e) return "idle" as const;
    if (e.ok === 0) return "bad" as const;
    return /CACHED/.test(e.log) ? ("cached" as const) : ("rebuilt" as const);
  };
  const bubbleAt: [number, number, number] = withDb || containers === 1 ? [cPos[0]?.[0] ?? 3, 3, cPos[0]?.[1] ?? 0] : [TOWER_X, top + 1.6, 0];

  return (
    <Stage>
      <mesh position={[TOWER_X, 0.15, 0]} receiveShadow><cylinderGeometry args={[2, 2.1, 0.3, 40]} /><meshStandardMaterial color={C.plinth} /></mesh>
      {stack.map((l, i) => <Layer key={`${l.id}-${i}`} y={l.y} h={l.h} color={LAYERS[l.id].color} state={layerState(i)} delay={i * 0.12} />)}
      {Array.from({ length: MAX_LAYERS }, (_, i) => {
        const l = stack[i];
        const s = l ? layerState(i) : "idle";
        return (
          <group key={`lab-${i}`} position={[TOWER_X + 2.4, 0, 1.3]}>
            <Label hidden={!l} y={labelY[i] ?? 0} color={s === "cached" ? C.ok : s === "rebuilt" ? C.gold : s === "bad" ? C.bad : C.ink}>{l ? `${LAYERS[l.id].name}${s === "cached" ? " ✓" : s === "rebuilt" ? " ↻" : s === "bad" ? " ✗" : ""}` : ""}</Label>
          </group>
        );
      })}
      <group position={[TOWER_X, 0, 0]}><Label y={Math.max(top, (labelY[labelY.length - 1] ?? 0) + 0.3) + 0.7} color={C.gold}>{`Image shop:latest · ${imageMb(layers)} MB`}</Label></group>

      <Pipe from={new THREE.Vector3(TOWER_X + 2.2, 0.3, 0)} to={new THREE.Vector3(1.3, 0.3, 0)} />
      <mesh position={[4.6, 0.15, 0.4]} receiveShadow><boxGeometry args={[6.8, 0.3, 4.6]} /><meshStandardMaterial color={C.plinth} /></mesh>
      <group position={[4.6, 0, 2.9]}><Label y={0.6}>Server (Docker host)</Label></group>
      {cPos.map(([x, z], i) => (
        <group key={`c-${i}-${fat}`}>
          <Container x={x} z={z} color={[C.bad, C.sky, C.gold][i % 3]} fat={fat} delay={0.4 + i * 0.3} />
        </group>
      ))}
      {Array.from({ length: MAX_CONTAINERS }, (_, i) => (
        <group key={`clab-${i}`} position={[cPos[i]?.[0] ?? 0, 0, cPos[i]?.[1] ?? 0]}><Label hidden={!cPos[i]} y={1.85}>{`container ${i + 1}${fat ? " + Postgres" : ""}`}</Label></group>
      ))}
      <group position={[6.6, 0.3, -2.2]}>
        {withDb && <Database />}
        <Label hidden={!withDb} y={2.3}>db container (Postgres)</Label>
      </group>
      <Bubble say={say} at={bubbleAt} />
      <Commit run={run} pos={pos} onEvent={onEvent} onDone={onDone} />
    </Stage>
  );
}
