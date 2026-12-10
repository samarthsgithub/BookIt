'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Eye, EyeOff, ExternalLink, Plus, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { PreviewFrame } from '@/components/builder/preview-frame';
import { SectionEditor } from '@/components/builder/section-editors';
import { SortableList, newKey } from '@/components/builder/sortable-list';
import { EventLandingPage } from '@/components/landing/event-landing-page';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input, Select } from '@/components/ui/input';
import { ErrorState, Spinner } from '@/components/ui/states';
import { useEvent } from '@/hooks/use-event';
import { useUnsavedChangesWarning } from '@/hooks/use-unsaved-changes';
import { api, errorMessage } from '@/lib/api';
import { SECTION_LABELS, THEME_PRESETS, defaultSectionContent } from '@/lib/landing-defaults';
import type { FormField, LandingPage, LandingSection, PublicTicket } from '@/lib/types';
import { cn } from '@/lib/utils';
import { FONT_CHOICES, SECTION_TYPES, type SectionType, type Theme } from '@/lib/validation';

type EditableSection = LandingSection & { _key: string };
type Draft = Omit<LandingPage, 'sections'> & { sections: EditableSection[] };
type Tab = 'content' | 'sections' | 'design';

const withKeys = (page: LandingPage): Draft => ({ ...page, sections: page.sections.map((s) => ({ ...s, _key: s.id ?? newKey() })) });

