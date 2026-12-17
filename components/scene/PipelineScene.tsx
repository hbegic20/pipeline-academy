"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, OrbitControls, RoundedBox } from "@react-three/drei";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { RunEvent, Setup } from "@/lib/types";

export const C = { sky: "#7cc4ff", gold: "#ffd36b", ok: "#5fd3a3", bad: "#ff5a3c", plinth: "#24384a", metal: "#3a5064", dark: "#1b1f24", floor: "#1a2a38", idle: "#6b7f91", ink: "#eef3f7" };

export type SceneRun = { key: number; events: RunEvent[] };
export type SceneProps = {
  gates: string[];
  target?: "preview" | "prod";
  bypassGates?: boolean;
  run: SceneRun | null;
  setup?: Setup;
  say?: { text: string; bad: boolean } | null;
  onEvent: (index: number) => void;
  onDone: () => void;
};

export function Label({ children, color = C.ink, y = 2.6, hidden = false }: { children: React.ReactNode; color?: string; y?: number; hidden?: boolean }) {
  return (
    <Html position={[0, y, 0]} center style={{ pointerEvents: "none", display: hidden ? "none" : undefined }}>
      <span className="whitespace-nowrap rounded-md border border-line bg-bg/85 px-1.5 py-px text-[10px] font-semibold sm:px-2 sm:py-0.5 sm:text-xs" style={{ color }}>{children}</span>
    </Html>
  );
}

export function Bubble({ say, at }: { say?: { text: string; bad: boolean } | null; at: [number, number, number] }) {
  const bad = !!say?.bad;
  return (
    <Html position={at} center style={{ pointerEvents: "none", display: say ? undefined : "none" }}>
      <div className={`w-max max-w-[230px] -translate-y-full rounded-xl px-2.5 py-2 text-[13px] leading-snug shadow-[0_6px_20px_rgba(0,0,0,0.5)] ${bad ? "bg-[#ffd9cf]" : "bg-ink"} text-bg`}>{say?.text ?? ""}</div>
    </Html>
  );
}

export function Plinth({ r = 1.1 }: { r?: number }) {
  return (
    <mesh position={[0, 0.125, 0]} receiveShadow castShadow>
      <cylinderGeometry args={[r, r * 1.08, 0.25, 40]} />
      <meshStandardMaterial color={C.plinth} />
    </mesh>
  );
}

