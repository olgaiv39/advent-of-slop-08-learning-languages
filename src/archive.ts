import { entryCopy, type Language } from './content/copy.ts';
import { classes, collections, entries, lexicon, type Collection, type Entry, type Level } from './content/lexicon.ts';
import { primer, questions, readings, type Question } from './content/lessons.ts';
import { adaptiveDifficulty, availableQuestions, collectionEntries, grade, questionSpoiler, type Progress } from './learning.ts';

export const questionById = new Map(questions.map(q => [q.id, q]));
export const collectionOrder = ['before','desert','faith','power','translation','beyond'] as const;
export type Mode = 'lesson' | 'due' | 'early';
export type Attempt = { id: string; round: number; step?: number; answer: string | null; mode: Mode; collection?: Collection };
export type Exam = { ids: string[]; answers: Record<string,string> };
export type Archive = {
  version: 1;
  spoiler: Level;
  seen: string[];
  correct: string[];
  readings: string[];
  activeFolio: string;
  readingChallenge: boolean;
  readingAnswers: string[];
  opening: string | null;
  attempt: Attempt | null;
  exam: Exam | null;
};

export const freshArchive = (): Archive => ({
  version:1, spoiler:0, seen:[], correct:[], readings:[], activeFolio:'supplies', readingChallenge:false, readingAnswers:[], opening:null, attempt:null, exam:null,
});

const validStrings = (value: unknown, allowed: (s:string)=>boolean) =>
  Array.isArray(value) ? [...new Set(value.filter((x):x is string => typeof x==='string' && allowed(x)))] : [];
const allReadingSlots = new Set(readings.flatMap(passage => passage.pieces.flatMap((part,i) => 'entry' in part ? [`${passage.id}:${i}`] : [])));
const validAnswer = (q:Question, value:unknown):value is string =>
  typeof value==='string' && q.choices.includes(value);

export function restoreArchive(raw:string|null):Archive {
  const clean=freshArchive();
  try {
    const data=JSON.parse(raw??'null') as Partial<Archive>|null;
    if(data?.version!==1)return clean;
    clean.spoiler=data.spoiler===1||data.spoiler===2?data.spoiler:0;
    clean.seen=validStrings(data.seen,s=>entries.has(s));
    clean.correct=validStrings(data.correct,s=>questionById.has(s));
    clean.readings=validStrings(data.readings,s=>readings.some(p=>p.id===s));
    clean.activeFolio=readings.find(p=>p.id===data.activeFolio)?.id??clean.activeFolio;
    clean.readingChallenge=data.readingChallenge===true;
    clean.readingAnswers=validStrings(data.readingAnswers,s=>allReadingSlots.has(s));
    clean.opening=['a','b','c','d'].includes(data.opening??'')?data.opening!:null;
    const a=data.attempt, q=a?questionById.get(a.id):undefined;
    if(a&&q&&Number.isSafeInteger(a.round)&&a.round>=0&&['lesson','due','early'].includes(a.mode)&&
      (a.collection===undefined||collections.includes(a.collection))){
      clean.attempt={id:a.id,round:a.round,answer:validAnswer(q,a.answer)?a.answer:null,mode:a.mode,...(a.step&&Number.isInteger(a.step)&&a.step>=1&&a.step<=5?{step:a.step}:{}),...(a.collection?{collection:a.collection}:{})};
    }
    const ids=validStrings(data.exam?.ids,s=>questionById.has(s)).slice(0,6);
    if(ids.length){
      const recorded=data.exam?.answers;
      const answers=Object.fromEntries(ids.flatMap(id=>validAnswer(questionById.get(id)!,recorded?.[id])?[[id,recorded![id]!]]:[]));
      clean.exam={ids,answers};
    }
    return clean;
  }catch{return clean;}
}

export function visibleEntry(id:string, spoiler:Level):Entry|undefined {
  const e=entries.get(id);
  return e&&e.spoiler<=spoiler?e:undefined;
}

export type Route =
  | { view:'home'|'translation'|'reading'|'progress'|'exam' }
  | { view:'lesson'; collection:Collection }
  | { view:'lexicon'; id?:string };
