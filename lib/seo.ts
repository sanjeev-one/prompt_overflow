import type { Metadata } from "next";

// ---------------------------------------------------------------------------
// Central SEO configuration and helpers for Prompt Overflow.
// One source of truth for the canonical origin, brand strings, and the small
// text utilities used to build titles / descriptions from user content.
// ---------------------------------------------------------------------------

export const SITE_URL = "https://promptoverflow.info";
export const SITE_NAME = "Prompt Overflow";
export const SITE_TAGLINE =
  "Where builders share the prompts behind their work";
export const SITE_DESCRIPTION =
  "Prompt Overflow is a community Q&A site where builders share the exact AI prompts that produced their websites, apps, games, and ideas. Browse, vote on, and reuse proven prompts.";
export const TWITTER_HANDLE = "@promptoverflow";

export const DEFAULT_KEYWORDS = [
  "AI prompts",
  "prompt engineering",
  "prompt library",
  "ChatGPT prompts",
  "Claude prompts",
  "LLM prompts",
  "system prompts",
  "prompt examples",
  "coding prompts",
  "prompt sharing",
  "AI coding",
  "prompt Q&A",
];

/** Build a fully-qualified URL from a site-relative path. */
export function absoluteUrl(path = "/"): string {
  if (/^https?:\/\//i.test(path)) return path;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

/**
 * Strip Markdown / HTML down to readable plain text. Used to derive meta
 * descriptions and JSON-LD text from stored Markdown bodies.
 */
export function toPlainText(md: string | null | undefined): string {
  if (!md) return "";
  return md
    // fenced code blocks
    .replace(/```[\s\S]*?```/g, " ")
    // inline code
    .replace(/`([^`]*)`/g, "$1")
    // images -> alt text, links -> label
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    // headings / emphasis / list markers / blockquotes
    .replace(/^[>#\-*+]\s+/gm, "")
    .replace(/[*_~`>#]/g, "")
    // stray html tags
    .replace(/<[^>]+>/g, " ")
    // collapse whitespace
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Produce a clean meta-description-length excerpt (~155 chars) ending on a
 * word boundary, with an ellipsis when truncated.
 */
export function excerpt(
  text: string | null | undefined,
  max = 155
): string {
  const plain = toPlainText(text);
  if (plain.length <= max) return plain;
  const cut = plain.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  const base = lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut;
  return `${base.replace(/[\s.,;:!-]+$/, "")}…`;
}

/** Truncate a title for the <title>/OG fields without breaking mid-word. */
export function truncateTitle(title: string, max = 70): string {
  const t = title.trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trim()}…`;
}

type BuildMetaArgs = {
  title: string;
  description: string;
  /** Site-relative canonical path, e.g. "/questions". */
  path: string;
  /** Site-relative OG image path. Defaults to the branded static image. */
  image?: string;
  keywords?: string[];
  noindex?: boolean;
  type?: "website" | "article" | "profile";
};

/**
 * Assemble a consistent Metadata object: canonical, OpenGraph and Twitter card
 * all pointing at the same absolute URL and image.
 */
export function buildMetadata({
  title,
  description,
  path,
  image,
  keywords,
  noindex,
  type = "website",
}: BuildMetaArgs): Metadata {
  const url = absoluteUrl(path);
  // Always ship an OG image: use the explicit one, else the branded site image.
  const imagePath = image ?? "/opengraph-image";
  const images = [{ url: absoluteUrl(imagePath), width: 1200, height: 630 }];

  return {
    title,
    description,
    keywords: keywords && keywords.length ? keywords : undefined,
    alternates: { canonical: url },
    robots: noindex
      ? { index: false, follow: false }
      : { index: true, follow: true },
    openGraph: {
      type: type === "profile" ? "profile" : type,
      url,
      siteName: SITE_NAME,
      title,
      description,
      images,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: images?.map((i) => i.url),
    },
  };
}
