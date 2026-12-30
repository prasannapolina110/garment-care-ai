import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  CareAdviceResponse,
  FabricCategory,
  KnowledgeBaseStatusResponse,
  KnowledgeDocumentSummary,
  RetrievedSource,
} from '../src/types/care.ts';
import { GEMINI_MODEL, getGeminiClient } from './gemini.ts';

const STORE_DISPLAY_NAME = 'smart-garment-care-sdg12-rag';
const CORE_DOCS_DIR = path.resolve(process.cwd(), 'data/garment-care-docs');
const CUSTOM_DOCS_DIR = path.resolve(process.cwd(), 'data/custom-care-docs');
const STATE_FILE = path.resolve(process.cwd(), 'data/.file-search-state.json');

interface IndexedFileRecord {
  documentName: string;
  displayName: string;
  sha256: string;
  uploadedAt: string;
  source: 'core' | 'custom';
}

interface PersistedRagState {
  storeName: string | null;
  lastSyncedAt: string | null;
  indexedFiles: Record<string, IndexedFileRecord>;
}

export interface LocalDocument {
  id: string;
  fileName: string;
  filePath: string;
  title: string;
  category: string;
  reference: string;
  source: 'core' | 'custom';
  sizeBytes: number;
  sha256: string;
  content: string;
}

const CARE_SECTION_SCHEMA = {
  type: 'object',
  properties: {
    headline: { type: 'string', description: 'Short actionable headline for this care stage.' },
    keySetting: {
      type: 'string',
      description: 'Concise primary setting such as "20°C–30°C · Gentle cycle" or "Flat dry in shade".',
    },
    steps: {
      type: 'array',
      items: { type: 'string' },
      description: '3 to 5 specific, practical steps grounded in the retrieved textile documents.',
    },
  },
  required: ['headline', 'keySetting', 'steps'],
};

const CARE_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    overview: {
      type: 'string',
      description: 'Concise 2-3 sentence direct answer tailored to the fabric, composition, and user question.',
    },
    sdg12Impact: {
      type: 'string',
      description: '1-2 sentences tying this garment care approach to SDG 12 Responsible Consumption and Production.',
    },
    washing: CARE_SECTION_SCHEMA,
    drying: CARE_SECTION_SCHEMA,
    ironing: CARE_SECTION_SCHEMA,
    maintenance: CARE_SECTION_SCHEMA,
    safetyPrecautions: {
      type: 'array',
      items: { type: 'string' },
      description: '3 to 5 concrete fiber, heat, or chemical safety precautions relevant to this garment.',
    },
    sustainabilityTips: {
      type: 'array',
      items: { type: 'string' },
      description: '3 to 4 practical SDG 12 low-impact care and longevity habits.',
    },
    citedDocIds: {
      type: 'array',
      items: { type: 'string' },
      description: 'Exact Document ID values (e.g. cotton-care-guide, blended-fabrics-care) retrieved from File Search to support this answer.',
    },
  },
  required: [
    'overview',
    'sdg12Impact',
    'washing',
    'drying',
    'ironing',
    'maintenance',
    'safetyPrecautions',
    'sustainabilityTips',
    'citedDocIds',
  ],
};

function readState(): PersistedRagState {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STATE_FILE, 'utf-8')) as PersistedRagState;
      return {
        storeName: parsed.storeName ?? null,
        lastSyncedAt: parsed.lastSyncedAt ?? null,
        indexedFiles: parsed.indexedFiles ?? {},
      };
    }
  } catch {
    // Recreate state file if unreadable
  }
  return { storeName: null, lastSyncedAt: null, indexedFiles: {} };
}

function writeState(state: PersistedRagState): void {
  fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true });
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf-8');
}

