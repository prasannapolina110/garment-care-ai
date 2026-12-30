import { RefreshCw, Upload, Loader2, AlertCircle, Check } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { KnowledgeBaseStatusResponse } from '../types/care';

interface KnowledgeBaseSectionProps {
  knowledgeBase: KnowledgeBaseStatusResponse | null;
  loading: boolean;
  onRefresh: () => Promise<void>;
  onOpenDocument: (docId: string) => void;
  onKnowledgeBaseChange: (next: KnowledgeBaseStatusResponse) => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export function KnowledgeBaseSection({
  knowledgeBase,
  loading,
  onRefresh,
  onOpenDocument,
  onKnowledgeBaseChange,
}: KnowledgeBaseSectionProps) {
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [showUploadForm, setShowUploadForm] = useState(false);
  const [docTitle, setDocTitle] = useState('');
  const [docCategory, setDocCategory] = useState('Custom Care Label');
  const [docContent, setDocContent] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);

  const handleSync = async () => {
    setSyncing(true);
    setSyncError(null);
    setSyncMessage(null);
    try {
      const res = await fetch('/api/knowledge-base/sync', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not sync Gemini File Search store.');
      }
      onKnowledgeBaseChange(data as KnowledgeBaseStatusResponse);
      setSyncMessage(
        `Synced ${data.indexedCount} of ${data.totalCount} documents to Gemini File Search.`
      );
    } catch (err: unknown) {
      setSyncError(err instanceof Error ? err.message : 'Sync failed.');
    } finally {
      setSyncing(false);
    }
  };

