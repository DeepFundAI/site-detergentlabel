// 6-Language Statutory Dictionary for Regulation (EC) No 648/2004 Annex VII A & B
// STRICT: 100% WinAnsiEncoding (Windows-1252) safe for native Adobe Type 1 Helvetica PDF rendering
export const SUPPORTED_LANGUAGES = ['EN', 'DE', 'FR', 'ES', 'IT', 'NL'];

export const LANG_NAMES = {
  EN: 'English (EN)', DE: 'Deutsch (DE)', FR: 'Fran\u00e7ais (FR)',
  ES: 'Espa\u00f1ol (ES)', IT: 'Italiano (IT)', NL: 'Nederlands (NL)'
};

export const CLASS_I18N = {
  phosphates: { EN: 'phosphates', DE: 'Phosphate', FR: 'phosphates', ES: 'fosfatos', IT: 'fosfati', NL: 'fosfaten' },
  phosphonates: { EN: 'phosphonates', DE: 'Phosphonate', FR: 'phosphonates', ES: 'fosfonatos', IT: 'fosfonati', NL: 'fosfonaten' },
  anionic_surfactants: { EN: 'anionic surfactants', DE: 'anionische Tenside', FR: 'agents de surface anioniques', ES: 'tensioactivos ani\u00f3nicos', IT: 'tensioattivi anionici', NL: 'anionogene oppervlakteactieve stoffen' },
  cationic_surfactants: { EN: 'cationic surfactants', DE: 'kationische Tenside', FR: 'agents de surface cationiques', ES: 'tensioactivos cati\u00f3nicos', IT: 'tensioattivi cationici', NL: 'kationogene oppervlakteactieve stoffen' },
  amphoteric_surfactants: { EN: 'amphoteric surfactants', DE: 'amphotere Tenside', FR: 'agents de surface amphot\u00e8res', ES: 'tensioactivos anf\u00f3teros', IT: 'tensioattivi anfoteri', NL: 'amfotere oppervlakteactieve stoffen' },
  non_ionic_surfactants: { EN: 'non-ionic surfactants', DE: 'nichtionische Tenside', FR: 'agents de surface non ioniques', ES: 'tensioactivos no i\u00f3nicos', IT: 'tensioattivi non ionici', NL: 'niet-ionogene oppervlakteactieve stoffen' },
  oxygen_based_bleaching_agents: { EN: 'oxygen-based bleaching agents', DE: 'Bleichmittel auf Sauerstoffbasis', FR: 'agents de blanchiment oxyg\u00e9n\u00e9s', ES: 'blanqueantes oxigenados', IT: 'sbiancanti a base di ossigeno', NL: 'zuurstofbleekmiddelen' },
  chlorine_based_bleaching_agents: { EN: 'chlorine-based bleaching agents', DE: 'Bleichmittel auf Chlorbasis', FR: 'agents de blanchiment chlor\u00e9s', ES: 'blanqueantes clorados', IT: 'sbiancanti a base di cloro', NL: 'chloorbleekmiddelen' },
  edta: { EN: 'EDTA and salts thereof', DE: 'EDTA und deren Salze', FR: 'EDTA et sels', ES: 'EDTA y sus sales', IT: 'EDTA e sali', NL: 'EDTA en zouten daarvan' },
  nta: { EN: 'NTA (nitrilotriacetic acid) and salts thereof', DE: 'NTA (Nitrilotriessigs\u00e4ure) und deren Salze', FR: 'NTA (acide nitrilotriac\u00e9tique) et sels', ES: 'NTA (\u00e1cido nitrilotriac\u00e9tico) y sus sales', IT: 'NTA (acido nitrilotriacetico) e sali', NL: 'NTA (nitrilotriazijnzuur) en zouten daarvan' },
  phenols: { EN: 'phenols and halogenated phenols', DE: 'Phenole und halogenierte Phenole', FR: 'ph\u00e9nols et ph\u00e9nols halog\u00e9n\u00e9s', ES: 'fenoles y fenoles halogenados', IT: 'fenoli e fenoli alogenati', NL: 'fenolen en gehalogeneerde fenolen' },
  paradichlorobenzene: { EN: 'paradichlorobenzene', DE: 'Paradichlorbenzol', FR: 'paradichlorobenz\u00e8ne', ES: 'paradiclorobenceno', IT: 'paradiclorobenzene', NL: 'paradichloorbenzeen' },
  aromatic_hydrocarbons: { EN: 'aromatic hydrocarbons', DE: 'aromatische Kohlenwasserstoffe', FR: 'hydrocarbures aromatiques', ES: 'hidrocarburos arom\u00e1ticos', IT: 'idrocarburi aromatici', NL: 'aromatische koolwaterstoffen' },
  aliphatic_hydrocarbons: { EN: 'aliphatic hydrocarbons', DE: 'aliphatische Kohlenwasserstoffe', FR: 'hydrocarbures aliphatiques', ES: 'hidrocarburos alif\u00e1ticos', IT: 'idrocarburi alifatici', NL: 'alifatische koolwaterstoffen' },
  halogenated_hydrocarbons: { EN: 'halogenated hydrocarbons', DE: 'halogenierte Kohlenwasserstoffe', FR: 'hydrocarbures halog\u00e9n\u00e9s', ES: 'hidrocarburos halogenados', IT: 'idrocarburi alogenati', NL: 'gehalogeneerde koolwaterstoffen' },
  soap: { EN: 'soap', DE: 'Seife', FR: 'savon', ES: 'jab\u00f3n', IT: 'sapone', NL: 'zeep' },
  zeolites: { EN: 'zeolites', DE: 'Zeolithe', FR: 'z\u00e9olites', ES: 'zeolitas', IT: 'zeoliti', NL: 'zeolieten' },
  polycarboxylates: { EN: 'polycarboxylates', DE: 'Polycarboxylate', FR: 'polycarboxylates', ES: 'policarboxilatos', IT: 'policarbossilati', NL: 'polycarboxylaten' },
  enzymes: { EN: 'enzymes', DE: 'Enzyme', FR: 'enzymes', ES: 'enzimas', IT: 'enzimi', NL: 'enzymen' },
  disinfectants: { EN: 'disinfectants', DE: 'Desinfektionsmittel', FR: 'd\u00e9sinfectants', ES: 'desinfectantes', IT: 'disinfettanti', NL: 'desinfectiemiddelen' },
  optical_brighteners: { EN: 'optical brighteners', DE: 'optische Aufheller', FR: 'azurants optiques', ES: 'blanqueantes \u00f3pticos', IT: 'sbiancanti ottici', NL: 'optische witmiddelen' },
  perfumes: { EN: 'perfumes', DE: 'Duftstoffe', FR: 'parfums', ES: 'perfumes', IT: 'profumi', NL: 'parfums' }
};

