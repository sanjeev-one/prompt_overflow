import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { avatarColor } from "@/components/UserSignature";
import { timeAgo, slugify } from "@/lib/format";
import type { Profile } from "@/lib/types";
import JsonLd from "@/components/JsonLd";
import { absoluteUrl, buildMetadata, excerpt, SITE_NAME } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: { username: string };
}) {
  const supabase = createClient();
  const { data } = await supabase
    .from("profiles")
    .select("username, about_me, reputation")
    .eq("username", params.username)
    .single();

  if (!data) {
    return buildMetadata({
      title: "User not found",
      description: "This user could not be found on Prompt Overflow.",
      path: "/users",
      noindex: true,
    });
  }

  const about = excerpt((data as { about_me: string }).about_me);
  return buildMetadata({
    title: (data as { username: string }).username,
    description:
      about ||
      `${(data as { username: string }).username} shares AI prompts on Prompt Overflow with ${(data as { reputation: number }).reputation} reputation.`,
    path: `/users/${(data as { username: string }).username}`,
    type: "profile",
  });
}

type ProfileQuestion = {
  id: number;
  title: string;
  score: number;
  created_at: string;
};

type ProfileAnswer = {
  id: number;
  score: number;
  created_at: string;
  questions: { id: number; title: string } | null;
};

export default async function UserProfilePage({
  params,
}: {
  params: { username: string };
}) {
  const supabase = createClient();

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("username", params.username)
    .single();

  if (!profile) notFound();
  const user = profile as Profile;

  const {
    data: { user: viewer },
  } = await supabase.auth.getUser();
  const isOwner = viewer?.id === user.id;

  const [questionsRes, answersRes, questionCountRes, answerCountRes] =
    await Promise.all([
      supabase
        .from("questions")
        .select("id, title, score, created_at")
        .eq("author_id", user.id)
        .order("score", { ascending: false })
        .limit(10),
      supabase
        .from("answers")
        .select("id, score, created_at, questions(id, title)")
        .eq("author_id", user.id)
        .order("score", { ascending: false })
        .limit(10),
      supabase
        .from("questions")
        .select("id", { count: "exact", head: true })
        .eq("author_id", user.id),
      supabase
        .from("answers")
        .select("id", { count: "exact", head: true })
        .eq("author_id", user.id),
    ]);

  const questions = (questionsRes.data ?? []) as ProfileQuestion[];
  const answers = (answersRes.data ?? []) as unknown as ProfileAnswer[];
  const questionCount = questionCountRes.count ?? 0;
  const answerCount = answerCountRes.count ?? 0;

  const profileJsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    dateCreated: user.created_at,
    dateModified: user.last_seen_at ?? user.created_at,
    mainEntity: {
      "@type": "Person",
      name: user.username,
      identifier: user.username,
      url: absoluteUrl(`/users/${user.username}`),
      description: user.about_me || undefined,
      ...(user.website_url ? { sameAs: [user.website_url] } : {}),
    },
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: SITE_NAME, item: absoluteUrl("/") },
      { "@type": "ListItem", position: 2, name: "Users", item: absoluteUrl("/users") },
      {
        "@type": "ListItem",
        position: 3,
        name: user.username,
        item: absoluteUrl(`/users/${user.username}`),
      },
    ],
  };

  return (
    <div className="main-content" style={{ width: "100%", borderRight: "none" }}>
      <JsonLd data={[profileJsonLd, breadcrumbJsonLd]} />
      <div className="profile-header">
        <div
          className="user-gravatar"
          style={{
            background: avatarColor(user.username),
            width: 96,
            height: 96,
            fontSize: 44,
          }}
        >
          {user.username.slice(0, 1).toUpperCase()}
        </div>
        <div>
          <h1>{user.username}</h1>
          {isOwner && (
            <Link href="/settings" className="settings-nav">
              Edit profile
            </Link>
          )}
          <div style={{ fontSize: "13px", color: "#666" }}>
            member for {timeAgo(user.created_at).replace(" ago", "")}
          </div>
          {user.location && (
            <div style={{ fontSize: "13px", color: "#666" }}>{user.location}</div>
          )}
          {user.website_url && (
            <div style={{ fontSize: "13px" }}>
              <a href={user.website_url}>{user.website_url}</a>
            </div>
          )}
        </div>
      </div>

      <div className="profile-stats">
        <div className="stat">
          <strong>{user.reputation}</strong> reputation
        </div>
        <div className="stat">
          <strong>{questionCount}</strong> prompts
        </div>
        <div className="stat">
          <strong>{answerCount}</strong> answers
        </div>
      </div>

      {user.about_me && (
        <p style={{ fontSize: "13px", margin: "12px 0" }}>{user.about_me}</p>
      )}

      <div className="profile-section">
        <h2>Prompts ({questionCount})</h2>
        {questions.length === 0 ? (
          <div style={{ fontSize: "12px", color: "#999" }}>
            No prompts posted yet.
          </div>
        ) : (
          questions.map((q) => (
            <div key={q.id} className="profile-post-row">
              <span
                className={`profile-post-score${q.score === 0 ? " zero" : ""}`}
              >
                {q.score}
              </span>
              <Link href={`/questions/${q.id}/${slugify(q.title)}`}>
                {q.title}
              </Link>
              <span style={{ marginLeft: "auto", color: "#999", fontSize: "11px" }}>
                {timeAgo(q.created_at)}
              </span>
            </div>
          ))
        )}
      </div>

      <div className="profile-section">
        <h2>Answers ({answerCount})</h2>
        {answers.length === 0 ? (
          <div style={{ fontSize: "12px", color: "#999" }}>
            No answers posted yet.
          </div>
        ) : (
          answers.map((a) => (
            <div key={a.id} className="profile-post-row">
              <span
                className={`profile-post-score${a.score === 0 ? " zero" : ""}`}
              >
                {a.score}
              </span>
              {a.questions ? (
                <Link
                  href={`/questions/${a.questions.id}/${slugify(a.questions.title)}#answer-${a.id}`}
                >
                  {a.questions.title}
                </Link>
              ) : (
                <span>[deleted question]</span>
              )}
              <span style={{ marginLeft: "auto", color: "#999", fontSize: "11px" }}>
                {timeAgo(a.created_at)}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
