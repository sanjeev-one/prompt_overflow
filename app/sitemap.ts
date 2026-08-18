import type { MetadataRoute } from "next";
import { createAdminClient } from "@/lib/supabase/admin";
import { slugify } from "@/lib/format";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-dynamic";
export const revalidate = 3600;

type QRow = {
  id: number;
  title: string;
  updated_at: string | null;
  last_activity_at: string | null;
  created_at: string;
};

function url(
  path: string,
  lastModified?: string | Date | null,
  changeFrequency?: MetadataRoute.Sitemap[number]["changeFrequency"],
  priority?: number
): MetadataRoute.Sitemap[number] {
  return {
    url: `${SITE_URL}${path}`,
    lastModified: lastModified ? new Date(lastModified) : new Date(),
    changeFrequency,
    priority,
  };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticEntries: MetadataRoute.Sitemap = [
    url("/", new Date(), "hourly", 1.0),
    url("/questions", new Date(), "hourly", 0.9),
    url("/tags", new Date(), "daily", 0.7),
    url("/users", new Date(), "daily", 0.5),
    url("/about", undefined, "monthly", 0.4),
    url("/mcp-info", undefined, "monthly", 0.5),
    url("/ask", undefined, "monthly", 0.3),
  ];

  let questionEntries: MetadataRoute.Sitemap = [];
  let tagEntries: MetadataRoute.Sitemap = [];
  let userEntries: MetadataRoute.Sitemap = [];

  try {
    const supabase = createAdminClient();

    const [{ data: questions }, { data: tags }, { data: profiles }] =
      await Promise.all([
        supabase
          .from("questions")
          .select("id, title, updated_at, last_activity_at, created_at")
          .order("created_at", { ascending: false })
          .limit(5000),
        supabase.from("tags").select("name").limit(1000),
        supabase
          .from("profiles")
          .select("username, last_seen_at, created_at")
          .limit(5000),
      ]);

    questionEntries = ((questions ?? []) as QRow[]).map((q) =>
      url(
        `/questions/${q.id}/${slugify(q.title)}`,
        q.last_activity_at ?? q.updated_at ?? q.created_at,
        "weekly",
        0.8
      )
    );

    tagEntries = ((tags ?? []) as { name: string }[]).map((t) =>
      url(
        `/questions/tagged/${encodeURIComponent(t.name)}`,
        undefined,
        "daily",
        0.6
      )
    );

    userEntries = (
      (profiles ?? []) as {
        username: string;
        last_seen_at: string | null;
        created_at: string;
      }[]
    ).map((p) =>
      url(
        `/users/${p.username}`,
        p.last_seen_at ?? p.created_at,
        "weekly",
        0.4
      )
    );
  } catch (err) {
    // If the DB is unreachable, still return the static entries so the
    // sitemap endpoint never 500s.
    console.error("sitemap: failed to load dynamic entries", err);
  }

  return [...staticEntries, ...questionEntries, ...tagEntries, ...userEntries];
}
