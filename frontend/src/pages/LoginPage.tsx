import { AlertCircle, Building, Info } from 'lucide-react';
import { useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { TextField } from '../components/FormFields';
import { Spinner } from '../components/States';
import { useAuth } from '../hooks/useAuth';
import { getErrorMessage } from '../utils/errors';

export default function LoginPage() {
  const { isAuthenticated, login, sessionExpired } = useAuth();
  const location = useLocation();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ username?: string; password?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Return to the page the user originally asked for (set by ProtectedRoute).
  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ?? '/';
  if (isAuthenticated) return <Navigate to={from} replace />;

  async function handleSubmit() {
    const nextErrors = {
      username: username.trim() ? undefined : 'Username is required',
      password: password ? undefined : 'Password is required',
    };
    setErrors(nextErrors);
    if (nextErrors.username || nextErrors.password) return;

    setSubmitting(true);
    setFormError(null);
    try {
      await login(username.trim(), password);
      // On success the session changes and this page redirects (see the Navigate above).
    } catch (error) {
      setFormError(getErrorMessage(error));
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen">
      <div className="relative hidden flex-1 flex-col justify-between overflow-hidden bg-gradient-to-br from-indigo-700 via-indigo-600 to-violet-600 p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/15">
            <Building className="h-6 w-6" />
          </div>
          <span className="text-xl font-semibold tracking-tight">FacilityOps</span>
        </div>
        <div>
          <h2 className="max-w-md text-4xl font-semibold leading-tight">Facility and asset management in one place.</h2>
          <p className="mt-4 max-w-md text-indigo-100">
            Keep track of buildings, floors, rooms and the assets inside them.
          </p>
        </div>
        <p className="text-sm text-indigo-200">&copy; {new Date().getFullYear()} FacilityOps</p>
      </div>

      <div className="flex flex-1 items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-500 text-white">
              <Building className="h-6 w-6" />
            </div>
            <span className="text-xl font-semibold tracking-tight text-slate-900">FacilityOps</span>
          </div>

          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Sign in</h1>
          <p className="mt-1 text-sm text-slate-500">Enter your account details to continue.</p>

          {sessionExpired && !formError && (
            <div className="mt-6 flex items-start gap-2 rounded-lg border border-sky-200 bg-sky-50 p-3 text-sm text-sky-800" role="status">
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              Your session has ended. Please sign in again.
            </div>
          )}
          {formError && (
            <div className="mt-6 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800" role="alert">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              {formError}
            </div>
          )}

          <form
            noValidate
            className="mt-6 space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              void handleSubmit();
            }}
          >
            <TextField
              label="Username"
              autoComplete="username"
              autoFocus
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              error={errors.username}
              maxLength={50}
            />
            <TextField
              label="Password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              error={errors.password}
              maxLength={72}
            />
            <button type="submit" className="btn btn-primary w-full" disabled={submitting}>
              {submitting && <Spinner />}
              Sign in
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
