import type { Evidence, SourceId } from './sources.ts';

export const classes = ['cinematic', 'literary', 'imperial', 'bene-gesserit', 'name-title', 'influence'] as const;
export const collections = ['before', 'desert', 'faith', 'power', 'translation', 'beyond'] as const;
export type Classification = typeof classes[number];
export type Collection = typeof collections[number];
export type Level = 0 | 1 | 2;
export type Difficulty = 1 | 2 | 3;
type Part = 'noun' | 'verb' | 'proper-name' | 'title' | 'phrase' | 'particle' | 'interjection' | 'adverb';
type Pronunciation = { value: string; system: 'actor-cue'; evidence: Evidence };
export type Entry = {
  id: string;
  spelling: string;
  variants: { spelling: string; evidence: Evidence }[];
  classification: Classification;
  partOfSpeech: Part | null;
  pronunciation: Pronunciation | null;
  confidence: 'direct' | 'documented-parallel';
  spoiler: Level;
  difficulty: Difficulty;
  collections: Collection[];
  related: string[];
  evidence: Evidence[];
};

const C = { b: 'before', d: 'desert', f: 'faith', p: 'power', t: 'translation', x: 'beyond' } as const;
type Themes = (keyof typeof C)[];
type Options = { level?: Level; d?: Difficulty; related?: string[]; locator?: string; evidence?: Evidence[]; cue?: string; variants?: Entry['variants'] };
const cite = (source: SourceId, locator: string, claim: Evidence['claim'] = 'meaning'): Evidence => ({ source, locator, claim });
function entry(id: string, spelling: string, classification: Classification, partOfSpeech: Part, themes: Themes, evidence: Evidence, o: Options = {}): Entry {
  return {
    id, spelling, classification, partOfSpeech, collections: themes.map(t => C[t]), spoiler: o.level ?? 0,
    difficulty: o.d ?? 1, related: o.related ?? [], evidence: [evidence, ...(o.evidence ?? [])],
    confidence: classification === 'influence' ? 'documented-parallel' : 'direct',
    pronunciation: o.cue ? { value: o.cue, system: 'actor-cue', evidence: { ...evidence, claim: 'pronunciation' } } : null,
    variants: o.variants ?? [],
  };
}
function book(id: string, spelling: string, type: Classification, part: Part, themes: Themes, o: Options = {}) {
  const meaning = cite('herbert', `Terminology of the Imperium · ${o.locator ?? spelling}`);
  return entry(id, spelling, type, part, themes, meaning, {
    ...o, evidence: [cite('transcript', o.locator ?? spelling), ...(o.evidence ?? [])],
  });
}
function film(id: string, spelling: string, part: Part, themes: Themes, source: SourceId, locator: string, o: Options = {}) {
  return entry(id, spelling, 'cinematic', part, themes, cite(source, locator), o);
}
const common = (id: string, spelling: string, part: Part, key: number, cue: string, themes: Themes = ['x']) =>
  film(id, spelling, part, themes, 'expressions', `CCE_${key}`, [1,11,12].includes(key) ? { cue } : {});

