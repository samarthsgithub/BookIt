import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { EventLandingPage } from '@/components/landing/event-landing-page';
import { serverGet } from '@/lib/server-api';
import type { PublicEventResponse } from '@/lib/types';

// Always render fresh: seat counts and registration status change constantly.
export const dynamic = 'force-dynamic';

const getEvent = cache((slug: string) => serverGet<PublicEventResponse>(`/public/events/${encodeURIComponent(slug)}`));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const data = await getEvent((await params).slug);
  if (!data) return { title: 'Event not found' };
  const description = data.landingPage.heroSubheading || data.event.description.slice(0, 160);
  return {
    title: data.event.name,
    description,
    openGraph: { title: data.event.name, description, images: data.event.bannerUrl ? [data.event.bannerUrl] : [] },
  };
}

export default async function PublicEventPage({ params }: { params: Promise<{ slug: string }> }) {
  const data = await getEvent((await params).slug);
  if (!data) notFound();

  return (
    <EventLandingPage
      event={data.event}
      page={data.landingPage}
      fields={data.formFields}
      tickets={data.tickets}
      registrationState={data.registrationState}
    />
  );
}
