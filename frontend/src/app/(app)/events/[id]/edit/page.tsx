'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import { useEffect } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { BasicsSection, MediaSection, OrganizerSection, WhenWhereSection } from '@/components/events/event-form-sections';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/states';
import { eventKey, useEvent } from '@/hooks/use-event';
import { api } from '@/lib/api';
import { eventFormSchema, eventToForm, formToPayload, type EventFormOutput, type EventFormValues } from '@/lib/event-form';
import { handleFormError } from '@/lib/form-errors';
import { SLUG_REGEX } from '@/lib/validation';
import { useState } from 'react';

export default function EditEventPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const { data: event } = useEvent(id);
  const form = useForm<EventFormValues, unknown, EventFormOutput>({ resolver: zodResolver(eventFormSchema) });
  const [slug, setSlug] = useState('');
  const [slugError, setSlugError] = useState<string>();

  useEffect(() => {
    if (event) {
      form.reset(eventToForm(event));
      setSlug(event.slug);
    }
  }, [event, form]);

  if (!event) return <Spinner />;

  async function onSubmit(values: EventFormOutput) {
    if (!SLUG_REGEX.test(slug) || slug.length < 3) {
      setSlugError('Use at least 3 lowercase letters, numbers and dashes');
      return;
    }
    setSlugError(undefined);
    try {
      await api.patch(`/events/${id}`, { ...formToPayload(values), slug });
      await queryClient.invalidateQueries({ queryKey: eventKey(id) });
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      toast.success('Event details saved');
    } catch (err) {
      handleFormError(err, form.setError);
    }
  }

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSubmit, () => toast.error('Please fix the highlighted fields'))} className="mx-auto max-w-3xl space-y-6" noValidate>
        <Card>
          <CardHeader title="Basic details" />
          <div className="p-5">
            <BasicsSection />
            <Field label="Public URL" htmlFor="slug" error={slugError} hint="Changing this breaks links you have already shared." className="mt-4">
              <div className="flex items-center rounded-lg border border-slate-300 bg-slate-50 pl-3 text-sm text-slate-500 focus-within:ring-2 focus-within:ring-brand-500/20">
                <span className="whitespace-nowrap">/event/</span>
                <Input id="slug" value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase())} className="border-0 shadow-none focus:ring-0" />
              </div>
            </Field>
          </div>
        </Card>
        <Card>
          <CardHeader title="Date & venue" />
          <div className="p-5">
            <WhenWhereSection />
          </div>
        </Card>
        <Card>
          <CardHeader title="Organizer & contact" />
          <div className="p-5">
            <OrganizerSection />
          </div>
        </Card>
        <Card>
          <CardHeader title="Media" />
          <div className="p-5">
            <MediaSection />
          </div>
        </Card>
        <div className="sticky bottom-4 flex justify-end">
          <Button type="submit" loading={form.formState.isSubmitting} className="shadow-lg">
            Save changes
          </Button>
        </div>
      </form>
    </FormProvider>
  );
}
