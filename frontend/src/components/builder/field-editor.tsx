'use client';

import { Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input, Select } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { FIELD_TYPE_LABELS } from '@/lib/form-builder';
import type { FormField } from '@/lib/types';
import { FIELD_TYPES, isOptionField } from '@/lib/validation';

const toNumber = (v: string) => (v === '' ? null : Number(v));
const hasDuplicateOptions = (options: string[]) => {
  const normalized = options.map((o) => o.trim().toLowerCase()).filter(Boolean);
  return new Set(normalized).size !== normalized.length;
};

/** Edits one form field's settings: label, type, required, options and validation rules. */
export function FieldEditor({ field, onChange }: { field: FormField; onChange: (patch: Partial<FormField>) => void }) {
  const rules = field.validation ?? {};
  const setRule = (patch: Partial<NonNullable<FormField['validation']>>) => onChange({ validation: { ...rules, ...patch } });
  const isText = field.type === 'SHORT_TEXT' || field.type === 'LONG_TEXT';

  return (
    <div className="space-y-3">
      <Field label="Question label" required>
        <Input value={field.label} maxLength={120} onChange={(e) => onChange({ label: e.target.value })} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Answer type">
          <Select
            value={field.type}
            disabled={field.isSystem}
            onChange={(e) => {
              const type = e.target.value as FormField['type'];
              onChange({ type, options: isOptionField(type) && field.options.length === 0 ? ['Option 1', 'Option 2'] : field.options, validation: null });
            }}
          >
            {FIELD_TYPES.map((t) => (
              <option key={t} value={t}>
                {FIELD_TYPE_LABELS[t]}
              </option>
            ))}
          </Select>
        </Field>
        <div className="flex items-end pb-2">
          <Switch checked={field.required} disabled={field.isSystem} onChange={(required) => onChange({ required })} label="Required" />
        </div>
      </div>
      {field.isSystem && <p className="text-xs text-slate-500">This field is always required: it is used for search and confirmation emails.</p>}

      {!isOptionField(field.type) && field.type !== 'DATE' && (
        <Field label="Placeholder">
          <Input value={field.placeholder ?? ''} maxLength={160} onChange={(e) => onChange({ placeholder: e.target.value })} />
        </Field>
      )}
      <Field label="Help text">
        <Input value={field.helpText ?? ''} maxLength={300} placeholder="Shown under the field" onChange={(e) => onChange({ helpText: e.target.value })} />
      </Field>

      {isOptionField(field.type) && (
        <Field label="Options">
          <div className="space-y-2">
            {field.options.map((option, i) => (
              <div key={i} className="flex gap-2">
                <Input
                  value={option}
                  maxLength={120}
                  onChange={(e) => onChange({ options: field.options.map((o, j) => (j === i ? e.target.value : o)) })}
                  aria-label={`Option ${i + 1}`}
                />
                <Button variant="ghost" size="icon" onClick={() => onChange({ options: field.options.filter((_, j) => j !== i) })} disabled={field.options.length <= 1} aria-label="Remove option">
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ))}
            <Button variant="secondary" size="sm" onClick={() => onChange({ options: [...field.options, `Option ${field.options.length + 1}`] })} disabled={field.options.length >= 50}>
              <Plus className="h-4 w-4" /> Add option
            </Button>
            {hasDuplicateOptions(field.options) && <p className="text-xs text-red-600">Two options are identical — rename one</p>}
          </div>
        </Field>
      )}

      {isText && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Min length">
              <Input type="number" min={0} value={rules.minLength ?? ''} onChange={(e) => setRule({ minLength: toNumber(e.target.value) })} />
            </Field>
            <Field label="Max length">
              <Input type="number" min={1} value={rules.maxLength ?? ''} onChange={(e) => setRule({ maxLength: toNumber(e.target.value) })} />
            </Field>
          </div>
          {rules.minLength != null && rules.maxLength != null && rules.minLength > rules.maxLength && (
            <p className="text-xs text-red-600">Min length cannot exceed max length</p>
          )}
        </>
      )}
      {field.type === 'NUMBER' && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Minimum value">
              <Input type="number" value={rules.min ?? ''} onChange={(e) => setRule({ min: toNumber(e.target.value) })} />
            </Field>
            <Field label="Maximum value">
              <Input type="number" value={rules.max ?? ''} onChange={(e) => setRule({ max: toNumber(e.target.value) })} />
            </Field>
          </div>
          {rules.min != null && rules.max != null && rules.min > rules.max && (
            <p className="text-xs text-red-600">Minimum value cannot exceed maximum value</p>
          )}
        </>
      )}
    </div>
  );
}
