import { Fraunces, Inter, Lora, Montserrat, Playfair_Display, Poppins, Space_Grotesk } from 'next/font/google';
import type { FontChoice } from './validation';

// Every font an organizer can pick for their event page. Loaded once, exposed as CSS variables.
const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
const poppins = Poppins({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-poppins', display: 'swap', preload: false });
const montserrat = Montserrat({ subsets: ['latin'], variable: '--font-montserrat', display: 'swap', preload: false });
const spaceGrotesk = Space_Grotesk({ subsets: ['latin'], variable: '--font-space-grotesk', display: 'swap', preload: false });
const playfair = Playfair_Display({ subsets: ['latin'], variable: '--font-playfair', display: 'swap', preload: false });
const lora = Lora({ subsets: ['latin'], variable: '--font-lora', display: 'swap', preload: false });
// The app's own chrome (marketing site, dashboard headings) uses this serif for display type,
// independent of the fonts an organizer can pick for their event page above.
const fraunces = Fraunces({ subsets: ['latin'], weight: ['400', '500', '600'], style: ['normal', 'italic'], variable: '--font-fraunces', display: 'swap' });

export const fontVariables = [inter, poppins, montserrat, spaceGrotesk, playfair, lora, fraunces].map((f) => f.variable).join(' ');

export const FONT_CSS_VAR: Record<FontChoice, string> = {
  Inter: 'var(--font-inter)',
  Poppins: 'var(--font-poppins)',
  Montserrat: 'var(--font-montserrat)',
  'Space Grotesk': 'var(--font-space-grotesk)',
  'Playfair Display': 'var(--font-playfair)',
  Lora: 'var(--font-lora)',
};
