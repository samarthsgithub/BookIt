'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Building2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input, Textarea } from '@/components/ui/input';
import { api } from '@/lib/api';
import { handleFormError } from '@/lib/form-errors';
import { emailSchema, passwordSchema, phoneSchema } from '@/lib/validation';

const schema = z
  .object({
    name: z.string().trim().min(2, 'Organization name must be at least 2 characters').max(120),
    email: emailSchema,
    phone: phoneSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
    description: z.string().max(2000).optional(),
  })
  .refine((v) => v.password === v.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match' });
type Values = z.input<typeof schema>;

export default function SignupPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [logo, setLogo] = useState<File | null>(null);
  const { register, handleSubmit, setError, formState } = useForm<Values>({ resolver: zodResolver(schema) });
  const { errors, isSubmitting } = formState;

  function pickLogo(file?: File) {
    if (!file) return setLogo(null);
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return toast.error('Logo must be JPG, PNG or WEBP');
    if (file.size > 5 * 1024 * 1024) return toast.error('Logo must be smaller than 5 MB');
    setLogo(file);
  }

  async function onSubmit(values: Values) {
    const form = new FormData();
    form.append('name', values.name);
    form.append('email', values.email);
    form.append('phone', values.phone);
    form.append('password', values.password);
    if (values.description) form.append('description', values.description);
    if (logo) form.append('logo', logo);
    try {
      await api.post('/auth/signup', form);
      queryClient.clear();
      toast.success('Welcome to EventHub!');
      router.replace('/dashboard');
    } catch (err) {
      handleFormError(err, setError);
    }
  }

  return (
    <>
      <h1 className="text-xl font-semibold text-slate-900">Create your organization</h1>
      <p className="mt-1 text-sm text-slate-500">It&apos;s free. You&apos;ll be creating events in a minute.</p>
      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
        <div className="flex items-center gap-4">
          <label className="flex h-16 w-16 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100">
            {logo ? (
              <img src={URL.createObjectURL(logo)} alt="Logo preview" className="h-full w-full object-cover" />
            ) : (
              <Building2 className="h-6 w-6 text-slate-400" />
            )}
            <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => pickLogo(e.target.files?.[0])} />
          </label>
          <div className="text-sm">
            <p className="font-medium text-slate-700">Organization logo</p>
            <p className="text-slate-500">Optional · JPG, PNG or WEBP up to 5 MB</p>
          </div>
        </div>
        <Field label="Organization name" htmlFor="name" error={errors.name?.message} required>
          <Input id="name" autoComplete="organization" aria-invalid={!!errors.name} {...register('name')} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Email" htmlFor="email" error={errors.email?.message} required>
            <Input id="email" type="email" autoComplete="email" aria-invalid={!!errors.email} {...register('email')} />
          </Field>
          <Field label="Phone" htmlFor="phone" error={errors.phone?.message} required>
            <Input id="phone" type="tel" autoComplete="tel" placeholder="+91 98765 43210" aria-invalid={!!errors.phone} {...register('phone')} />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Password" htmlFor="password" error={errors.password?.message} hint="8+ characters, a letter and a number" required>
            <Input id="password" type="password" autoComplete="new-password" aria-invalid={!!errors.password} {...register('password')} />
          </Field>
          <Field label="Confirm password" htmlFor="confirmPassword" error={errors.confirmPassword?.message} required>
            <Input id="confirmPassword" type="password" autoComplete="new-password" aria-invalid={!!errors.confirmPassword} {...register('confirmPassword')} />
          </Field>
        </div>
        <Field label="About your organization" htmlFor="description" error={errors.description?.message}>
          <Textarea id="description" rows={3} placeholder="What does your organization do?" {...register('description')} />
        </Field>
        <Button type="submit" className="w-full" loading={isSubmitting}>
          Create organization
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">
        Already have an account?{' '}
        <Link href="/login" className="font-medium text-brand-600 hover:text-brand-700">
          Log in
        </Link>
      </p>
    </>
  );
}
