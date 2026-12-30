import type { FabricCategory } from '../types/care';

export interface FabricOption {
  id: FabricCategory;
  shortLabel: string;
  fiberFamily: string;
  defaultComposition: string;
  compositionExamples: string[];
  sampleQuestions: string[];
  summary: string;
}

export const FABRIC_IMAGES = {
  hero: '/src/assets/images/hero_sustainable_wardrobe_1798629303037.jpg',
  cottonLinen: '/src/assets/images/fabric_cotton_linen_1798629304741.jpg',
  silkWool: '/src/assets/images/fabric_silk_wool_1798629304857.jpg',
  polyesterBlend: '/src/assets/images/fabric_polyester_blend_1798629305739.jpg',
  sdgLaundry: '/src/assets/images/sdg_garment_care_1798629305902.jpg',
} as const;

export const FABRIC_OPTIONS: FabricOption[] = [
  {
    id: 'Cotton',
    shortLabel: 'Cotton',
    fiberFamily: 'Natural cellulose',
    defaultComposition: '100% Organic Cotton',
    compositionExamples: ['100% Organic Cotton', '98% Cotton, 2% Elastane', '100% Combed Cotton'],
    sampleQuestions: [
      'How do I prevent shrinking and fading on a dark cotton shirt?',
      'Is oxygen bleach safe for brightening yellowed white cotton?',
    ],
    summary: 'Breathable plant cellulose favoring cold gentle washing and shaded air drying.',
  },
  {
    id: 'Polyester',
    shortLabel: 'Polyester',
    fiberFamily: 'Synthetic polymer',
    defaultComposition: '100% Recycled Polyester',
    compositionExamples: ['100% Polyester', '100% Recycled Polyester (rPET)', '88% Polyester, 12% Elastane'],
    sampleQuestions: [
      'How should I reduce microfiber shedding and odor on activewear?',
      'Can I iron creases out of a pleated polyester skirt safely?',
    ],
    summary: 'Quick-drying synthetic requiring cold liquid cycles and microfiber capture bags.',
  },
  {
    id: 'Silk',
    shortLabel: 'Silk',
    fiberFamily: 'Animal protein',
    defaultComposition: '100% Mulberry Silk',
    compositionExamples: ['100% Mulberry Silk', '100% Silk Charmeuse', '100% Tussah Silk'],
    sampleQuestions: [
      'How do I hand wash and dry a mulberry silk blouse without water spots?',
      'Why should biological enzyme detergents never touch silk?',
    ],
    summary: 'Delicate protein filament requiring pH-neutral hand washing and zero wringing.',
  },
  {
    id: 'Wool',
    shortLabel: 'Wool',
    fiberFamily: 'Keratin protein',
    defaultComposition: '100% Merino Wool',
    compositionExamples: ['100% Merino Wool', '100% Cashmere', '100% Lambswool'],
    sampleQuestions: [
      'How often should I wash a merino sweater and how do I stop felting?',
      'What is the safest way to remove pills and store wool for summer?',
    ],
    summary: 'Naturally odor-resistant knitwear preserved by airing, flat drying, and cool care.',
  },
  {
    id: 'Linen',
    shortLabel: 'Linen',
    fiberFamily: 'Flax bast fiber',
    defaultComposition: '100% European Flax Linen',
    compositionExamples: ['100% Linen', '100% European Flax Linen', '100% Garment-Dyed Linen'],
    sampleQuestions: [
      'How can I soften stiff linen shirts and iron deep creases safely?',
      'Should I skip fabric softener when washing dyed linen trousers?',
    ],
    summary: 'High-strength flax fiber that softens over time when washed cool and pressed damp.',
  },
  {
    id: 'Blended Fabrics',
    shortLabel: 'Blended Fabrics',
    fiberFamily: 'Multi-fiber weave',
    defaultComposition: '65% Cotton, 35% Polyester',
    compositionExamples: [
      '65% Cotton, 35% Polyester',
      '70% Wool, 30% Silk',
      '55% Linen, 45% Cotton',
      '60% Wool, 40% Polyester',
    ],
    sampleQuestions: [
      'How do I balance washing and ironing for a 65% cotton, 35% polyester shirt?',
      'What precautions apply to a 70% wool, 30% silk knit sweater?',
    ],
    summary: 'Governed by the most delicate fiber for heat and chemistry, plus microfiber care.',
  },
];

export const FABRIC_MAP: Record<FabricCategory, FabricOption> = FABRIC_OPTIONS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<FabricCategory, FabricOption>
);
