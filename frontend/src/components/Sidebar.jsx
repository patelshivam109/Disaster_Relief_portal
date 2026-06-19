function formatTime(date) {
  if (!date) return '';
  return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

const Icon = ({ children }) => <span className="icon" aria-hidden="true">{children}</span>;

export default function Sidebar({
  sessions,
  activeSessionId,
  setActiveSessionId,
  onNewChat,
  activeView,
  setActiveView,
  user,
  onLogout,
  onDeleteSession,
  theme,
  onToggleTheme,
}) {
  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="logo">
          <div className="logo-icon">OM</div>
          <div className="logo-text">
            <div className="logo-title">OpsMind AI</div>
            <div className="logo-subtitle">Knowledge operations</div>
          </div>
        </div>

        <button className="btn-new-chat" onClick={onNewChat} id="btn-new-chat">
          <Icon>+</Icon>
          New Chat
        </button>

        <div className="sidebar-signal" aria-hidden="true">
          <div>
            <span>Index health</span>
            <strong>Operational</strong>
          </div>
          <div className="signal-bars">
            <i />
            <i />
            <i />
            <i />
          </div>
        </div>
      </div>

      <nav className="sidebar-nav" aria-label="Main navigation">
        <button
          className={`nav-btn ${activeView === 'chat' ? 'active' : ''}`}
          onClick={() => setActiveView('chat')}
          id="nav-chat"
        >
          <Icon>Q</Icon>
          Chat Assistant
        </button>
        <button
          className={`nav-btn ${activeView === 'admin' ? 'active' : ''}`}
          onClick={() => setActiveView('admin')}
          id="nav-admin"
        >
          <Icon>KB</Icon>
          Knowledge Base
        </button>
      </nav>

      <div className="sidebar-history">
        {sessions.length > 0 ? (
          <>
            <div className="history-label">Recent Chats</div>
            {sessions.map((session) => (
              <div
                key={session.id}
                className={`history-item ${session.id === activeSessionId ? 'active' : ''}`}
                onClick={() => {
                  setActiveSessionId(session.id);
                  setActiveView('chat');
                }}
              >
                <span className="history-item-icon">Q</span>
                <span className="history-item-text">{session.title}</span>
                <span className="history-item-time">{formatTime(session.createdAt)}</span>
                <button
                  className="btn-delete-chat"
                  title="Delete chat"
                  id={`btn-delete-chat-${session.id}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteSession(session.id);
                  }}
                >
                  x
                </button>
              </div>
            ))}
          </>
        ) : (
          <div className="history-empty">
            No chats yet. Start with a question.
          </div>
        )}
      </div>

      <div className="sidebar-footer">
        <button
          type="button"
          className="theme-toggle sidebar-theme-toggle"
          onClick={onToggleTheme}
          aria-label={`Switch to ${theme === 'night' ? 'day' : 'night'} mode`}
        >
          <span className="theme-toggle-track">
            <span className="theme-toggle-thumb" />
          </span>
          <span className="theme-toggle-label">{theme === 'night' ? 'Night mode' : 'Day mode'}</span>
        </button>

        <div className="status-badge">
          <div className="status-dot" />
          <span>Retrieval pipeline active</span>
        </div>

        {user && (
          <div className="sidebar-user">
            <div className="sidebar-user-avatar">
              {user.name ? user.name.charAt(0).toUpperCase() : '?'}
            </div>
            <div className="sidebar-user-info">
              <div className="sidebar-user-name">{user.name}</div>
              <div className="sidebar-user-email">{user.email}</div>
            </div>
            <button
              className="btn-logout"
              onClick={onLogout}
              id="btn-logout"
              title="Sign out"
            >
              Exit
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
