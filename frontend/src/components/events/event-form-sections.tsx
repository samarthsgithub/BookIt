'use client';

import { useFieldArray, useFormContext } from 'react-hook-form';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { ImageUpload } from '@/components/ui/image-upload';
import { Input, Select, Textarea } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import type { EventFormValues } from '@/lib/event-form';
import { titleCase } from '@/lib/utils';
import { EVENT_CATEGORIES, EVENT_MODES } from '@/lib/validation';

/** Small helper: error message for a (possibly nested) field path. */
function useFieldError() {
  const { formState } = useFormContext<EventFormValues>();
  return (path: string): string | undefined => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const value = path.split('.').reduce<any>((acc, key) => acc?.[key], formState.errors);
    return value?.message ?? value?.root?.message;
  };
}

export function BasicsSection() {
  const { register } = useFormContext<EventFormValues>();
  const err = useFieldError();
  return (
    <div className="space-y-4">
      <Field label="Event name" htmlFor="name" error={err('name')} required>
        <Input id="name" placeholder="e.g. TechFest 2027" aria-invalid={!!err('name')} {...register('name')} />
      </Field>
      <Field label="Category" htmlFor="category" error={err('category')} required>
        <Select id="category" {...register('category')}>
          {EVENT_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {titleCase(c)}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Description" htmlFor="description" error={err('description')} hint="Shown on your event page. You can expand it later in the page builder." required>
        <Textarea id="description" rows={6} aria-invalid={!!err('description')} {...register('description')} />
      </Field>
    </div>
  );
}

export function WhenWhereSection() {
  const { register, watch } = useFormContext<EventFormValues>();
  const err = useFieldError();
  const mode = watch('mode');
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Start date" htmlFor="startDate" error={err('startDate')} required>
          <Input id="startDate" type="date" {...register('startDate')} />
        </Field>
        <Field label="Start time" htmlFor="startTime" error={err('startTime')} required>
          <Input id="startTime" type="time" {...register('startTime')} />
        </Field>
        <Field label="End date" htmlFor="endDate" error={err('endDate')} required>
          <Input id="endDate" type="date" {...register('endDate')} />
        </Field>
        <Field label="End time" htmlFor="endTime" error={err('endTime')} required>
          <Input id="endTime" type="time" {...register('endTime')} />
        </Field>
      </div>
      <p className="text-xs text-slate-500">All times are in India Standard Time (IST).</p>
      <Field label="Event format" htmlFor="mode" required>
        <div className="grid grid-cols-3 gap-2" id="mode">
          {EVENT_MODES.map((m) => (
            <label
              key={m}
              className="flex cursor-pointer items-center justify-center rounded-lg border border-slate-300 px-3 py-2 text-sm has-[:checked]:border-brand-600 has-[:checked]:bg-brand-50 has-[:checked]:text-brand-700"
            >
              <input type="radio" value={m} className="sr-only" {...register('mode')} />
              {m === 'OFFLINE' ? 'In person' : titleCase(m)}
            </label>
          ))}
        </div>
      </Field>
      {mode !== 'ONLINE' && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Venue name" htmlFor="venueName" error={err('venueName')} required>
            <Input id="venueName" placeholder="e.g. Main Auditorium" {...register('venueName')} />
          </Field>
          <Field label="Venue address" htmlFor="venueAddress" error={err('venueAddress')}>
            <Input id="venueAddress" placeholder="Street, city" {...register('venueAddress')} />
          </Field>
        </div>
      )}
      {mode !== 'OFFLINE' && (
        <Field label="Meeting link" htmlFor="onlineUrl" error={err('onlineUrl')} hint="Shared only with registered attendees (in their confirmation email)." required>
          <Input id="onlineUrl" type="url" placeholder="https://meet.google.com/…" {...register('onlineUrl')} />
        </Field>
      )}
    </div>
  );
}

export function OrganizerSection() {
  const { register } = useFormContext<EventFormValues>();
  const err = useFieldError();
  return (
    <div className="space-y-4">
      <Field label="Organizer name" htmlFor="organizerName" error={err('organizerName')} required>
        <Input id="organizerName" {...register('organizerName')} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Contact email" htmlFor="contactEmail" error={err('contactEmail')} required>
          <Input id="contactEmail" type="email" {...register('contactEmail')} />
        </Field>
        <Field label="Contact phone" htmlFor="contactPhone" error={err('contactPhone')}>
          <Input id="contactPhone" type="tel" {...register('contactPhone')} />
        </Field>
      </div>
    </div>
  );
}

