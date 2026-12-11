import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { Input } from '../components/common/Input';
import { BrandLogo } from '../components/layout/BrandLogo';
import { useAuth } from '../context/AuthContext';
import {
  extractApiError,
  hasRegisteredOnDevice,
  markRegisteredOnDevice,
} from '../services/api';
import { gsap, prefersReducedMotion, useGSAP } from '../utils/gsapConfig';

export function RegisterPage() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const containerRef = useRef(null);
  const [searchParams] = useSearchParams();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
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

  const intentFrom =
    searchParams.get('intent') === 'analyze' ? { pathname: '/dashboard/upload' } : undefined;

  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      name: '',
      email: '',
      experienceLevel: 'entry',
      targetRole: '',
      password: '',
      confirmPassword: '',
    },
  });

  if (hasRegisteredOnDevice() && !location.state?.allowRegister) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          ...(intentFrom ? { from: intentFrom } : {}),
          notice: 'Welcome back! Please sign in with your registered account.',
          noticeType: 'info',
        }}
      />
    );
  }

  const passwordValue = watch('password');

  const onSubmit = async (values) => {
    setServerError('');
    const trimmedEmail = values.email.trim();
    try {
      await registerUser({
        name: values.name.trim(),
        email: trimmedEmail,
        password: values.password,
        experienceLevel: values.experienceLevel,
        targetRole: values.targetRole.trim(),
      });

      navigate('/login', {
        replace: true,
        state: {
          email: trimmedEmail,
          notice:
            'Account created successfully! Please sign in with your email and password to verify your account.',
          noticeType: 'success',
          ...(intentFrom ? { from: intentFrom } : {}),
        },
      });
    } catch (error) {
      const parsed = extractApiError(error, 'Unable to create account. Please try again.');
      if (parsed.status === 409) {
        markRegisteredOnDevice();
        navigate('/login', {
          replace: true,
          state: {
            email: trimmedEmail,
            notice: 'This email is already registered. Please sign in to continue.',
            noticeType: 'info',
            ...(intentFrom ? { from: intentFrom } : {}),
          },
        });
        return;
      }
      if (parsed.errors) {
        Object.entries(parsed.errors).forEach(([field, msg]) => {
          setError(field, { type: 'server', message: msg });
        });
      }
      setServerError(parsed.message);
    }
  };

  return (
    <div
      ref={containerRef}
      className="min-h-screen bg-slate-50 flex flex-col justify-center px-4 py-12 sm:px-6 lg:px-8"
    >
      <div className="mx-auto w-full max-w-lg space-y-6">
        <div className="auth-reveal text-center space-y-2">
          <div className="flex justify-center">
            <BrandLogo />
          </div>
          <h1 className="pt-2 text-2xl font-bold tracking-tight text-slate-900">
            Create your ResuMate AI account
          </h1>
          <p className="text-sm text-slate-600">
            Build Better Resumes. Unlock Better Opportunities.
          </p>
        </div>

        <Card className="auth-reveal p-6 sm:p-8">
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
              label="Full name"
              type="text"
              autoComplete="name"
              placeholder="Enter your Name"
              error={errors.name?.message}
              {...register('name', {
                required: 'Full name is required',
                minLength: {
                  value: 2,
                  message: 'Name must be at least 2 characters',
                },
                maxLength: {
                  value: 80,
                  message: 'Name cannot exceed 80 characters',
                },
              })}
            />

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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="experienceLevel" className="block text-sm font-medium text-slate-700">
                  Career stage
                </label>
                <select
                  id="experienceLevel"
                  className="block w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-blue-100"
                  {...register('experienceLevel')}
                >
                  <option value="student">Student / Intern</option>
                  <option value="entry">Entry Level (0-2 yrs)</option>
                  <option value="mid">Mid-Level (3-6 yrs)</option>
                  <option value="senior">Senior / Lead (7+ yrs)</option>
                  <option value="executive">Executive / Director</option>
                </select>
              </div>

              <Input
                label="Target role (optional)"
                type="text"
                placeholder="e.g. Product Manager"
                error={errors.targetRole?.message}
                {...register('targetRole', {
                  maxLength: {
                    value: 100,
                    message: 'Target role cannot exceed 100 characters',
                  },
                })}
              />
            </div>

            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="At least 8 characters"
              helperText="Use 8+ characters with a mix of letters, numbers, and symbols."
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
                minLength: {
                  value: 8,
                  message: 'Password must be at least 8 characters',
                },
              })}
            />

            <Input
              label="Confirm password"
              type={showConfirmPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Re-enter your password"
              error={errors.confirmPassword?.message}
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className="text-slate-400 hover:text-slate-600 focus:outline-none"
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
              {...register('confirmPassword', {
                required: 'Please confirm your password',
                validate: (value) => value === passwordValue || 'Passwords do not match',
              })}
            />

            <Button type="submit" variant="primary" size="lg" isLoading={isSubmitting} className="w-full mt-2">
              {isSubmitting ? 'Creating account...' : 'Create Account'}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-blue-700 hover:text-blue-800">
              Sign in
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}

