/**
 * Topic-specific SEO copy for /tags/<slug>/ pages.
 *
 * Locale JSON `tags.<slug>` wins when both title and description are set.
 * Unknown tags still get a game-named title and a 120–155 character
 * description instead of the old "All Tags · tagline" boilerplate.
 */

export interface TagSeoLink {
  label: string;
  href: string;
}

export interface TagSeoCopy {
  title: string;
  description: string;
  intro?: string;
  links?: TagSeoLink[];
}

function titleCaseSlug(label: string): string {
  return label
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function fitTitle(title: string): string {
  const trimmed = title.replace(/\s+/g, ' ').trim();
  if (trimmed.length <= 60) return trimmed;
  const cut = trimmed.slice(0, 60);
  const lastSpace = cut.lastIndexOf(' ');
  return (lastSpace >= 40 ? cut.slice(0, lastSpace) : cut).trim();
}

function fitDescription(text: string): string {
  let out = text.replace(/\s+/g, ' ').trim();
  const pad = ' Updated as the game changes.';
  if (out.length < 120) {
    out = `${out}${pad}`;
  }
  if (out.length < 120) {
    out = `${out} See Hideout Wiki for dated tables.`;
  }
  if (out.length > 155) {
    const cut = out.slice(0, 155);
    const lastSpace = cut.lastIndexOf(' ');
    out = (lastSpace >= 120 ? cut.slice(0, lastSpace) : cut).replace(/[.,;:]$/, '');
  }
  return out;
}

/** Generated copy for a tag that has no locale override. */
export function fallbackTagSeo(label: string, gameName: string): TagSeoCopy {
  const topic = titleCaseSlug(label) || 'Topic';
  return {
    title: fitTitle(`${gameName} ${topic} Guides`),
    description: fitDescription(
      `Verified ${gameName} ${topic.toLowerCase()} articles on this wiki, with walkthroughs, tips, and dated reference notes for Roblox players.`,
    ),
    intro: `Browse verified ${gameName} articles tagged ${topic.toLowerCase()}.`,
    links: [],
  };
}

/** Resolve per-tag SEO copy, falling back to generated topic text. */
export function resolveTagSeo(
  tagSlug: string,
  label: string,
  copies: Record<string, TagSeoCopy> | undefined,
  gameName: string,
): Required<TagSeoCopy> {
  const override = copies?.[tagSlug];
  if (override?.title && override?.description) {
    return {
      title: override.title,
      description: override.description,
      intro: override.intro ?? override.description,
      links: override.links ?? [],
    };
  }
  const fallback = fallbackTagSeo(label, gameName);
  return {
    title: fallback.title,
    description: fallback.description,
    intro: fallback.intro ?? fallback.description,
    links: fallback.links ?? [],
  };
}