export default function PageBuilderPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const { data: event } = useEvent(id);
  const landing = useQuery({
    queryKey: ['landing', id],
    queryFn: () => api.get<{ landingPage: LandingPage }>(`/events/${id}/landing`).then((r) => r.landingPage),
  });
  const form = useQuery({
    queryKey: ['form', id],
    queryFn: () => api.get<{ fields: FormField[] }>(`/events/${id}/form`).then((r) => r.fields),
  });

  const [draft, setDraft] = useState<Draft | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<Tab>('sections');
  const [openSection, setOpenSection] = useState<string | null>(null);
  const [mobileView, setMobileView] = useState<'edit' | 'preview'>('edit');
  useUnsavedChangesWarning(dirty);

  useEffect(() => {
    if (landing.data && !dirty) setDraft(withKeys(landing.data));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [landing.data]);

  const previewTickets: PublicTicket[] = useMemo(
    () =>
      (event?.ticketCategories ?? [])
        .filter((t) => t.isActive)
        .map((t) => ({ id: t.id, name: t.name, description: t.description, capacity: t.capacity, seatsRemaining: Math.max(0, t.capacity - t.registeredCount) })),
    [event],
  );

  if (landing.error) return <ErrorState message={errorMessage(landing.error)} onRetry={() => landing.refetch()} />;
  if (!draft || !event) return <Spinner label="Loading page builder…" />;

  // ---- state updates ----
  const update = (patch: Partial<Draft>) => {
    setDraft((d) => (d ? { ...d, ...patch } : d));
    setDirty(true);
  };
  const updateTheme = (patch: Partial<Theme>) => update({ theme: { ...draft.theme, ...patch } });
  const updateSection = (key: string, patch: Partial<LandingSection>) =>
    update({ sections: draft.sections.map((s) => (s._key === key ? { ...s, ...patch } : s)) });
  const addSection = (type: SectionType) => {
    const key = newKey();
    update({ sections: [...draft.sections, { _key: key, type, title: SECTION_LABELS[type].title, isVisible: true, content: defaultSectionContent(type) }] });
    setOpenSection(key);
  };
  const removeSection = (key: string) => update({ sections: draft.sections.filter((s) => s._key !== key) });

  async function save() {
    if (!draft) return;
    setSaving(true);
    try {
      const { landingPage } = await api.put<{ landingPage: LandingPage }>(`/events/${id}/landing`, {
        template: draft.template,
        theme: draft.theme,
        heroHeading: draft.heroHeading,
        heroSubheading: draft.heroSubheading ?? '',
        highlights: draft.highlights.filter((h) => h.trim()),
        sections: draft.sections.map(({ type, title, isVisible, content }) => ({ type, title, isVisible, content })),
      });
      queryClient.setQueryData(['landing', id], landingPage);
      setDraft(withKeys(landingPage));
      setDirty(false);
      toast.success('Landing page saved');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  const previewState = event.registrationState.open
    ? event.registrationState
    : { open: true as const, seatsRemaining: Math.max(0, event.maxCapacity - event.registeredCount) };

  const preview = (
    <EventLandingPage
      event={event}
      page={{ ...draft, sections: draft.sections.filter((s) => s.isVisible) }}
      fields={form.data ?? []}
      tickets={previewTickets}
      registrationState={previewState}
      preview
    />
  );

  return (
    <div>
      {/* Toolbar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg bg-slate-100 p-1 text-sm lg:hidden">
          {(['edit', 'preview'] as const).map((v) => (
            <button key={v} onClick={() => setMobileView(v)} className={cn('rounded-md px-3 py-1 capitalize', mobileView === v ? 'bg-white font-medium shadow-sm' : 'text-slate-600')}>
              {v}
            </button>
          ))}
        </div>
        <p className="hidden text-sm text-slate-500 lg:block">Changes appear in the preview instantly. Save to update your page.</p>
        <div className="flex items-center gap-2">
          {dirty && <span className="text-xs font-medium text-amber-700">Unsaved changes</span>}
          <a href={`/preview/${id}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100" title="Opens the last saved version">
            Full preview <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <Button onClick={save} loading={saving} disabled={!dirty}>
            Save page
          </Button>
        </div>
      </div>

      <div className="grid gap-4 lg:h-[calc(100vh-15rem)] lg:min-h-[600px] lg:grid-cols-[400px_minmax(0,1fr)]">
        {/* Editor panel */}
        <div className={cn('flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white', mobileView === 'preview' && 'hidden lg:flex')}>
          <div className="flex border-b border-slate-200" role="tablist">
            {(
              [
                ['sections', 'Sections'],
                ['content', 'Hero'],
                ['design', 'Design'],
              ] as const
            ).map(([t, label]) => (
              <button
                key={t}
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={cn('-mb-px flex-1 border-b-2 py-2.5 text-sm font-medium', tab === t ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-800')}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex-1 space-y-5 overflow-y-auto p-4">
            {tab === 'content' && <HeroEditor draft={draft} update={update} />}

            {tab === 'design' && <DesignEditor draft={draft} update={update} updateTheme={updateTheme} />}

            {tab === 'sections' && (
              <>
                <p className="text-xs text-slate-500">Drag or use the arrows to reorder. Click a section to edit its content.</p>
                <SortableList
                  items={draft.sections}
                  onReorder={(sections) => update({ sections })}
                  renderItem={(section, _index, controls) => {
                    const open = openSection === section._key;
                    return (
                      <div className={cn('rounded-lg border bg-white', open ? 'border-brand-300 ring-1 ring-brand-200' : 'border-slate-200')}>
                        <div className="flex items-center gap-1 px-1.5 py-1.5">
                          {controls}
                          <button type="button" onClick={() => setOpenSection(open ? null : section._key)} className="flex min-w-0 flex-1 items-center gap-1.5 text-left" aria-expanded={open}>
                            {open ? <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" /> : <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />}
                            <span className={cn('truncate text-sm font-medium', !section.isVisible && 'text-slate-400 line-through')}>{section.title}</span>
                            <span className="shrink-0 text-[10px] tracking-wide text-slate-400 uppercase">{section.type}</span>
                          </button>
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => updateSection(section._key, { isVisible: !section.isVisible })} aria-label={section.isVisible ? 'Hide section' : 'Show section'} title={section.isVisible ? 'Hide' : 'Show'}>
                            {section.isVisible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-red-600" onClick={() => removeSection(section._key)} aria-label="Delete section" title="Delete">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                        {open && (
                          <div className="space-y-3 border-t border-slate-100 bg-slate-50/60 p-3">
                            <Field label="Section heading">
                              <Input value={section.title} onChange={(e) => updateSection(section._key, { title: e.target.value })} />
                            </Field>
                            <SectionEditor section={section} onChange={(content) => updateSection(section._key, { content })} />
                          </div>
                        )}
                      </div>
                    );
                  }}
                />
                {draft.sections.length === 0 && <p className="rounded-lg border border-dashed p-4 text-center text-sm text-slate-500">No sections yet. Add one below.</p>}
                <AddSectionMenu onAdd={addSection} />
              </>
            )}
          </div>
        </div>

        {/* Live preview */}
        <div className={cn('h-[75vh] lg:h-auto', mobileView === 'edit' && 'hidden lg:block')}>
          <PreviewFrame toolbar={<span className="text-xs text-slate-400">Live preview</span>}>{preview}</PreviewFrame>
        </div>
      </div>
    </div>
  );
}

function HeroEditor({ draft, update }: { draft: Draft; update: (p: Partial<Draft>) => void }) {
  return (
    <>
      <Field label="Page heading" required>
        <Input value={draft.heroHeading} onChange={(e) => update({ heroHeading: e.target.value })} maxLength={160} />
      </Field>
      <Field label="Subheading">
        <Input value={draft.heroSubheading ?? ''} onChange={(e) => update({ heroSubheading: e.target.value })} maxLength={300} />
      </Field>
      <Field label="Highlights" hint="Short points shown under the header, e.g. “48-hour hackathon”. Up to 8.">
        <div className="space-y-2">
          {draft.highlights.map((h, i) => (
            <div key={i} className="flex gap-2">
              <Input value={h} maxLength={120} onChange={(e) => update({ highlights: draft.highlights.map((x, j) => (j === i ? e.target.value : x)) })} aria-label={`Highlight ${i + 1}`} />
              <Button variant="ghost" size="icon" onClick={() => update({ highlights: draft.highlights.filter((_, j) => j !== i) })} aria-label="Remove highlight">
                <X className="h-4 w-4" />
              </Button>
            </div>
          ))}
          {draft.highlights.length < 8 && (
            <Button variant="secondary" size="sm" onClick={() => update({ highlights: [...draft.highlights, ''] })}>
              <Plus className="h-4 w-4" /> Add highlight
            </Button>
          )}
        </div>
      </Field>
      <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
        The banner, logo, gallery and video come from the event&apos;s <strong>Details → Media</strong>.
      </p>
    </>
  );
}

function DesignEditor({ draft, update, updateTheme }: { draft: Draft; update: (p: Partial<Draft>) => void; updateTheme: (p: Partial<Theme>) => void }) {
  const colors: [keyof Theme, string][] = [
    ['primaryColor', 'Primary'],
    ['accentColor', 'Accent'],
    ['backgroundColor', 'Background'],
    ['textColor', 'Text'],
  ];
  return (
    <>
      <Field label="Template">
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              ['CLASSIC', 'Classic', 'Full-width banner, centered sections'],
              ['MODERN', 'Modern', 'Split header, cards, side registration'],
            ] as const
          ).map(([value, name, desc]) => (
            <button
              key={value}
              type="button"
              onClick={() => update({ template: value })}
              aria-pressed={draft.template === value}
              className={cn('rounded-lg border p-3 text-left', draft.template === value ? 'border-brand-600 bg-brand-50 ring-1 ring-brand-600' : 'border-slate-200 hover:border-slate-300')}
            >
              <TemplateThumb modern={value === 'MODERN'} />
              <p className="mt-2 text-sm font-medium">{name}</p>
              <p className="text-xs text-slate-500">{desc}</p>
            </button>
          ))}
        </div>
      </Field>

      <Field label="Color presets">
        <div className="flex flex-wrap gap-2">
          {THEME_PRESETS.map(({ name, ...preset }) => (
            <button key={name} type="button" onClick={() => updateTheme(preset)} className="flex items-center gap-1.5 rounded-full border border-slate-200 py-1 pr-2.5 pl-1 text-xs hover:bg-slate-50" title={name}>
              <span className="flex">
                <span className="h-4 w-4 rounded-full border border-white" style={{ background: preset.primaryColor }} />
                <span className="-ml-1.5 h-4 w-4 rounded-full border border-white" style={{ background: preset.accentColor }} />
              </span>
              {name}
            </button>
          ))}
        </div>
      </Field>

      <div className="grid grid-cols-2 gap-3">
        {colors.map(([key, label]) => (
          <Field key={key} label={label}>
            <div className="flex items-center gap-2">
              <input type="color" value={draft.theme[key] as string} onChange={(e) => updateTheme({ [key]: e.target.value })} className="h-9 w-10 cursor-pointer rounded border border-slate-300" aria-label={`${label} color`} />
              <Input value={draft.theme[key] as string} onChange={(e) => updateTheme({ [key]: e.target.value })} className="font-mono text-xs" maxLength={7} aria-label={`${label} hex`} />
            </div>
          </Field>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Heading font">
          <Select value={draft.theme.headingFont} onChange={(e) => updateTheme({ headingFont: e.target.value as Theme['headingFont'] })}>
            {FONT_CHOICES.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </Select>
        </Field>
        <Field label="Body font">
          <Select value={draft.theme.bodyFont} onChange={(e) => updateTheme({ bodyFont: e.target.value as Theme['bodyFont'] })}>
            {FONT_CHOICES.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </Select>
        </Field>
      </div>

      <Field label="Button style">
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              ['none', 'Square'],
              ['md', 'Rounded'],
              ['full', 'Pill'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => updateTheme({ buttonRadius: value })}
              aria-pressed={draft.theme.buttonRadius === value}
              className={cn('border px-3 py-2 text-xs', value === 'none' ? 'rounded-none' : value === 'md' ? 'rounded-lg' : 'rounded-full', draft.theme.buttonRadius === value ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-slate-200')}
            >
              {label}
            </button>
          ))}
        </div>
      </Field>
    </>
  );
}

function TemplateThumb({ modern }: { modern: boolean }) {
  return modern ? (
    <div className="grid h-14 grid-cols-2 gap-1 overflow-hidden rounded bg-slate-100 p-1">
      <div className="space-y-1 rounded-sm bg-brand-500 p-1">
        <div className="h-1.5 w-3/4 rounded bg-white/80" />
        <div className="h-1 w-1/2 rounded bg-white/60" />
      </div>
      <div className="rounded-sm bg-brand-200" />
    </div>
  ) : (
    <div className="h-14 overflow-hidden rounded bg-slate-100 p-1">
      <div className="flex h-7 flex-col items-center justify-center gap-1 rounded-sm bg-brand-500">
        <div className="h-1.5 w-1/2 rounded bg-white/80" />
      </div>
      <div className="mx-auto mt-1 h-1 w-2/3 rounded bg-slate-300" />
      <div className="mx-auto mt-1 h-1 w-1/2 rounded bg-slate-300" />
    </div>
  );
}

function AddSectionMenu({ onAdd }: { onAdd: (type: SectionType) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <Button variant="secondary" className="w-full" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <Plus className="h-4 w-4" /> Add section
      </Button>
      {open && (
        <div className="mt-2 grid grid-cols-1 gap-1.5 rounded-lg border border-slate-200 p-1.5">
          {SECTION_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => {
                onAdd(type);
                setOpen(false);
              }}
              className="rounded-md px-3 py-2 text-left hover:bg-slate-50"
            >
              <p className="text-sm font-medium">{SECTION_LABELS[type].title}</p>
              <p className="text-xs text-slate-500">{SECTION_LABELS[type].description}</p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
