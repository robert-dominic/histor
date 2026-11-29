// The site's one address is https://histor.space: in the share links, the preview cards, the meta tags and the manifest.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SHARE_ORIGIN } from '@/lib/share-link';

describe('the domain', () => {
  it('share links and previews use https://histor.space', () => {
    expect(SHARE_ORIGIN).toBe('https://histor.space');
    const html = readFileSync('index.html', 'utf8');
    expect(html).toContain('<link rel="canonical" href="https://histor.space/" />');
    expect(html).toContain('content="https://histor.space/og-default.png"');
    expect(JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8')).id).toBe('https://histor.space/');
  });
  it('no old address is left', () => {
    for (const file of ['index.html', 'public/manifest.webmanifest', 'api/r.ts', 'api/og.ts', 'src/lib/share-link.ts', 'src/lib/share-card.ts', 'KIRO_LOG.md']) {
      expect(readFileSync(file, 'utf8'), file).not.toMatch(/histor-vestigia|histor[\w-]*\.vercel\.app/);
    }
  });
});
