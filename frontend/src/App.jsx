import { useState, useEffect, useCallback } from 'react';
import Sidebar from './components/Sidebar';
import ChatInterface from './components/ChatInterface';
import AdminPanel from './components/AdminPanel';
import AuthPage from './components/AuthPage';
import { fetchCurrentUser } from './services/api';
import './index.css';

const SESSIONS_KEY = 'opsmind_chat_sessions';
const THEME_KEY = 'opsmind_theme';
const PRELOADER_DURATION = 2300;

function loadSessions() {
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return parsed.map((s) => ({
      ...s,
      createdAt: new Date(s.createdAt),
      messages: s.messages.map((m) => ({
        ...m,
        timestamp: m.timestamp ? new Date(m.timestamp) : new Date(),
      })),
    }));
  } catch {
    return [];
  }
}

function loadUser() {
  try {
    const raw = localStorage.getItem('opsmind_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function loadTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'day' || saved === 'night') return saved;
  } catch {}
  return 'night';
}

function AppPreloader() {
  return (
    <div className="preloader" role="status" aria-live="polite" aria-label="Loading OpsMind AI">
      <div className="preloader-grid" aria-hidden="true" />
      <div className="preloader-glow preloader-glow-one" aria-hidden="true" />
      <div className="preloader-glow preloader-glow-two" aria-hidden="true" />

      <div className="preloader-core">
        <div className="preloader-orbit preloader-orbit-one" />
        <div className="preloader-orbit preloader-orbit-two" />
        <div className="preloader-node preloader-node-one" />
        <div className="preloader-node preloader-node-two" />
        <div className="preloader-mark">
          <span>OM</span>
        </div>
      </div>

      <div className="preloader-copy">
        <div className="preloader-kicker">OpsMind AI</div>
        <h1>Preparing your knowledge workspace</h1>
        <p>Index signals, citations, and retrieval paths are coming online.</p>
      </div>

      <div className="preloader-console" aria-hidden="true">
        <div className="preloader-console-row">
          <span>Boot sequence</span>
          <strong>Active</strong>
        </div>
        <div className="preloader-console-row">
          <span>Source graph</span>
          <strong>Mapped</strong>
        </div>
        <div className="preloader-console-row">
          <span>Answer engine</span>
          <strong>Ready</strong>
        </div>
      </div>

      <div className="preloader-progress" aria-hidden="true">
        <div className="preloader-progress-fill" />
      </div>
    </div>
  );
}

export default function App() {
  const [isBooting, setIsBooting] = useState(true);
  const [isAuthChecking, setIsAuthChecking] = useState(true);
  const [theme, setTheme] = useState(loadTheme);
  const [user, setUser] = useState(loadUser);
  const [sessions, setSessions] = useState(loadSessions);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [activeView, setActiveView] = useState('chat');
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    const timer = setTimeout(() => setIsBooting(false), PRELOADER_DURATION);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    let mounted = true;

    const checkAuth = async () => {
      const token = localStorage.getItem('opsmind_token');

      if (!token) {
        if (mounted) {
          setUser(null);
          setIsAuthChecking(false);
        }
        return;
      }

      try {
        const data = await fetchCurrentUser();
        if (!mounted) return;
        setUser(data.user);
        localStorage.setItem('opsmind_user', JSON.stringify(data.user));
      } catch {
        if (!mounted) return;
        localStorage.removeItem('opsmind_token');
        localStorage.removeItem('opsmind_user');
        setUser(null);
      } finally {
        if (mounted) {
          setIsAuthChecking(false);
        }
      }
    };

    checkAuth();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((current) => (current === 'night' ? 'day' : 'night'));
  }, []);

  const addToast = useCallback((type, message) => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const handleNewChat = useCallback(() => {
    setActiveSessionId(null);
    setActiveView('chat');
  }, []);

  const handleLogin = (userData) => {
    setUser(userData);
  };

  const handleLogout = () => {
    localStorage.removeItem('opsmind_token');
    localStorage.removeItem('opsmind_user');
    localStorage.removeItem(SESSIONS_KEY);
    setUser(null);
    setSessions([]);
    setActiveSessionId(null);
    setActiveView('chat');
  };

  const handleDeleteSession = (sessionId) => {
    setSessions((prev) => {
      const updated = prev.filter((s) => s.id !== sessionId);
      localStorage.setItem('opsmind_chat_sessions', JSON.stringify(updated));
      return updated;
    });
    if (activeSessionId === sessionId) {
      setActiveSessionId(null);
    }
  };

  if (isBooting || isAuthChecking) {
    return <AppPreloader />;
  }

  // Show auth page if not logged in
  if (!user) {
    return (
      <div className="app-landing">
        <AuthPage onLogin={handleLogin} theme={theme} onToggleTheme={toggleTheme} />
      </div>
    );
  }

  return (
    <div className="app-layout app-landing">
      <Sidebar
        sessions={sessions}
        activeSessionId={activeSessionId}
        setActiveSessionId={setActiveSessionId}
        onNewChat={handleNewChat}
        activeView={activeView}
        setActiveView={setActiveView}
        user={user}
        onLogout={handleLogout}
        onDeleteSession={handleDeleteSession}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      <div className="main-area">
        {activeView === 'chat' ? (
          <ChatInterface
            sessions={sessions}
            setSessions={setSessions}
            activeSessionId={activeSessionId}
            setActiveSessionId={setActiveSessionId}
          />
        ) : (
          <AdminPanel addToast={addToast} user={user} />
        )}
      </div>

      {/* Toast Notifications */}
      <div className="toast-container">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast ${toast.type}`}>
            <span>{toast.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
