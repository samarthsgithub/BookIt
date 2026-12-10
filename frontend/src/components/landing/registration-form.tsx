'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { useForm, type FieldValues, type Resolver } from 'react-hook-form';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { z } from 'zod';
import { ApiError, api, errorMessage } from '@/lib/api';
import type { FormField, PublicTicket } from '@/lib/types';
import { cn } from '@/lib/utils';
import { REGISTRATION_CLOSED_MESSAGES, buildFormSchema, type FormFieldDefinition, type RegistrationState } from '@/lib/validation';
import { DynamicField } from './dynamic-field';

/**
 * The public registration form. Its validation schema is generated from the organizer's
 * field definitions by the same buildFormSchema() the API uses, so rules always match.
 */
export function RegistrationForm({
  slug,
  fields,
  tickets,
  state,
  preview = false,
}: {
  slug: string;
  fields: FormField[];
  tickets: PublicTicket[];
  state: RegistrationState;
  preview?: boolean;
}) {
  const router = useRouter();
  const [formError, setFormError] = useState<string>();
  const available = tickets.filter((t) => t.seatsRemaining > 0);

  const schema = useMemo(
    () =>
      z.object({
        ticketCategoryId: z.string({ required_error: 'Choose a ticket' }).min(1, 'Choose a ticket'),
        answers: buildFormSchema(fields as FormFieldDefinition[]),
      }),
    [fields],
  );

  // The schema is built at runtime, so the form is typed loosely as FieldValues.
  const { register, control, handleSubmit, setError, watch, formState } = useForm<FieldValues>({
    resolver: zodResolver(schema) as unknown as Resolver<FieldValues>,
    defaultValues: { ticketCategoryId: available.length === 1 ? available[0].id : '', answers: {} },
  });
  const { errors, isSubmitting } = formState;
  const selectedTicket = watch('ticketCategoryId');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const answerErrors = (errors.answers ?? {}) as Record<string, any>;

  async function onSubmit(values: FieldValues) {
    if (preview) return;
    setFormError(undefined);
    try {
      const { code } = await api.post<{ code: string }>(`/public/events/${slug}/register`, values);
      router.push(`/event/${slug}/registered/${code}`);
    } catch (err) {
      if (err instanceof ApiError && err.fields) {
        for (const [key, message] of Object.entries(err.fields)) {
          setError(key === 'ticketCategoryId' ? key : `answers.${key}`, { message });
        }
      }
      setFormError(errorMessage(err));
      // Seat counts may have changed: refresh server-rendered data.
      if (err instanceof ApiError && err.status === 409) router.refresh();
    }
  }

  if (!state.open) {
    return (
      <div className="rounded-2xl border border-current/10 bg-white/60 p-6 text-center">
        <p className="font-semibold">{REGISTRATION_CLOSED_MESSAGES[state.reason]}</p>
        {state.reason === 'NOT_STARTED' && <p className="mt-1 text-sm opacity-70">Check back soon.</p>}
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6 rounded-2xl border border-black/5 bg-white p-5 text-slate-900 shadow-sm @md:p-7">
      <fieldset>
        <legend className="mb-3 text-sm font-semibold">Choose your ticket</legend>
        <div className="grid gap-3 @md:grid-cols-2">
          {tickets.map((t) => {
            const soldOut = t.seatsRemaining <= 0;
            return (
              <label
                key={t.id}
                className={cn(
                  'relative flex cursor-pointer flex-col rounded-xl border p-4 transition-colors',
                  selectedTicket === t.id ? 'border-[var(--lp-primary)] bg-[var(--lp-primary)]/5 ring-1 ring-[var(--lp-primary)]' : 'border-slate-200 hover:border-slate-300',
                  soldOut && 'cursor-not-allowed opacity-50',
                )}
              >
                <input type="radio" value={t.id} disabled={soldOut} className="sr-only" {...register('ticketCategoryId')} />
                <span className="flex items-center justify-between gap-2">
                  <span className="font-semibold">{t.name}</span>
                  {selectedTicket === t.id && <CheckCircle2 className="h-5 w-5 text-[var(--lp-primary)]" />}
                </span>
                {t.description && <span className="mt-0.5 text-sm text-slate-500">{t.description}</span>}
                <span className={cn('mt-2 text-xs font-medium', soldOut ? 'text-red-600' : t.seatsRemaining <= 10 ? 'text-amber-700' : 'text-emerald-700')}>
                  {soldOut ? 'Sold out' : `Free · ${t.seatsRemaining} seat${t.seatsRemaining === 1 ? '' : 's'} left`}
                </span>
              </label>
            );
          })}
        </div>
        {errors.ticketCategoryId && (
          <p role="alert" className="mt-2 text-xs text-red-600">
            {String(errors.ticketCategoryId.message)}
          </p>
        )}
      </fieldset>

      <div className="grid gap-4 @md:grid-cols-2">
        {fields.map((field) => (
          <DynamicField
            key={field.key}
            field={field}
            name={`answers.${field.key}`}
            register={register}
            control={control}
            error={answerErrors[field.key]?.message}
          />
        ))}
      </div>

      {formError && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {formError}
        </p>
      )}

      <button
        type="submit"
        disabled={isSubmitting || preview}
        className="inline-flex w-full items-center justify-center gap-2 rounded-[var(--lp-radius)] bg-[var(--lp-primary)] px-6 py-3 font-semibold text-white shadow-sm transition-opacity hover:opacity-90 disabled:opacity-60"
      >
        {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
        {preview ? 'Register (disabled in preview)' : 'Complete registration'}
      </button>
      <p className="text-center text-xs text-slate-500">
        {state.seatsRemaining} seat{state.seatsRemaining === 1 ? '' : 's'} remaining · Registration is free
      </p>
    </form>
  );
}
