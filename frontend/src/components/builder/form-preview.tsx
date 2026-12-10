'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo } from 'react';
import { useForm, type FieldValues, type Resolver } from 'react-hook-form';
import { toast } from 'sonner';
import { DynamicField } from '@/components/landing/dynamic-field';
import { Button } from '@/components/ui/button';
import type { FormField } from '@/lib/types';
import { buildFormSchema, type FormFieldDefinition } from '@/lib/validation';

/** Interactive preview: organizers can fill it in to test their validation rules. */
export function FormPreview({ fields }: { fields: FormField[] }) {
  const schema = useMemo(() => buildFormSchema(fields as FormFieldDefinition[]), [fields]);
  const { register, control, handleSubmit, formState, reset } = useForm<FieldValues>({
    resolver: zodResolver(schema) as unknown as Resolver<FieldValues>,
  });

  return (
    <form
      noValidate
      onSubmit={handleSubmit(() => toast.success('All answers are valid. This is how attendees will see it.'))}
      className="@container space-y-4"
    >
      <div className="grid gap-4 @md:grid-cols-2">
        {fields.map((field) => (
          <DynamicField key={field.key} field={field} register={register} control={control} error={formState.errors[field.key]?.message as string | undefined} />
        ))}
      </div>
      <div className="flex gap-2">
        <Button type="submit" size="sm">Test validation</Button>
        <Button variant="ghost" size="sm" onClick={() => reset()}>Clear</Button>
      </div>
    </form>
  );
}