  const handleUpload = async (e: FormEvent) => {
    e.preventDefault();
    setUploading(true);
    setUploadError(null);
    setUploadSuccess(null);
    try {
      const res = await fetch('/api/knowledge-base/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: docTitle,
          category: docCategory,
          content: docContent,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not upload document to File Search.');
      }
      onKnowledgeBaseChange(data.knowledgeBase as KnowledgeBaseStatusResponse);
      setUploadSuccess(`Indexed "${data.document.title}" into Gemini File Search.`);
      setDocTitle('');
      setDocContent('');
      setShowUploadForm(false);
      await onRefresh();
    } catch (err: unknown) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <section id="knowledge-base" className="border-t border-sage-200 bg-surface py-16 md:py-20">
      <div className="mx-auto max-w-6xl px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-sage-200">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-forest-800">
              Server-Side RAG · Gemini File Search
            </p>
            <h2 className="mt-2 font-serif text-3xl font-medium tracking-tight text-forest-950">
              Indexed Garment Care Knowledge Base
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-ink-600">
              Every recommendation is retrieved from these curated textile standards and safety
              documents stored server-side in a Gemini File Search store. Click any document to
              read the full reference text, or add your own garment care guide.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                setShowUploadForm((prev) => !prev);
                setUploadError(null);
                setUploadSuccess(null);
              }}
              className="inline-flex items-center gap-2 rounded-md border border-sage-300 bg-surface px-4 py-2 text-sm font-medium text-forest-950 transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-forest-900 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="h-4 w-4 shrink-0" />
              {showUploadForm ? 'Close Form' : 'Add Document'}
            </button>
            <button
              type="button"
              onClick={handleSync}
              disabled={syncing}
              className="inline-flex items-center gap-2 rounded-md bg-forest-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-forest-800 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-forest-900 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className={`h-4 w-4 shrink-0 ${syncing ? 'animate-spin' : ''}`} />
              {syncing ? 'Syncing...' : 'Sync Store'}
            </button>
          </div>
        </div>

        {(syncMessage || syncError || uploadSuccess) && (
          <div className="mt-5 space-y-2">
            {syncMessage && (
              <div className="flex items-center gap-2 text-sm text-forest-900">
                <Check className="h-4 w-4 shrink-0 text-forest-700" />
                <span>{syncMessage}</span>
              </div>
            )}
            {uploadSuccess && (
              <div className="flex items-center gap-2 text-sm text-forest-900">
                <Check className="h-4 w-4 shrink-0 text-forest-700" />
                <span>{uploadSuccess}</span>
              </div>
            )}
            {syncError && (
              <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
                <span>{syncError}</span>
              </div>
            )}
          </div>
        )}

        {showUploadForm && (
          <form
            onSubmit={handleUpload}
            className="mt-6 rounded-md border border-sage-200 bg-canvas p-6 space-y-4"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="kb-title"
                  className="block text-sm font-medium text-ink-900 mb-1.5"
                >
                  Document title
                </label>
                <input
                  id="kb-title"
                  type="text"
                  required
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  placeholder="e.g., Cashmere Knitwear Brand Care Guide"
                  className="w-full rounded-md border border-sage-300 bg-surface px-3.5 py-2 text-sm text-ink-900 placeholder:text-ink-500/70 focus:border-forest-800 focus:outline-none focus:ring-2 focus:ring-forest-800/15"
                />
              </div>
              <div>
                <label
                  htmlFor="kb-category"
                  className="block text-sm font-medium text-ink-900 mb-1.5"
                >
                  Category
                </label>
                <input
                  id="kb-category"
                  type="text"
                  value={docCategory}
                  onChange={(e) => setDocCategory(e.target.value)}
                  placeholder="e.g., Brand Care Label"
                  className="w-full rounded-md border border-sage-300 bg-surface px-3.5 py-2 text-sm text-ink-900 placeholder:text-ink-500/70 focus:border-forest-800 focus:outline-none focus:ring-2 focus:ring-forest-800/15"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="kb-content"
                className="block text-sm font-medium text-ink-900 mb-1.5"
              >
                Document text (washing, drying, ironing, or fiber instructions)
              </label>
              <textarea
                id="kb-content"
                required
                rows={4}
                value={docContent}
                onChange={(e) => setDocContent(e.target.value)}
                placeholder="Paste garment care instructions, manufacturer notes, or sustainable laundering guidelines..."
                className="w-full rounded-md border border-sage-300 bg-surface px-3.5 py-2.5 text-sm text-ink-900 placeholder:text-ink-500/70 focus:border-forest-800 focus:outline-none focus:ring-2 focus:ring-forest-800/15"
              />
            </div>

            {uploadError && (
              <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-900">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
                <span>{uploadError}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowUploadForm(false)}
                className="rounded-md px-4 py-2 text-sm font-medium text-ink-600 hover:text-ink-900 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={uploading}
                className="inline-flex items-center gap-2 rounded-md bg-forest-900 px-4 py-2 text-sm font-medium text-white hover:bg-forest-800 disabled:opacity-60 cursor-pointer"
              >
                {uploading && <Loader2 className="h-4 w-4 animate-spin" />}
                {uploading ? 'Indexing...' : 'Upload & Index'}
              </button>
            </div>
          </form>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-500">
          <span className="tabular-nums">
            {knowledgeBase
              ? `${knowledgeBase.indexedCount} / ${knowledgeBase.totalCount} indexed in store`
              : loading
                ? 'Loading archive...'
                : 'Archive ready'}
          </span>
          {knowledgeBase?.storeName && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{knowledgeBase.storeName}</span>
            </>
          )}
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-sage-200 text-xs font-medium text-ink-500">
                <th className="py-3 pr-4">Document</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Size</th>
                <th className="py-3 px-4">Index state</th>
                <th className="py-3 pl-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sage-100">
              {(knowledgeBase?.documents ?? []).map((doc) => (
                <tr key={doc.id} className="transition-colors hover:bg-canvas">
                  <td className="py-3.5 pr-4">
                    <div className="font-medium text-ink-900">{doc.title}</div>
                    <div className="mt-0.5 font-mono text-xs text-ink-500">{doc.id}</div>
                  </td>
                  <td className="py-3.5 px-4 text-ink-600">{doc.category}</td>
                  <td className="py-3.5 px-4 font-mono text-xs text-ink-500 tabular-nums">
                    {formatBytes(doc.sizeBytes)}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-ink-600">
                    {doc.indexed ? 'Indexed' : 'Ready to sync'}
                  </td>
                  <td className="py-3.5 pl-4 text-right">
                    <button
                      type="button"
                      onClick={() => onOpenDocument(doc.id)}
                      className="text-xs font-medium text-forest-800 hover:text-forest-950 hover:underline underline-offset-4 whitespace-nowrap cursor-pointer"
                    >
                      Read document
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
