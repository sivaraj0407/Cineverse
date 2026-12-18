import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Mail, Lock, User, Sparkles, ArrowRight, AlertTriangle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function AuthPage({ onOpenSetup }) {
  const [mode, setMode] = useState('login'); // 'login' | 'signup' | 'reset'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const { signInWithEmail, signUpWithEmail, signInWithGoogle, resetPassword, isFirebaseConfigured } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await signInWithEmail(email, password);
        showToast('Welcome back to CineVerse!', 'success');
        navigate(redirectTo, { replace: true });
      } else if (mode === 'signup') {
        await signUpWithEmail(email, password, displayName);
        showToast('Account created! Welcome to CineVerse.', 'success');
        navigate(redirectTo, { replace: true });
      } else {
        await resetPassword(email);
        showToast('Password reset link sent to your email.', 'success');
        setMode('login');
      }
    } catch (err) {
      setError(err.message?.replace('Firebase: ', '') || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setSubmitting(true);
    try {
      await signInWithGoogle();
      showToast('Signed in with Google!', 'success');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message?.replace('Firebase: ', '') || 'Google sign-in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[82vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md cine-glass rounded-3xl p-7 sm:p-9 border border-white/15 shadow-2xl relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-48 h-48 rounded-full bg-[#7C3AED]/25 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-48 h-48 rounded-full bg-[#00D4FF]/20 blur-3xl pointer-events-none" />

        <div className="relative">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#7C3AED]/20 border border-[#7C3AED]/40 text-xs font-semibold text-purple-200 mb-4">
            <Sparkles className="w-3.5 h-3.5 text-[#00D4FF]" />
            CineVerse Account
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-white mb-1">
            {mode === 'login' && 'Welcome Back'}
            {mode === 'signup' && 'Create Your Pass'}
            {mode === 'reset' && 'Reset Password'}
          </h1>
          <p className="text-sm text-slate-400 mb-6">
            {mode === 'login' && 'Sign in to sync your watchlist, quiz scores, and leaderboard rank.'}
            {mode === 'signup' && 'Join CineVerse to save OTT watchlists and compete in Character Quizzes.'}
            {mode === 'reset' && 'Enter your email address to receive a password reset link.'}
          </p>

          {!isFirebaseConfigured && (
            <div className="mb-5 p-3.5 rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-200 text-xs space-y-2">
              <div className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                Firebase is not connected yet
              </div>
              <p>Configure your Firebase project credentials in <code className="text-white">.env</code> or click Setup APIs to connect Auth &amp; Firestore.</p>
              {onOpenSetup && (
                <button
                  type="button"
                  onClick={onOpenSetup}
                  className="px-3 py-1.5 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 text-amber-100 font-semibold transition"
                >
                  Open Firebase Setup
                </button>
              )}
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-200 text-xs">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Display Name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g. Lokesh Fan"
                    className="cine-input pl-10 text-sm"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="cine-input pl-10 text-sm"
                />
              </div>
            </div>

            {mode !== 'reset' && (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="cine-input pl-10 text-sm"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || !isFirebaseConfigured}
              className="cine-btn-primary w-full py-3 text-sm"
            >
              {submitting ? 'Please wait...' : mode === 'login' ? 'Sign In' : mode === 'signup' ? 'Create Account' : 'Send Reset Link'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {mode !== 'reset' && (
            <>
              <div className="my-5 flex items-center gap-3 text-xs text-slate-500">
                <span className="h-px flex-1 bg-white/10" />
                OR
                <span className="h-px flex-1 bg-white/10" />
              </div>

              <button
                type="button"
                onClick={handleGoogle}
                disabled={submitting || !isFirebaseConfigured}
                className="cine-btn-secondary w-full py-2.5 text-sm"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M12 5c1.6 0 3.1.6 4.2 1.7l3.1-3.1C17.4 1.8 14.9 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.3 14.8c-.2-.8-.4-1.8-.4-2.8s.2-2 .4-2.8L1.6 6.4C.6 8.1 0 10 0 12s.6 3.9 1.6 5.6l3.7-2.8z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.8C3.5 20.4 7.4 23 12 23z"
                  />
                </svg>
                Continue with Google
              </button>
            </>
          )}

          <div className="mt-6 flex items-center justify-between text-xs text-slate-400">
            {mode === 'login' ? (
              <>
                <button onClick={() => setMode('reset')} className="hover:text-[#00D4FF] transition">
                  Forgot password?
                </button>
                <button onClick={() => setMode('signup')} className="text-[#00D4FF] hover:underline font-medium">
                  Create account
                </button>
              </>
            ) : (
              <button onClick={() => setMode('login')} className="text-[#00D4FF] hover:underline font-medium ml-auto">
                Back to Sign In
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
