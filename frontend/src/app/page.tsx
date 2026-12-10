import Link from 'next/link';
import { ArrowUpRight, LayoutTemplate, ListChecks, Ticket } from 'lucide-react';
import { Logo } from '@/components/logo';
import { buttonClass } from '@/components/ui/button';

const features = [
  { icon: LayoutTemplate, title: 'No-code landing pages', text: 'Pick a template, set your colors and type, add sections, preview before you publish.' },
  { icon: ListChecks, title: 'Custom registration forms', text: 'Collect exactly what you need — text, dropdowns, checkboxes, dates — validated on both ends.' },
  { icon: Ticket, title: 'Tickets & capacity', text: 'Free ticket categories with seat limits. Registration closes itself the moment seats run out.' },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-canvas">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-6 sm:px-8">
        <Logo />
        <nav className="flex items-center gap-2">
          <Link href="/discover" className={buttonClass('ghost')}>Discover events</Link>
          <Link href="/login" className={buttonClass('ghost')}>Log in</Link>
          <Link href="/signup" className={buttonClass('primary')}>Get started</Link>
        </nav>
      </header>

      <section className="mx-auto grid max-w-6xl gap-12 px-5 pt-10 pb-20 sm:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:pt-16">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-3 py-1 text-xs font-medium tracking-wide text-ink/70 uppercase">
            Free registrations · No code needed
          </p>
          <h1 className="font-display mt-6 text-4xl leading-[1.08] text-ink sm:text-6xl">
            Build an event page people actually want to <em className="text-brand-600 not-italic">register for</em>.
          </h1>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-ink/65">
            EventHub is where a small team designs the landing page, builds the signup form and watches
            registrations come in — without waiting on a developer.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link href="/signup" className={buttonClass('primary', 'lg')}>Create your organization</Link>
            <Link href="/discover" className="group inline-flex items-center gap-1.5 text-sm font-medium text-ink/70 hover:text-ink">
              Browse live events
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </div>
        </div>

        {/* A small mock of the product, not another icon grid */}
        <div className="relative">
          <div className="absolute -right-4 -top-4 hidden h-full w-full rounded-3xl bg-brand-100 sm:block" aria-hidden />
          <div className="relative overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-[0_24px_60px_-24px_rgba(33,28,24,0.25)]">
            <div className="flex items-center gap-1.5 border-b border-stone-100 px-4 py-3">
              <span className="h-2.5 w-2.5 rounded-full bg-stone-300" />
              <span className="h-2.5 w-2.5 rounded-full bg-stone-300" />
              <span className="h-2.5 w-2.5 rounded-full bg-stone-300" />
              <span className="ml-3 truncate rounded-md bg-stone-50 px-2.5 py-1 text-xs text-ink/50">eventhub.app/event/techfest-2027</span>
            </div>
            <div className="bg-[#2B3A32] px-6 py-8 text-white">
              <p className="text-xs tracking-wide text-white/60 uppercase">Jan 9–10 · IIT Delhi</p>
              <p className="font-display mt-2 text-2xl">TechFest 2027</p>
              <p className="mt-1 text-sm text-white/70">24-hour hackathon · ₹5 lakh in prizes</p>
            </div>
            <div className="space-y-3 p-5">
              <div className="flex items-center justify-between rounded-xl border border-stone-200 p-3">
                <span className="text-sm font-medium text-ink">Student Pass</span>
                <span className="text-xs font-medium text-emerald-700">102 seats left</span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-brand-500 bg-brand-50 p-3">
                <span className="text-sm font-medium text-ink">General</span>
                <span className="text-xs font-medium text-emerald-700">132 seats left</span>
              </div>
              <div className="h-10 w-full rounded-xl bg-brand-600" />
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-stone-200 bg-white">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
          <p className="font-display text-2xl text-ink">Everything to go from idea to full house.</p>
          <div className="mt-8 grid gap-px overflow-hidden rounded-2xl border border-stone-200 bg-stone-200 sm:grid-cols-3">
            {features.map(({ icon: Icon, title, text }) => (
              <div key={title} className="bg-white p-6">
                <Icon className="h-5 w-5 text-brand-600" />
                <h3 className="mt-4 font-semibold text-ink">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink/60">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="px-5 py-8 text-center text-sm text-ink/50 sm:px-8">
        © {new Date().getFullYear()} EventHub ·{' '}
        <Link href="/admin/login" className="hover:text-ink/80">Platform admin</Link>
      </footer>
    </div>
  );
}
