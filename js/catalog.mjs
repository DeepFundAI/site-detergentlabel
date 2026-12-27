// Authoritative Regulation (EC) No 648/2004 Annex VII A/B/C/D + Annex VIa Catalog & Presets
export const ANNEX_VII_A_18_CLASSES = [
  'phosphates', 'phosphonates', 'anionic_surfactants', 'cationic_surfactants',
  'amphoteric_surfactants', 'non_ionic_surfactants', 'oxygen_based_bleaching_agents',
  'chlorine_based_bleaching_agents', 'edta', 'nta', 'phenols', 'paradichlorobenzene',
  'aromatic_hydrocarbons', 'aliphatic_hydrocarbons', 'halogenated_hydrocarbons',
  'soap', 'zeolites', 'polycarboxylates'
];

export const ANNEX_VII_A_4_IRRESPECTIVE = [
  'enzymes', 'disinfectants', 'optical_brighteners', 'perfumes'
];

export const INGREDIENT_ROLES = [
  { id: 'standard', label: 'Standard Constituent / Surfactant / Builder' },
  { id: 'preservative', label: 'Preservation Agent (INCI mandatory, >0%)' },
  { id: 'allergen', label: 'Allergenic Fragrance (INCI mandatory >0.01%)' },
  { id: 'perfume', label: 'Perfume / Essential Oil (single "parfum" in D)' },
  { id: 'colorant', label: 'Colouring Agent (single "colorant" in D)' },
  { id: 'impurity', label: 'Trace Impurity (excluded from C & D)' }
];

export const PRODUCT_TYPES = [
  { id: 'laundry_heavy', label: 'Consumer Laundry — Heavy-Duty (4.5 kg load, <0.5 g P)', stdLoadKg: 4.5, pLimitMg: 500 },
  { id: 'laundry_light', label: 'Consumer Laundry — Light-Duty / Delicates (2.5 kg load, <0.5 g P)', stdLoadKg: 2.5, pLimitMg: 500 },
  { id: 'dishwasher_auto', label: 'Consumer Automatic Dishwasher (12 place settings, <0.3 g P)', stdLoadKg: 0, pLimitMg: 300 },
  { id: 'general_surface', label: 'General / Hand Dishwashing / Surface Cleaner (Annex VII A/C/D)', stdLoadKg: 0, pLimitMg: null }
];

export const MARKETS = [
  { id: 'EU-EEA', label: 'EU / EEA — Reg. (EC) 648/2004 + (EU) 2023/1545 (80 Allergens)' },
  { id: 'UK-GB', label: 'UK Great Britain — Assimilated 648/2004 (24 Active Allergens, EN required)' }
];

export const LABEL_LIMITS = {
  minWidthMm: 70, maxWidthMm: 210,
  minHeightMm: 80, maxHeightMm: 297,
  minFontPt: 6.0,
  cosingUrl: 'https://ec.europa.eu/growth/tools-databases/cosing/'
};

export const ANNEX_VII_A_BANDS = [
  { id: 'ge30', minPpm: 300000, maxPpmExcl: Infinity, label: '>= 30%' },
  { id: '15_30', minPpm: 150000, maxPpmExcl: 300000, label: '15% - <30%' },
  { id: '5_15', minPpm: 50000, maxPpmExcl: 150000, label: '5% - <15%' },
  { id: 'lt5', minPpm: 2000, minExclusive: true, maxPpmExcl: 50000, label: '< 5%' }
];

export const ANNEX_VII_C_BANDS = [
  { id: 'ge10', minPpm: 100000, maxPpmExcl: Infinity, label: '10% or more' },
  { id: '1_10', minPpm: 10000, maxPpmExcl: 100000, label: '1% or over, but less than 10%' },
  { id: '01_1', minPpm: 1000, maxPpmExcl: 10000, label: '0.1% or over, but less than 1%' },
  { id: 'lt01', minPpm: 0, minExclusive: true, maxPpmExcl: 1000, label: 'less than 0.1%' }
];

