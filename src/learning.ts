import { entryCopy, languages, type Language } from './content/copy.ts';
import { entries, lexicon, type Collection, type Difficulty, type Entry, type Level } from './content/lexicon.ts';
import { questions, type Question, type ReadingPiece } from './content/lessons.ts';

export type Review = { box: number; due: number; attempts: number; correct: number };
export type Progress = { version: 1; reviews: Record<string,Review> };
export const freshProgress = ():Progress => ({version:1,reviews:{}});
const DAY=86_400_000;
const MINUTE=60_000;
const intervals=[0,1,3,7,16,30] as const;
const isLang = (s: unknown): s is Language => languages.some(lang=>lang===s);
export function languageFor(url:URL, saved:unknown, preferred:readonly string[]=[]):Language {
  const explicit=url.searchParams.get('lang')?.toLowerCase();
  if(isLang(explicit))return explicit;
  if(isLang(saved))return saved;
  return preferred.map(value=>value.toLowerCase().split('-')[0]).find(isLang)??'en';
}
export function restoreProgress(raw: string | null):Progress {
  try {
    const data=JSON.parse(raw??'null') as Partial<Progress>|null;
    if(data?.version!==1||!data.reviews||typeof data.reviews!=='object')return freshProgress();
    const pairs=Object.entries(data.reviews).filter(([id,value])=>
      entries.has(id)&&value&&Number.isInteger(value.box)&&value.box>=0&&value.box<intervals.length&&
      Number.isFinite(value.due)&&value.due>=0&&Number.isSafeInteger(value.attempts)&&value.attempts>0&&
      Number.isSafeInteger(value.correct)&&value.correct>=0&&value.correct<=value.attempts);
    return {version:1,reviews:Object.fromEntries(pairs)};
  } catch {
    return freshProgress();
  }
}
export function collectionEntries(collection:Collection, spoiler:Level):Entry[]{
  return lexicon.filter(e=>e.collections.includes(collection)&&e.spoiler<=spoiler);
}
export function questionSpoiler(q:Question):number {
  return Math.max(entries.get(q.entry)?.spoiler??Infinity,
    ...('labels' in q?[q.spoiler]:q.choices.map(id=>entries.get(id)?.spoiler??Infinity)));
}
export function availableQuestions(spoiler:Level, allowed?:ReadonlySet<string>, bank=questions):Question[]{
  return bank.filter(q=>(!allowed||allowed.has(q.entry))&&questionSpoiler(q)<=spoiler);
}
export function grade(question:Question, choice:string):boolean{
  if(!question.choices.includes(choice))throw new RangeError('Choice is unavailable');
  return question.correct===choice;
}
export function recordReview(progress:Progress,id:string,correct:boolean,now:number):Progress {
  if(!entries.has(id)||!Number.isFinite(now)||now<0)throw new RangeError('Invalid review');
  const last=progress.reviews[id];
  const box=correct?Math.min((last?.box??0)+1,intervals.length-1):Math.max(0,(last?.box??0)-1);
  const review={box,attempts:(last?.attempts??0)+1,correct:(last?.correct??0)+Number(correct),
    due:now+(correct?intervals[box]!*DAY:10*MINUTE)};
  return {version:1,reviews:{...progress.reviews,[id]:review}};
}
export function adaptiveDifficulty(progress:Progress):Difficulty{
  const reviews=Object.values(progress.reviews);
  const attempts=reviews.reduce((sum,r)=>sum+r.attempts,0);
  const ratio=attempts?reviews.reduce((sum,r)=>sum+r.correct,0)/attempts:0;
  if(attempts>=12&&ratio>=.8)return 3;
  return attempts>=4&&ratio>=.6?2:1;
}
export function visibleEntries(items:readonly Entry[], progress:Progress):Entry[]{
  const known=items.filter(item=>(progress.reviews[item.id]?.box??0)>0).length;
  return items.slice(0,4+known);
}
export function nextQuestion(pool:readonly Question[], progress:Progress, now:number, allowEarly=false):Question|undefined{
  const difficulty=adaptiveDifficulty(progress);
  const known=(q:Question)=>progress.reviews[q.entry];
  const due=pool.filter(q=>known(q)&&known(q)!.due<=now)
    .sort((a,b)=>known(a)!.due-known(b)!.due||known(a)!.box-known(b)!.box);
  const novel=pool.filter(q=>!known(q)).sort((a,b)=>{
    const da=entries.get(a.entry)!.difficulty, db=entries.get(b.entry)!.difficulty;
    return Math.abs(da-difficulty)-Math.abs(db-difficulty);
  });
  const first=due[0]??novel[0]??(allowEarly?[...pool].sort((a,b)=>(known(a)?.due??0)-(known(b)?.due??0))[0]:undefined);
  if(!first)return;
  const variants=pool.filter(q=>q.entry===first.entry);
  return variants[(known(first)?.attempts??0)%variants.length];
}
export function choiceOrder(q:Question, attempt=0):string[]{
  let next=2166136261;
  for(const char of `${q.id}/${attempt}`)next=Math.imul(next^char.charCodeAt(0),16777619)>>>0;
  const options=[...q.choices];
  for(let i=options.length-1;i>0;i--){
    next=(Math.imul(next,1664525)+1013904223)>>>0;
    const j=next%(i+1);
    [options[i],options[j]]=[options[j]!,options[i]!];
  }
  return options;
}
export function readingView(pieces:readonly ReadingPiece[],language:Language,progress:Progress,spoiler:Level) {
  return pieces.map(piece=>{
    if('text' in piece)return {text:piece.text[language],state:'text' as const};
    const term=entries.get(piece.entry);
    if(!term||term.spoiler>spoiler)return {text:'…',state:'hidden' as const};
    const translation=entryCopy[term.id]![language].gloss;
    const recalled=(progress.reviews[term.id]?.box??0)>=2;
    return {text:recalled?term.spelling:translation,gloss:translation,state:recalled?'known' as const:'gloss' as const};
  });
}