export function routeFor(hash:string):Route{
  const [view,id]=hash.replace(/^#\/?/,'').split('/');
  if(view==='lesson')return {view,collection:collections.find(item=>item===id)??'before'};
  if(view==='lexicon')return id?{view,id}:{view};
  if(view==='translation'||view==='reading'||view==='progress'||view==='exam')return {view};
  return {view:'home'};
}

const fold = (s:string) => s.normalize('NFKD').toLowerCase().replace(/\p{Diacritic}/gu,'').replace(/ł/g,'l').replace(/[’'ʾ]/g,'');
export function searchEntries(query:string,classification:string,collection:string,spoiler:Level,lang:Language):Entry[]{
  const filtered=lexicon.filter(e=>e.spoiler<=spoiler&&(!classes.some(c=>c===classification)||e.classification===classification)&&
    (!collections.some(c=>c===collection)||e.collections.some(c=>c===collection)));
  const words=fold(query.trim()).split(/\s+/).filter(Boolean);
  return filtered.filter(e=>{
    const loc=entryCopy[e.id]![lang];
    const hay=fold([e.spelling,...e.variants.map(v=>v.spelling),loc.gloss,loc.context,loc.literal??''].join(' '));
    return words.every(w=>hay.includes(w));
  }).sort((a,b)=>a.spelling.localeCompare(b.spelling,lang));
}
export function orderedLesson(collection:Collection,spoiler:Level):Entry[]{
  const items=collectionEntries(collection,spoiler);
  if(collection!=='before')return items;
  const order=new Map<string,number>(primer.map((id,i)=>[id,i]));
  return items.sort((a,b)=>(order.get(a.id)??100)-(order.get(b.id)??100));
}
export function lessonBank(collection:Collection,spoiler:Level):Question[]{
  return availableQuestions(spoiler,new Set(collectionEntries(collection,spoiler).map(e=>e.id)));
}
export function dueEntries(progress:Progress,spoiler:Level,now:number):Entry[]{
  return Object.entries(progress.reviews).filter(([id,review])=>review.due<=now&&visibleEntry(id,spoiler))
    .sort(([,a],[,b])=>a.due-b.due).map(([id])=>entries.get(id)!);
}

export function collectionStats(collection:Collection,state:Archive,progress:Progress){
  const pool=lessonBank(collection,state.spoiler);
  const items=collectionEntries(collection,state.spoiler);
  const read=items.filter(e=>state.seen.includes(e.id)||progress.reviews[e.id]).length;
  const correct=pool.filter(q=>state.correct.includes(q.id)).length;
  const passages=readings.filter(p=>p.collection===collection&&p.spoiler<=state.spoiler);
  const passagesRead=passages.filter(p=>state.readings.includes(p.id)).length;
  return {read,total:items.length,correct,questions:pool.length,passagesRead,passages:passages.length,
    complete:read===items.length&&correct===pool.length&&passagesRead===passages.length};
}

const kinds=['recognition','meaning','related','literal','cultural','structure'] as const;
export function planExam(progress:Progress,spoiler:Level):Exam{
  const target=adaptiveDifficulty(progress);
  const pool=availableQuestions(spoiler).sort((a,b)=>{
    const rating=(q:Question)=>{
      const review=progress.reviews[q.entry];
      return Math.abs(entries.get(q.entry)!.difficulty-target)*4+(review?.box??0);
    };
    return rating(a)-rating(b);
  });
  const selected:Question[]=[];
  for(const kind of kinds){
    const sameKind=pool.filter(q=>q.kind===kind);
    const item=sameKind.find(q=>!selected.some(s=>s.entry===q.entry))??sameKind[0];
    if(item)selected.push(item);
  }
  return {ids:selected.map(q=>q.id),answers:{}};
}
export function examQuestions(exam:Exam,spoiler:Level):Question[]{
  return exam.ids.flatMap(id=>{
    const q=questionById.get(id);
    return q&&questionSpoiler(q)<=spoiler?[q]:[];
  });
}
export function reportSummary(exam:Exam,progress:Progress,state:Archive){
  const list=examQuestions(exam,state.spoiler);
  const topics=new Set<string>();
  const scores={comprehension:{correct:0,total:0},interpretation:{correct:0,total:0}};
  for(const q of list){
    const choice=exam.answers[q.id];
    const score=q.kind==='literal'||q.kind==='cultural'?scores.interpretation:scores.comprehension;
    if(choice===undefined)continue;
    score.total++;
    if(grade(q,choice))score.correct++;
    else topics.add(q.entry);
  }
  return {
    ...scores,topics:[...topics].map(id=>entries.get(id)!),
    familiar:lexicon.filter(e=>e.spoiler<=state.spoiler&&(progress.reviews[e.id]?.box??0)>=2).length,
    terms:lexicon.filter(e=>e.spoiler<=state.spoiler).length,
    complete:list.length>0&&list.every(q=>exam.answers[q.id]!==undefined),
  };
}
