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
          backgroundColor: "#070D17",
          borderTop: "4px solid #10B981",
          color: "#ECF2F8",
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
              width: "44px",
              height: "44px",
              borderRadius: "6px",
              backgroundColor: "#10B981",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "18px",
              fontWeight: 700,
              color: "#05110C",
            }}
          >
            MD
          </div>
          <span style={{ fontSize: "22px", fontWeight: 600, color: "#94A8C2" }}>
            Match-Day Studio Portal
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div
            style={{
              fontSize: "52px",
              fontWeight: 700,
              lineHeight: 1.12,
              letterSpacing: "-0.02em",
              maxWidth: "960px",
            }}
          >
            Bilingual match-day drafts checked against sponsor rules before publication.
          </div>
          <div style={{ fontSize: "22px", color: "#94A8C2", maxWidth: "860px" }}>
            Control plane for n8n match intake, EN + Egyptian Arabic social drafts,
            stat grounding, and human sign-off.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: "20px",
            fontSize: "17px",
            color: "#34D399",
            borderTop: "1px solid #1A2840",
            paddingTop: "24px",
          }}
        >
          <span>Named Human Approval</span>
          <span>•</span>
          <span>Stat Path Grounding</span>
          <span>•</span>
          <span>IP &amp; Disclosure Checks</span>
        </div>
      </div>
    ),
    size,
  );
}
