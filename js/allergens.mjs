// EU Commission Regulation (EU) 2023/1545 (80 active Annex III fragrance allergens) & UK-GB 24 active list
// Plus EU-banned classic substances (Lilial / Lyral) and common 1223/2009 Art. 33 preservative INCI catalog

export const UK_GB_ALLERGENS_24 = [
  'Amyl Cinnamal', 'Benzyl Alcohol', 'Cinnamyl Alcohol', 'Citral',
  'Eugenol', 'Hydroxycitronellal', 'Isoeugenol', 'Amylcinnamyl Alcohol',
  'Benzyl Salicylate', 'Cinnamal', 'Coumarin', 'Geraniol',
  'Anise Alcohol', 'Benzyl Cinnamate', 'Farnesol', 'Linalool',
  'Benzyl Benzoate', 'Citronellol', 'Hexyl Cinnamal', 'Limonene',
  'Methyl 2-Octynoate', 'Alpha-Isomethyl Ionone',
  'Evernia Prunastri Extract', 'Evernia Furfuracea Extract'
];

export const EU_2023_1545_ADDED_56 = [
  'Pinus Mugo', 'Pinus Pumila', 'Cedrus Atlantica Oil/Extract', 'Turpentine',
  'Alpha-Terpinene', 'Terpinolene', 'Myroxylon Pereirae Oil/Extract', 'Rose Ketones',
  '3-Propylidenephthalide', 'Lippia Citriodora Absolute', 'Methyl Salicylate', 'Acetyl Cedrene',
  'Amyl Salicylate', 'Anethole', 'Benzaldehyde', 'Camphor',
  'Beta-Caryophyllene', 'Carvone', 'Dimethyl Phenethyl Acetate', 'Hexadecanolactone',
  'Hexamethylindanopyran', 'Linalyl Acetate', 'Menthol', 'Trimethylcyclopentenyl Methylisopentenol',
  'Salicylaldehyde', 'Santalol', 'Sclareol', 'Terpineol',
  'Tetramethyl Acetyloctahydronaphthalenes', 'Trimethylbenzenepropanol', 'Vanillin', 'Cananga Odorata Oil/Extract',
  'Cinnamomum Cassia Leaf Oil', 'Cinnamomum Zeylanicum Bark Oil', 'Citrus Aurantium Flower Oil', 'Citrus Aurantium Peel Oil',
  'Citrus Aurantium Bergamia Peel Oil', 'Citrus Limon Peel Oil', 'Lemongrass Oil', 'Eucalyptus Globulus Oil',
  'Eugenia Caryophyllus Oil', 'Jasmine Oil/Extract', 'Juniperus Virginiana Oil', 'Laurus Nobilis Leaf Oil',
  'Lavandula Oil/Extract', 'Mentha Piperita Oil', 'Mentha Viridis Leaf Oil', 'Narcissus Extract',
  'Pelargonium Graveolens Flower Oil', 'Pogostemon Cablin Oil', 'Rose Flower Oil/Extract', 'Santalum Album Oil',
  'Eugenyl Acetate', 'Geranyl Acetate', 'Isoeugenyl Acetate', 'Pinene'
];

// Total EU-EEA active Annex III fragrance allergen list under (EU) 2023/1545: 24 + 56 = 80 entries
export const EU_2023_1545_ALLERGENS_80 = [...UK_GB_ALLERGENS_24, ...EU_2023_1545_ADDED_56];

// Prohibited substances removed from Annex III (hard-blocked in EU-EEA; Lilial also banned in UK GB)
export const BANNED_FRAGRANCE_ALLERGENS = [
  {
    inci: 'Butylphenyl Methylpropional',
    aliases: ['lilial', 'bmhca', '2-(4-tert-butylbenzyl)propionaldehyde', 'p-bmhca'],
    reason: 'Prohibited CMR 1B substance (EU Reg 2021/1902 & UK GB Cosmetic Regs; banned from March/Dec 2022).'
  },
  {
    inci: 'Hydroxyisohexyl 3-Cyclohexene Carboxaldehyde',
    aliases: ['lyral', 'hicc', '3- and 4-(4-hydroxy-4-methylpentyl)cyclohex-3-ene-1-carbaldehyde'],
    reason: 'Prohibited fragrance allergen under EU Reg 2017/1410 (Annex II entry 1380; banned in EU/EEA).'
  }
];

export const COMMON_PRESERVATIVE_INCIS = [
  'PHENOXYETHANOL', 'BENZISOTHIAZOLINONE', 'METHYLISOTHIAZOLINONE',
  'METHYLCHLOROISOTHIAZOLINONE', 'OCTYLISOTHIAZOLINONE', 'SODIUM BENZOATE',
  'POTASSIUM SORBATE', 'LACTIC ACID', 'SORBIC ACID',
  'LAURYLAMINE DIPROPYLENEDIAMINE', '2-BROMO-2-NITROPROPANE-1,3-DIOL',
  'CAPRYLYL GLYCOL', 'SODIUM PYRITHIONE', 'GLUTARAL'
];

export const GENERIC_PRESERVATIVE_RE = /^(?:preservatives?|preservation\s+agents?|biocides?|konservierungsmittel|conservateurs?|conservantes?|conservanti|conserveermiddelen|antimicrobials?)$/i;

export function normName(str) {
  return String(str || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

export const EU_ALLERGEN_SET = new Set(EU_2023_1545_ALLERGENS_80.map(normName));
export const UK_ALLERGEN_SET = new Set(UK_GB_ALLERGENS_24.map(normName));

export function matchBannedAllergen(name) {
  const n = normName(name);
  if (!n) return null;
  for (const b of BANNED_FRAGRANCE_ALLERGENS) {
    const canon = normName(b.inci);
    if (canon === n || n.includes(canon) || b.aliases.includes(n)) return b;
    for (const al of b.aliases) {
      if (al.length >= 4 && new RegExp(`(?:^|[^a-z0-9])${al.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:$|[^a-z0-9])`, 'i').test(n)) {
        return b;
      }
    }
  }
  return null;
}

export function isKnownAllergenForMarket(name, market) {
  const n = normName(name);
  return market === 'UK-GB' ? UK_ALLERGEN_SET.has(n) : EU_ALLERGEN_SET.has(n);
}
