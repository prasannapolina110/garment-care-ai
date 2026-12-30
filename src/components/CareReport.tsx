import {
  Droplets,
  Wind,
  Flame,
  ShieldAlert,
  Sparkles,
  Wrench,
  BookOpen,
  Check,
  Copy,
  AlertCircle,
  Loader2,
  Leaf,
} from 'lucide-react';
import { useState } from 'react';
import type { CareAdviceResponse, CareSection } from '../types/care';

interface CareReportProps {
  result: CareAdviceResponse | null;
  loading: boolean;
  loadingStage: string;
  error: string | null;
  onRetry: () => void;
  onOpenDocument: (docId: string) => void;
}

function formatReportPlainText(result: CareAdviceResponse): string {
  const formatStage = (label: string, section: CareSection) =>
    `${label} (${section.keySetting})\n${section.headline}\n${section.steps.map((s) => `- ${s}`).join('\n')}`;

  return [
    `Smart Garment Care Report — ${result.fabric} (${result.composition})`,
    `Question: ${result.question}`,
    '',
    `Overview: ${result.overview}`,
    `SDG 12 Impact: ${result.sdg12Impact}`,
    '',
    formatStage('Washing', result.washing),
    '',
    formatStage('Drying', result.drying),
    '',
    formatStage('Ironing & Steaming', result.ironing),
    '',
    formatStage('Long-Term Maintenance', result.maintenance),
    '',
    'Safety Precautions',
    ...result.safetyPrecautions.map((s) => `- ${s}`),
    '',
    'Sustainable Practices',
    ...result.sustainabilityTips.map((s) => `- ${s}`),
    '',
    `Retrieved Sources: ${result.sources.map((s) => `${s.title} (${s.docId})`).join('; ')}`,
  ].join('\n');
}

