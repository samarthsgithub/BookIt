/**
 * SHARED FILE: an identical copy lives in frontend/src/lib/validation/.
 * Source of truth: backend/src/validation/shared/.
 *
 * buildFormSchema() turns the organizer's form definition into a zod schema.
 * The browser uses it (react-hook-form + zodResolver) for instant feedback and the
 * API runs the exact same schema again, so the client can never skip validation.
 */
import { z } from 'zod';
import { FieldType, OPTION_FIELD_TYPES } from './enums';
import { PHONE_REGEX, normalizePhone } from './patterns';

export interface FieldValidationRules {
  minLength?: number | null;
  maxLength?: number | null;
  min?: number | null;
  max?: number | null;
}

/** The parts of a form field the validator needs. */
export interface FormFieldDefinition {
  key: string;
  label: string;
  type: FieldType;
  required: boolean;
  options: string[];
  validation?: FieldValidationRules | null;
}

export type FormAnswerValue = string | number | string[] | undefined;
export type FormAnswers = Record<string, FormAnswerValue>;

const DEFAULT_MAX = { SHORT_TEXT: 200, LONG_TEXT: 5000 } as const;

/** Treat "", null and whitespace-only strings as "no answer". */
const emptyToUndefined = (value: unknown) => {
  if (value === null || value === undefined) return undefined;
  if (typeof value === 'string' && value.trim() === '') return undefined;
  if (Array.isArray(value) && value.length === 0) return undefined;
  return value;
};

function textSchema(field: FormFieldDefinition, defaultMax: number) {
  const rules = field.validation ?? {};
  let schema = z.string({ invalid_type_error: `${field.label} must be text` }).trim();
  if (rules.minLength) {
    schema = schema.min(rules.minLength, `${field.label} must be at least ${rules.minLength} characters`);
  }
  const max = rules.maxLength ?? defaultMax;
  return schema.max(max, `${field.label} must be at most ${max} characters`);
}

/** Builds the schema for a single field's value (before the required/optional wrapper). */
export function fieldValueSchema(field: FormFieldDefinition): z.ZodTypeAny {
  const rules = field.validation ?? {};
  switch (field.type) {
    case 'SHORT_TEXT':
      return textSchema(field, DEFAULT_MAX.SHORT_TEXT);
    case 'LONG_TEXT':
      return textSchema(field, DEFAULT_MAX.LONG_TEXT);
    case 'EMAIL':
      return z.string().trim().toLowerCase().email(`Enter a valid email for ${field.label}`).max(254);
    case 'PHONE':
      return z
        .string()
        .trim()
        .transform(normalizePhone)
        .refine((v) => PHONE_REGEX.test(v), `Enter a valid phone number for ${field.label} (10–15 digits)`);
    case 'NUMBER': {
      let schema = z.coerce.number({ invalid_type_error: `${field.label} must be a number` }).finite();
      if (rules.min !== undefined && rules.min !== null) {
        schema = schema.min(rules.min, `${field.label} must be at least ${rules.min}`);
      }
      if (rules.max !== undefined && rules.max !== null) {
        schema = schema.max(rules.max, `${field.label} must be at most ${rules.max}`);
      }
      return schema;
    }
    case 'DATE':
      return z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, `${field.label} must be a valid date`)
        .refine((v) => !Number.isNaN(Date.parse(v)), `${field.label} must be a valid date`);
    case 'DROPDOWN':
    case 'RADIO':
      return z
        .string()
        .refine((v) => field.options.includes(v), `Choose a valid option for ${field.label}`);
    case 'CHECKBOX':
      return z
        .array(z.string())
        .refine((values) => values.every((v) => field.options.includes(v)), `Choose valid options for ${field.label}`);
    default:
      return z.never();
  }
}

export function fieldSchema(field: FormFieldDefinition): z.ZodTypeAny {
  const value = fieldValueSchema(field);
  if (field.required) {
    return z.preprocess(
      emptyToUndefined,
      z.any().refine((v) => v !== undefined, `${field.label} is required`).pipe(value),
    );
  }
  return z.preprocess(emptyToUndefined, value.optional());
}

/** zod object schema keyed by each field's `key`. Unknown keys are stripped. */
export function buildFormSchema(fields: FormFieldDefinition[]) {
  const shape: Record<string, z.ZodTypeAny> = {};
  for (const field of fields) shape[field.key] = fieldSchema(field);
  return z.object(shape);
}

export const isOptionField = (type: FieldType) => OPTION_FIELD_TYPES.includes(type);
