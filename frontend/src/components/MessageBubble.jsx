import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import SourceCitation from './SourceCitation';

function formatTime(date) {
  return new Date(date).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export default function MessageBubble({ message }) {
  const isUser = message.role === 'user';
  const isStreaming = message.streaming;

  return (
    <div className={`message ${isUser ? 'user' : 'assistant'}`}>
      <div className="message-avatar">
        {isUser ? 'You' : 'AI'}
      </div>

      <div className="message-content">
        {message.thinking && !message.content && (
          <div className="thinking-bubble">
            <div className="thinking-dots" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
            <span>{message.statusText || 'Searching the knowledge base'}</span>
          </div>
        )}

        {message.content && (
          <div className={`message-bubble ${isStreaming ? 'streaming-cursor' : ''}`}>
            {isUser ? (
              <span>{message.content}</span>
            ) : (
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {message.content}
              </ReactMarkdown>
            )}
          </div>
        )}

        {!isUser && !isStreaming && message.sources && message.sources.length > 0 && (
          <SourceCitation sources={message.sources} />
        )}

        {message.timestamp && (
          <div className="message-time">{formatTime(message.timestamp)}</div>
        )}
      </div>
    </div>
  );
}