function parseDocumentMeta(
  filePath: string,
  fileName: string,
  source: 'core' | 'custom'
): LocalDocument {
  const raw = fs.readFileSync(filePath, 'utf-8');
  const stats = fs.statSync(filePath);
  const sha256 = crypto.createHash('sha256').update(raw).digest('hex');

  const titleMatch = raw.match(/^#\s+(.+)$/m);
  const idMatch = raw.match(/^Document ID:\s*(.+)$/mi);
  const categoryMatch = raw.match(/^Category:\s*(.+)$/mi);
  const refMatch = raw.match(/^Standard Reference:\s*(.+)$/mi);

  const fallbackId = fileName
    .replace(/\.(md|txt)$/i, '')
    .replace(/^\d+-/, '')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-');

  return {
    id: (idMatch?.[1]?.trim() || fallbackId).toLowerCase(),
    fileName,
    filePath,
    title: titleMatch?.[1]?.trim() || fallbackId.replace(/-/g, ' '),
    category: categoryMatch?.[1]?.trim() || (source === 'custom' ? 'Custom Care Document' : 'Textile Care Guide'),
    reference: refMatch?.[1]?.trim() || (source === 'custom' ? 'User-Uploaded Garment Reference' : 'SDG 12 Care Library'),
    source,
    sizeBytes: stats.size,
    sha256,
    content: raw,
  };
}

export function listLocalDocuments(): LocalDocument[] {
  const docs: LocalDocument[] = [];
  const directories: Array<{ dir: string; source: 'core' | 'custom' }> = [
    { dir: CORE_DOCS_DIR, source: 'core' },
    { dir: CUSTOM_DOCS_DIR, source: 'custom' },
  ];

  for (const { dir, source } of directories) {
    if (!fs.existsSync(dir)) {
      continue;
    }
    const files = fs
      .readdirSync(dir)
      .filter((f) => /\.(md|txt)$/i.test(f))
      .sort();

    for (const fileName of files) {
      const fullPath = path.join(dir, fileName);
      if (fs.statSync(fullPath).isFile()) {
        docs.push(parseDocumentMeta(fullPath, fileName, source));
      }
    }
  }
  return docs;
}

export function getLocalDocumentById(docId: string): LocalDocument | undefined {
  const normalized = docId.trim().toLowerCase();
  return listLocalDocuments().find(
    (doc) => doc.id === normalized || doc.fileName.toLowerCase() === normalized
  );
}

export function getKnowledgeBaseStatus(): KnowledgeBaseStatusResponse {
  const state = readState();
  const docs = listLocalDocuments();

  const summaries: KnowledgeDocumentSummary[] = docs.map((doc) => {
    const indexed = state.indexedFiles[doc.id];
    const isFresh = Boolean(indexed && indexed.sha256 === doc.sha256);
    return {
      id: doc.id,
      fileName: doc.fileName,
      title: doc.title,
      category: doc.category,
      reference: doc.reference,
      source: doc.source,
      sizeBytes: doc.sizeBytes,
      indexed: isFresh,
      uploadedAt: indexed?.uploadedAt,
      documentResourceName: indexed?.documentName,
    };
  });

  return {
    storeName: state.storeName,
    storeDisplayName: STORE_DISPLAY_NAME,
    indexedCount: summaries.filter((s) => s.indexed).length,
    totalCount: summaries.length,
    lastSyncedAt: state.lastSyncedAt,
    documents: summaries,
  };
}

let activeSyncPromise: Promise<{ storeName: string; docs: LocalDocument[] }> | null = null;

async function waitForOperation(operationInput: unknown, maxWaitMs = 60000): Promise<unknown> {
  const ai = getGeminiClient();
  let operation = operationInput as { done?: boolean; error?: { message?: string } };
  const started = Date.now();

  while (!operation?.done) {
    if (Date.now() - started > maxWaitMs) {
      throw new Error('Timed out while indexing document in Gemini File Search.');
    }
    await new Promise((resolve) => setTimeout(resolve, 1500));
    operation = (await ai.operations.get({
      operation: operation as never,
    })) as { done?: boolean; error?: { message?: string } };
  }

  if (operation?.error?.message) {
    throw new Error(`File Search indexing failed: ${operation.error.message}`);
  }

  return operation;
}

async function resolveOrCreateStore(state: PersistedRagState): Promise<string> {
  const ai = getGeminiClient();

  if (state.storeName) {
    try {
      const existing = await ai.fileSearchStores.get({ name: state.storeName });
      if (existing?.name) {
        return existing.name;
      }
    } catch {
      // Fall through to search by display name or recreate
      state.storeName = null;
      state.indexedFiles = {};
    }
  }

  try {
    const pager = await ai.fileSearchStores.list({ config: { pageSize: 20 } });
    for await (const store of pager) {
      if (store.displayName === STORE_DISPLAY_NAME && store.name) {
        state.storeName = store.name;
        writeState(state);
        return store.name;
      }
    }
  } catch {
    // Proceed to create a fresh store
  }

  const created = await ai.fileSearchStores.create({
    config: { displayName: STORE_DISPLAY_NAME },
  });

  if (!created?.name) {
    throw new Error('Failed to create Gemini File Search store.');
  }

  state.storeName = created.name;
  state.indexedFiles = {};
  writeState(state);
  return created.name;
}

async function uploadSingleDocument(
  storeName: string,
  doc: LocalDocument,
  state: PersistedRagState
): Promise<void> {
  const ai = getGeminiClient();

  const uploadOp = await ai.fileSearchStores.uploadToFileSearchStore({
    fileSearchStoreName: storeName,
    file: doc.filePath,
    config: {
      mimeType: 'text/plain',
      displayName: `${doc.id} — ${doc.title}`,
      customMetadata: [
        { key: 'doc_id', stringValue: doc.id },
        { key: 'category', stringValue: doc.category.slice(0, 128) },
        { key: 'source', stringValue: doc.source },
      ],
    },
  });

  const finished = (await waitForOperation(uploadOp)) as {
    response?: { documentName?: string };
  };

  state.indexedFiles[doc.id] = {
    documentName: finished?.response?.documentName || doc.id,
    displayName: `${doc.id} — ${doc.title}`,
    sha256: doc.sha256,
    uploadedAt: new Date().toISOString(),
    source: doc.source,
  };
  state.lastSyncedAt = new Date().toISOString();
  writeState(state);
}

export async function ensureFileSearchStore(): Promise<{
  storeName: string;
  docs: LocalDocument[];
}> {
  if (activeSyncPromise) {
    return activeSyncPromise;
  }

  activeSyncPromise = (async () => {
    const state = readState();
    const docs = listLocalDocuments();
    const storeName = await resolveOrCreateStore(state);

    for (const doc of docs) {
      const existing = state.indexedFiles[doc.id];
      if (!existing || existing.sha256 !== doc.sha256) {
        await uploadSingleDocument(storeName, doc, state);
      }
    }

    state.lastSyncedAt = new Date().toISOString();
    writeState(state);

    return { storeName, docs };
  })();

  try {
    return await activeSyncPromise;
  } finally {
    activeSyncPromise = null;
  }
}

export async function addCustomDocument(params: {
  title: string;
  category: string;
  content: string;
}): Promise<KnowledgeDocumentSummary> {
  const safeSlug = params.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 38);

  if (!safeSlug) {
    const err = new Error('Please provide a descriptive document title.');
    (err as Error & { statusCode?: number }).statusCode = 400;
    throw err;
  }

  const docId = `custom-${safeSlug}-${Date.now().toString(36).slice(-4)}`;
  const fileName = `${docId}.md`;
  fs.mkdirSync(CUSTOM_DOCS_DIR, { recursive: true });
  const filePath = path.join(CUSTOM_DOCS_DIR, fileName);

  const formattedMarkdown = `# ${params.title.trim()}
Document ID: ${docId}
Category: ${params.category.trim() || 'Custom Care Document'}
Standard Reference: User-Uploaded Garment Reference

${params.content.trim()}
`;

  fs.writeFileSync(filePath, formattedMarkdown, 'utf-8');
  const doc = parseDocumentMeta(filePath, fileName, 'custom');

  const state = readState();
  const storeName = await resolveOrCreateStore(state);
  await uploadSingleDocument(storeName, doc, state);

  return {
    id: doc.id,
    fileName: doc.fileName,
    title: doc.title,
    category: doc.category,
    reference: doc.reference,
    source: doc.source,
    sizeBytes: doc.sizeBytes,
    indexed: true,
    uploadedAt: state.indexedFiles[doc.id]?.uploadedAt,
    documentResourceName: state.indexedFiles[doc.id]?.documentName,
  };
}

