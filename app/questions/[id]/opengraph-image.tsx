import { ImageResponse } from "next/og";
import { createAdminClient } from "@/lib/supabase/admin";
import { toPlainText } from "@/lib/seo";

export const runtime = "nodejs";
export const alt = "Prompt on Prompt Overflow";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

type OgQuestion = {
  title: string;
  score: number;
  answer_count: number;
  profiles?: { username: string } | { username: string }[] | null;
  question_tags?: { tags: { name: string } | { name: string }[] }[];
};

function firstUsername(
  profiles: OgQuestion["profiles"]
): string | null {
  if (!profiles) return null;
  const p = Array.isArray(profiles) ? profiles[0] : profiles;
  return p?.username ?? null;
}

function tagNames(question: OgQuestion): string[] {
  return (question.question_tags ?? [])
    .map((qt) => {
      const t = Array.isArray(qt.tags) ? qt.tags[0] : qt.tags;
      return t?.name;
    })
    .filter(Boolean) as string[];
}

export default async function Image({
  params,
}: {
  params: { id: string };
}) {
  const id = Number(params.id);
  let question: OgQuestion | null = null;

  if (Number.isInteger(id) && id > 0) {
    try {
      const supabase = createAdminClient();
      const { data } = await supabase
        .from("questions")
        .select(
          "title, score, answer_count, profiles(username), question_tags(tags(name))"
        )
        .eq("id", id)
        .single();
      question = (data as unknown as OgQuestion) ?? null;
    } catch {
      question = null;
    }
  }

  const title = question?.title
    ? toPlainText(question.title).slice(0, 120)
    : "Prompt Overflow";
  const author = question ? firstUsername(question.profiles) : null;
  const tags = question ? tagNames(question).slice(0, 4) : [];
  const score = question?.score ?? 0;
  const answers = question?.answer_count ?? 0;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: "#0c0d0e",
          color: "#ffffff",
          padding: "70px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 12,
              background: "#f48024",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 40,
              fontWeight: 800,
            }}
          >
            &gt;
          </div>
          <div style={{ display: "flex", fontSize: 34, fontWeight: 700 }}>
            <span>prompt</span>
            <span style={{ color: "#f48024" }}>overflow</span>
          </div>
        </div>

        <div
          style={{
            marginTop: 44,
            fontSize: title.length > 70 ? 52 : 62,
            fontWeight: 800,
            lineHeight: 1.12,
            display: "flex",
            maxWidth: 1060,
          }}
        >
          {title}
        </div>

        <div
          style={{
            marginTop: "auto",
            display: "flex",
            alignItems: "center",
            gap: 28,
            fontSize: 28,
            color: "#cfd3d7",
          }}
        >
          <span style={{ color: "#f48024", fontWeight: 700 }}>
            {score} votes
          </span>
          <span>{answers} answers</span>
          {author ? <span>by {author}</span> : null}
        </div>

        {tags.length > 0 ? (
          <div style={{ marginTop: 24, display: "flex", gap: 14 }}>
            {tags.map((t) => (
              <div
                key={t}
                style={{
                  display: "flex",
                  background: "#2b3137",
                  color: "#9cc3e0",
                  padding: "8px 16px",
                  borderRadius: 6,
                  fontSize: 24,
                }}
              >
                {t}
              </div>
            ))}
          </div>
        ) : null}
      </div>
    ),
    { ...size }
  );
}
