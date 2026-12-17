import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { SweetyLogo } from '../components/SweetyLogo';
import { ThemeToggle } from '../components/ThemeToggle';
import { useAuth } from '../context/AuthContext';
import { ApiClientError } from '../services/api';

const loginFormSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Please enter your email address.')
    .email('Please enter a valid email address.'),
  password: z.string().min(1, 'Please enter your password.'),
});

type LoginFormValues = z.infer<typeof loginFormSchema>;

export function LoginPage() {
  const { user, isLoading, sessionMessage, clearSessionMessage, login } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  if (!isLoading && user) {
    return <Navigate to="/" replace />;
  }

  async function onSubmit(data: LoginFormValues) {
    setServerError(null);
    clearSessionMessage();
    try {
      await login(data.email.trim().toLowerCase(), data.password);
      navigate('/', { replace: true });
    } catch (error) {
      if (error instanceof ApiClientError) {
        setServerError(error.message);
      } else {
        setServerError('Unable to sign in right now. Please try again.');
      }
    }
  }

  const displayError = serverError || sessionMessage;

  return (
    <div className="min-h-screen bg-[#F5F8F6] dark:bg-[#0B1512] text-[#142D27] dark:text-[#EAF4F0] flex flex-col lg:flex-row">
      {/* Calm brand side panel on desktop */}
      <div className="hidden lg:flex lg:w-[44%] xl:w-[42%] bg-[#142D27] text-white flex-col justify-between p-12 border-r border-[#1F3F37]">
        <SweetyLogo tone="inverted" />

        <div className="max-w-md space-y-6">
          <p className="text-sm font-medium text-[#A7F3D0]">A little care, every day.</p>
          <h1 className="text-3xl xl:text-4xl font-semibold tracking-tight leading-tight text-white">
            Quiet, structured blood glucose tracking built for daily consistency.
          </h1>
          <p className="text-sm text-[#CBD5E1] leading-relaxed">
            Log up to four key readings each day—morning fasting, after breakfast, after lunch, and
            after dinner—and review accurate daily, month-to-date, and previous-month summaries in
            one place.
          </p>

          <dl className="grid grid-cols-2 gap-6 pt-5 border-t border-white/10">
            <div>
              <dt className="text-xs text-[#94A3B8]">Daily slots</dt>
              <dd className="text-lg font-semibold text-white tabular-nums mt-0.5">
                4 structured
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#94A3B8]">Report windows</dt>
              <dd className="text-lg font-semibold text-white mt-0.5">Daily & monthly</dd>
            </div>
          </dl>
        </div>

        <p className="text-xs text-[#94A3B8] leading-relaxed max-w-md">
          For personal glucose record-keeping and review only. Sweety does not provide medical
          diagnosis or treatment advice.
        </p>
      </div>

      {/* Form column */}
      <div className="flex-1 flex flex-col justify-between px-4 py-6 sm:px-8 lg:px-14">
        <div className="flex items-center justify-between gap-3">
          <div className="lg:hidden">
            <SweetyLogo showTagline />
          </div>
          <div className="ml-auto">
            <ThemeToggle variant="compact" />
          </div>
        </div>

        <main className="sweety-enter w-full max-w-[420px] mx-auto my-auto py-8">
          <div className="bg-white dark:bg-[#111E1A] rounded-2xl border border-[#E2EAE6] dark:border-[#20342D] p-6 sm:p-8 shadow-[0_2px_12px_rgba(20,45,39,0.04)] dark:shadow-none space-y-6">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-[#142D27] dark:text-[#EAF4F0]">
                Sign in to Sweety
              </h1>
              <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-1">
                Enter your email and password to view your glucose log.
              </p>
            </div>

            {displayError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-[#FECACA] dark:border-[#DC2626]/40 bg-[#FEF2F2] dark:bg-[#DC2626]/15 px-3.5 py-3 text-sm text-[#DC2626] dark:text-[#FCA5A5]"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{displayError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="login-email"
                  className="block text-sm font-medium text-[#142D27] dark:text-[#EAF4F0]"
                >
                  Email address
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  {...register('email')}
                  aria-invalid={Boolean(errors.email)}
                  className={`w-full h-11 rounded-xl border px-3.5 text-sm text-[#142D27] dark:text-[#EAF4F0] bg-white dark:bg-[#0E1A16] placeholder:text-[#94A3B8] focus:border-[#059669] focus:outline-none ${
                    errors.email
                      ? 'border-[#DC2626] dark:border-[#F87171]'
                      : 'border-[#D6E2DC] dark:border-[#2B453C]'
                  }`}
                />
                {errors.email && (
                  <p role="alert" className="text-xs text-[#DC2626] dark:text-[#FCA5A5]">
                    {errors.email.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-sm font-medium text-[#142D27] dark:text-[#EAF4F0]"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    {...register('password')}
                    aria-invalid={Boolean(errors.password)}
                    className={`w-full h-11 rounded-xl border pl-3.5 pr-11 text-sm text-[#142D27] dark:text-[#EAF4F0] bg-white dark:bg-[#0E1A16] placeholder:text-[#94A3B8] focus:border-[#059669] focus:outline-none ${
                      errors.password
                        ? 'border-[#DC2626] dark:border-[#F87171]'
                        : 'border-[#D6E2DC] dark:border-[#2B453C]'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 right-2 flex items-center px-2 text-[#64748B] dark:text-[#94A3B8] hover:text-[#142D27] dark:hover:text-[#EAF4F0]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                {errors.password && (
                  <p role="alert" className="text-xs text-[#DC2626] dark:text-[#FCA5A5]">
                    {errors.password.message}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-11 mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-[#059669] px-4 text-sm font-medium text-white hover:bg-[#047857] disabled:opacity-60 active:scale-[0.99]"
              >
                {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                <span>{isSubmitting ? 'Signing in…' : 'Sign in'}</span>
              </button>
            </form>

            <p className="text-center text-sm text-[#64748B] dark:text-[#94A3B8] pt-1">
              New to Sweety?{' '}
              <Link
                to="/register"
                className="font-medium text-[#059669] dark:text-[#34D399] hover:text-[#047857] dark:hover:text-[#6EE7B7] underline-offset-4 hover:underline"
              >
                Create an account
              </Link>
            </p>
          </div>

          <p className="lg:hidden text-center text-xs text-[#64748B] dark:text-[#94A3B8] mt-6 leading-relaxed">
            Sweety is for recording and reviewing personal glucose measurements, not medical advice.
          </p>
        </main>

        <div className="hidden lg:block text-right text-xs text-[#64748B] dark:text-[#94A3B8]">
          Sweety · Blood Glucose Tracker
        </div>
      </div>
    </div>
  );
}