export function MediaSection() {
  const { register, watch, setValue } = useFormContext<EventFormValues>();
  const err = useFieldError();
  const gallery = watch('galleryUrls') ?? [];
  const set = (name: 'bannerUrl' | 'logoUrl') => (url: string | null) => setValue(name, url, { shouldDirty: true });
  return (
    <div className="space-y-5">
      <Field label="Event banner" hint="Wide image, ideally 1600×600.">
        <ImageUpload value={watch('bannerUrl')} onChange={set('bannerUrl')} label="Upload banner" />
      </Field>
      <Field label="Event logo">
        <ImageUpload value={watch('logoUrl')} onChange={set('logoUrl')} aspect="square" label="Upload logo" />
      </Field>
      <Field label="More event images" hint="Up to 12 images, shown in a gallery section.">
        <div className="flex flex-wrap gap-3">
          {gallery.map((url, i) => (
            <ImageUpload
              key={url}
              value={url}
              aspect="square"
              onChange={() => setValue('galleryUrls', gallery.filter((_, j) => j !== i), { shouldDirty: true })}
            />
          ))}
          {gallery.length < 12 && (
            <ImageUpload
              aspect="square"
              label="Add"
              onChange={(url) => url && setValue('galleryUrls', [...gallery, url], { shouldDirty: true })}
            />
          )}
        </div>
      </Field>
      <Field label="Promotional video link" htmlFor="promoVideoUrl" error={err('promoVideoUrl')} hint="YouTube or Vimeo link.">
        <Input id="promoVideoUrl" type="url" placeholder="https://youtube.com/watch?v=…" {...register('promoVideoUrl')} />
      </Field>
    </div>
  );
}

export function TicketsSection({ lockedCounts = {} }: { lockedCounts?: Record<string, number> }) {
  const { register, control, watch, setValue } = useFormContext<EventFormValues>();
  const err = useFieldError();
  const { fields, append, remove } = useFieldArray({ control, name: 'tickets' });
  // Can be undefined on the first render: the form only has values once eventToForm() has
  // been applied via form.reset() in an effect in the parent, one tick after mount.
  const tickets = watch('tickets') ?? [];
  const ticketTotal = tickets.reduce((sum, t) => sum + (Number(t.capacity) || 0), 0);

  return (
    <div className="space-y-5">
      <div>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-sm font-medium text-slate-700">Ticket categories</h3>
          <Button variant="secondary" size="sm" onClick={() => append({ name: '', description: '', capacity: 50, isActive: true })} disabled={fields.length >= 20}>
            <Plus className="h-4 w-4" /> Add category
          </Button>
        </div>
        <div className="space-y-3">
          {fields.map((field, index) => {
            const registered = field.id && tickets[index]?.id ? lockedCounts[tickets[index].id!] ?? 0 : 0;
            return (
              <div key={field.id} className="rounded-lg border border-slate-200 bg-slate-50/60 p-4">
                <div className="grid gap-3 sm:grid-cols-[1fr_140px_auto]">
                  <Field label="Name" htmlFor={`tickets.${index}.name`} error={err(`tickets.${index}.name`)} required>
                    <Input id={`tickets.${index}.name`} placeholder="e.g. Student Pass" {...register(`tickets.${index}.name`)} />
                  </Field>
                  <Field label="Seats" htmlFor={`tickets.${index}.capacity`} error={err(`tickets.${index}.capacity`)} required>
                    <Input id={`tickets.${index}.capacity`} type="number" min={Math.max(1, registered)} {...register(`tickets.${index}.capacity`)} />
                  </Field>
                  <div className="flex items-end">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => remove(index)}
                      disabled={fields.length === 1 || registered > 0}
                      title={registered > 0 ? 'Has registrations: turn it off instead' : 'Remove category'}
                      aria-label="Remove category"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <Input placeholder="Short description (optional)" className="sm:max-w-md" {...register(`tickets.${index}.description`)} />
                  <div className="flex items-center gap-4">
                    {registered > 0 && <span className="text-xs text-slate-500">{registered} registered</span>}
                    <Switch
                      checked={tickets[index]?.isActive ?? true}
                      onChange={(v) => setValue(`tickets.${index}.isActive`, v, { shouldDirty: true })}
                      label="On sale"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        {err('tickets') && <p className="mt-2 text-xs text-red-600">{err('tickets')}</p>}
      </div>

      <Field
        label="Maximum registrations for the whole event"
        htmlFor="maxCapacity"
        error={err('maxCapacity')}
        hint={`Ticket categories add up to ${ticketTotal} seats. Registration stops when either limit is reached.`}
        required
      >
        <Input id="maxCapacity" type="number" min={1} className="sm:max-w-[200px]" {...register('maxCapacity')} />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Registration opens" htmlFor="registrationOpensAt" error={err('registrationOpensAt')} required>
          <Input id="registrationOpensAt" type="datetime-local" {...register('registrationOpensAt')} />
        </Field>
        <Field label="Registration closes" htmlFor="registrationClosesAt" error={err('registrationClosesAt')} required>
          <Input id="registrationClosesAt" type="datetime-local" {...register('registrationClosesAt')} />
        </Field>
      </div>
    </div>
  );
}
