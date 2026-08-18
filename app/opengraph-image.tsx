import { ImageResponse } from "next/og";
import { SITE_TAGLINE } from "@/lib/seo";

export const runtime = "nodejs";
export const alt = "Prompt Overflow — Where builders share the prompts behind their work";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          background: "#0c0d0e",
          color: "#ffffff",
          padding: "80px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          <div
            style={{
              width: 96,
              height: 96,
              borderRadius: 18,
              background: "#f48024",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 60,
              fontWeight: 800,
              color: "#ffffff",
            }}
          >
            &gt;
          </div>
          <div style={{ display: "flex", fontSize: 56, fontWeight: 700 }}>
            <span style={{ color: "#ffffff" }}>prompt</span>
            <span style={{ color: "#f48024" }}>overflow</span>
          </div>
        </div>
        <div
          style={{
            marginTop: 56,
            fontSize: 64,
            fontWeight: 800,
            lineHeight: 1.1,
            maxWidth: 980,
          }}
        >
          {SITE_TAGLINE}
        </div>
        <div
          style={{
            marginTop: 32,
            fontSize: 30,
            color: "#9fa6ad",
            maxWidth: 940,
          }}
        >
          The community Q&A site for AI prompts. Browse, vote on, and reuse the
          exact prompts that build real websites, apps, and games.
        </div>
        <div
          style={{
            marginTop: "auto",
            fontSize: 26,
            color: "#f48024",
            fontWeight: 600,
          }}
        >
          promptoverflow.info
        </div>
      </div>
    ),
    { ...size }
  );
}
