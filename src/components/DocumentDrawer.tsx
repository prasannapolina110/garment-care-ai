import { X, FileText, Loader2, AlertCircle } from 'lucide-react';
import { useEffect, useState } from 'react';

interface DocumentDetail {
  id: string;
  fileName: string;
  title: string;
  category: string;
  reference: string;
  source: 'core' | 'custom';
  sizeBytes: number;
  content: string;
}

interface DocumentDrawerProps {
  docId: string | null;
  onClose: () => void;
}

function renderMarkdownBlock(line: string, index: number) {
  const trimmed = line.trim();
  if (!trimmed) {
    return <div key={index} className="h-3" />;
  }
  if (trimmed.startsWith('# ')) {
    return (
      <h3 key={index} className="font-serif text-xl font-medium text-forest-950 pt-2 pb-1">
        {trimmed.slice(2)}
      </h3>
    );
  }
  if (trimmed.startsWith('## ')) {
    return (
      <h4
        key={index}
        className="font-serif text-base font-medium text-forest-900 pt-5 pb-1 border-b border-sage-200"
      >
        {trimmed.slice(3)}
      </h4>
    );
  }
  if (trimmed.startsWith('### ')) {
    return (
      <h5 key={index} className="text-sm font-semibold text-ink-900 pt-3 pb-0.5">
        {trimmed.slice(4)}
      </h5>
    );
  }
  if (trimmed.startsWith('- ')) {
    const item = trimmed.slice(2);
    const boldMatch = item.match(/^\*\*(.+?)\*\*:\s*(.*)$/);
    if (boldMatch) {
      return (
        <li key={index} className="ml-4 list-disc text-sm leading-relaxed text-ink-600 pl-1">
          <strong className="font-semibold text-ink-900">{boldMatch[1]}:</strong> {boldMatch[2]}
        </li>
      );
    }
    return (
      <li key={index} className="ml-4 list-disc text-sm leading-relaxed text-ink-600 pl-1">
        {item.replace(/\*\*(.+?)\*\*/g, '$1')}
      </li>
    );
  }
  return (
    <p key={index} className="text-sm leading-relaxed text-ink-600">
      {trimmed.replace(/\*\*(.+?)\*\*/g, '$1')}
    </p>
  );
}

export function DocumentDrawer({ docId, onClose }: DocumentDrawerProps) {
  const [doc, setDoc] = useState<DocumentDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!docId) {
      setDoc(null);
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch(`/api/knowledge-base/doc/${encodeURIComponent(docId)}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Could not load document.');
        }
        if (!cancelled) {
          setDoc(data as DocumentDetail);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load source document.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [docId]);

  useEffect(() => {
    if (!docId) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [docId, onClose]);

  if (!docId) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-forest-950/35 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Source Document Viewer"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-xl flex-col bg-surface shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-sage-200 px-6 py-5">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-ink-500">
              <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="font-mono">{doc?.id || docId}</span>
              {doc && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{doc.source === 'custom' ? 'Uploaded document' : 'Core archive'}</span>
                </>
              )}
            </div>
            <h2 className="mt-1 font-serif text-xl font-medium text-forest-950 truncate">
              {doc?.title || 'Loading source document...'}
            </h2>
            {doc && (
              <p className="mt-0.5 text-xs text-ink-500">
                {doc.category} · {doc.reference}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close document viewer"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-ink-600 transition-colors hover:bg-surface-muted hover:text-forest-950 focus-visible:outline-2 focus-visible:outline-forest-900 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6">
          {loading && (
            <div className="flex items-center gap-3 py-12 text-sm text-ink-600">
              <Loader2 className="h-4 w-4 animate-spin text-forest-800" />
              <span>Loading indexed reference text...</span>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-3 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-900">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
              <span>{error}</span>
            </div>
          )}

          {!loading && !error && doc && (
            <article className="space-y-1.5 max-w-prose">
              {doc.content
                .split('\n')
                .filter(
                  (line) =>
                    !line.startsWith('Document ID:') &&
                    !line.startsWith('Category:') &&
                    !line.startsWith('Standard Reference:')
                )
                .map((line, i) => renderMarkdownBlock(line, i))}
            </article>
          )}
        </div>
      </div>
    </div>
  );
}