interface ParsedModelPayload {
  overview?: string;
  sdg12Impact?: string;
  washing?: { headline?: string; keySetting?: string; steps?: string[] };
  drying?: { headline?: string; keySetting?: string; steps?: string[] };
  ironing?: { headline?: string; keySetting?: string; steps?: string[] };
  maintenance?: { headline?: string; keySetting?: string; steps?: string[] };
  safetyPrecautions?: string[];
  sustainabilityTips?: string[];
  citedDocIds?: string[];
}

function parseJsonPayload(rawText: string): ParsedModelPayload {
  const trimmed = rawText.trim();
  if (!trimmed) {
    throw new Error('The model returned an empty response. Please try again.');
  }

  try {
    return JSON.parse(trimmed) as ParsedModelPayload;
  } catch {
    const fenced = trimmed.match(/```json\s*([\s\S]*?)\s*```/i) || trimmed.match(/(\{[\s\S]*\})/);
    if (fenced?.[1]) {
      return JSON.parse(fenced[1]) as ParsedModelPayload;
    }
    throw new Error('Unable to parse structured garment care response from Gemini.');
  }
}

function matchDocFromCitation(
  fileNameOrSource: string | undefined,
  docs: LocalDocument[]
): LocalDocument | undefined {
  if (!fileNameOrSource) return undefined;
  const hay = fileNameOrSource.toLowerCase();
  return docs.find(
    (doc) =>
      hay.includes(doc.id.toLowerCase()) ||
      hay.includes(doc.fileName.toLowerCase()) ||
      hay.includes(doc.title.toLowerCase())
  );
}