function CareStageCard({
  label,
  icon,
  section,
}: {
  label: string;
  icon: React.ReactNode;
  section: CareSection;
}) {
  return (
    <section className="flex flex-col border border-sage-200 bg-surface p-5 rounded-md">
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-sage-100">
        <div className="flex items-center gap-2 text-forest-900">
          {icon}
          <h4 className="text-sm font-semibold">{label}</h4>
        </div>
        <span className="font-mono text-xs text-ink-500 text-right">{section.keySetting}</span>
      </div>
      <p className="mt-3 text-sm font-medium text-ink-900">{section.headline}</p>
      <ul className="mt-2.5 space-y-2 text-sm leading-relaxed text-ink-600">
        {section.steps.map((step, idx) => (
          <li key={idx} className="flex items-start gap-2.5">
            <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-forest-700" aria-hidden="true" />
            <span>{step}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function CareReport({
  result,
  loading,
  loadingStage,
  error,
  onRetry,
  onOpenDocument,
}: CareReportProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(formatReportPlainText(result));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[520px] flex-col justify-center border border-sage-200 bg-surface rounded-md p-8 md:p-10">
        <div className="max-w-md space-y-5">
          <div className="flex items-center gap-3 text-forest-900">
            <Loader2 className="h-5 w-5 animate-spin shrink-0" />
            <h3 className="font-serif text-xl font-medium">Preparing grounded care guidance</h3>
          </div>
          <p className="text-sm leading-relaxed text-ink-600">{loadingStage}</p>
          <div className="space-y-3 pt-2">
            <div className="h-3 w-full rounded bg-surface-muted animate-pulse" />
            <div className="h-3 w-5/6 rounded bg-surface-muted animate-pulse" />
            <div className="h-3 w-2/3 rounded bg-surface-muted animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[360px] flex-col justify-center border border-red-200 bg-surface rounded-md p-8">
        <div className="max-w-lg space-y-4">
          <div className="flex items-center gap-2.5 text-red-800">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <h3 className="font-serif text-xl font-medium">Unable to generate care report</h3>
          </div>
          <p className="text-sm leading-relaxed text-ink-600">{error}</p>
          <div>
            <button
              type="button"
              onClick={onRetry}
              className="rounded-md bg-forest-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-forest-800 focus-visible:outline-2 focus-visible:outline-forest-900 cursor-pointer"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="flex min-h-[520px] flex-col justify-between border border-sage-200 bg-surface rounded-md p-8 md:p-10">
        <div className="space-y-4 max-w-xl">
          <p className="text-xs font-medium text-forest-800">
            Grounded Care Report · Awaiting question
          </p>
          <h3 className="font-serif text-2xl font-medium tracking-tight text-forest-950">
            Ask a care question to generate a tailored garment protocol
          </h3>
          <p className="text-sm leading-relaxed text-ink-600">
            Select a fabric category, refine the exact fiber composition from your care label, and
            submit a question. The server searches our indexed textile standards through Gemini File
            Search before generating each recommendation.
          </p>
        </div>

        <dl className="mt-10 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5 border-t border-sage-200 pt-6">
          <div>
            <dt className="text-sm font-semibold text-ink-900">Washing &amp; Drying</dt>
            <dd className="mt-1 text-xs leading-relaxed text-ink-500">
              Water temperature, cycle agitation, detergent chemistry, and shrinkage-safe drying.
            </dd>
          </div>
          <div>
            <dt className="text-sm font-semibold text-ink-900">Ironing &amp; Steaming</dt>
            <dd className="mt-1 text-xs leading-relaxed text-ink-500">
              Lowest-fiber heat ceiling, reverse pressing, and synthetic melt prevention.
            </dd>
          </div>
          <div>
            <dt className="text-sm font-semibold text-ink-900">Maintenance &amp; Repair</dt>
            <dd className="mt-1 text-xs leading-relaxed text-ink-500">
              Wash cadence, pilling control, seasonal storage, and longevity care.
            </dd>
          </div>
          <div>
            <dt className="text-sm font-semibold text-ink-900">Safety &amp; Sources</dt>
            <dd className="mt-1 text-xs leading-relaxed text-ink-500">
              Chemical mixing warnings paired with clickable File Search document citations.
            </dd>
          </div>
        </dl>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="border border-sage-200 bg-surface rounded-md p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-sage-200">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-ink-500">
              <span className="font-medium text-forest-900">{result.fabric}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{result.composition}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {result.sources.length}{' '}
                {result.sources.length === 1 ? 'source cited' : 'sources cited'}
              </span>
            </div>
            <h3 className="font-serif text-2xl font-medium tracking-tight text-forest-950">
              {result.question}
            </h3>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-md border border-sage-200 bg-surface px-3 py-1.5 text-xs font-medium text-ink-900 transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-forest-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-forest-800" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-ink-500" />
                Copy Report
              </>
            )}
          </button>
        </div>

        <p className="mt-5 text-[15px] leading-relaxed text-ink-900 max-w-prose">
          {result.overview}
        </p>

        <div className="mt-5 flex items-start gap-2.5 rounded-md bg-sage-100/70 px-4 py-3 text-sm leading-relaxed text-forest-950">
          <Leaf className="mt-0.5 h-4 w-4 shrink-0 text-forest-800" aria-hidden="true" />
          <p>
            <strong className="font-semibold">SDG 12 Note:</strong> {result.sdg12Impact}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <CareStageCard
          label="Washing"
          icon={<Droplets className="h-4 w-4 shrink-0" aria-hidden="true" />}
          section={result.washing}
        />
        <CareStageCard
          label="Drying"
          icon={<Wind className="h-4 w-4 shrink-0" aria-hidden="true" />}
          section={result.drying}
        />
        <CareStageCard
          label="Ironing & Steaming"
          icon={<Flame className="h-4 w-4 shrink-0" aria-hidden="true" />}
          section={result.ironing}
        />
        <CareStageCard
          label="Maintenance"
          icon={<Wrench className="h-4 w-4 shrink-0" aria-hidden="true" />}
          section={result.maintenance}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="rounded-md border border-amber-200 bg-amber-50/70 p-5">
          <div className="flex items-center gap-2 pb-3 border-b border-amber-200/70 text-amber-950">
            <ShieldAlert className="h-4 w-4 shrink-0 text-amber-800" aria-hidden="true" />
            <h4 className="text-sm font-semibold">Safety Precautions</h4>
          </div>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-amber-950/90">
            {result.safetyPrecautions.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <span
                  className="mt-2 h-1 w-1 shrink-0 rounded-full bg-amber-800"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-md border border-sage-200 bg-surface-muted/70 p-5">
          <div className="flex items-center gap-2 pb-3 border-b border-sage-200 text-forest-950">
            <Sparkles className="h-4 w-4 shrink-0 text-forest-800" aria-hidden="true" />
            <h4 className="text-sm font-semibold">Responsible Consumption Habits</h4>
          </div>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-ink-600">
            {result.sustainabilityTips.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <span
                  className="mt-2 h-1 w-1 shrink-0 rounded-full bg-forest-800"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="rounded-md border border-sage-200 bg-surface p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-sage-200">
          <div className="flex items-center gap-2 text-forest-950">
            <BookOpen className="h-4 w-4 shrink-0 text-forest-800" aria-hidden="true" />
            <h4 className="text-sm font-semibold">Retrieved Document Sources</h4>
          </div>
          <span className="text-xs text-ink-500">
            {result.ragMetadata.fileSearchUsed
              ? 'Retrieved via Gemini File Search'
              : 'Referenced from indexed archive'}
          </span>
        </div>

        {result.sources.length === 0 ? (
          <p className="mt-4 text-sm text-ink-500">
            No direct document citations were returned for this query. Always verify against the
            physical garment care label.
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-sage-100">
            {result.sources.map((src) => (
              <li key={src.docId}>
                <button
                  type="button"
                  onClick={() => onOpenDocument(src.docId)}
                  className="group flex w-full items-start justify-between gap-4 py-3 text-left transition-colors hover:text-forest-900 cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink-900 group-hover:text-forest-900 group-hover:underline underline-offset-4">
                      {src.title}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-500">
                      {src.category} · {src.reference} ·{' '}
                      <span className="font-mono">{src.docId}</span>
                    </p>
                    {src.excerpt && (
                      <p className="mt-1 text-xs italic text-ink-500 line-clamp-2">
                        &ldquo;{src.excerpt}&rdquo;
                      </p>
                    )}
                  </div>
                  <span className="text-xs font-medium text-forest-800 whitespace-nowrap shrink-0 mt-0.5">
                    Read source
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
