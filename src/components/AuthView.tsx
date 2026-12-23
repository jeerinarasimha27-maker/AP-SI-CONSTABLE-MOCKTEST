import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { signInWithPopup, signOut } from 'firebase/auth';
import { ArrowLeft, CheckCircle2, Loader2, LogOut, ShieldCheck, Trophy, UserCheck } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import {
  NAME_MAX,
  ROLL_MAX,
  saveUserProfile,
  TARGET_NOTE_MAX,
  validateCandidateName,
  validateRollNumber,
} from '../lib/db';
import type { UserProfile } from '../types/exam';

interface AuthViewProps {
  user: User | null;
  profile: UserProfile | null;
  pendingPaperTitle?: string | null;
  initialMode?: 'login' | 'register';
  onProfileSaved: (profile: UserProfile) => void;
  onCancel: () => void;
}

export const AuthView: React.FC<AuthViewProps> = ({
  user,
  profile,
  pendingPaperTitle,
  initialMode = 'login',
  onProfileSaved,
  onCancel,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [displayName, setDisplayName] = useState(
    profile?.displayName || user?.displayName || '',
  );
  const [rollNumber, setRollNumber] = useState(profile?.rollNumber || '');
  const [targetNote, setTargetNote] = useState(profile?.targetNote || 'AP SI Prelims 2026');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || user?.displayName || '');
      setRollNumber(profile.rollNumber || '');
      setTargetNote(profile.targetNote || 'AP SI Prelims 2026');
    } else if (user?.displayName) {
      setDisplayName((prev) => prev || user.displayName!.slice(0, NAME_MAX));
    }
  }, [profile, user]);

  const handleGoogleAuth = async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (!displayName && result.user.displayName) {
        setDisplayName(result.user.displayName.slice(0, NAME_MAX));
      }
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError('Sign-in popup was closed before completing.');
      } else if (code === 'auth/popup-blocked') {
        setAuthError('Browser blocked the sign-in popup. Allow popups for this site and try again.');
      } else if (code === 'auth/unauthorized-domain') {
        setAuthError(
          `This domain (${window.location.hostname}) is not authorized in Firebase Authentication. Add it under Firebase Console → Authentication → Settings → Authorized domains.`,
        );
      } else if (code === 'auth/operation-not-allowed') {
        setAuthError(
          'Google sign-in is disabled in Firebase Console. Enable Google under Authentication → Sign-in method.',
        );
      } else if (code === 'auth/network-request-failed') {
        setAuthError('Network error while contacting Google sign-in. Check your connection and try again.');
      } else {
        setAuthError(err instanceof Error ? err.message : 'Unable to sign in. Please try again.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const nameErr = validateCandidateName(displayName);
    if (nameErr) {
      setFormError(nameErr);
      return;
    }
    const rollErr = validateRollNumber(rollNumber);
    if (rollErr) {
      setFormError(rollErr);
      return;
    }
    setFormError(null);
    setSaving(true);
    try {
      const saved = await saveUserProfile({
        uid: user.uid,
        email: user.email || '',
        displayName,
        rollNumber,
        targetNote,
        isNew: !profile,
      });
      onProfileSaved(saved);
    } catch (err) {
      let readable = 'Could not save your profile. Please try again.';
      if (err instanceof Error) {
        try {
          const parsed = JSON.parse(err.message) as { error?: string };
          readable = parsed.error || err.message;
        } catch {
          readable = err.message;
        }
      }
      setFormError(readable);
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  return (
    <div className="mx-auto max-w-[1000px] px-4 sm:px-6 py-6 sm:py-10">
      <button
        onClick={onCancel}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 mb-6"
      >
        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
        Back
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left editorial context column */}
        <div className="lg:col-span-5 space-y-5">
          <div>
            <p className="text-xs font-semibold text-blue-700 tracking-wide uppercase">
              Candidate Portal
            </p>
            <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight leading-tight">
              {user ? 'Complete your candidate registration' : 'Register & sign in to ExamBench'}
            </h1>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">
              {pendingPaperTitle
                ? `Sign in and confirm your candidate name before starting "${pendingPaperTitle}". Your score and subject scorecard will be saved and ranked.`
                : 'Save every mock test attempt, resume paused exams from any device, and view verified candidate rankings across all 8 subjects.'}
            </p>
          </div>

          <div className="border-t border-slate-200 pt-5 space-y-3.5 text-sm text-slate-700">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>Your full attempt history and subject-wise progress are saved to the database.</span>
            </div>
            <div className="flex items-start gap-3">
              <Trophy className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>See your live rank, percentile, and every candidate’s subject scorecard.</span>
            </div>
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-4 h-4 text-slate-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>Your email stays strictly private; only your candidate name and score appear on the rank list.</span>
            </div>
          </div>
        </div>

        {/* Right form card */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 sm:p-8">
          {!user ? (
            <div>
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit mb-6">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setAuthError(null);
                  }}
                  className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors ${
                    mode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setAuthError(null);
                  }}
                  className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors ${
                    mode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Register
                </button>
              </div>

              <h2 className="text-lg font-bold text-slate-900">
                {mode === 'login' ? 'Sign in to your account' : 'Create your candidate account'}
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                {mode === 'login'
                  ? 'Continue with your verified Google account to restore your saved mock tests and rankings.'
                  : 'Verify with Google in one click, then enter your full exam name and optional hall ticket number on the next step.'}
              </p>

              <button
                type="button"
                onClick={handleGoogleAuth}
                disabled={signingIn}
                className="mt-6 w-full inline-flex items-center justify-center gap-3 px-5 py-3 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors"
              >
                {signingIn ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <UserCheck className="w-4 h-4" aria-hidden="true" />
                )}
                {signingIn
                  ? 'Opening Google sign-in…'
                  : mode === 'login'
                    ? 'Continue with Google'
                    : 'Register with Google'}
              </button>

              {authError && (
                <p className="mt-4 text-xs text-red-700 font-medium" role="alert">
                  {authError}
                </p>
              )}

              <p className="mt-5 pt-5 border-t border-slate-100 text-xs text-slate-500 leading-relaxed">
                Your verified Google account secures your personal progress. Email/password login is
                not enabled on this workspace.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSaveProfile} className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4 pb-4 border-b border-slate-100">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-500">Signed in account</p>
                  <p className="text-sm font-semibold text-slate-900 truncate">{user.email}</p>
                </div>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  Sign out
                </button>
              </div>

              <div>
                <label
                  htmlFor="reg-fullname"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Candidate Full Name <span className="text-red-600">*</span>
                </label>
                <input
                  id="reg-fullname"
                  type="text"
                  required
                  minLength={2}
                  maxLength={NAME_MAX}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Enter your full name as shown on rankings"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <p className="mt-1 text-xs text-slate-500">
                  This name appears next to your score on the mock test leaderboard.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="reg-roll"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Hall Ticket / Roll Number <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  <input
                    id="reg-roll"
                    type="text"
                    maxLength={ROLL_MAX}
                    value={rollNumber}
                    onChange={(e) => setRollNumber(e.target.value)}
                    placeholder="e.g. APSI-2026-0142"
                    className="w-full px-3.5 py-2.5 text-sm font-mono rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label
                    htmlFor="reg-target"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Target Exam / Batch <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  <input
                    id="reg-target"
                    type="text"
                    maxLength={TARGET_NOTE_MAX}
                    value={targetNote}
                    onChange={(e) => setTargetNote(e.target.value)}
                    placeholder="e.g. AP SI Prelims 2026"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              {formError && (
                <p className="text-xs text-red-700 font-medium" role="alert">
                  {formError}
                </p>
              )}

              <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 sm:gap-3 pt-2">
                <button
                  type="button"
                  onClick={onCancel}
                  className="w-full sm:w-auto px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                  {profile ? 'Update Profile' : 'Complete Registration'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