export function createBlankState() {
  return {
    skuId: '', productName: '', tradeName: '', market: 'EU-EEA', productType: 'laundry_heavy',
    primaryLang: 'EN', secondaryLang: 'none',
    labelWidthMm: '115', labelHeightMm: '165', proofPaper: 'A4',
    responsibleName: '', responsibleAddress: '', responsiblePhone: '',
    medicalAddress: '', medicalEmail: '', medicalPhone: '',
    publicWebsiteUrl: '', includeQr: true,
    instructionsNote: '',
    netQty: '1500', doseUnit: 'ml', densityGPerMl: '1.05', claimedWashes: '30',
    phosphorusContentPct: '0',
    cycleMode: '1_cycle', hasMeasuringCup: true, cupCapacity: '60', cupMarkingsNote: '35 / 50 / 70 ml',
    doseSoftLight: '30', doseSoftNormal: '40', doseSoftHeavy: '60',
    doseMedLight: '35', doseMedNormal: '50', doseMedHeavy: '75',
    doseHardLight: '50', doseHardNormal: '65', doseHardHeavy: '90',
    dwDoseQty: '1', dwDoseUnit: 'tablets', dwTabletWeightG: '18',
    dwWaterNote: 'Soft: 1 tab; Medium: 1 tab; Hard: 1 tab + rinse aid & salt.',
    ingredients: []
  };
}

