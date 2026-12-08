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
          backgroundColor: "#0A1220",
          borderTop: "4px solid #D9A441",
          color: "#E8EDF5",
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
              backgroundColor: "#D9A441",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "18px",
              fontWeight: 700,
              color: "#0A1220",
            }}
          >
            MD
          </div>
          <span style={{ fontSize: "22px", fontWeight: 600, color: "#9AA9C0" }}>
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
            Real football match stories, scheduled moments, and compliance sign-off.
          </div>
          <div style={{ fontSize: "22px", color: "#9AA9C0", maxWidth: "860px" }}>
            Portal control plane for API-Football imports, multi-moment bilingual drafts,
            stat grounding, and mandatory human approval.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: "20px",
            fontSize: "17px",
            color: "#D9A441",
            borderTop: "1px solid #22324F",
            paddingTop: "24px",
          }}
        >
          <span>Named Human Approval</span>
          <span>•</span>
          <span>Stat Path Grounding</span>
          <span>•</span>
          <span>IP &amp; AI Illustration Checks</span>
        </div>
      </div>
    ),
    size,
  );
}
