/**
 * Codes hub consolidation.
 *
 * This wiki currently ships one codes article. Serving that guide at both
 * `/codes/` (a one-card list) and `/codes/<slug>/` split ranking for the
 * same "hideout codes" queries. When the default-locale codes folder has
 * exactly one published MDX file, that article is the canonical `/codes/`
 * page and the nested URL 301s to it.
 *
 * Zero imports from `~/` — astro.config.ts loads this at config time,
 * before path aliases exist (same constraint as fallback-paths.ts).
 */
import fs from 'node:fs';
import path from 'node:path';

const CODES_DIR = path.resolve('./src/content/wiki/en/codes');

function extractFrontmatter(src: string): string {
  return src.replace(/^\uFEFF/, '').match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)?.[1] ?? '';
}

function publishedCodesSlugs(): string[] {
  if (!fs.existsSync(CODES_DIR)) return [];
  const slugs: string[] = [];
  for (const name of fs.readdirSync(CODES_DIR)) {
    if (!name.endsWith('.mdx')) continue;
    const src = fs.readFileSync(path.join(CODES_DIR, name), 'utf8');
    const fm = extractFrontmatter(src);
    if (/^draft:\s*(?:true|True|TRUE)(?:[ \t]+#.*)?\s*$/m.test(fm)) continue;
    slugs.push(name.replace(/\.mdx$/, ''));
  }
  return slugs.sort();
}

/** Slug of the sole published codes article, or null when hub mode is off. */
export function codesHubSlug(): string | null {
  const slugs = publishedCodesSlugs();
  return slugs.length === 1 ? slugs[0] : null;
}

/** True when this article is the one served at `/codes/` instead of `/codes/<slug>/`. */
export function isCodesHubArticle(category: string, slug: string): boolean {
  return category === 'codes' && codesHubSlug() === slug;
}

/** Nested codes URLs that 301 to `/codes/` while hub mode is on. Slash-free + slashed. */
export function codesHubRedirectSources(): string[] {
  const slug = codesHubSlug();
  if (!slug) return [];
  return [`/codes/${slug}`, `/codes/${slug}/`];
}
