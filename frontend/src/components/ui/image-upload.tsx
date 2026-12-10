'use client';

import { useRef, useState } from 'react';
import { ImagePlus, Loader2, X } from 'lucide-react';
import { toast } from 'sonner';
import { errorMessage, uploadImage } from '@/lib/api';
import { cn } from '@/lib/utils';

const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

/** Uploads immediately to the API and reports the resulting URL. */
export function ImageUpload({
  value,
  onChange,
  label = 'Upload image',
  aspect = 'wide',
  className,
}: {
  value?: string | null;
  onChange: (url: string | null) => void;
  label?: string;
  aspect?: 'wide' | 'square';
  className?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  async function handleFile(file?: File) {
    if (!file) return;
    if (!TYPES.includes(file.type)) return toast.error('Only JPG, PNG, WEBP or GIF images are allowed');
    if (file.size > MAX_BYTES) return toast.error('Image must be smaller than 5 MB');
    setUploading(true);
    try {
      onChange(await uploadImage(file));
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setUploading(false);
      if (input.current) input.current.value = '';
    }
  }

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-lg border-2 border-dashed border-slate-300 bg-slate-50',
        aspect === 'wide' ? 'aspect-[3/1]' : 'aspect-square w-28',
        className,
      )}
    >
      {value ? (
        <>
          <img src={value} alt="" className="h-full w-full object-cover" />
          <button
            type="button"
            onClick={() => onChange(null)}
            className="absolute top-1.5 right-1.5 rounded-full bg-white/90 p-1 text-slate-700 shadow hover:bg-white"
            aria-label="Remove image"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </>
      ) : (
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={uploading}
          className="flex h-full w-full flex-col items-center justify-center gap-1 text-xs text-slate-500 hover:bg-slate-100"
        >
          {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5" />}
          {uploading ? 'Uploading…' : label}
        </button>
      )}
      <input ref={input} type="file" accept={TYPES.join(',')} className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} />
    </div>
  );
}