export const UI_I18N = {
  EN: {
    ingredientsTitle: 'Ingredients (Reg. (EC) 648/2004 Annex VII A)',
    contains: 'Contains', preservatives: 'Preservatives', allergens: 'Allergenic fragrances',
    dosageTitle: 'Dosage Instructions (Annex VII B)',
    waterHardness: 'Water hardness', soft: 'Soft', medium: 'Medium', hard: 'Hard',
    soilLight: 'Lightly soiled', soilNormal: 'Normally soiled', soilHeavy: 'Heavily soiled',
    stdLoad: 'Standard load', washesRef: 'Standard washes (2.5 mmol CaCO3/l)',
    cupNote: 'Measuring cup', dishwasherRef: '12 place settings (normally soiled, main cycle)',
    publicList: 'Public ingredient list', medicalSheet: 'Medical datasheet (Art. 9(3))',
    responsible: 'Responsible party', netContent: 'Net content',
    cycles1: '1-cycle wash (main wash)', cycles2: '2-cycle wash (pre-wash + main wash)',
    washesUnit: 'washes', stdDosage: 'Standard dosage', perTab: 'g/tab', tabletsUnit: 'tablets'
  },
  DE: {
    ingredientsTitle: 'Inhaltsstoffe (VO (EG) 648/2004 Anhang VII A)',
    contains: 'Enth\u00e4lt', preservatives: 'Konservierungsmittel', allergens: 'Duftstoffallergene',
    dosageTitle: 'Dosierempfehlung (Anhang VII B)',
    waterHardness: 'Wasserh\u00e4rte', soft: 'Weich', medium: 'Mittel', hard: 'Hart',
    soilLight: 'Leicht verschmutzt', soilNormal: 'Normal verschmutzt', soilHeavy: 'Stark verschmutzt',
    stdLoad: 'Standardbeladung', washesRef: 'Waschladungen (2,5 mmol CaCO3/l)',
    cupNote: 'Messbecher', dishwasherRef: '12 Ma\u00dfgedecke (normal verschmutzt, Hauptwaschgang)',
    publicList: 'Inhaltsstoffliste online', medicalSheet: 'Medizinisches Datenblatt (Art. 9(3))',
    responsible: 'Verantwortlicher', netContent: 'Nettoinhalt',
    cycles1: '1-Waschgang (Hauptwaschgang)', cycles2: '2-Waschg\u00e4nge (Vor- + Hauptwaschgang)',
    washesUnit: 'Waschladungen', stdDosage: 'Standarddosierung', perTab: 'g/Tab', tabletsUnit: 'Tabs'
  },
  FR: {
    ingredientsTitle: 'Ingr\u00e9dients (R\u00e8gl. (CE) 648/2004 Annexe VII A)',
    contains: 'Contient', preservatives: 'Agents conservateurs', allergens: 'Parfums allergisants',
    dosageTitle: 'Instructions de dosage (Annexe VII B)',
    waterHardness: 'Duret\u00e9 de l\'eau', soft: 'Douce', medium: 'Moyenne', hard: 'Dure',
    soilLight: 'Peu sale', soilNormal: 'Normalement sale', soilHeavy: 'Tr\u00e8s sale',
    stdLoad: 'Charge standard', washesRef: 'Lavages standard (2,5 mmol CaCO3/l)',
    cupNote: 'Gobelet doseur', dishwasherRef: '12 couverts (normalement sale, cycle principal)',
    publicList: 'Liste publique d\'ingr\u00e9dients', medicalSheet: 'Fiche m\u00e9dicale (Art. 9(3))',
    responsible: 'Responsable de mise sur le march\u00e9', netContent: 'Contenu net',
    cycles1: 'Lavage 1 cycle (lavage principal)', cycles2: 'Lavage 2 cycles (pr\u00e9lavage + principal)',
    washesUnit: 'lavages', stdDosage: 'Dosage standard', perTab: 'g/pastille', tabletsUnit: 'tablettes'
  },
  ES: {
    ingredientsTitle: 'Ingredientes (Regl. (CE) 648/2004 Anexo VII A)',
    contains: 'Contiene', preservatives: 'Conservantes', allergens: 'Fragancias alerg\u00e9nicas',
    dosageTitle: 'Instrucciones de dosificaci\u00f3n (Anexo VII B)',
    waterHardness: 'Dureza del agua', soft: 'Blanda', medium: 'Media', hard: 'Dura',
    soilLight: 'Poco sucia', soilNormal: 'Suciedad normal', soilHeavy: 'Muy sucia',
    stdLoad: 'Carga est\u00e1ndar', washesRef: 'Lavados est\u00e1ndar (2,5 mmol CaCO3/l)',
    cupNote: 'Vaso dosificador', dishwasherRef: '12 cubiertos (suciedad normal, ciclo principal)',
    publicList: 'Lista p\u00fablica de ingredientes', medicalSheet: 'Ficha m\u00e9dica (Art. 9(3))',
    responsible: 'Responsable', netContent: 'Contenido neto',
    cycles1: 'Lavado 1 ciclo (principal)', cycles2: 'Lavado 2 ciclos (prelavado + principal)',
    washesUnit: 'lavados', stdDosage: 'Dosis est\u00e1ndar', perTab: 'g/pastilla', tabletsUnit: 'pastillas'
  },
  IT: {
    ingredientsTitle: 'Ingredienti (Reg. (CE) 648/2004 Allegato VII A)',
    contains: 'Contiene', preservatives: 'Conservanti', allergens: 'Fragranze allergeniche',
    dosageTitle: 'Istruzioni di dosaggio (Allegato VII B)',
    waterHardness: 'Durezza dell\'acqua', soft: 'Dolce', medium: 'Media', hard: 'Dura',
    soilLight: 'Poco sporco', soilNormal: 'Sporco normale', soilHeavy: 'Molto sporco',
    stdLoad: 'Carico standard', washesRef: 'Lavaggi standard (2,5 mmol CaCO3/l)',
    cupNote: 'Misurino', dishwasherRef: '12 coperti (sporco normale, ciclo principale)',
    publicList: 'Elenco pubblico ingredienti', medicalSheet: 'Scheda medica (Art. 9(3))',
    responsible: 'Responsabile', netContent: 'Contenuto netto',
    cycles1: 'Lavaggio 1 ciclo (principale)', cycles2: 'Lavaggio 2 cicli (prelavaggio + principale)',
    washesUnit: 'lavaggi', stdDosage: 'Dosaggio standard', perTab: 'g/pastiglia', tabletsUnit: 'pastiglie'
  },
  NL: {
    ingredientsTitle: 'Ingredi\u00ebnten (Verord. (EG) 648/2004 Bijlage VII A)',
    contains: 'Bevat', preservatives: 'Conserveermiddelen', allergens: 'Allergene geurstoffen',
    dosageTitle: 'Doseerinstructies (Bijlage VII B)',
    waterHardness: 'Waterhardheid', soft: 'Zacht', medium: 'Gemiddeld', hard: 'Hard',
    soilLight: 'Licht bevuild', soilNormal: 'Normaal bevuild', soilHeavy: 'Sterk bevuild',
    stdLoad: 'Standaardlading', washesRef: 'Standaard wasbeurten (2,5 mmol CaCO3/l)',
    cupNote: 'Maatbeker', dishwasherRef: '12 couverts (normaal bevuild, hoofdwas)',
    publicList: 'Openbare ingredi\u00ebntenlijst', medicalSheet: 'Medisch gegevensblad (Art. 9(3))',
    responsible: 'Verantwoordelijke', netContent: 'Netto-inhoud',
    cycles1: '1-cyclus was (hoofdwas)', cycles2: '2-cyclus was (voorwas + hoofdwas)',
    washesUnit: 'wasbeurten', stdDosage: 'Standaarddosering', perTab: 'g/tablet', tabletsUnit: 'tabletten'
  }
};

export function labelBandText(bandId) {
  if (bandId === 'lt5') return '< 5%';
  if (bandId === '5_15') return '5% - <15%';
  if (bandId === '15_30') return '15% - <30%';
  return '>= 30%';
}