export function Laptop() {
  return (
    <group>
      <Plinth r={1.4} />
      <RoundedBox args={[2.2, 0.12, 1.4]} radius={0.04} position={[0, 0.32, 0.4]} castShadow><meshStandardMaterial color={C.metal} metalness={0.5} /></RoundedBox>
      <group position={[0, 0.36, -0.3]} rotation={[-0.12, 0, 0]}>
        <RoundedBox args={[2.2, 1.5, 0.08]} radius={0.03} position={[0, 0.75, 0]} castShadow><meshStandardMaterial color="#0b1117" /></RoundedBox>
        {[[0.9, 0.5, C.ok], [0.6, 0.3, C.sky], [1.1, 0.1, C.ink], [0.5, -0.1, C.gold]].map(([w, y, c], i) => (
          <mesh key={i} position={[-0.85 + (w as number) / 2, 0.75 + (y as number), 0.05]}>
            <planeGeometry args={[w as number, 0.09]} />
            <meshStandardMaterial color={c as string} emissive={c as string} emissiveIntensity={0.6} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function Repo() {
  return (
    <group>
      <Plinth r={1.3} />
      <RoundedBox args={[1.8, 1.6, 1.4]} radius={0.07} position={[0, 1.05, 0]} castShadow><meshStandardMaterial color={C.dark} /></RoundedBox>
      {[[-0.55, 0.7, C.ink], [0.1, 0.7, C.ink], [0.55, 0.7, C.ink], [0.2, 1.3, C.ok], [0.55, 1.3, C.ok]].map(([x, y, c], i) => (
        <mesh key={i} position={[x as number, y as number, 0.72]}>
          <sphereGeometry args={[0.15, 16, 12]} />
          <meshStandardMaterial color={c as string} emissive={c as string} emissiveIntensity={0.7} />
        </mesh>
      ))}
    </group>
  );
}

function Gate({ state }: { state: "idle" | "ok" | "bad" }) {
  const c = state === "ok" ? C.ok : state === "bad" ? C.bad : C.idle;
  return (
    <group>
      {[-0.6, 0.6].map((z) => (
        <RoundedBox key={z} args={[0.22, 1.8, 0.22]} radius={0.05} position={[0, 0.9, z]} castShadow><meshStandardMaterial color={C.metal} /></RoundedBox>
      ))}
      <RoundedBox args={[0.3, 0.22, 1.5]} radius={0.05} position={[0, 1.85, 0]} castShadow><meshStandardMaterial color={C.metal} /></RoundedBox>
      <mesh position={[0, 2.25, 0]}>
        <sphereGeometry args={[0.26, 20, 14]} />
        <meshStandardMaterial color={c} emissive={state === "idle" ? "#000000" : c} emissiveIntensity={0.9} />
      </mesh>
      {state !== "idle" && <pointLight position={[0, 2.25, 0]} color={c} intensity={2} distance={3} />}
    </group>
  );
}

function Preview() {
  return (
    <group>
      <Plinth r={1.2} />
      {[[0, 1.3, 0.7], [-0.6, 1.05, 0.5], [0.6, 1.05, 0.55], [0.25, 1.6, 0.5]].map(([x, y, r], i) => (
        <mesh key={i} position={[x, y, 0]} castShadow>
          <sphereGeometry args={[r, 24, 16]} />
          <meshStandardMaterial color={C.sky} emissive="#1d5a8a" emissiveIntensity={0.4} />
        </mesh>
      ))}
    </group>
  );
}

function Production({ broken }: { broken: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => { if (ref.current) ref.current.rotation.y += dt * 0.4; });
  const c = broken ? C.bad : C.ok;
  return (
    <group>
      <Plinth r={1.3} />
      <mesh ref={ref} position={[0, 1.5, 0]} castShadow>
        <sphereGeometry args={[1, 32, 20]} />
        <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.35} />
      </mesh>
      <mesh position={[0, 1.5, 0]}>
        <sphereGeometry args={[1.02, 16, 10]} />
        <meshBasicMaterial color="#0e1620" wireframe transparent opacity={0.35} />
      </mesh>
    </group>
  );
}

export function Pipe({ from, to }: { from: THREE.Vector3; to: THREE.Vector3 }) {
  const { mid, len, quat } = useMemo(() => {
    const d = to.clone().sub(from);
    return { mid: from.clone().add(to).multiplyScalar(0.5), len: d.length(), quat: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()) };
  }, [from, to]);
  return (
    <mesh position={mid} quaternion={quat} receiveShadow>
      <cylinderGeometry args={[0.07, 0.07, len, 8]} />
      <meshStandardMaterial color="#4a6378" />
    </mesh>
  );
}

function CameraFit() {
  const { camera, size } = useThree();
  useEffect(() => {
    const aspect = size.width / Math.max(1, size.height);
    const dist = Math.max(18, 24 / aspect);
    const dir = new THREE.Vector3(2, 10, 17).normalize();
    camera.position.copy(dir.multiplyScalar(dist)).add(new THREE.Vector3(0, 1, 0));
    camera.updateProjectionMatrix();
  }, [camera, size]);
  return null;
}

export function Commit({ run, pos, onEvent, onDone }: { run: SceneRun | null; pos: Record<string, THREE.Vector3>; onEvent: (i: number) => void; onDone: () => void }) {
  const mesh = useRef<THREE.Mesh>(null);
  const st = useRef({ i: -1, t: 0, wait: 0, from: new THREE.Vector3(), done: true });
  const still = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  useEffect(() => {
    if (!run || !mesh.current) return;
    const start = pos[run.events[0]?.node] ?? Object.values(pos)[0];
    mesh.current.position.copy(start);
    (mesh.current.material as THREE.MeshStandardMaterial).color.set(C.ink);
    st.current = { i: 0, t: 1, wait: 0.2, from: start.clone(), done: false };
  }, [run, pos]);

  useFrame((_, dt) => {
    const s = st.current, m = mesh.current;
    if (!run || !m || s.done) return;
    if (s.wait > 0) { s.wait -= dt; return; }
    const ev = run.events[s.i];
    const to = pos[ev.node] ?? s.from;
    const dur = still ? 0 : Math.max(0.35, s.from.distanceTo(to) / 7);
    s.t = s.t >= 1 && s.i === 0 && s.from.equals(to) ? 1 : Math.min(1, s.t + (dur ? dt / dur : 1));
    m.position.lerpVectors(s.from, to, s.t);
    m.position.y += Math.sin(s.t * Math.PI) * 0.8;
    m.rotation.y += dt * 3;
    if (s.t < 1) return;
    onEvent(s.i);
    if (ev.ok === 0) { (m.material as THREE.MeshStandardMaterial).color.set(C.bad); s.done = true; onDone(); return; }
    if (s.i + 1 >= run.events.length) { s.done = true; onDone(); return; }
    s.from = to.clone(); s.i += 1; s.t = 0; s.wait = 0.4;
  });

  return (
    <mesh ref={mesh} castShadow visible={!!run}>
      <boxGeometry args={[0.5, 0.5, 0.5]} />
      <meshStandardMaterial color={C.ink} emissive={C.sky} emissiveIntensity={0.5} />
    </mesh>
  );
}

export function Stage({ children }: { children: React.ReactNode }) {
  return (
    <Canvas shadows camera={{ position: [2, 11, 17], fov: 42 }} dpr={[1, 2]}>
      <hemisphereLight args={["#cfe8ff", "#0e1620", 0.8]} />
      <directionalLight position={[6, 12, 8]} intensity={1.6} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14} />
      <mesh position={[0, -0.25, 0]} receiveShadow>
        <cylinderGeometry args={[12, 12.4, 0.5, 64]} />
        <meshStandardMaterial color={C.floor} roughness={0.9} />
      </mesh>
      <gridHelper args={[23, 23, "#2f4659", "#22374a"]} position={[0, 0.01, 0]} />
      {children}
      <CameraFit />
      <OrbitControls enablePan={false} minDistance={10} maxDistance={60} maxPolarAngle={1.35} target={[0, 1, 0]} />
    </Canvas>
  );
}

export default function PipelineScene({ gates, target = "preview", bypassGates, run, onEvent, onDone, shown }: SceneProps & { shown: number }) {
  const pos = useMemo(() => {
    const p: Record<string, THREE.Vector3> = { laptop: new THREE.Vector3(-9, 0.6, 0), github: new THREE.Vector3(-5.6, 0.6, 0) };
    gates.forEach((_, i) => { p[`g${i}`] = new THREE.Vector3(gates.length > 1 ? -3 + (8 * i) / (gates.length - 1) : 1, 0.6, 0); });
    p.preview = p.prod = new THREE.Vector3(8.4, 0.6, 0);
    return p;
  }, [gates]);

  const seen = run ? run.events.slice(0, shown) : [];
  const gateState = (i: number) => { const e = [...seen].reverse().find((x) => x.node === `g${i}`); return e ? (e.ok === 0 ? "bad" : "ok") : "idle"; };
  const prodBroken = seen.some((e) => e.node === "prod" && e.ok === 0);
  const chain = ["laptop", "github", ...(bypassGates ? [] : gates.map((_, i) => `g${i}`)), target];

  return (
    <Stage>
      {chain.slice(1).map((k, i) => <Pipe key={k + i} from={pos[chain[i]].clone().setY(0.15)} to={pos[k].clone().setY(0.15)} />)}
      <group position={[-9, 0, 0]}><Laptop /><Label y={2.3}>Your laptop</Label></group>
      <group position={[-5.6, 0, 0]}><Repo /><Label y={2.8}>GitHub repo</Label></group>
      {!bypassGates && gates.map((g, i) => {
        const s = gateState(i);
        return (
          <group key={g + i} position={pos[`g${i}`].clone().setY(0)}>
            <Gate state={s} />
            <Label y={i % 2 ? 3.4 : 2.9} color={s === "ok" ? C.ok : s === "bad" ? C.bad : C.ink}>{g}</Label>
          </group>
        );
      })}
      <group position={[8.4, 0, 0]}>
        {target === "prod" ? <Production broken={prodBroken} /> : <Preview />}
        <Label y={2.8} color={prodBroken ? C.bad : C.ink}>{target === "prod" ? "Production" : "Preview deploy"}</Label>
      </group>
      <Commit run={run} pos={pos} onEvent={onEvent} onDone={onDone} />
    </Stage>
  );
}
