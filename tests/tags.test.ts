import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { videoObjectJsonLd, urlListJsonLd, imageObjectJsonLd, pageTitle } from '~/lib/seo';
import { slugifyTag, tagPath, tagsPath, recentPath } from '~/lib/url';
import { fallbackTagSeo, resolveTagSeo } from '~/lib/tag-seo';
import type { Locale } from '~/i18n/routing';
import en from '~/locales/en.json';

const ja = 'ja' as Locale;

describe('slugifyTag', () => {
  it('lowercases and hyphenates whitespace', () => {
    expect(slugifyTag('Fire Boss')).toBe('fire-boss');
  });
  it('routes tags with surviving non-slug chars to the raw path (same as CJK)', () => {
    // Stripping just the punctuation would keep 'DPS Check!' → 'dps-check',
    // but a partial strip is exactly what collides mixed tags ('Roblox 焰牙'
    // and 'Roblox 攻略' would both strip to 'roblox-'). Any character outside
    // [a-z0-9-] surviving the fold → raw, and chip link vs route param still
    // match because both go through this single function.
    expect(slugifyTag('DPS Check!')).toBe('DPS Check!');
    expect(slugifyTag('Roblox 焰牙')).not.toBe(slugifyTag('Roblox 攻略'));
    expect(slugifyTag('DPS Check!')).toBe(slugifyTag(slugifyTag('DPS Check!')));
  });
  it('converts underscores to hyphens', () => {
    expect(slugifyTag('early_game')).toBe('early-game');
  });
  it('is idempotent', () => {
    expect(slugifyTag(slugifyTag('Ash Warden'))).toBe(slugifyTag('Ash Warden'));
  });
});

describe('tag/recent URL helpers', () => {
  it('builds unprefixed English paths', () => {
    expect(tagsPath('en')).toBe('/tags/');
    expect(tagPath('fire-boss', 'en')).toBe('/tags/fire-boss/');
    expect(recentPath('en')).toBe('/recent/');
  });
  it('prefixes non-default locales', () => {
    expect(tagsPath(ja)).toBe('/ja/tags/');
    expect(tagPath('fire-boss', ja)).toBe('/ja/tags/fire-boss/');
    expect(recentPath(ja)).toBe('/ja/recent/');
  });
});

describe('videoObjectJsonLd', () => {
  it('builds a VideoObject with YouTube thumbnail and embed URLs', () => {
    const json = videoObjectJsonLd({
      videoId: 'dQw4w9WgXcQ',
      title: 'Test',
      description: 'A test video description.',
      uploadDate: new Date('2026-01-01'),
    });
    expect(json['@type']).toBe('VideoObject');
    expect(json.name).toBe('Test');
    // description is one of Google's four required VideoObject fields —
    // omitting it gets the page's video rich result flagged in GSC.
    expect(json.description).toBe('A test video description.');
    expect(json.thumbnailUrl[0]).toBe('https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg');
    expect(json.embedUrl).toBe('https://www.youtube.com/embed/dQw4w9WgXcQ');
    expect(json.uploadDate).toBe('2026-01-01T00:00:00.000Z');
  });
});

describe('imageObjectJsonLd', () => {
  it('builds an ImageObject with contentUrl and optional caption', () => {
    const json = imageObjectJsonLd({ url: 'https://example.com/img.webp', caption: 'Arena' });
    expect(json['@type']).toBe('ImageObject');
    expect(json.contentUrl).toBe('https://example.com/img.webp');
    expect(json.name).toBe('Arena');
  });
  it('omits caption fields when no caption given', () => {
    const json = imageObjectJsonLd({ url: 'https://example.com/img.webp' });
    expect(json.name).toBeUndefined();
  });
});

describe('urlListJsonLd', () => {
  it('numbers items from 1 with absolute URLs preserved', () => {
    const json = urlListJsonLd({
      name: 'Fire',
      items: [
        { title: 'A', url: 'https://example.com/bosses/a' },
        { title: 'B', url: 'https://example.com/bosses/b' },
      ],
    });
    expect(json.itemListElement[0]).toEqual({
      '@type': 'ListItem',
      position: 1,
      name: 'A',
      url: 'https://example.com/bosses/a',
    });
    expect(json.itemListElement[1].position).toBe(2);
  });
});

describe('tag SEO copy', () => {
  const src = (rel: string) =>
    readFileSync(fileURLToPath(new URL(`../${rel}`, import.meta.url)), 'utf8');

  it('uses the dedicated hygiene title and a 120-155 character description', () => {
    const hygiene = en.tags.hygiene;
    expect(hygiene.title).toBe('Hideout Hygiene Guide — Laundry, Showers & Cleanliness');
    expect(hygiene.description.length).toBeGreaterThanOrEqual(120);
    expect(hygiene.description.length).toBeLessThanOrEqual(155);
    expect(pageTitle(hygiene.title)).toBe(hygiene.title);
    expect(hygiene.title.length).toBeLessThanOrEqual(60);
  });

  it('gives every registered tag a topic-specific title and description', () => {
    for (const [slug, copy] of Object.entries(en.tags)) {
      expect(copy.title.length, slug).toBeLessThanOrEqual(60);
      expect(copy.title, slug).toContain('Hideout');
      expect(copy.description.length, slug).toBeGreaterThanOrEqual(120);
      expect(copy.description.length, slug).toBeLessThanOrEqual(155);
      expect(copy.description, slug).not.toContain('All Tags');
      expect(copy.description, slug).not.toContain('Cozy train survival');
    }
  });

  it('falls back to game-named copy instead of the old tagline boilerplate', () => {
    const copy = fallbackTagSeo('hygiene', 'Hideout');
    expect(copy.title).toContain('Hideout');
    expect(copy.description.length).toBeGreaterThanOrEqual(120);
    expect(copy.description.length).toBeLessThanOrEqual(155);
    expect(copy.description).not.toContain('All Tags');
    const resolved = resolveTagSeo('hygiene', 'hygiene', en.tags, 'Hideout');
    expect(resolved.title).toBe(en.tags.hygiene.title);
  });

  it('TagListPage no longer builds the generic All Tags meta description', () => {
    const page = src('src/components/article/TagListPage.astro');
    expect(page).toContain('resolveTagSeo');
    expect(page).not.toContain('shared.allTags} · ${ui.site.tagline}');
  });
});

describe('priority page snippets and internal links', () => {
  it('keeps FAQ, guide, and codes titles within 60 characters', () => {
    expect(en.home.faq.title.length).toBeLessThanOrEqual(60);
    expect(en.overview.guide.overviewTitle.length).toBeLessThanOrEqual(60);
    expect(en.overview.codes.overviewTitle.length).toBeLessThanOrEqual(60);
  });

  it('keeps FAQ, guide, and codes descriptions in the 120-155 character window', () => {
    for (const text of [
      en.home.faq.description,
      en.overview.guide.overviewDescription,
      en.overview.codes.overviewDescription,
    ]) {
      expect(text.length).toBeGreaterThanOrEqual(120);
      expect(text.length).toBeLessThanOrEqual(155);
      expect(text.toLowerCase()).not.toContain('none working');
    }
  });

  it('links the homepage and guide hub to codes, hygiene, and FAQ', () => {
    const popular = en.home.popular.quickLinks.map((link) => link.href);
    expect(popular).toEqual(expect.arrayContaining(['/codes/', '/tags/hygiene/', '/faq/']));
    const related = en.overview.guide.relatedLinks.map((link) => link.href);
    expect(related).toEqual(['/codes/', '/tags/hygiene/', '/faq/']);
  });
});
