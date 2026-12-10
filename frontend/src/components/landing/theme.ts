import type { CSSProperties } from 'react';
import { FONT_CSS_VAR } from '@/lib/fonts';
import type { Theme } from '@/lib/validation';

const RADIUS = { none: '0px', md: '0.6rem', full: '9999px' } as const;

/** Turns the organizer's theme into CSS variables used by every landing page component. */
export function themeStyle(theme: Theme): CSSProperties {
  return {
    '--lp-primary': theme.primaryColor,
    '--lp-accent': theme.accentColor,
    '--lp-bg': theme.backgroundColor,
    '--lp-text': theme.textColor,
    '--lp-heading': FONT_CSS_VAR[theme.headingFont] ?? 'inherit',
    '--lp-body': FONT_CSS_VAR[theme.bodyFont] ?? 'inherit',
    '--lp-radius': RADIUS[theme.buttonRadius] ?? RADIUS.md,
    backgroundColor: theme.backgroundColor,
    color: theme.textColor,
    fontFamily: FONT_CSS_VAR[theme.bodyFont],
  } as CSSProperties;
}

/** Converts a YouTube / Vimeo link to an embeddable URL, or null if unsupported. */
export function toEmbedUrl(url?: string | null): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.hostname.includes('youtu.be')) return `https://www.youtube.com/embed/${u.pathname.slice(1)}`;
    if (u.hostname.includes('youtube.com')) {
      const id = u.searchParams.get('v') ?? u.pathname.split('/').pop();
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (u.hostname.includes('vimeo.com')) return `https://player.vimeo.com/video/${u.pathname.split('/').filter(Boolean).pop()}`;
  } catch {
    return null;
  }
  return null;
}
