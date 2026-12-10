import { Logo } from '@/components/logo';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-10">
      <div className="mb-6">
        <Logo />
      </div>
      <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-[0_1px_2px_rgba(33,28,24,0.04),0_12px_32px_-16px_rgba(33,28,24,0.15)] sm:p-8">
        {children}
      </div>
    </div>
  );
}
