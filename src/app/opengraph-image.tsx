import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "Interview Coach";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OG() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background:
            "linear-gradient(135deg, #fafafa 0%, #f4f4f5 50%, #e4e4e7 100%)",
          display: "flex",
          flexDirection: "column",
          padding: 80,
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div
            style={{
              width: 44,
              height: 44,
              background: "#18181b",
              borderRadius: 10,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "white",
              fontSize: 28,
            }}
          >
            ✦
          </div>
          <div style={{ fontSize: 28, color: "#52525b", fontWeight: 500 }}>
            Interview Coach
          </div>
        </div>

        <div
          style={{
            marginTop: "auto",
            display: "flex",
            flexDirection: "column",
            gap: 24,
          }}
        >
          <div
            style={{
              fontSize: 84,
              fontWeight: 600,
              color: "#09090b",
              letterSpacing: "-0.04em",
              lineHeight: 1.05,
              maxWidth: 980,
            }}
          >
            Tailor your resume to any JD,
            <br />
            with rationale per change.
          </div>
          <div
            style={{
              fontSize: 28,
              color: "#71717a",
              maxWidth: 900,
              lineHeight: 1.4,
            }}
          >
            Paste a job description. Get a tailored resume, a side-by-side diff,
            and one-click accept/reject for every edit — each tied back to the JD.
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
