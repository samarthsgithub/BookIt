'use client';

import { Field } from '@/components/ui/field';
import { ImageUpload } from '@/components/ui/image-upload';
import { Input, Textarea } from '@/components/ui/input';
import type { LandingSection } from '@/lib/types';
import { ListEditor } from './list-editor';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Content = Record<string, any>;
interface EditorProps {
  content: Content;
  onChange: (content: Content) => void;
}

const set = (props: EditorProps, key: string) => (value: unknown) => props.onChange({ ...props.content, [key]: value });

function TextImageEditor(props: EditorProps) {
  return (
    <>
      <Field label="Text" hint="Leave a blank line between paragraphs.">
        <Textarea rows={7} value={props.content.body ?? ''} onChange={(e) => set(props, 'body')(e.target.value)} />
      </Field>
      <Field label="Image (optional)">
        <ImageUpload value={props.content.imageUrl} onChange={(url) => set(props, 'imageUrl')(url ?? '')} />
      </Field>
    </>
  );
}

function ScheduleEditor(props: EditorProps) {
  return (
    <ListEditor
      items={props.content.items ?? []}
      onChange={set(props, 'items')}
      createItem={() => ({ time: '', title: '' })}
      addLabel="Add session"
      renderItem={(item: any, update) => (
        <>
          <div className="grid grid-cols-[110px_1fr] gap-2">
            <Input placeholder="10:00 AM" value={item.time} onChange={(e) => update({ time: e.target.value })} aria-label="Time" />
            <Input placeholder="Session title" value={item.title} onChange={(e) => update({ title: e.target.value })} aria-label="Session title" />
          </div>
          <Input placeholder="Speaker (optional)" value={item.speaker ?? ''} onChange={(e) => update({ speaker: e.target.value })} aria-label="Speaker" />
          <Textarea rows={2} placeholder="Description (optional)" value={item.description ?? ''} onChange={(e) => update({ description: e.target.value })} aria-label="Description" />
        </>
      )}
    />
  );
}

function SpeakersEditor(props: EditorProps) {
  return (
    <ListEditor
      items={props.content.people ?? []}
      onChange={set(props, 'people')}
      createItem={() => ({ name: '' })}
      addLabel="Add speaker"
      renderItem={(item: any, update) => (
        <div className="flex gap-3">
          <ImageUpload aspect="square" value={item.photoUrl} onChange={(url) => update({ photoUrl: url ?? '' })} label="Photo" className="w-20 shrink-0" />
          <div className="flex-1 space-y-2">
            <Input placeholder="Name" value={item.name} onChange={(e) => update({ name: e.target.value })} aria-label="Speaker name" />
            <Input placeholder="Role, e.g. CTO at Acme" value={item.role ?? ''} onChange={(e) => update({ role: e.target.value })} aria-label="Role" />
            <Textarea rows={2} placeholder="Short bio (optional)" value={item.bio ?? ''} onChange={(e) => update({ bio: e.target.value })} aria-label="Bio" />
          </div>
        </div>
      )}
    />
  );
}

function SponsorsEditor(props: EditorProps) {
  return (
    <ListEditor
      items={props.content.sponsors ?? []}
      onChange={set(props, 'sponsors')}
      createItem={() => ({ name: '' })}
      addLabel="Add sponsor"
      renderItem={(item: any, update) => (
        <div className="flex gap-3">
          <ImageUpload aspect="square" value={item.logoUrl} onChange={(url) => update({ logoUrl: url ?? '' })} label="Logo" className="w-20 shrink-0" />
          <div className="flex-1 space-y-2">
            <Input placeholder="Sponsor name" value={item.name} onChange={(e) => update({ name: e.target.value })} aria-label="Sponsor name" />
            <div className="grid grid-cols-2 gap-2">
              <Input placeholder="Tier, e.g. Gold" value={item.tier ?? ''} onChange={(e) => update({ tier: e.target.value })} aria-label="Tier" />
              <Input placeholder="https://website" value={item.website ?? ''} onChange={(e) => update({ website: e.target.value })} aria-label="Website" />
            </div>
          </div>
        </div>
      )}
    />
  );
}

