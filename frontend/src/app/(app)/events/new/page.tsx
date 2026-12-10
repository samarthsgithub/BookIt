'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { toast } from 'sonner';
import {
  BasicsSection,
  MediaSection,
  OrganizerSection,
  TicketsSection,
  WhenWhereSection,
} from '@/components/events/event-form-sections';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page-header';
import { useCurrentOrg } from '@/hooks/use-auth';
import { api } from '@/lib/api';
import {
  WIZARD_STEPS,
  emptyEventForm,
  eventFormSchema,
  formToPayload,
  type EventFormOutput,
  type EventFormValues,
} from '@/lib/event-form';
import { handleFormError } from '@/lib/form-errors';
import { cn, formatEventWhen, fromLocalInput, titleCase } from '@/lib/utils';

export default function NewEventPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: org } = useCurrentOrg();
  const [step, setStep] = useState(0);
  const form = useForm<EventFormValues, unknown, EventFormOutput>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: emptyEventForm(),
    mode: 'onTouched',
  });

  // Prefill organizer details from the organization profile once it's loaded.
  useEffect(() => {
    if (org && !form.getValues('organizerName')) {
      form.setValue('organizerName', org.name);
      form.setValue('contactEmail', org.email);
      form.setValue('contactPhone', org.phone);
    }
  }, [org, form]);

  const current = WIZARD_STEPS[step];
  const isLast = step === WIZARD_STEPS.length - 1;

  async function next() {
    const valid = await form.trigger(current.fields as unknown as (keyof EventFormValues)[]);
    if (valid) {
      setStep((s) => s + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  async function onSubmit(values: EventFormOutput) {
    try {
      const { event } = await api.post<{ event: { id: string } }>('/events', {
        ...formToPayload(values),
        tickets: values.tickets.map(({ name, description, capacity, isActive }) => ({ name, description, capacity, isActive })),
      });
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Event created! Now design its landing page.');
      router.push(`/events/${event.id}/page-builder`);
    } catch (err) {
      handleFormError(err, form.setError);
    }
  }

  // If server/client validation fails on submit, jump to the first step that has an error.
  function onInvalid(errors: Record<string, unknown>) {
    const index = WIZARD_STEPS.findIndex((s) => (s.fields as readonly string[]).some((f) => f in errors));
    if (index >= 0) setStep(index);
    toast.error('Please fix the highlighted fields');
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Create a new event" description="A few quick steps. You can change everything later." />

      <ol className="mb-6 flex items-center gap-1 overflow-x-auto pb-1 sm:gap-2" aria-label="Progress">
        {WIZARD_STEPS.map((s, i) => (
          <li key={s.id} className="flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={() => i < step && setStep(i)}
              disabled={i > step}
              aria-current={i === step ? 'step' : undefined}
              className={cn(
                'flex items-center gap-2 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap sm:text-sm',
                i === step && 'bg-brand-600 text-white',
                i < step && 'bg-brand-50 text-brand-700 hover:bg-brand-100',
                i > step && 'bg-slate-100 text-slate-400',
              )}
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20 text-[11px]">
                {i < step ? <Check className="h-3 w-3" /> : i + 1}
              </span>
              {s.title}
            </button>
            {i < WIZARD_STEPS.length - 1 && <span className="h-px w-3 bg-slate-300 sm:w-6" />}
          </li>
        ))}
      </ol>

      <FormProvider {...form}>
        <form onSubmit={form.handleSubmit(onSubmit, onInvalid)} noValidate>
          <Card className="p-5 sm:p-6">
            <h2 className="mb-5 text-lg font-semibold">{current.title}</h2>
            {current.id === 'basics' && <BasicsSection />}
            {current.id === 'when' && <WhenWhereSection />}
            {current.id === 'organizer' && <OrganizerSection />}
            {current.id === 'media' && <MediaSection />}
            {current.id === 'tickets' && <TicketsSection />}
            {current.id === 'review' && <Review values={form.getValues()} />}
          </Card>

          <div className="mt-5 flex justify-between">
            <Button variant="secondary" onClick={() => setStep((s) => s - 1)} disabled={step === 0}>
              <ChevronLeft className="h-4 w-4" /> Back
            </Button>
            {isLast ? (
              <Button type="submit" loading={form.formState.isSubmitting}>
                Create event
              </Button>
            ) : (
              <Button onClick={next}>
                Continue <ChevronRight className="h-4 w-4" />
              </Button>
            )}
          </div>
        </form>
      </FormProvider>
    </div>
  );
}

function Review({ values: v }: { values: EventFormValues }) {
  const rows: [string, string][] = [
    ['Name', v.name],
    ['Category', titleCase(v.category)],
    ['When', formatEventWhen(fromLocalInput(`${v.startDate}T${v.startTime}`), fromLocalInput(`${v.endDate}T${v.endTime}`))],
    ['Format', v.mode === 'OFFLINE' ? 'In person' : titleCase(v.mode)],
    ['Venue', v.mode === 'ONLINE' ? '-' : [v.venueName, v.venueAddress].filter(Boolean).join(', ')],
    ['Organizer', `${v.organizerName} · ${v.contactEmail}`],
    ['Tickets', v.tickets.map((t) => `${t.name} (${t.capacity})`).join(', ')],
    ['Event capacity', String(v.maxCapacity)],
  ];
  return (
    <div>
      {v.bannerUrl && <img src={v.bannerUrl} alt="" className="mb-4 aspect-[3/1] w-full rounded-lg object-cover" />}
      <dl className="divide-y divide-slate-100 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="grid grid-cols-3 gap-4 py-2.5">
            <dt className="text-slate-500">{label}</dt>
            <dd className="col-span-2 text-slate-900">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 rounded-lg bg-brand-50 p-3 text-sm text-brand-800">
        Your event will be saved as a <strong>draft</strong> with a ready-made landing page and registration form.
        Nothing is public until you publish it.
      </p>
    </div>
  );
}
