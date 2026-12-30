import { useState, useRef } from 'react';
import { Header } from './components/Header';
import { CareReport } from './components/CareReport';
import { KnowledgeBaseSection } from './components/KnowledgeBaseSection';
import { DocumentDrawer } from './components/DocumentDrawer';
import type { CareAdviceResponse, KnowledgeBaseStatusResponse } from './types/care';

const MOCK_KB: KnowledgeBaseStatusResponse = {
  indexedCount: 3,
  totalCount: 3,
  storeName: 'garment-care-store',
  documents: [
    { id: 'DOC-001', title: 'Textile Care Standards Guide', category: 'Care Guide', sizeBytes: 4200, indexed: true },
    { id: 'DOC-002', title: 'Silk & Wool Delicate Care', category: 'Fabric Guide', sizeBytes: 3100, indexed: true },
    { id: 'DOC-003', title: 'Stain Removal Safety Notes', category: 'Safety', sizeBytes: 2800, indexed: true },
  ],
} as KnowledgeBaseStatusResponse;

function makeResult(fabric: string, stain: string): CareAdviceResponse {
  const q = `How do I remove ${stain} stain from ${fabric}?`;
  const base = {
    fabric, composition: '100% Cotton', question: q,
    overview: `${fabric} lo ${stain} stain ki cold water ye safest. Hot water tho stain fix ayipothundi, anduke mundu cold rinse cheyali.`,
    sdg12Impact: 'Cold wash + spot treatment tho water, electricity save avuthundi, garment life peruguthundi. Idi SDG 12 - Responsible Consumption ki help chesthundi.',
    safetyPrecautions: ['Bleach + vinegar kalapakandi', 'Hot water tho direct ga kadagakandi', 'Label ni mundu chadavandi'],
    sustainabilityTips: ['Full load tho matrame wash cheyandi', 'Cold water lo wash cheste energy save avuthundi', 'Air dry cheste garment life peruguthundi'],
    sources: [{ title: 'Textile Care Standards Guide', docId: 'DOC-001', category: 'Care Guide', reference: 'Section 4.2', excerpt: 'Cold water is recommended for stain pre-treatment.' }],
    ragMetadata: { fileSearchUsed: false },
  };
  const mk = (keySetting: string, headline: string, steps: string[]) => ({ keySetting, headline, steps });
  if (fabric === 'Silk Saree') {
    return { ...base, composition: '100% Silk', overview: 'Silk chala delicate. Rub cheyakandi, dab matrame cheyandi. Dry clean ye safest option.', washing: mk('Cold / Dry Clean', 'Dab only, no rubbing', ['Cold water + mild silk shampoo tho dab cheyandi', 'Rub cheyakandi']), drying: mk('Shade / Flat', 'Direct sunlight vaddu', ['Shade lo aarapeyandi']), ironing: mk('Low Heat', 'Ulta nundi iron cheyandi', ['Low heat lo iron cheyandi']), maintenance: mk('Dry Clean', 'Long life kosam', ['Frequent wash vaddu']) };
  }
  if (fabric === 'Wool Sweater') {
    return { ...base, composition: '100% Wool', washing: mk('Cold Hand Wash', 'Twist cheyakandi', ['Cold water lo wool shampoo tho dab cheyandi']), drying: mk('Flat Dry', 'Hanger vaddu', ['Flat ga aarapeyandi']), ironing: mk('Steam Only', 'Direct iron vaddu', ['Steam matrame vadandi']), maintenance: mk('Seasonal', 'Moth protection', ['Fold chesi pettandi']) };
  }
  return { ...base, washing: mk('Cold Water, Gentle', 'Cold rinse first', ['Cold water lo 15 min nabettandi', 'Mild detergent tho gentle wash cheyandi']), drying: mk('Shade / Air Dry', 'Sunlight ok', ['Shade lo aarapeyandi']), ironing: mk('Medium Heat', 'Ulta nundi', ['Medium heat lo iron cheyandi']), maintenance: mk('Regular', 'Colour kosam', ['Ulta chesi wash cheyandi']) };
}

export default function App() {
  const [fabric, setFabric] = useState('Cotton T-Shirt');
  const [stain, setStain] = useState('Coffee');
  const [result, setResult] = useState<CareAdviceResponse | null>(null);
  const [kb, setKb] = useState<KnowledgeBaseStatusResponse>(MOCK_KB);
  const [openDocId, setOpenDocId] = useState<string | null>(null);
  const studioRef = useRef<HTMLDivElement>(null);

  return (
    <div id="top" className="min-h-screen bg-canvas">
      <Header onStartConsultation={() => studioRef.current?.scrollIntoView({ behavior: 'smooth' })} />
      <main className="mx-auto max-w-6xl px-6">
        <div ref={studioRef} id="care-studio" className="py-8">
          <div className="rounded-md border border-sage-200 bg-surface p-6 md:p-8">
            <h2 className="font-serif text-2xl font-medium text-forest-950">Care Studio</h2>
            <p className="mt-1 text-sm text-ink-600">Garment ni, stain ni select chesi advice teesukondi.</p>
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium">Garment Type</label>
                <select value={fabric} onChange={(e) => setFabric(e.target.value)} className="mt-1 w-full rounded-md border border-sage-200 bg-surface px-3 py-2.5">
                  <option>Cotton T-Shirt</option><option>Shirt</option><option>Silk Saree</option><option>Denim Jeans</option><option>Wool Sweater</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-medium">Stain Type</label>
                <select value={stain} onChange={(e) => setStain(e.target.value)} className="mt-1 w-full rounded-md border border-sage-200 bg-surface px-3 py-2.5">
                  <option>Coffee</option><option>Oil</option><option>Ink</option><option>Turmeric</option><option>None</option>
                </select>
              </div>
            </div>
            <button onClick={() => setResult(makeResult(fabric, stain))} className="mt-5 w-full rounded-md bg-forest-900 px-4 py-3 text-sm font-medium text-white hover:bg-forest-800 cursor-pointer">
              Get Care Advice
            </button>
          </div>
          <div className="mt-6">
            <CareReport result={result} loading={false} loadingStage="" error={null} onRetry={() => setResult(makeResult(fabric, stain))} onOpenDocument={(id) => setOpenDocId(id)} />
          </div>
        </div>
      </main>

      <KnowledgeBaseSection
        knowledgeBase={kb}
        loading={false}
        onRefresh={async () => {}}
        onOpenDocument={(id) => setOpenDocId(id)}
        onKnowledgeBaseChange={(next) => setKb(next)}
      />

      <DocumentDrawer docId={openDocId} onClose={() => setOpenDocId(null)} />
    </div>
  );
}