function VenueEditor(props: EditorProps) {
  return (
    <>
      <p className="text-xs text-slate-500">Leave empty to use the venue from the event details.</p>
      <Field label="Venue name">
        <Input value={props.content.venueName ?? ''} onChange={(e) => set(props, 'venueName')(e.target.value)} />
      </Field>
      <Field label="Address">
        <Input value={props.content.address ?? ''} onChange={(e) => set(props, 'address')(e.target.value)} />
      </Field>
      <Field label="Directions / parking">
        <Textarea rows={3} value={props.content.directions ?? ''} onChange={(e) => set(props, 'directions')(e.target.value)} />
      </Field>
      <Field label="Google Maps link (optional)">
        <Input placeholder="https://maps.google.com/…" value={props.content.mapUrl ?? ''} onChange={(e) => set(props, 'mapUrl')(e.target.value)} />
      </Field>
    </>
  );
}

function FaqEditor(props: EditorProps) {
  return (
    <ListEditor
      items={props.content.items ?? []}
      onChange={set(props, 'items')}
      createItem={() => ({ question: '', answer: '' })}
      addLabel="Add question"
      renderItem={(item: any, update) => (
        <>
          <Input placeholder="Question" value={item.question} onChange={(e) => update({ question: e.target.value })} aria-label="Question" />
          <Textarea rows={2} placeholder="Answer" value={item.answer} onChange={(e) => update({ answer: e.target.value })} aria-label="Answer" />
        </>
      )}
    />
  );
}

function ContactEditor(props: EditorProps) {
  return (
    <>
      <p className="text-xs text-slate-500">Leave empty to use the contact details from the event.</p>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Email">
          <Input value={props.content.email ?? ''} onChange={(e) => set(props, 'email')(e.target.value)} />
        </Field>
        <Field label="Phone">
          <Input value={props.content.phone ?? ''} onChange={(e) => set(props, 'phone')(e.target.value)} />
        </Field>
      </div>
      <Field label="Website">
        <Input placeholder="https://" value={props.content.website ?? ''} onChange={(e) => set(props, 'website')(e.target.value)} />
      </Field>
      <Field label="Note">
        <Textarea rows={2} value={props.content.note ?? ''} onChange={(e) => set(props, 'note')(e.target.value)} />
      </Field>
    </>
  );
}

function GalleryEditor(props: EditorProps) {
  const images: string[] = props.content.images ?? [];
  return (
    <Field label="Images" hint="If empty, the gallery shows the images from the event's media step.">
      <div className="flex flex-wrap gap-2">
        {images.map((url, i) => (
          <ImageUpload key={url} value={url} aspect="square" className="w-20" onChange={() => set(props, 'images')(images.filter((_, j) => j !== i))} />
        ))}
        {images.length < 30 && (
          <ImageUpload aspect="square" className="w-20" label="Add" onChange={(url) => url && set(props, 'images')([...images, url])} />
        )}
      </div>
    </Field>
  );
}

export function SectionEditor({ section, onChange }: { section: LandingSection; onChange: (content: Content) => void }) {
  const props = { content: section.content ?? {}, onChange };
  switch (section.type) {
    case 'ABOUT':
    case 'CUSTOM':
      return <TextImageEditor {...props} />;
    case 'SCHEDULE':
      return <ScheduleEditor {...props} />;
    case 'SPEAKERS':
      return <SpeakersEditor {...props} />;
    case 'SPONSORS':
      return <SponsorsEditor {...props} />;
    case 'VENUE':
      return <VenueEditor {...props} />;
    case 'FAQ':
      return <FaqEditor {...props} />;
    case 'CONTACT':
      return <ContactEditor {...props} />;
    case 'GALLERY':
      return <GalleryEditor {...props} />;
    default:
      return null;
  }
}
