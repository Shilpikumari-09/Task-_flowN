import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Check, CircleAlert, Eye, EyeOff, LoaderCircle, X } from 'lucide-react';
import '@fontsource-variable/inter';
import './style.css';
import { api } from './api';
import { Workspace } from './workspace';

import { Logo } from './brand';

let startup;
function session(allowDemo) {
  if (!startup) {
    startup = api('/auth/me').catch(async error => {
      if (error.status !== 401) throw error;
      const config = await api('/auth/config');
      if (allowDemo && config.demoMode && !sessionStorage.getItem('taskflow:no-demo')) {
        return api('/auth/demo', { method: 'POST' });
      }
      return { user: null, demoMode: config.demoMode };
    }).finally(() => { startup = null; });
  }
  return startup;
}

function Auth({ register, onAuth, demoMode }) {
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const body = Object.fromEntries(new FormData(event.currentTarget));
      const result = await api(register ? '/auth/register' : '/auth/login', { method: 'POST', body });
      onAuth(result.user);
      navigate('/dashboard');
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }
  async function demo() {
    setError('');
    setBusy(true);
    try {
      onAuth((await api('/auth/demo', { method: 'POST' })).user);
      navigate('/dashboard');
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }
  return <main className="auth-shell">
    <div className="auth-card">
      <Logo />
      <h1>{register ? 'Create your workspace' : 'Welcome back'}</h1>
      <p>{register ? 'Start organizing your work with TaskFlow.' : 'Sign in to manage your tasks and deadlines.'}</p>
      <form onSubmit={submit}>
        {register && <label>Full name<input name="name" autoComplete="name" required maxLength={70} /></label>}
        <label>Email address<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
        <label>Password
          <div className="password-field">
            <input name="password" type={visible ? 'text' : 'password'} required minLength={register ? 8 : undefined}
              autoComplete={register ? 'new-password' : 'current-password'} />
            <button type="button" className="icon-button" aria-label={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible(!visible)}>
              {visible ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
        </label>
        {register && <small>Use at least 8 characters.</small>}
        {error && <div className="form-error" role="alert">{error}</div>}
        <button className="button primary" disabled={busy}>{busy && <LoaderCircle className="spin" size={16} />}{register ? 'Create account' : 'Sign in'}</button>
      </form>
      <div className="auth-actions">
        <button className="text-button" onClick={() => navigate(register ? '/login' : '/register')}>
          {register ? 'Already have an account? Sign in' : 'New to TaskFlow? Create an account'}
        </button>
        {demoMode && <button className="text-button" disabled={busy} onClick={demo}>Try a demo <ArrowRight size={15} /></button>}
      </div>
    </div>
  </main>;
}

function App() {
  const [state, setState] = useState(null);
  const [failure, setFailure] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [theme, setTheme] = useState(() => localStorage.getItem('taskflow:theme') === 'dark' ? 'dark' : 'light');
  const [toast, setToast] = useState(null);
  const location = useLocation();
  const navigate = useNavigate();
  const authRoute = ['/login', '/register'].includes(location.pathname);

  useEffect(() => {
    let current = true;
    session(location.pathname === '/').then(data => {
      if (current) setState(data);
    }).catch(error => {
      if (current) setFailure(error.message);
    });
    return () => { current = false; };
  }, [attempt]);

  useEffect(() => {
    localStorage.setItem('taskflow:theme', theme);
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(timer);
  }, [toast]);

  const notify = (message, error = false) => setToast({ message, error });
  const updateUser = user => setState(previous => ({ ...previous, user }));
  async function clearSession(destination, message, expired = false) {
    try {
      const response = expired ? await api('/auth/config') : await api('/auth/logout', { method: 'POST' });
      sessionStorage.setItem('taskflow:no-demo', '1');
      setState({ user: null, demoMode: response.demoMode });
      navigate(destination, { replace: true });
      notify(message, expired);
    } catch (error) {
      notify(error.message, true);
    }
  }

  const auth = <Auth key={location.pathname} register={location.pathname === '/register'} onAuth={updateUser} demoMode={state?.demoMode} />;
  let content;
  if (failure) {
    content = <main className="boot-screen"><Logo /><p role="alert">{failure}</p><button className="button primary" onClick={() => { setFailure(''); setAttempt(attempt + 1); }}>Try again</button></main>;
  } else if (!state) {
    content = <main className="boot-screen"><Logo /><span role="status"><LoaderCircle className="spin inline" size={18} /> Loading your workspace…</span></main>;
  } else if (!state.user) {
    content = authRoute ? auth : <Navigate to="/login" replace />;
  } else {
    content = <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="/login" element={<Navigate to="/dashboard" replace />} />
      <Route path="/register" element={<Navigate to="/dashboard" replace />} />
      <Route path="/*" element={<Workspace user={state.user} onUser={updateUser} theme={theme} setTheme={setTheme} notify={notify}
        logout={() => clearSession('/login', 'You’ve been signed out.')}
        register={() => clearSession('/register', 'Demo session ended.')}
        expire={() => clearSession('/login', 'Your session expired. Sign in again.', true)} />} />
    </Routes>;
  }
  return <>{content}{toast && <div className={'toast ' + (toast.error ? 'toast-error' : '')} role={toast.error ? 'alert' : 'status'}>
    {toast.error ? <CircleAlert size={19} /> : <Check size={19} />}{toast.message}
    <button className="icon-button" aria-label="Dismiss notification" onClick={() => setToast(null)}><X size={17} /></button>
  </div>}</>;
}

createRoot(document.getElementById('root')).render(<BrowserRouter><App /></BrowserRouter>);
