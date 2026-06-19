import { useState } from 'react';

export default function SourceCitation({ sources }) {
  const [expanded, setExpanded] = useState(null);

  if (!sources || sources.length === 0) return null;

  return (
    <div className="sources-section">
      <div className="sources-label">
        Sources ({sources.length})
      </div>

      <div className="sources-grid">
        {sources.map((source) => (
          <button
            key={source.index}
            type="button"
            className="source-card"
            onClick={() => setExpanded(source)}
            title="View full excerpt"
          >
            <div className="source-card-icon">PDF</div>
            <div className="source-card-body">
              <div className="source-card-title">{source.sourceFile}</div>
              <div className="source-card-meta">Page {source.pageNumber}</div>
              {source.text && (
                <div className="source-card-preview">{source.text}</div>
              )}
              {source.score !== undefined && (
                <div className="source-score-badge">
                  {(source.score * 100).toFixed(0)}% match
                </div>
              )}
            </div>
          </button>
        ))}
      </div>

      {expanded && (
        <div className="source-expanded" onClick={() => setExpanded(null)}>
          <div
            className="source-expanded-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="source-expanded-header">
              <div>
                <div className="source-expanded-title">{expanded.sourceFile}</div>
                <div className="source-expanded-meta">
                  Page {expanded.pageNumber} / Source #{expanded.index}
                  {expanded.score !== undefined && (
                    <span className="source-expanded-score">
                      {(expanded.score * 100).toFixed(0)}% relevance
                    </span>
                  )}
                </div>
              </div>
              <button
                className="btn-close"
                onClick={() => setExpanded(null)}
                aria-label="Close"
              >
                x
              </button>
            </div>

            <div className="source-expanded-text">
              {expanded.text || 'No preview available.'}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
