import { useState, useRef, useEffect, useCallback } from 'react';
import MessageBubble from './MessageBubble';
import { sendChatMessage } from '../services/api';

const SUGGESTIONS = [
  { icon: '01', title: 'Refund Process', sub: 'Process, approvals, and customer notes', query: 'How do I process a refund?' },
  { icon: '02', title: 'Leave Policy', sub: 'Entitlements, limits, and exceptions', query: 'What is the annual leave policy?' },
  { icon: '03', title: 'Data Security', sub: 'Sensitive data handling rules', query: 'What is the data security and handling policy?' },
  { icon: '04', title: 'Onboarding Steps', sub: 'Tasks for new employee setup', query: 'What are the steps in the employee onboarding process?' },
];

const STORAGE_KEY = 'opsmind_chat_sessions';

function saveSessions(sessions) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
}

export default function ChatInterface({ sessions, setSessions, activeSessionId, setActiveSessionId }) {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);
  const abortRef = useRef(null);

  const activeSession = sessions.find((s) => s.id === activeSessionId);
  const messages = activeSession?.messages || [];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleInput = (e) => {
    setInput(e.target.value);
    const ta = textareaRef.current;
    if (ta) {
      ta.style.height = 'auto';
      ta.style.height = `${Math.min(ta.scrollHeight, 180)}px`;
    }
  };

  const sendMessage = useCallback(async (queryText) => {
    const query = (queryText || input).trim();
    if (!query || isLoading) return;

    setInput('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';

    let sessionId = activeSessionId;
    if (!sessionId) {
      sessionId = `session_${Date.now()}`;
      const newSession = {
        id: sessionId,
        title: query.slice(0, 44) + (query.length > 44 ? '...' : ''),
        createdAt: new Date(),
        messages: [],
      };
      setSessions((prev) => {
        const updated = [newSession, ...prev];
        saveSessions(updated);
        return updated;
      });
      setActiveSessionId(sessionId);
    }

    const userMsg = {
      id: `msg_${Date.now()}`,
      role: 'user',
      content: query,
      timestamp: new Date(),
    };

    const aiMsgId = `msg_${Date.now() + 1}`;
    const aiThinkingMsg = {
      id: aiMsgId,
      role: 'assistant',
      content: '',
      thinking: true,
      statusText: 'Searching the knowledge base',
      timestamp: new Date(),
      sources: [],
    };

    setSessions((prev) => {
      const updated = prev.map((s) => {
        if (s.id !== sessionId) return s;
        const title = s.messages.length === 0
          ? query.slice(0, 44) + (query.length > 44 ? '...' : '')
          : s.title;
        return { ...s, messages: [...s.messages, userMsg, aiThinkingMsg], title };
      });
      saveSessions(updated);
      return updated;
    });

    setIsLoading(true);

    const chatHistory = messages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    let fullText = '';

    const abort = sendChatMessage(query, chatHistory, {
      onStatus: (statusText) => {
        setSessions((prev) =>
          prev.map((s) =>
            s.id === sessionId
              ? {
                  ...s,
                  messages: s.messages.map((m) =>
                    m.id === aiMsgId ? { ...m, statusText } : m
                  ),
                }
              : s
          )
        );
      },

      onChunk: (text) => {
        fullText += text;
        setSessions((prev) =>
          prev.map((s) =>
            s.id === sessionId
              ? {
                  ...s,
                  messages: s.messages.map((m) =>
                    m.id === aiMsgId
                      ? { ...m, content: fullText, thinking: false, streaming: true }
                      : m
                  ),
                }
              : s
          )
        );
      },

      onSources: (sources) => {
        setSessions((prev) =>
          prev.map((s) =>
            s.id === sessionId
              ? {
                  ...s,
                  messages: s.messages.map((m) =>
                    m.id === aiMsgId ? { ...m, sources } : m
                  ),
                }
              : s
          )
        );
      },

      onDone: () => {
        setSessions((prev) => {
          const updated = prev.map((s) =>
            s.id === sessionId
              ? {
                  ...s,
                  messages: s.messages.map((m) =>
                    m.id === aiMsgId
                      ? { ...m, streaming: false, thinking: false }
                      : m
                  ),
                }
              : s
          );
          saveSessions(updated);
          return updated;
        });
        setIsLoading(false);
      },

      onError: (errorMsg) => {
        setSessions((prev) => {
          const updated = prev.map((s) =>
            s.id === sessionId
              ? {
                  ...s,
                  messages: s.messages.map((m) =>
                    m.id === aiMsgId
                      ? {
                          ...m,
                          content: `**Error:** ${errorMsg}`,
                          thinking: false,
                          streaming: false,
                        }
                      : m
                  ),
                }
              : s
          );
          saveSessions(updated);
          return updated;
        });
        setIsLoading(false);
      },
    });

    abortRef.current = abort;
  }, [input, isLoading, activeSessionId, messages, setSessions, setActiveSessionId]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="chat-area">
      <div className="chat-header">
        <div>
          <div className="chat-header-title">OpsMind AI Assistant</div>
          <div className="chat-header-sub">Ask anything about your company SOPs</div>
        </div>
        <div className="chat-header-badges">
          <span className="badge badge-blue">Gemini 2.5 Flash</span>
          <span className="badge badge-purple">Cited answers</span>
        </div>
      </div>

      <div className="messages-container">
        {messages.length === 0 ? (
          <div className="empty-state">
            <div className="empty-orbit" aria-hidden="true">
              <span className="orbit-ring orbit-ring-one" />
              <span className="orbit-ring orbit-ring-two" />
              <span className="orbit-node orbit-node-one" />
              <span className="orbit-node orbit-node-two" />
              <div className="empty-state-icon">OM</div>
            </div>
            <div className="empty-kicker">Ask. Verify. Act.</div>
            <h2>Turn every SOP into an answer engine.</h2>
            <p>
              OpsMind searches your internal procedures, extracts the useful
              answer, and keeps the evidence visible so teams can move faster.
            </p>
            <div className="empty-metrics" aria-hidden="true">
              <span><strong>RAG</strong> pipeline</span>
              <span><strong>PDF</strong> citations</span>
              <span><strong>Live</strong> streaming</span>
            </div>
            <div className="suggestion-grid">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s.title}
                  type="button"
                  className="suggestion-card"
                  onClick={() => sendMessage(s.query)}
                >
                  <span className="s-icon">{s.icon}</span>
                  <span className="s-title">{s.title}</span>
                  <span className="s-sub">{s.sub}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <MessageBubble key={msg.id} message={msg} />
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="chat-input-area">
        <div className="chat-input-wrapper">
          <textarea
            ref={textareaRef}
            className="chat-textarea"
            placeholder="Ask about a policy, procedure, or process..."
            value={input}
            onChange={handleInput}
            onKeyDown={handleKeyDown}
            rows={1}
            disabled={isLoading}
            id="chat-input"
          />
          <div className="chat-input-actions">
            <button
              className="btn-send"
              onClick={() => sendMessage()}
              disabled={isLoading || !input.trim()}
              id="btn-send-message"
              title="Send message"
            >
              {isLoading ? <span className="spin">...</span> : 'Send'}
            </button>
          </div>
        </div>
        <div className="input-hint">
          Press <strong>Enter</strong> to send / <strong>Shift+Enter</strong> for new line
        </div>
      </div>
    </div>
  );
}
