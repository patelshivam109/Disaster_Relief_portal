import { useState } from 'react';
import axios from 'axios';

const FEATURES = [
  {
    metric: '01',
    title: 'Grounded responses',
    desc: 'Answers stay attached to uploaded SOPs, policies, and internal documents.',
  },
  {
    metric: '02',
    title: 'Fast document operations',
    desc: 'Admins can upload PDFs, monitor indexing, and keep the knowledge base clean.',
  },
  {
    metric: '03',
    title: 'Role-aware workspace',
    desc: 'Employees query approved content while admins retain control over the corpus.',
  },
];

const ACTIVITY = [
  { label: 'Policy index', value: '98%', tone: 'blue' },
  { label: 'Citations ready', value: '1,284', tone: 'teal' },
  { label: 'Avg answer time', value: '1.6s', tone: 'amber' },
];

export default function AuthPage({ onLogin, theme, onToggleTheme }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);

  const resetForm = (nextMode) => {
    setMode(nextMode);
    setError('');
    setForm({ name: '', email: '', password: '' });
  };

  const handleChange = (e) => {
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload = mode === 'login'
        ? { email: form.email, password: form.password }
        : { name: form.name, email: form.email, password: form.password };
      const { data } = await axios.post(endpoint, payload);
      localStorage.setItem('opsmind_token', data.token);
      localStorage.setItem('opsmind_user', JSON.stringify(data.user));
      onLogin(data.user);
    } catch (err) {
      setError(err?.response?.data?.error || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <button
        type="button"
        className="theme-toggle auth-theme-toggle"
        onClick={onToggleTheme}
        aria-label={`Switch to ${theme === 'night' ? 'day' : 'night'} mode`}
      >
        <span className="theme-toggle-track">
          <span className="theme-toggle-thumb" />
        </span>
        <span className="theme-toggle-label">{theme === 'night' ? 'Night' : 'Day'}</span>
      </button>
      <div className="auth-ambient auth-ambient-one" />
      <div className="auth-ambient auth-ambient-two" />
      <section className="auth-shell">
        <div className="auth-brand-panel">
          <div className="auth-logo-row">
            <div className="logo-icon">OM</div>
            <div>
              <div className="logo-title">OpsMind AI</div>
              <div className="logo-subtitle">Knowledge operations</div>
            </div>
          </div>

          <div className="auth-copy">
            <div className="eyebrow">Source-backed operations assistant</div>
            <h1>Find the right procedure before work slows down.</h1>
            <p>
              A focused workspace for querying internal SOPs, reviewing cited
              answers, and managing the PDFs that power them.
            </p>
          </div>

          <div className="auth-command-center" aria-hidden="true">
            <div className="command-topbar">
              <span />
              <span />
              <span />
              <strong>Knowledge Pulse</strong>
            </div>
            <div className="command-grid">
              <div className="command-card command-card-large">
                <div className="command-label">Live retrieval trace</div>
                <div className="trace-stack">
                  <i style={{ '--w': '76%' }} />
                  <i style={{ '--w': '92%' }} />
                  <i style={{ '--w': '58%' }} />
                  <i style={{ '--w': '84%' }} />
                </div>
                <div className="scan-line" />
              </div>
              {ACTIVITY.map((item) => (
                <div key={item.label} className={`command-card command-${item.tone}`}>
                  <div className="command-value">{item.value}</div>
                  <div className="command-label">{item.label}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="auth-feature-list">
            {FEATURES.map((feature) => (
              <div key={feature.title} className="auth-feature">
                <div className="auth-feature-index">{feature.metric}</div>
                <div>
                  <div className="auth-feature-title">{feature.title}</div>
                  <div className="auth-feature-desc">{feature.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="auth-card">
          <div className="auth-tabs">
            <button
              id="tab-login"
              className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
              onClick={() => resetForm('login')}
              type="button"
            >
              Sign In
            </button>
            <button
              id="tab-register"
              className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
              onClick={() => resetForm('register')}
              type="button"
            >
              Create Account
            </button>
          </div>

          <div className="auth-heading">
            <h2>{mode === 'login' ? 'Welcome back' : 'Create your workspace access'}</h2>
            <p>{mode === 'login' ? 'Sign in to continue to OpsMind AI.' : 'Use your work details to get started.'}</p>
          </div>

          {error && <div className="auth-error">{error}</div>}

          <form onSubmit={handleSubmit} className="auth-form" id="auth-form">
            {mode === 'register' && (
              <div className="form-field">
                <label htmlFor="auth-name">Full Name</label>
                <input
                  id="auth-name"
                  type="text"
                  name="name"
                  placeholder="Jane Smith"
                  value={form.name}
                  onChange={handleChange}
                  required
                  autoComplete="name"
                />
              </div>
            )}

            <div className="form-field">
              <label htmlFor="auth-email">Work Email</label>
              <input
                id="auth-email"
                type="email"
                name="email"
                placeholder="you@company.com"
                value={form.email}
                onChange={handleChange}
                required
                autoComplete="email"
              />
            </div>

            <div className="form-field">
              <label htmlFor="auth-password">Password</label>
              <div className="password-row">
                <input
                  id="auth-password"
                  type={showPass ? 'text' : 'password'}
                  name="password"
                  placeholder={mode === 'register' ? 'Minimum 6 characters' : 'Enter your password'}
                  value={form.password}
                  onChange={handleChange}
                  required
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPass((v) => !v)}
                  tabIndex={-1}
                >
                  {showPass ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <button type="submit" className="auth-submit" disabled={loading} id="auth-submit">
              {loading
                ? (mode === 'login' ? 'Signing in...' : 'Creating account...')
                : (mode === 'login' ? 'Sign In' : 'Create Account')}
            </button>
          </form>

          <p className="auth-switch">
            {mode === 'login' ? 'No account?' : 'Have an account?'}
            {' '}
            <button
              id="auth-switch"
              className="auth-link"
              onClick={() => resetForm(mode === 'login' ? 'register' : 'login')}
              type="button"
            >
              {mode === 'login' ? 'Create one' : 'Sign in'}
            </button>
          </p>
        </div>
      </section>
    </main>
  );
}
