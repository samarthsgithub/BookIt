import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import QRCode from 'qrcode';
import { CalendarDays, CheckCircle2, Download, MapPin, Ticket } from 'lucide-react';
import { buttonClass } from '@/components/ui/button';
import { serverGet } from '@/lib/server-api';
import { formatEventWhen } from '@/lib/utils';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Registration confirmed', robots: { index: false } };

interface RegistrationResponse {
  registration: {
    code: string;
    attendeeName: string;
    attendeeEmail: string;
    ticketName: string;
    createdAt: string;
    confirmationUrl: string;
    event: {
      slug: string;
      name: string;
      startsAt: string;
      endsAt: string;
      mode: string;
      venueName: string | null;
      venueAddress: string | null;
      organizerName: string;
      bannerUrl: string | null;
      status: string;
    };
  };
}

export default async function ConfirmationPage({ params }: { params: Promise<{ slug: string; code: string }> }) {
  const { slug, code } = await params;
  const data = await serverGet<RegistrationResponse>(`/public/registrations/${encodeURIComponent(code)}`);
  if (!data || data.registration.event.slug !== slug) notFound();
  const r = data.registration;
  const qr = await QRCode.toDataURL(r.confirmationUrl, { margin: 1, width: 240 });

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-lg">
        <div className="mb-6 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
          <h1 className="mt-3 text-2xl font-bold">You&apos;re registered!</h1>
          <p className="mt-1 text-slate-500">
            A confirmation email has been sent to <strong className="text-slate-700">{r.attendeeEmail}</strong>.
          </p>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="bg-brand-600 px-6 py-5 text-white">
            <p className="text-xs font-semibold tracking-widest text-white/70 uppercase">Event ticket</p>
            <p className="mt-1 text-xl font-semibold">{r.event.name}</p>
          </div>
          <div className="grid gap-6 p-6 sm:grid-cols-[1fr_auto]">
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-slate-500">Attendee</dt>
                <dd className="font-medium">{r.attendeeName}</dd>
              </div>
              <div className="flex items-start gap-2">
                <Ticket className="mt-0.5 h-4 w-4 text-slate-400" />
                <dd>{r.ticketName}</dd>
              </div>
              <div className="flex items-start gap-2">
                <CalendarDays className="mt-0.5 h-4 w-4 text-slate-400" />
                <dd>{formatEventWhen(r.event.startsAt, r.event.endsAt)}</dd>
              </div>
              <div className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 text-slate-400" />
                <dd>{r.event.mode === 'ONLINE' ? 'Online. The link is in your email.' : [r.event.venueName, r.event.venueAddress].filter(Boolean).join(', ')}</dd>
              </div>
            </dl>
            <div className="text-center">
              <img src={qr} alt={`QR code for registration ${r.code}`} className="mx-auto h-36 w-36" />
              <p className="mt-1 font-mono text-sm font-semibold tracking-wider">{r.code}</p>
            </div>
          </div>
          <div className="border-t border-dashed border-slate-200 bg-slate-50 px-6 py-4 text-xs text-slate-500">
            Show this QR code or your registration ID at the entrance. Organized by {r.event.organizerName}.
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <a href={`/api/v1/public/registrations/${r.code}/ticket.pdf`} className={buttonClass('primary')}>
            <Download className="h-4 w-4" /> Download ticket (PDF)
          </a>
          <Link href={`/event/${slug}`} className={buttonClass('secondary')}>
            Back to event page
          </Link>
        </div>
      </div>
    </div>
  );
}
