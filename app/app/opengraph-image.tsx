import { ImageResponse } from "next/og";
export const alt = "Shikhya: closing the AI language gap for Odia-medium students";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default function OG() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, background: "#f7f5f0", color: "#1c2b2a" }}>
        <div style={{ fontSize: 88, fontWeight: 700, color: "#0f6b5f" }}>Shikhya</div>
        <div style={{ fontSize: 44, marginTop: 24 }}>The same AI is worse in Odia than in English.</div>
        <div style={{ fontSize: 44 }}>We measure the gap and close it.</div>
        <div style={{ fontSize: 28, marginTop: 40, color: "#5d6b69" }}>Adaption · Prune · ArgosX · HackOdisha 6.0</div>
      </div>
    ),
    size,
  );
}
