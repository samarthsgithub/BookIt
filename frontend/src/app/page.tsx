import Link from 'next/link';
import { BarChart3, LayoutTemplate, ListChecks, Ticket } from 'lucide-react';
import { Logo } from '@/components/logo';
import { buttonClass } from '@/components/ui/button';

const features = [
  { icon: LayoutTemplate, title: 'No-code landing pages', text: 'Pick a template, add sections, set your colors and fonts, and preview before you publish.' },
  { icon: ListChecks, title: 'Custom registration forms', text: 'Collect exactly what you need: text, dropdowns, checkboxes, dates and more, with validation built in.' },
  { icon: Ticket, title: 'Tickets & capacity', text: 'Free ticket categories with seat limits. Registrations close automatically when seats run out.' },
  { icon: BarChart3, title: 'Participant dashboard', text: 'Search, filter and export attendees to CSV, and watch registrations come in.' },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <Logo />
        <nav className="flex items-center gap-2">
          <Link href="/login" className={buttonClass('ghost')}>Log in</Link>
          <Link href="/signup" className={buttonClass('primary')}>Get started</Link>
        </nav>
      </header>

      <section className="mx-auto max-w-6xl px-4 pt-12 pb-20 text-center sm:px-6 sm:pt-20">
        <p className="mx-auto mb-4 inline-block rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700">
          Free registrations · No code needed
        </p>
        <h1 className="mx-auto max-w-3xl text-4xl font-bold tracking-tight text-slate-900 sm:text-6xl">
          Launch your event page and start taking registrations today
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-slate-600">
          EventHub helps organizations create events, design landing pages, build registration forms and manage
          every participant from one dashboard.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/signup" className={buttonClass('primary', 'lg')}>Create your organization</Link>
          <Link href="/login" className={buttonClass('secondary', 'lg')}>I already have an account</Link>
        </div>
      </section>

      <section className="border-t border-slate-100 bg-slate-50">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-16 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          {features.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-xl border border-slate-200 bg-white p-5">
              <Icon className="h-6 w-6 text-brand-600" />
              <h3 className="mt-3 font-semibold text-slate-900">{title}</h3>
              <p className="mt-1 text-sm text-slate-600">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="py-8 text-center text-sm text-slate-500">
        © {new Date().getFullYear()} EventHub ·{' '}
        <Link href="/admin/login" className="hover:text-slate-700">Platform admin</Link>
      </footer>
    </div>
  );
}
