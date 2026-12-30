export type FabricCategory =
  | 'Cotton'
  | 'Polyester'
  | 'Silk'
  | 'Wool'
  | 'Linen'
  | 'Blended Fabrics';

export interface CareSection {
  headline: string;
  keySetting: string;
  steps: string[];
}

export interface RetrievedSource {
  docId: string;
  title: string;
  category: string;
  reference: string;
  citationType: 'file_citation' | 'indexed_reference';
  excerpt?: string;
}

export interface CareAdviceResponse {
  fabric: FabricCategory;
  composition: string;
  question: string;
  overview: string;
  sdg12Impact: string;
  washing: CareSection;
  drying: CareSection;
  ironing: CareSection;
  maintenance: CareSection;
  safetyPrecautions: string[];
  sustainabilityTips: string[];
  sources: RetrievedSource[];
  ragMetadata: {
    storeName: string;
    fileSearchUsed: boolean;
    model: string;
    retrievedAt: string;
  };
}

export interface KnowledgeDocumentSummary {
  id: string;
  fileName: string;
  title: string;
  category: string;
  reference: string;
  source: 'core' | 'custom';
  sizeBytes: number;
  indexed: boolean;
  uploadedAt?: string;
  documentResourceName?: string;
}

export interface KnowledgeBaseStatusResponse {
  storeName: string | null;
  storeDisplayName: string;
  indexedCount: number;
  totalCount: number;
  lastSyncedAt: string | null;
  documents: KnowledgeDocumentSummary[];
}

export interface CareHistoryEntry {
  id: string;
  timestamp: string;
  fabric: FabricCategory;
  composition: string;
  question: string;
  response: CareAdviceResponse;
}
