'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ChevronDown, ChevronRight, Lock, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { FieldEditor } from '@/components/builder/field-editor';
import { FormPreview } from '@/components/builder/form-preview';
import { SortableList, newKey } from '@/components/builder/sortable-list';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { ErrorState, Spinner } from '@/components/ui/states';
import { useUnsavedChangesWarning } from '@/hooks/use-unsaved-changes';
import { api, errorMessage } from '@/lib/api';
import { FIELD_PRESETS, FIELD_TYPE_LABELS, blankField } from '@/lib/form-builder';
import type { FormField } from '@/lib/types';
import { cn } from '@/lib/utils';
import { FIELD_TYPES, isOptionField, type FieldType } from '@/lib/validation';

type EditableField = FormField & { _key: string };

const withKeys = (fields: FormField[]): EditableField[] => fields.map((f) => ({ ...f, _key: f.id ?? newKey() }));

/** Client-side check before saving (the API validates again). */
function findProblem(fields: EditableField[]): string | null {
  const seenLabels = new Set<string>();
  for (const f of fields) {
    const label = f.label.trim();
    if (!label) return 'Every question needs a label';
    const normalized = label.toLowerCase();
    if (seenLabels.has(normalized)) return `Two questions are both named "${label}" — rename one`;
    seenLabels.add(normalized);
    if (isOptionField(f.type) && f.options.filter((o) => o.trim()).length === 0) return `"${label}" needs at least one option`;
    if (isOptionField(f.type) && new Set(f.options.map((o) => o.trim().toLowerCase())).size !== f.options.length) return `"${label}" has duplicate options`;
    const v = f.validation;
    if (v?.minLength != null && v?.maxLength != null && v.minLength > v.maxLength) return `"${label}": min length cannot exceed max length`;
    if (v?.min != null && v?.max != null && v.min > v.max) return `"${label}": minimum value cannot exceed maximum value`;
  }
  return null;
}

export default function FormBuilderPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['form', id],
    queryFn: () => api.get<{ fields: FormField[] }>(`/events/${id}/form`).then((r) => r.fields),
  });
  const [fields, setFields] = useState<EditableField[] | null>(null);
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [adding, setAdding] = useState(false);
  useUnsavedChangesWarning(dirty);

  useEffect(() => {
    if (query.data && !dirty) setFields(withKeys(query.data));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query.data]);

  if (query.error) return <ErrorState message={errorMessage(query.error)} onRetry={() => query.refetch()} />;
  if (!fields) return <Spinner label="Loading form…" />;

  const change = (next: EditableField[]) => {
    setFields(next);
    setDirty(true);
  };
  const updateField = (key: string, patch: Partial<FormField>) => change(fields.map((f) => (f._key === key ? { ...f, ...patch } : f)));
  const addField = (template: Omit<FormField, 'key' | 'isSystem' | 'id'>) => {
    const key = newKey();
    change([...fields, { ...template, key, _key: key, isSystem: false }]);
    setOpenKey(key);
    setAdding(false);
  };
  const usedLabels = new Set(fields.map((f) => f.label.toLowerCase()));

  async function save() {
    if (!fields) return;
    const problem = findProblem(fields);
    if (problem) return toast.error(problem);
    setSaving(true);
    try {
      const { fields: saved } = await api.put<{ fields: FormField[] }>(`/events/${id}/form`, {
        fields: fields.map((f) => ({
          ...(f.id ? { id: f.id } : {}),
          label: f.label,
          type: f.type,
          required: f.required,
          placeholder: f.placeholder ?? '',
          helpText: f.helpText ?? '',
          options: isOptionField(f.type) ? f.options.map((o) => o.trim()).filter(Boolean) : [],
          validation: f.validation,
        })),
      });
      queryClient.setQueryData(['form', id], saved);
      setFields(withKeys(saved));
      setDirty(false);
      toast.success('Registration form saved');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  // Preview uses each field's client key so unsaved fields render too.
  const previewFields = fields.map((f) => ({ ...f, key: f.id ? f.key : f._key }));

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="self-start">
        <CardHeader
          title="Questions"
          description="Choose what to ask attendees. Drag to reorder."
          action={
            <div className="flex items-center gap-2">
              {dirty && <span className="text-xs font-medium text-amber-700">Unsaved</span>}
              <Button onClick={save} loading={saving} disabled={!dirty} size="sm">
                Save form
              </Button>
            </div>
          }
        />
        <div className="space-y-3 p-4">
          <SortableList
            items={fields}
            onReorder={change}
            renderItem={(field, _i, controls) => {
              const open = openKey === field._key;
              return (
                <div className={cn('rounded-lg border bg-white', open ? 'border-brand-300 ring-1 ring-brand-200' : 'border-slate-200')}>
                  <div className="flex items-center gap-1 px-1.5 py-1.5">
                    {controls}
                    <button type="button" onClick={() => setOpenKey(open ? null : field._key)} className="flex min-w-0 flex-1 items-center gap-2 text-left" aria-expanded={open}>
                      {open ? <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" /> : <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />}
                      <span className="truncate text-sm font-medium">{field.label || 'Untitled question'}</span>
                      {field.required && <span className="text-red-600">*</span>}
                    </button>
                    <Badge className="hidden sm:inline-flex">{FIELD_TYPE_LABELS[field.type]}</Badge>
                    {field.isSystem ? (
                      <span className="p-2 text-slate-400" title="Required system field">
                        <Lock className="h-4 w-4" />
                      </span>
                    ) : (
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-red-600" onClick={() => change(fields.filter((f) => f._key !== field._key))} aria-label="Delete question">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                  {open && (
                    <div className="border-t border-slate-100 bg-slate-50/60 p-3">
                      <FieldEditor field={field} onChange={(patch) => updateField(field._key, patch)} />
                    </div>
                  )}
                </div>
              );
            }}
          />

          {fields.length < 40 &&
            (adding ? (
              <div className="space-y-3 rounded-lg border border-slate-200 p-3">
                <div>
                  <p className="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">Common questions</p>
                  <div className="flex flex-wrap gap-2">
                    {FIELD_PRESETS.filter((p) => !usedLabels.has(p.label.toLowerCase())).map((preset) => (
                      <button key={preset.label} type="button" onClick={() => addField(preset)} className="rounded-full border border-slate-200 px-3 py-1 text-xs hover:border-brand-300 hover:bg-brand-50">
                        + {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">Blank question</p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {FIELD_TYPES.map((type: FieldType) => (
                      <button key={type} type="button" onClick={() => addField(blankField(type))} className="rounded-lg border border-slate-200 px-3 py-2 text-left text-xs hover:border-brand-300 hover:bg-brand-50">
                        {FIELD_TYPE_LABELS[type]}
                      </button>
                    ))}
                  </div>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setAdding(false)}>
                  Cancel
                </Button>
              </div>
            ) : (
              <Button variant="secondary" className="w-full" onClick={() => setAdding(true)}>
                <Plus className="h-4 w-4" /> Add question
              </Button>
            ))}
        </div>
      </Card>

      <Card className="self-start lg:sticky lg:top-6">
        <CardHeader title="Preview" description="Exactly how the form appears on your event page. Try submitting it." />
        <div className="p-5">
          <FormPreview fields={previewFields} />
        </div>
      </Card>
    </div>
  );
}