export const PRESETS = {
  eu_laundry_heavy: {
    ...createBlankState(),
    skuId: 'EU-LAUND-HD-1500', productName: 'NordicClean Bio Liquid Laundry Detergent', tradeName: 'NordicClean Fresh Alpine',
    market: 'EU-EEA', productType: 'laundry_heavy', primaryLang: 'EN', secondaryLang: 'DE',
    labelWidthMm: '125', labelHeightMm: '180', proofPaper: 'A4',
    responsibleName: 'NordicClean Household GmbH', responsibleAddress: 'Hafenstrasse 42, 20457 Hamburg, Germany', responsiblePhone: '+49 40 5550 1820',
    medicalAddress: 'NordicClean Regulatory Desk, Hafenstrasse 42, 20457 Hamburg, Germany', medicalEmail: 'medical-sds@nordicclean.example', medicalPhone: '+49 40 5550 1899',
    publicWebsiteUrl: 'https://www.nordicclean.example/ingredients/eu-laund-hd-1500', includeQr: true,
    instructionsNote: 'Sort fabrics by colour. Do not overload drum. Follow garment care symbols.',
    netQty: '1500', doseUnit: 'ml', densityGPerMl: '1.04', claimedWashes: '30', phosphorusContentPct: '0.18',
    cycleMode: '2_cycle', hasMeasuringCup: true, cupCapacity: '90', cupMarkingsNote: '40 / 50 / 65 ml (Soft / Med / Hard)',
    doseSoftLight: '30', doseSoftNormal: '40', doseSoftHeavy: '60',
    doseMedLight: '35', doseMedNormal: '50', doseMedHeavy: '75',
    doseHardLight: '50', doseHardNormal: '65', doseHardHeavy: '90',
    ingredients: [
      { annexClass: 'none', role: 'standard', pct: '64.5', iupac: 'Water', inci: 'AQUA', cas: '7732-18-5', pheur: 'Aqua purificata' },
      { annexClass: 'anionic_surfactants', role: 'standard', pct: '11.2', iupac: 'Sodium laureth sulfate', inci: 'SODIUM LAURETH SULFATE', cas: '68891-38-3', pheur: '' },
      { annexClass: 'non_ionic_surfactants', role: 'standard', pct: '7.8', iupac: 'Alcohols, C12-18, ethoxylated', inci: 'LAURETH-7', cas: '68213-23-0', pheur: '' },
      { annexClass: 'soap', role: 'standard', pct: '2.4', iupac: 'Sodium palm kernelate', inci: 'SODIUM PALM KERNELATE', cas: '61789-89-7', pheur: '' },
      { annexClass: 'phosphonates', role: 'standard', pct: '0.85', iupac: 'Tetrasodium etidronate', inci: 'TETRASODIUM ETIDRONATE', cas: '3794-83-0', pheur: '' },
      { annexClass: 'enzymes', role: 'standard', pct: '0.4', iupac: 'Subtilisin protease', inci: 'SUBTILISIN', cas: '9014-01-1', pheur: '' },
      { annexClass: 'perfumes', role: 'perfume', pct: '0.35', iupac: 'Alpine fragrance compound', inci: 'PARFUM', cas: '', pheur: '' },
      { annexClass: 'none', role: 'preservative', pct: '0.08', iupac: '2-Phenoxyethanol', inci: 'PHENOXYETHANOL', cas: '122-99-6', pheur: 'Phenoxyethanolum' },
      { annexClass: 'none', role: 'allergen', pct: '0.032', iupac: '3,7-Dimethylocta-1,6-dien-3-ol', inci: 'Linalool', cas: '78-70-6', pheur: '' },
      { annexClass: 'none', role: 'allergen', pct: '0.018', iupac: 'Lavandula angustifolia oil', inci: 'Lavandula Oil/Extract', cas: '8000-28-0', pheur: '' },
      { annexClass: 'none', role: 'colorant', pct: '0.004', iupac: 'Acid Blue 9', inci: 'CI 42090', cas: '3844-45-9', pheur: '' }
    ]
  },
  uk_dishwasher_tabs: {
    ...createBlankState(),
    skuId: 'UK-DW-TABS-40', productName: 'ThamesSpark All-in-One Dishwasher Tablets', tradeName: 'ThamesSpark Lemon Pro',
    market: 'UK-GB', productType: 'dishwasher_auto', primaryLang: 'EN', secondaryLang: 'none',
    labelWidthMm: '115', labelHeightMm: '150', proofPaper: 'A4',
    responsibleName: 'ThamesSpark Homecare Ltd', responsibleAddress: '18 Riverside Way, Reading RG1 8AA, United Kingdom', responsiblePhone: '+44 118 496 0210',
    medicalAddress: 'ThamesSpark Medical Info, 18 Riverside Way, Reading RG1 8AA, UK', medicalEmail: 'medinfo@thamesspark.example', medicalPhone: '+44 118 496 0299',
    publicWebsiteUrl: 'https://www.thamesspark.example/ingredients/uk-dw-tabs-40', includeQr: true,
    instructionsNote: 'Place 1 tablet in dry dispenser. Do not unwrap water-soluble film.',
    netQty: '40', doseUnit: 'tablets', densityGPerMl: '1.0', claimedWashes: '40', phosphorusContentPct: '0.6',
    dwDoseQty: '1', dwDoseUnit: 'tablets', dwTabletWeightG: '18',
    dwWaterNote: 'Soft (<1.5 mmol): 1 tab. Medium (2.5 mmol): 1 tab. Hard (>2.5 mmol): 1 tab + dishwasher salt.',
    ingredients: [
      { annexClass: 'none', role: 'standard', pct: '42.0', iupac: 'Sodium carbonate', inci: 'SODIUM CARBONATE', cas: '497-19-8', pheur: 'Natrii carbonas' },
      { annexClass: 'none', role: 'standard', pct: '24.0', iupac: 'Trisodium citrate dihydrate', inci: 'SODIUM CITRATE', cas: '6132-04-3', pheur: 'Natrii citras' },
      { annexClass: 'oxygen_based_bleaching_agents', role: 'standard', pct: '16.5', iupac: 'Sodium carbonate peroxide', inci: 'SODIUM CARBONATE PEROXIDE', cas: '15630-89-4', pheur: '' },
      { annexClass: 'non_ionic_surfactants', role: 'standard', pct: '4.2', iupac: 'Fatty alcohol alkoxylate', inci: 'C12-15 PARETH-5', cas: '68131-39-5', pheur: '' },
      { annexClass: 'polycarboxylates', role: 'standard', pct: '3.5', iupac: 'Sodium polyacrylate', inci: 'SODIUM POLYACRYLATE', cas: '9003-04-7', pheur: '' },
      { annexClass: 'phosphonates', role: 'standard', pct: '1.8', iupac: 'Tetrasodium etidronate', inci: 'TETRASODIUM ETIDRONATE', cas: '3794-83-0', pheur: '' },
      { annexClass: 'enzymes', role: 'standard', pct: '0.9', iupac: 'Alpha-amylase', inci: 'AMYLASE', cas: '9000-90-2', pheur: '' },
      { annexClass: 'perfumes', role: 'perfume', pct: '0.25', iupac: 'Lemon fragrance blend', inci: 'PARFUM', cas: '', pheur: '' },
      { annexClass: 'none', role: 'allergen', pct: '0.025', iupac: '(R)-p-Mentha-1,8-diene', inci: 'Limonene', cas: '5989-27-5', pheur: '' },
      { annexClass: 'none', role: 'allergen', pct: '0.015', iupac: '3,7-Dimethylocta-2,6-dienal', inci: 'Citral', cas: '5392-40-5', pheur: '' }
    ]
  },
  eu_surface_cleaner: {
    ...createBlankState(),
    skuId: 'EU-SURF-750-FR', productName: 'ClairMaison Multi-Surface Spray', tradeName: 'ClairMaison Citrus',
    market: 'EU-EEA', productType: 'general_surface', primaryLang: 'FR', secondaryLang: 'EN',
    labelWidthMm: '105', labelHeightMm: '140', proofPaper: 'A4',
    responsibleName: 'ClairMaison SAS', responsibleAddress: '24 Rue de la Paix, 69002 Lyon, France', responsiblePhone: '+33 4 72 55 01 40',
    medicalAddress: 'ClairMaison Toxicovigilance, 24 Rue de la Paix, 69002 Lyon, France', medicalEmail: 'sds@clairmaison.example', medicalPhone: '+33 4 72 55 01 99',
    publicWebsiteUrl: 'https://www.clairmaison.example/ingredients/eu-surf-750', includeQr: true,
    instructionsNote: 'Spray onto surface, leave 30 seconds, wipe clean with damp cloth.',
    netQty: '750', doseUnit: 'ml', densityGPerMl: '1.0', claimedWashes: '', phosphorusContentPct: '0',
    ingredients: [
      { annexClass: 'none', role: 'standard', pct: '92.4', iupac: 'Water', inci: 'AQUA', cas: '7732-18-5', pheur: 'Aqua purificata' },
      { annexClass: 'non_ionic_surfactants', role: 'standard', pct: '3.2', iupac: 'Decyl glucoside', inci: 'DECYL GLUCOSIDE', cas: '68515-73-1', pheur: '' },
      { annexClass: 'amphoteric_surfactants', role: 'standard', pct: '1.1', iupac: 'Cocamidopropyl betaine', inci: 'COCAMIDOPROPYL BETAINE', cas: '61789-40-0', pheur: '' },
      { annexClass: 'anionic_surfactants', role: 'standard', pct: '0.2', iupac: 'Sodium coco-sulfate (at 0.2% exact boundary)', inci: 'SODIUM COCO-SULFATE', cas: '97375-27-4', pheur: '' },
      { annexClass: 'perfumes', role: 'perfume', pct: '0.22', iupac: 'Citrus essential blend', inci: 'PARFUM', cas: '', pheur: '' },
      { annexClass: 'none', role: 'preservative', pct: '0.09', iupac: 'Sodium benzoate', inci: 'SODIUM BENZOATE', cas: '532-32-1', pheur: 'Natrii benzoas' },
      { annexClass: 'none', role: 'allergen', pct: '0.022', iupac: 'Citrus limon peel oil', inci: 'Citrus Limon Peel Oil', cas: '84929-31-7', pheur: '' }
    ]
  }
};
