import { AlertCircle, CheckCircle2, Plus, ShieldAlert, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { Card, CardHeader } from '../components/common/Card';
import { ConfirmModal } from '../components/common/ConfirmModal';
import { Input } from '../components/common/Input';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractApiError } from '../services/api';

export function ProfileSettingsPage() {
  const { user, updateProfile, deleteAccount } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [skills, setSkills] = useState(user?.profile?.skills || []);
  const [skillInput, setSkillInput] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [serverError, setServerError] = useState('');

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      name: user?.name || '',
      headline: user?.profile?.headline || '',
      currentRole: user?.profile?.currentRole || '',
      targetRole: user?.profile?.targetRole || '',
      experienceLevel: user?.profile?.experienceLevel || 'entry',
      location: user?.profile?.location || '',
      phone: user?.profile?.phone || '',
      linkedinUrl: user?.profile?.linkedinUrl || '',
      portfolioUrl: user?.profile?.portfolioUrl || '',
      bio: user?.profile?.bio || '',
    },
  });

  useEffect(() => {
    if (user) {
      reset({
        name: user.name || '',
        headline: user.profile?.headline || '',
        currentRole: user.profile?.currentRole || '',
        targetRole: user.profile?.targetRole || '',
        experienceLevel: user.profile?.experienceLevel || 'entry',
        location: user.profile?.location || '',
        phone: user.profile?.phone || '',
        linkedinUrl: user.profile?.linkedinUrl || '',
        portfolioUrl: user.profile?.portfolioUrl || '',
        bio: user.profile?.bio || '',
      });
      setSkills(user.profile?.skills || []);
    }
  }, [user, reset]);

  const handleAddSkill = () => {
    const trimmed = skillInput.trim();
    if (!trimmed) return;
    if (!skills.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      setSkills((prev) => [...prev, trimmed].slice(0, 40));
    }
    setSkillInput('');
  };

  const handleRemoveSkill = (skillToRemove) => {
    setSkills((prev) => prev.filter((item) => item !== skillToRemove));
  };

  const onSubmit = async (values) => {
    setStatusMessage('');
    setServerError('');

    try {
      await updateProfile({
        name: values.name.trim(),
        profile: {
          headline: values.headline.trim(),
          currentRole: values.currentRole.trim(),
          targetRole: values.targetRole.trim(),
          experienceLevel: values.experienceLevel,
          location: values.location.trim(),
          phone: values.phone.trim(),
          linkedinUrl: values.linkedinUrl.trim(),
          portfolioUrl: values.portfolioUrl.trim(),
          bio: values.bio.trim(),
          skills,
        },
      });
      setStatusMessage('Your profile changes have been saved to MongoDB.');
      showToast({
        title: 'Profile Updated',
        message: 'Your career profile settings were saved.',
        type: 'success',
      });
    } catch (error) {
      const parsed = extractApiError(error, 'Unable to update profile settings.');
      if (parsed.errors) {
        Object.entries(parsed.errors).forEach(([field, msg]) => {
          setError(field, { type: 'server', message: msg });
        });
      }
      setServerError(parsed.message);
      showToast({ title: 'Update Failed', message: parsed.message, type: 'error' });
    }
  };

  const handleConfirmAccountDelete = async () => {
    setDeleteError('');
    if (!deletePassword) {
      setDeleteError('Please enter your current password to confirm.');
      return;
    }

    setIsDeletingAccount(true);
    try {
      await deleteAccount(deletePassword);
      showToast({
        title: 'Account Deleted',
        message: 'Your account and all saved career records were permanently removed.',
        type: 'info',
      });
      navigate('/', { replace: true });
    } catch (error) {
      const parsed = extractApiError(error, 'Unable to delete account.');
      setDeleteError(parsed.message);
    } finally {
      setIsDeletingAccount(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <Card>
        <CardHeader
          title="Career Profile &amp; Account Details"
          subtitle="Keep your career goals and contact information up to date."
          action={<Badge variant="emerald">Synced with MongoDB</Badge>}
        />

        {statusMessage && (
          <div
            className="mt-5 flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800"
            role="status"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{statusMessage}</span>
          </div>
        )}

        {serverError && (
          <div
            className="mt-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"
            role="alert"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-5" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Full name"
              error={errors.name?.message}
              {...register('name', {
                required: 'Full name is required',
                minLength: { value: 2, message: 'Name must be at least 2 characters' },
              })}
            />

            <Input
              label="Email address"
              value={user?.email || ''}
              disabled
              className="bg-slate-50 text-slate-500 cursor-not-allowed"
              helperText="Account email cannot be changed here."
            />
          </div>

          <Input
            label="Professional headline"
            placeholder="e.g. Full-Stack Engineer specializing in React & Node.js"
            error={errors.headline?.message}
            {...register('headline', {
              maxLength: { value: 140, message: 'Headline cannot exceed 140 characters' },
            })}
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Current role"
              placeholder="e.g. Software Developer"
              {...register('currentRole')}
            />
            <Input
              label="Target role"
              placeholder="e.g. Senior Backend Engineer"
              {...register('targetRole')}
            />
            <div className="space-y-1.5">
              <label
                htmlFor="settings-experience"
                className="block text-sm font-medium text-slate-700"
              >
                Career stage
              </label>
              <select
                id="settings-experience"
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
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Location"
              placeholder="e.g. Seattle, WA"
              {...register('location')}
            />
            <Input
              label="Phone number"
              placeholder="e.g. +1 555 234 5678"
              {...register('phone')}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="LinkedIn URL"
              placeholder="https://linkedin.com/in/username"
              error={errors.linkedinUrl?.message}
              {...register('linkedinUrl', {
                validate: (value) => {
                  if (!value.trim()) return true;
                  return /^https?:\/\/.+/.test(value.trim()) || 'Include https:// or http://';
                },
              })}
            />
            <Input
              label="Portfolio / GitHub URL"
              placeholder="https://github.com/username"
              error={errors.portfolioUrl?.message}
              {...register('portfolioUrl', {
                validate: (value) => {
                  if (!value.trim()) return true;
                  return /^https?:\/\/.+/.test(value.trim()) || 'Include https:// or http://';
                },
              })}
            />
          </div>

          {/* Core Skills */}
          <div className="space-y-2">
            <label htmlFor="skill-input" className="block text-sm font-medium text-slate-700">
              Core skills
            </label>
            <div className="flex gap-2">
              <input
                id="skill-input"
                type="text"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSkill();
                  }
                }}
                placeholder="Add a skill (e.g. TypeScript) and press Enter"
                className="flex-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
              <Button type="button" variant="secondary" onClick={handleAddSkill}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add</span>
              </Button>
            </div>
            {skills.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {skills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700"
                  >
                    <span>{skill}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSkill(skill)}
                      className="text-slate-400 hover:text-slate-700"
                      aria-label={`Remove ${skill}`}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="settings-bio" className="block text-sm font-medium text-slate-700">
              Career bio / summary
            </label>
            <textarea
              id="settings-bio"
              rows={4}
              placeholder="Briefly describe your background and career focus..."
              className="block w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-blue-100"
              {...register('bio', {
                maxLength: { value: 600, message: 'Bio cannot exceed 600 characters' },
              })}
            />
            {errors.bio && (
              <p className="text-xs font-medium text-red-600" role="alert">
                {errors.bio.message}
              </p>
            )}
          </div>

          <div className="flex justify-end pt-2">
            <Button type="submit" variant="primary" size="lg" isLoading={isSubmitting}>
              {isSubmitting ? 'Saving changes...' : 'Save Profile Settings'}
            </Button>
          </div>
        </form>
      </Card>

      {/* Privacy & Account Deletion */}
      <Card className="border-red-200/80">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600 border border-red-100">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Privacy &amp; Account Deletion
              </h3>
              <p className="mt-1 text-xs text-slate-600 max-w-xl leading-relaxed">
                Permanently delete your account along with all uploaded resumes, analysis reports,
                job match history, and AI improvement drafts. This action cannot be undone.
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="danger"
            size="md"
            onClick={() => {
              setDeletePassword('');
              setDeleteError('');
              setShowDeleteModal(true);
            }}
            className="shrink-0"
          >
            Delete Account
          </Button>
        </div>
      </Card>

      <ConfirmModal
        isOpen={showDeleteModal}
        title="Permanently delete your account?"
        description="All resumes, analysis reports, job match reports, and account details will be permanently deleted from MongoDB."
        confirmLabel="Permanently Delete Account"
        isLoading={isDeletingAccount}
        onConfirm={handleConfirmAccountDelete}
        onCancel={() => setShowDeleteModal(false)}
      >
        <Input
          label="Confirm your password"
          type="password"
          value={deletePassword}
          onChange={(e) => setDeletePassword(e.target.value)}
          placeholder="Enter current password"
          error={deleteError}
        />
      </ConfirmModal>
    </div>
  );
}
