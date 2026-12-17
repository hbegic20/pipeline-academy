import { ImageResponse } from "next/og";

const SIZES = ["192", "512", "maskable-512"];

export function generateStaticParams() {
  return SIZES.map((size) => ({ size }));
}

export async function GET(_: Request, { params }: { params: Promise<{ size: string }> }) {
  const { size } = await params;
  const px = size === "192" ? 192 : 512;
  const pad = size.startsWith("maskable") ? 0.2 : 0.1;
  const s = (n: number) => Math.round(n * px);
  return new ImageResponse(
    (
      <div style={{ width: px, height: px, display: "flex", alignItems: "center", justifyContent: "center", background: "radial-gradient(circle at 50% 40%, #1d3242, #0e1620 70%)" }}>
        <div style={{ display: "flex", alignItems: "flex-end", gap: s(0.06), padding: s(pad) }}>
          {[0.22, 0.34, 0.46].map((h, i) => (
            <div key={i} style={{ width: s(0.14), height: s(h), borderRadius: s(0.03), background: ["#5fd3a3", "#7cc4ff", "#ff5a3c"][i] }} />
          ))}
        </div>
      </div>
    ),
    { width: px, height: px },
  );
}
