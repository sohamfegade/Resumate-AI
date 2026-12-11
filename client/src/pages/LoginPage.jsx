import { AlertCircle, CheckCircle2, Eye, EyeOff, Info } from 'lucide-react';
import { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { Input } from '../components/common/Input';
import { BrandLogo } from '../components/layout/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { extractApiError } from '../services/api';
import { gsap, prefersReducedMotion, useGSAP } from '../utils/gsapConfig';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const containerRef = useRef(null);
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.from('.auth-reveal', {
        y: 16,
        opacity: 0,
        duration: 0.45,
        stagger: 0.08,
        ease: 'power3.out',
      });
    },
    { scope: containerRef }
  );

  const redirectTo = location.state?.from?.pathname || '/dashboard';
  const noticeMessage = location.state?.notice || '';
  const noticeType = location.state?.noticeType || 'info';
  const prefilledEmail = location.state?.email || '';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      email: prefilledEmail,
      password: '',
    },
  });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      await login({
        email: values.email.trim(),
        password: values.password,
      });
      navigate(redirectTo, { replace: true });
    } catch (error) {
      const parsed = extractApiError(error, 'Unable to sign in. Please check your credentials.');
      setServerError(parsed.message);
    }
  };

  return (
    <div
      ref={containerRef}
      className="min-h-screen bg-slate-50 flex flex-col justify-center px-4 py-12 sm:px-6 lg:px-8"
    >
      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="auth-reveal text-center space-y-2">
          <div className="flex justify-center">
            <BrandLogo />
          </div>
          <h1 className="pt-2 text-2xl font-bold tracking-tight text-slate-900">
            Sign in to your workspace
          </h1>
          <p className="text-sm text-slate-600">
            Build Better Resumes. Unlock Better Opportunities.
          </p>
        </div>

        <Card className="auth-reveal p-6 sm:p-8">
          {noticeMessage && !serverError && (
            <div
              className={`mb-5 flex items-start gap-2.5 rounded-lg border p-3.5 text-sm ${noticeType === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-blue-200 bg-blue-50 text-navy-900'
                }`}
              role="status"
            >
              {noticeType === 'success' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600" aria-hidden="true" />
              ) : (
                <Info className="h-4 w-4 shrink-0 mt-0.5 text-blue-700" aria-hidden="true" />
              )}
              <span>{noticeMessage}</span>
            </div>
          )}

          {serverError && (
            <div
              className="mb-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"
              role="alert"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{serverError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <Input
              label="Email address"
              type="email"
              autoComplete="email"
              placeholder="Enter your Email"
              error={errors.email?.message}
              {...register('email', {
                required: 'Email address is required',
                pattern: {
                  value: /^\S+@\S+\.\S+$/,
                  message: 'Please enter a valid email address',
                },
              })}
            />

            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter your password"
              error={errors.password?.message}
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="text-slate-400 hover:text-slate-600 focus:outline-none"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
              {...register('password', {
                required: 'Password is required',
              })}
            />

            <Button type="submit" variant="primary" size="lg" isLoading={isSubmitting} className="w-full mt-2">
              {isSubmitting ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            Don&apos;t have an account?{' '}
            <Link
              to="/register"
              state={{ allowRegister: true }}
              className="font-semibold text-blue-700 hover:text-blue-800"
            >
              Create one
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}