function isBadRequestError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const e = error as { status?: number; code?: number; message?: string };
  if (e.status === 400 || e.code === 400) return true;
  const msg = (e.message || '').toLowerCase();
  return msg.includes('response_format') || msg.includes('invalid_argument');
}

export async function queryCareAssistant(params: {
  fabric: FabricCategory;
  composition: string;
  question: string;
}): Promise<CareAdviceResponse> {
  const ai = getGeminiClient();
  const { storeName, docs } = await ensureFileSearchStore();

  const docCatalog = docs
    .map((d) => `- ${d.id}: "${d.title}" (${d.category})`)
    .join('\n');

  const systemInstruction = `You are the Smart Garment Care Assistant, built around UN Sustainable Development Goal 12 (Responsible Consumption and Production).

Always use the file_search tool to retrieve relevant textile care standards, safety precautions, and SDG 12 sustainability practices from the indexed knowledge base before answering.

Core reasoning rules:
1. Ground every washing, drying, ironing, maintenance, and safety recommendation in the retrieved File Search documents.
2. For blended fabrics or multi-fiber compositions, apply the Dominant + Most-Delicate Fiber Principle: set temperature, detergent chemistry, and ironing heat according to the most delicate fiber present, and apply microfiber-capture guidance whenever any synthetic percentage (polyester, nylon, acrylic, elastane/spandex) appears.
3. Explicitly warn against dangerous chemical or thermal combinations (e.g., bleach + vinegar/ammonia, enzymes on silk/wool, high-heat irons on polyester/elastane).
4. Tailor the overview and step-by-step advice directly to the user's exact question and composition.
5. In citedDocIds, list only exact Document IDs from the indexed library that supported your answer:
${docCatalog}
6. Never claim guarantees beyond what textile care guidelines support; remind the user to double-check structured linings or care labels when uncertain.
7. Output concise, crisp, scannable JSON matching the requested schema.`;

  const userPrompt = `Fabric Category: ${params.fabric}
Declared Fabric Composition: ${params.composition}
User Question: ${params.question}

Search the indexed garment care knowledge base via file_search and provide a complete, practical care guide tailored to this garment.`;

  let interaction: {
    output_text?: string;
    steps?: Array<{
      type?: string;
      content?: Array<{
        type?: string;
        text?: string;
        annotations?: Array<{
          type?: string;
          file_name?: string;
          source?: string;
        }>;
      }>;
    }>;
  };

  try {
    interaction = await ai.interactions.create({
      model: GEMINI_MODEL,
      input: userPrompt,
      system_instruction: systemInstruction,
      tools: [
        {
          type: 'file_search',
          file_search_store_names: [storeName],
          top_k: 6,
        },
      ],
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: CARE_RESPONSE_SCHEMA,
      },
      store: false,
    });
  } catch (err) {
    // Some model+tool pairings reject strict JSON response_format alongside file_search.
    // Retry once using prompt-guided JSON while keeping live Gemini File Search active.
    if (!isBadRequestError(err)) {
      throw err;
    }
    interaction = await ai.interactions.create({
      model: GEMINI_MODEL,
      input: `${userPrompt}\n\nReturn ONLY a valid JSON object matching these keys: overview (string), sdg12Impact (string), washing/drying/ironing/maintenance (each { headline, keySetting, steps[] }), safetyPrecautions (string[]), sustainabilityTips (string[]), citedDocIds (string[]).`,
      system_instruction: systemInstruction,
      tools: [
        {
          type: 'file_search',
          file_search_store_names: [storeName],
          top_k: 6,
        },
      ],
      store: false,
    });
  }

  let rawText = interaction.output_text ?? '';
  if (!rawText && interaction.steps) {
    rawText = interaction.steps
      .filter((s) => s.type === 'model_output')
      .flatMap((s) => s.content ?? [])
      .filter((c) => c.type === 'text' && c.text)
      .map((c) => c.text)
      .join('');
  }

  const parsed = parseJsonPayload(rawText);

  let fileSearchUsed = false;
  const sourceMap = new Map<string, RetrievedSource>();

  for (const step of interaction.steps ?? []) {
    if (step.type === 'file_search_call' || step.type === 'file_search_result') {
      fileSearchUsed = true;
    }
    if (step.type === 'model_output') {
      for (const block of step.content ?? []) {
        for (const ann of block.annotations ?? []) {
          if (ann.type === 'file_citation') {
            fileSearchUsed = true;
            const matched = matchDocFromCitation(ann.file_name || ann.source, docs);
            if (matched && !sourceMap.has(matched.id)) {
              sourceMap.set(matched.id, {
                docId: matched.id,
                title: matched.title,
                category: matched.category,
                reference: matched.reference,
                citationType: 'file_citation',
                excerpt: ann.source && ann.source !== matched.fileName ? ann.source.slice(0, 220) : undefined,
              });
            }
          }
        }
      }
    }
  }

  for (const docId of parsed.citedDocIds ?? []) {
    const matched = docs.find((d) => d.id === docId.trim().toLowerCase());
    if (matched && !sourceMap.has(matched.id)) {
      sourceMap.set(matched.id, {
        docId: matched.id,
        title: matched.title,
        category: matched.category,
        reference: matched.reference,
        citationType: 'indexed_reference',
      });
    }
  }

  const ensureSection = (
    sec: { headline?: string; keySetting?: string; steps?: string[] } | undefined,
    fallbackTitle: string
  ) => ({
    headline: sec?.headline?.trim() || fallbackTitle,
    keySetting: sec?.keySetting?.trim() || 'Follow garment care label',
    steps: Array.isArray(sec?.steps) ? sec.steps.filter(Boolean) : [],
  });

  return {
    fabric: params.fabric,
    composition: params.composition,
    question: params.question,
    overview: parsed.overview?.trim() || 'Care recommendations generated from retrieved textile guides.',
    sdg12Impact:
      parsed.sdg12Impact?.trim() ||
      'Gentle, low-temperature care extends garment lifespan and reduces water, energy, and textile waste under SDG 12.',
    washing: ensureSection(parsed.washing, 'Washing Guidance'),
    drying: ensureSection(parsed.drying, 'Drying Guidance'),
    ironing: ensureSection(parsed.ironing, 'Ironing & Steaming'),
    maintenance: ensureSection(parsed.maintenance, 'Long-Term Maintenance'),
    safetyPrecautions: Array.isArray(parsed.safetyPrecautions)
      ? parsed.safetyPrecautions.filter(Boolean)
      : [],
    sustainabilityTips: Array.isArray(parsed.sustainabilityTips)
      ? parsed.sustainabilityTips.filter(Boolean)
      : [],
    sources: Array.from(sourceMap.values()),
    ragMetadata: {
      storeName,
      fileSearchUsed,
      model: GEMINI_MODEL,
      retrievedAt: new Date().toISOString(),
    },
  };
}
