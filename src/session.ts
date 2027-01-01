import { dueEntries, examQuestions, lessonBank, questionById, visibleEntry } from './archive.ts';
import type { Archive, Attempt, Mode } from './archive.ts';
import type { Collection } from './content/lexicon.ts';
import { availableQuestions, grade, nextQuestion, questionSpoiler, recordReview } from './learning.ts';
import type { Progress } from './learning.ts';

export function practiceQuestion(archive:Archive,collection?:Collection){
  const attempt=archive.attempt;
  if(!attempt)return;
  if(collection){
    if(attempt.mode!=='lesson'||attempt.collection!==collection)return;
    const bank=lessonBank(collection,archive.spoiler);
    return bank.find(q=>q.id===attempt.id);
  }
  if(attempt.mode==='lesson')return;
  const question=questionById.get(attempt.id);
  if(question&&questionSpoiler(question)<=archive.spoiler)return question;
}

export function startPractice(archive:Archive,progress:Progress,now:number,mode:Mode,collection?:Collection,indexedId?:string,step=1):Attempt|null{
  const {spoiler,correct}=archive;
  let pool=collection?lessonBank(collection,spoiler):availableQuestions(spoiler);
  if(mode==='due'){
    const due=new Set(dueEntries(progress,spoiler,now).map(entry=>entry.id));
    pool=pool.filter(q=>due.has(q.entry));
  }else if(!indexedId){
    const incomplete=pool.filter(q=>!correct.includes(q.id));
    if(incomplete.length)pool=incomplete;
  }
  const q=indexedId?pool.find(q=>q.id===indexedId):nextQuestion(pool,progress,now,mode!=='due');
  return q?{id:q.id,round:progress.reviews[q.entry]?.attempts??0,step,answer:null,mode,...(collection?{collection}:{})}:null;
}

export function answerPractice(archive:Archive,progress:Progress,collection:Collection|undefined,value:string,now:number){
  const attempt=archive.attempt, q=practiceQuestion(archive,collection);
  if(!attempt||!q||attempt.answer!==null||!q.choices.includes(value))return;
  const success=grade(q,value);
  return {
    archive:{...archive,attempt:{...attempt,answer:value},
      seen:visibleEntry(q.entry,archive.spoiler)&&!archive.seen.includes(q.entry)?[...archive.seen,q.entry]:archive.seen,
      correct:success&&!archive.correct.includes(q.id)?[...archive.correct,q.id]:archive.correct},
    progress:recordReview(progress,q.entry,success,now),
  };
}

export function answerExam(archive:Archive,viewed:string|null,value:string){
  const exam=archive.exam;
  if(!exam||viewed)return;
  const question=examQuestions(exam,archive.spoiler).find(item=>!exam.answers[item.id]);
  if(!question||!question.choices.includes(value))return;
  return {exam:{...exam,answers:{...exam.answers,[question.id]:value}},viewed:question.id};
}
