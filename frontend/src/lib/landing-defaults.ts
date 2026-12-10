import type { SectionType } from './validation';

export const SECTION_LABELS: Record<SectionType, { title: string; description: string }> = {
  ABOUT: { title: 'About the event', description: 'Description with an optional image' },
  SCHEDULE: { title: 'Event schedule', description: 'Timeline of sessions' },
  SPEAKERS: { title: 'Speakers & guests', description: 'Photos, names and roles' },
  SPONSORS: { title: 'Sponsors', description: 'Logos with links' },
  VENUE: { title: 'Venue details', description: 'Address, map and directions' },
  FAQ: { title: 'FAQs', description: 'Questions and answers' },
  CONTACT: { title: 'Contact information', description: 'Email, phone and website' },
  GALLERY: { title: 'Gallery', description: 'A grid of event photos' },
  CUSTOM: { title: 'Custom section', description: 'Your own heading, text and image' },
};

export function defaultSectionContent(type: SectionType) {
  switch (type) {
    case 'ABOUT':
    case 'CUSTOM':
      return { body: '' };
    case 'SCHEDULE':
      return { items: [{ time: '10:00 AM', title: 'Opening session' }] };
    case 'SPEAKERS':
      return { people: [] };
    case 'SPONSORS':
      return { sponsors: [] };
    case 'VENUE':
      return {};
    case 'FAQ':
      return { items: [] };
    case 'CONTACT':
      return {};
    case 'GALLERY':
      return { images: [] };
  }
}

export const THEME_PRESETS = [
  { name: 'Indigo', primaryColor: '#4f46e5', accentColor: '#f59e0b', backgroundColor: '#ffffff', textColor: '#0f172a' },
  { name: 'Emerald', primaryColor: '#047857', accentColor: '#fbbf24', backgroundColor: '#f8fafc', textColor: '#0f172a' },
  { name: 'Sunset', primaryColor: '#e11d48', accentColor: '#fb923c', backgroundColor: '#fff7ed', textColor: '#1c1917' },
  { name: 'Ocean', primaryColor: '#0369a1', accentColor: '#22d3ee', backgroundColor: '#f0f9ff', textColor: '#0c4a6e' },
  { name: 'Midnight', primaryColor: '#7c3aed', accentColor: '#22d3ee', backgroundColor: '#0f172a', textColor: '#e2e8f0' },
] as const;
