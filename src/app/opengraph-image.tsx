import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "Match-Day Studio Portal";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px",
          backgroundColor: "#08080F",
          backgroundImage:
            "radial-gradient(ellipse 65% 55% at 50% 0%, rgba(124, 92, 255, 0.24), transparent 70%)",
          color: "#ECEBFF",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "16px",
          }}
        >
          <div
            style={{
              width: "48px",
              height: "48px",
              borderRadius: "10px",
              backgroundColor: "#7C5CFF",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "20px",
              fontWeight: 700,
              color: "#FFFFFF",
            }}
          >
            MD
          </div>
          <span style={{ fontSize: "24px", fontWeight: 600, color: "#A5A3C7" }}>
            Match-Day Studio Portal
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              fontSize: "58px",
              fontWeight: 700,
              lineHeight: 1.08,
              letterSpacing: "-0.02em",
              maxWidth: "960px",
            }}
          >
            Ship match-day content in minutes. Zero sponsor violations.
          </div>
          <div style={{ fontSize: "24px", color: "#A5A3C7", maxWidth: "860px" }}>
            Bilingual EN + Egyptian Arabic generation, Sponsor Playbook RAG, stat
            grounding, and mandatory human approval.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: "16px",
            fontSize: "18px",
            color: "#22D3EE",
          }}
        >
          <span>Zero Auto-Publishing</span>
          <span>•</span>
          <span>Fact &amp; Stat Grounding</span>
          <span>•</span>
          <span>IP &amp; Disclosure</span>
        </div>
      </div>
    ),
    size
  );
}
