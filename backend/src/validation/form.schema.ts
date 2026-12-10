import { z } from 'zod';
import { FIELD_TYPES, isOptionField } from './shared';

const fieldInputSchema = z
  .object({
    id: z.string().uuid().optional(),
    key: z
      .string()
      .trim()
      .regex(/^[a-z][a-z0-9_]{0,49}$/, 'Field key must be lowercase letters, numbers and underscores')
      .optional(),
    label: z.string().trim().min(1, 'Field label is required').max(120),
    type: z.enum(FIELD_TYPES),
    required: z.boolean().default(false),
    placeholder: z.string().trim().max(160).nullish().transform((v) => v || undefined),
    helpText: z.string().trim().max(300).nullish().transform((v) => v || undefined),
    options: z.array(z.string().trim().min(1, 'Option cannot be empty').max(120)).max(50).default([]),
    validation: z
      .object({
        minLength: z.number().int().min(0).max(10000).nullish(),
        maxLength: z.number().int().min(1).max(10000).nullish(),
        min: z.number().finite().nullish(),
        max: z.number().finite().nullish(),
      })
      .nullish(),
  })
  .superRefine((field, ctx) => {
    if (isOptionField(field.type)) {
      if (field.options.length < 1) {
        ctx.addIssue({ code: 'custom', path: ['options'], message: `"${field.label}" needs at least one option` });
      }
      if (new Set(field.options).size !== field.options.length) {
        ctx.addIssue({ code: 'custom', path: ['options'], message: `"${field.label}" has duplicate options` });
      }
    }
    const v = field.validation;
    if (v?.minLength != null && v?.maxLength != null && v.minLength > v.maxLength) {
      ctx.addIssue({ code: 'custom', path: ['validation'], message: 'Min length cannot exceed max length' });
    }
    if (v?.min != null && v?.max != null && v.min > v.max) {
      ctx.addIssue({ code: 'custom', path: ['validation'], message: 'Min value cannot exceed max value' });
    }
  });
export type FieldInput = z.infer<typeof fieldInputSchema>;

/** Body of PUT /events/:id/form: the full ordered list of fields. */
export const formFieldsSchema = z.object({
  fields: z.array(fieldInputSchema).max(40),
});