export const lexicon: readonly Entry[] = [
  book('arrakis', 'Arrakis', 'name-title', 'proper-name', ['b','d'], {related:['melange','fremen'], variants:[{spelling:'Dune',evidence:cite('herbert','Arrakis','form')}]}),
  book('sietch', 'Sietch', 'literary', 'noun', ['b','d','t'], {related:['fremen','naib'], evidence:[cite('caucasus','Sietch Tabr comparison','influence')]}),
  book('stillsuit', 'Stillsuit', 'literary', 'noun', ['b','d'], {related:['stilltent','catchpocket']}),
  book('shai-hulud', 'Shai-Hulud', 'name-title', 'proper-name', ['b','d','f'], {related:['maker','thumper'], variants:[{spelling:'Shai Huluud',evidence:cite('dialogue','PDF p. 31 · YOUNGNUN_DUNE2_87','form')}]}),
  book('melange', 'Melange', 'imperial', 'noun', ['b','d','p'], {related:['choam','guild'], variants:[{spelling:'spice',evidence:cite('herbert','Melange','form')}]}),
  book('fremen', 'Fremen', 'name-title', 'proper-name', ['b','d','x'], {related:['sietch','zensunni','chakobsa-book']}),
  book('lisan-al-gaib', 'Lisan al-Gaib', 'name-title', 'title', ['b','f','p','t'], {
    related:['mahdi','missionaria','arabic-lisan'], evidence:[cite('languageLog','Tongue of the Unseen comparison','influence')],
    variants:[{spelling:'Lisaan al-Gayib',evidence:cite('dialogue','PDF p. 49 · acclamation','form')}],
  }),
  book('mahdi', 'Mahdi', 'name-title', 'title', ['f','p','t'], {d:2,related:['lisan-al-gaib','arabic-mahdi'], evidence:[cite('mahdi','Opening discussion of lexical meaning','influence')]}),
  book('muad-dib', 'Muad’Dib', 'name-title', 'proper-name', ['f','d','t'], {
    d:2,level:1,related:['fremen','usul','lisan-al-gaib'], evidence:[cite('ryding','§6.2 · names and name-change','influence'),cite('languageLog','Comparison with mu’addib','influence')],
    variants:[{spelling:'Mwaddib',evidence:cite('dialogue','PDF p. 52 · STILGAR_DUNE2_157','form')}],
  }),
  book('kwisatz', 'Kwisatz Haderach', 'bene-gesserit', 'title', ['f','p','t'], {d:2,related:['missionaria','mahdi','hebrew-shortening'],evidence:[cite('hebrew','Kefitzat haderech, p. 69','influence')]}),
  book('sayyadina', 'Sayyadina', 'name-title', 'title', ['f','p'], {d:2,related:['reverend-mother','naib']}),
  book('reverend-mother', 'Reverend Mother', 'name-title', 'title', ['f','p','t'], {d:2,related:['bene-gesserit','sayyadina','kalidh']}),
  book('missionaria', 'Missionaria Protectiva', 'bene-gesserit', 'proper-name', ['f','p','t'], {d:2,related:['panoplia','bene-gesserit','lisan-al-gaib']}),
  book('bene-gesserit', 'Bene Gesserit', 'bene-gesserit', 'proper-name', ['b','f','p','x'], {related:['voice','missionaria','reverend-mother']}),
  book('sardaukar', 'Sardaukar', 'imperial', 'noun', ['p','x'], {related:['fedaykin','padishah','salusa']}),
  book('fedaykin', 'Fedaykin', 'literary', 'noun', ['d','p'], {d:2,related:['sardaukar','fremen','naib'],variants:[{spelling:'Fedaikin',evidence:cite('dialogue','PDF p. 26 · SHISHAKLI_DUNE2_72A','form')}]}),
  book('naib', 'Naib', 'name-title', 'title', ['d','p','f'], {d:2,related:['sayyadina','sietch','fedaykin']}),
  book('maker', 'Maker', 'literary', 'noun', ['d','f'], {related:['shai-hulud','maker-hooks','thumper']}),
  book('maker-hooks', 'Maker hooks', 'literary', 'noun', ['d'], {related:['maker','thumper']}),
  book('thumper', 'Thumper', 'literary', 'noun', ['d','t'], {related:['habbin','maker-hooks','maker']}),
  book('catchpocket', 'Catchpocket', 'literary', 'noun', ['d'], {related:['stillsuit','literjon']}),
  book('literjon', 'Literjon', 'literary', 'noun', ['d'], {related:['catchpocket','ekkeri']}),
  book('stilltent', 'Stilltent', 'literary', 'noun', ['d'], {related:['stillsuit','sandsnork']}),
  book('sandsnork', 'Sandsnork', 'literary', 'noun', ['d'], {d:2,related:['stilltent','stillsuit']}),
  book('erg', 'Erg', 'literary', 'noun', ['d'], {related:['arrakis','sink']}),
  book('sink', 'Sink', 'literary', 'noun', ['d'], {d:2,related:['erg','arrakis']}),
  book('sihaya', 'Sihaya', 'literary', 'noun', ['d','f','t'], {d:2,related:['mahdi','arrakis']}),
  book('shadout', 'Shadout', 'name-title', 'title', ['d','t'], {d:2,related:['shadaut','ekkeri']}),
  book('usul', 'Usul', 'name-title', 'proper-name', ['f','t'], {d:2,level:1,related:['muad-dib','naib'],evidence:[cite('ryding','§6.2 · role as Paul’s name','context')]}),
  book('zensunni', 'Zensunni', 'literary', 'noun', ['f','x'], {d:2,locator:'Zensunni Wanderers',related:['fremen','chakobsa-book'],evidence:[cite('writers','Spaihts on Zen and Sunni elements','context')]}),
  book('kitab', 'Kitab al-Ibar', 'name-title', 'proper-name', ['f','x','t'], {d:3,related:['zensunni','fremen'],evidence:[cite('languageLog','Ibn Khaldun comparison','influence')]}),
  book('chakobsa-book', 'Chakobsa', 'literary', 'proper-name', ['x','t'], {d:2,related:['galach','sa-fadla'],evidence:[cite('caucasus','The hunting-language name in Blanch','influence'),cite('writers','Adaptation discussion','context')]}),
  book('galach', 'Galach', 'imperial', 'proper-name', ['x'], {d:2,related:['chakobsa-book','guild']}),
  book('landsraad', 'Landsraad', 'imperial', 'proper-name', ['p','x'], {d:2,related:['choam','great-convention','padishah']}),
  book('choam', 'CHOAM', 'imperial', 'proper-name', ['p','x'], {d:2,related:['guild','landsraad','melange']}),
  book('guild', 'Spacing Guild', 'imperial', 'proper-name', ['p','x'], {locator:'Guild',related:['choam','great-convention','melange']}),
  book('great-convention', 'Great Convention', 'imperial', 'proper-name', ['p','x'], {d:2,related:['kanly','landsraad','guild']}),
  book('kanly', 'Kanly', 'imperial', 'noun', ['p','x'], {d:2,related:['great-convention','landsraad'],evidence:[cite('caucasus','Comparison with feuds in Blanch','influence')]}),
  book('padishah', 'Padishah Emperor', 'name-title', 'title', ['p','x'], {locator:'Sardaukar (mentions the title)',related:['sardaukar','landsraad'],evidence:[cite('herbert','Appendix IV · Shaddam IV','context')]}),
  book('salusa', 'Salusa Secundus', 'name-title', 'proper-name', ['p','x'], {d:2,related:['sardaukar','padishah']}),
  book('mentat', 'Mentat', 'imperial', 'noun', ['p','x'], {related:['butlerian','suk']}),
  book('butlerian', 'Butlerian Jihad', 'imperial', 'proper-name', ['p','x','t'], {d:2,locator:'Jihad, Butlerian',related:['mentat','guild'],variants:[{spelling:'Great Revolt',evidence:cite('herbert','Jihad, Butlerian','form')}]}),
  book('suk', 'Suk School', 'imperial', 'proper-name', ['p','x'], {d:2,locator:'Imperial Conditioning',related:['mentat','bene-gesserit']}),
  book('solari', 'Solari', 'imperial', 'noun', ['p','x'], {d:2,related:['guild','landsraad','choam']}),
  book('panoplia', 'Panoplia propheticus', 'bene-gesserit', 'noun', ['f','p'], {d:3,related:['missionaria','lisan-al-gaib']}),
  book('voice', 'Voice', 'bene-gesserit', 'noun', ['p','t'], {related:['bene-gesserit','lisan-al-gaib','truthsayer']}),
  book('truthsayer', 'Truthsayer', 'bene-gesserit', 'title', ['p','x'], {d:2,related:['bene-gesserit','voice','reverend-mother']}),
  book('gom-jabbar', 'Gom Jabbar', 'bene-gesserit', 'noun', ['p','t'], {d:2,related:['bene-gesserit','truthsayer']}),
  book('water-of-life', 'Water of Life', 'literary', 'noun', ['d','f'], {d:2,level:1,related:['reverend-mother','shai-hulud']}),

  common('sa-fadla','Sa fadla','phrase',1,'sa FAD-la',['b','x']),
  common('saya-lehiiz','Saya lehiiz','phrase',2,'SA-ya le-HIIZ'),
  film('chivrassha','Chivrassha','interjection',['t','x'],'expressions','CCE_3',{cue:'chiv-RASH-sha',related:['saya-lehiiz']}),
  common('shaidih-chana','Shaidih chana','phrase',4,'SHAI-dih CHA-na'),
  common('qumih-ifradh','Qumih ifradh','phrase',6,'QU-mih IF-radh'),
  common('ru-cheshah','Ru cheshah','phrase',7,'ru CHE-shah'),
  common('fadilii-rush','Fadilii rush','phrase',8,'FA-di-lii RUSH'),
  common('charra','Charra','interjection',11,'CHAR-ra',['b','x']),
  common('ats','Ats','interjection',12,'ATS',['b','x']),
  common('shi','Shi','adverb',14,'SHI'),
  film('ekkeri','Ekkeri','noun',['b','d'],'tables','PDF p. 1 · introductory gloss, nominal inflection',{related:['lek','shadvi','literjon']}),
  film('dumin','Dumin','noun',['d','x'],'tables','PDF p. 1 · introductory gloss, nominal inflection',{related:['literjon','catchpocket']}),
  film('kwadi','Kwadi','noun',['x'],'tables','PDF p. 2 · kinship examples',{related:['kwadif'],d:2}),
  film('kwadif','Kwadif','noun',['x'],'tables','PDF p. 2 · kinship examples',{related:['kwadi'],d:2}),
  film('ukri','Ukri','noun',['x'],'tables','PDF p. 2 · heart and heartbeat',{related:['ukrin'],d:2}),
  film('ukrin','Ukrin','noun',['x'],'tables','PDF p. 2 · heart and heartbeat',{related:['ukri'],d:2}),
  film('shadvi','Shadvi','noun',['d'],'tables','PDF p. 3 · well and well-dipper',{related:['shadaut','ekkeri'],d:2}),
  film('shadaut','Shadaut','noun',['d','t'],'tables','PDF p. 3 · well and well-dipper',{related:['shadvi','shadout'],d:2}),
  film('habib','Habib','noun',['x','t'],'petersonInterview','David Peterson’s drum derivation',{related:['habbin'],d:2}),
  film('habbin','Habbin','noun',['d','t'],'petersonInterview','David Peterson’s thumper derivation',{related:['habib','thumper'],d:2}),
  film('lek','Lek','noun',['b','d'],'dialogue','PDF p. 46 · CHANI_DUNE2_139, literal gloss',{cue:'LEK',related:['ekkeri','drink-sand']}),
  film('kalidh','Kalidh','title',['f','t'],'dialogue','PDF pp. 30–31 · direct address to Reverend Mother',{cue:'KA-lidh',related:['reverend-mother'],d:2}),
  film('drink-sand','Zaihaash lek','phrase',['t','d'],'dialogue','PDF p. 46 · CHANI_DUNE2_139',{
    cue:'ZAI-haash LEK',d:2,level:1,related:['lek','ekkeri'],evidence:[cite('sandInterview','Villeneuve on Chani’s rebuke','context')],
  }),

  entry('arabic-mahdi','mahdī','influence','title',['f','t','x'],cite('mahdi','Opening lexical explanation','influence'),{d:2,related:['mahdi']}),
  entry('arabic-lisan','lisān al-ghayb','influence','phrase',['f','t','x'],cite('languageLog','Tongue of the Unseen comparison','influence'),{d:3,related:['lisan-al-gaib']}),
  entry('hebrew-shortening','kefitzat ha-derekh','influence','phrase',['f','t','x'],cite('hebrew','Kefitzat haderech and its uses, p. 69','influence'),{d:3,related:['kwisatz']}),
];
export const entries = new Map(lexicon.map(item => [item.id, item]));
