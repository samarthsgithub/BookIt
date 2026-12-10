'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import { useEffect } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { TicketsSection } from '@/components/events/event-form-sections';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { Spinner } from '@/components/ui/states';
import { eventKey, useEvent } from '@/hooks/use-event';
import { api } from '@/lib/api';
import { eventFormSchema, eventToForm, type EventFormOutput, type EventFormValues } from '@/lib/event-form';
import { handleFormError } from '@/lib/form-errors';
import { fromLocalInput } from '@/lib/utils';

export default function TicketsPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const { data: event } = useEvent(id);
  const form = useForm<EventFormValues, unknown, EventFormOutput>({ resolver: zodResolver(eventFormSchema) });

  useEffect(() => {
    if (event) form.reset(eventToForm(event));
  }, [event, form]);

  if (!event) return <Spinner />;

  const lockedCounts = Object.fromEntries(event.ticketCategories.map((t) => [t.id, t.registeredCount]));

  async function onSubmit(values: EventFormOutput) {
    try {
      await api.patch(`/events/${id}`, {
        registrationOpensAt: fromLocalInput(values.registrationOpensAt),
        registrationClosesAt: fromLocalInput(values.registrationClosesAt),
      });
      await api.put(`/events/${id}/tickets`, {
        maxCapacity: values.maxCapacity,
        tickets: values.tickets.map(({ id: ticketId, name, description, capacity, isActive }) => ({
          ...(ticketId ? { id: ticketId } : {}),
          name,
          description,
          capacity,
          isActive,
        })),
      });
      await queryClient.invalidateQueries({ queryKey: eventKey(id) });
      toast.success('Tickets & capacity saved');
    } catch (err) {
      handleFormError(err, form.setError);
    }
  }

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSubmit, () => toast.error('Please fix the highlighted fields'))} className="mx-auto max-w-3xl" noValidate>
        <Card>
          <CardHeader
            title="Tickets & capacity"
            description="All tickets are free. Categories control who registers and how many seats each group gets."
          />
          <div className="p-5">
            <TicketsSection lockedCounts={lockedCounts} />
          </div>
        </Card>
        <div className="mt-5 flex justify-end">
          <Button type="submit" loading={form.formState.isSubmitting}>
            Save tickets
          </Button>
        </div>
      </form>
    </FormProvider>
  );
}
