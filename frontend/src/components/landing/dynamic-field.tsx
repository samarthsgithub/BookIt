'use client';

import { Controller, type Control, type FieldValues, type UseFormRegister } from 'react-hook-form';
import type { FormField } from '@/lib/types';
import { cn } from '@/lib/utils';

const inputClass =
  'w-full rounded-[min(var(--lp-radius,0.6rem),0.75rem)] border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[var(--lp-primary,#4f46e5)] focus:outline-none focus:ring-2 focus:ring-[var(--lp-primary,#4f46e5)]/20 aria-[invalid=true]:border-red-500';

/** Renders one organizer-defined field. The same component is used in the builder preview and the live page. */
export function DynamicField({
  field,
  name = field.key,
  register,
  control,
  error,
  disabled,
}: {
  field: FormField;
  /** Form path to register under (defaults to the field key). */
  name?: string;
  register: UseFormRegister<FieldValues>;
  control: Control<FieldValues>;
  error?: string;
  disabled?: boolean;
}) {
  const id = `field-${field.key}`;
  const describedBy = error ? `${id}-error` : field.helpText ? `${id}-help` : undefined;
  const common = { id, disabled, 'aria-invalid': !!error, 'aria-describedby': describedBy, placeholder: field.placeholder ?? undefined };
  const v = field.validation ?? {};

  let control_: React.ReactNode;
  switch (field.type) {
    case 'LONG_TEXT':
      control_ = <textarea rows={4} className={inputClass} {...common} {...register(name)} />;
      break;
    case 'DROPDOWN':
      control_ = (
        <select className={inputClass} defaultValue="" {...common} {...register(name)}>
          <option value="">Select an option</option>
          {field.options.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      );
      break;
    case 'RADIO':
      control_ = (
        <div role="radiogroup" aria-labelledby={`${id}-label`} className="flex flex-wrap gap-x-5 gap-y-2">
          {field.options.map((o) => (
            <label key={o} className="inline-flex items-center gap-2 text-sm">
              <input type="radio" value={o} disabled={disabled} className="h-4 w-4 accent-[var(--lp-primary,#4f46e5)]" {...register(name)} />
              {o}
            </label>
          ))}
        </div>
      );
      break;
    case 'CHECKBOX':
      control_ = (
        <Controller
          control={control}
          name={name}
          defaultValue={[]}
          render={({ field: f }) => {
            const values: string[] = Array.isArray(f.value) ? f.value : [];
            return (
              <div role="group" aria-labelledby={`${id}-label`} className="flex flex-wrap gap-x-5 gap-y-2">
                {field.options.map((o) => (
                  <label key={o} className="inline-flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      disabled={disabled}
                      checked={values.includes(o)}
                      onChange={(e) => f.onChange(e.target.checked ? [...values, o] : values.filter((x) => x !== o))}
                      onBlur={f.onBlur}
                      className="h-4 w-4 rounded accent-[var(--lp-primary,#4f46e5)]"
                    />
                    {o}
                  </label>
                ))}
              </div>
            );
          }}
        />
      );
      break;
    default: {
      const type = { EMAIL: 'email', PHONE: 'tel', NUMBER: 'number', DATE: 'date' }[field.type as string] ?? 'text';
      const autoComplete = { full_name: 'name', email: 'email', phone: 'tel' }[field.key];
      control_ = (
        <input
          type={type}
          className={inputClass}
          autoComplete={autoComplete}
          min={field.type === 'NUMBER' ? v.min ?? undefined : undefined}
          max={field.type === 'NUMBER' ? v.max ?? undefined : undefined}
          maxLength={v.maxLength ?? undefined}
          {...common}
          {...register(name)}
        />
      );
    }
  }

  return (
    <div className={cn('space-y-1.5', field.type === 'LONG_TEXT' && '@md:col-span-2')}>
      <label id={`${id}-label`} htmlFor={id} className="block text-sm font-medium">
        {field.label}
        {field.required && <span className="ml-0.5 text-red-600">*</span>}
      </label>
      {control_}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs text-red-600">
          {error}
        </p>
      ) : (
        field.helpText && (
          <p id={`${id}-help`} className="text-xs opacity-60">
            {field.helpText}
          </p>
        )
      )}
    </div>
  );
}
