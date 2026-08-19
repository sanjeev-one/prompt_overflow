import { listPrompts, type PromptSummary } from "@/lib/mcp/data";

export const dynamic = "force-dynamic";

function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    "https://promptoverflow.info";

  let prompts: PromptSummary[] = [];
  try {
    prompts = await listPrompts({ limit: 30, sort: "newest" });
  } catch (error) {
    console.error("Failed to fetch prompts for Atom feed:", error);
  }

  const latestDate =
    prompts.length > 0 && prompts[0].created_at
      ? new Date(prompts[0].created_at).toISOString()
      : new Date().toISOString();

  const entries = prompts
    .map((p) => {
      const url = `${baseUrl}${p.url}`;
      const categories = p.tags
        .map((tag) => `<category term="${escapeXml(tag)}" />`)
        .join("\n    ");
      const summary = p.prompt
        ? `<summary type="text">${escapeXml(p.prompt.slice(0, 300))}</summary>`
        : "";
      const author = p.author
        ? `<author><name>${escapeXml(p.author)}</name></author>`
        : "";

      return `  <entry>
    <title>${escapeXml(p.title)}</title>
    <id>${url}</id>
    <link href="${url}" />
    <updated>${new Date(p.created_at).toISOString()}</updated>
    ${author}
    ${summary}
    ${categories}
  </entry>`;
    })
    .join("\n");

  const feedXml = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>Prompt Overflow - Newest Questions</title>
  <subtitle>Proven prompts and techniques from the Prompt Overflow community</subtitle>
  <link href="${baseUrl}/feed.xml" rel="self" />
  <link href="${baseUrl}" />
  <id>${baseUrl}/</id>
  <updated>${latestDate}</updated>
${entries}
</feed>`;

  return new Response(feedXml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600",
    },
  });
}
