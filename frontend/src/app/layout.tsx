import type { Metadata } from 'next';
import { Providers } from '@/components/providers';
import { fontVariables } from '@/lib/fonts';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'EventHub: create events and collect registrations', template: '%s · EventHub' },
  description: 'Create events, build beautiful landing pages, and collect registrations without writing code.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fontVariables}>
      <body className="min-h-screen font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
