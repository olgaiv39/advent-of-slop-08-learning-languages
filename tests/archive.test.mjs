import test from 'node:test';
import assert from 'node:assert/strict';
import { classes, collections, lexicon } from '../src/content/lexicon.ts';
import { questions } from '../src/content/lessons.ts';
import { freshProgress, recordReview, questionSpoiler } from '../src/learning.ts';
import {
  collectionStats, dueEntries, examQuestions, freshArchive, lessonBank, planExam, reportSummary,
  restoreArchive, routeFor, searchEntries, visibleEntry,
} from '../src/archive.ts';

test('all questions and entries have a path into the production archive',()=>{
  const questionIds=new Set(collections.flatMap(c=>lessonBank(c,1).map(q=>q.id)));
  assert.deepEqual(questionIds,new Set(questions.map(q=>q.id)));
  assert.equal(searchEntries('','','',1,'en').length,75);
  for(const id of classes)assert.equal(searchEntries('',id,'',1,'en').length,lexicon.filter(e=>e.classification===id).length);
  for(const code of collections)assert.ok(routeFor('#/lesson/'+code).collection===code);
});
test('dictionary search is tolerant of punctuation and Polish diacritics and excludes hidden matches',()=>{
  assert.equal(searchEntries('Zaihaash lek','','',0,'en').length,0);
  assert.deepEqual(searchEntries('zaihaash','','',1,'en').map(item=>item.id),['drink-sand']);
  assert.ok(searchEntries("Muad'Dib",'','',1,'ru').some(item=>item.id==='muad-dib'));
  assert.ok(searchEntries('GLOS SPOZA','name-title','faith',0,'pl').some(item=>item.id==='lisan-al-gaib'));
  assert.equal(visibleEntry('usul',0),undefined);
});
test('examination plans cover six skills and preserve a safe personal report if spoilers are lowered',()=>{
  const progress=recordReview(recordReview(freshProgress(),'lek',true,1),'lek',true,2);
  const a=planExam(progress,0);
  assert.deepEqual(a,planExam(progress,0));
  assert.equal(a.ids.length,6);
  assert.equal(new Set(examQuestions(a,0).map(q=>q.kind)).size,6);
  for(const q of examQuestions(a,0))assert.equal(questionSpoiler(q),0);
  const exam={ids:['literal-sand','recognise-arrakis'],answers:{'literal-sand':'b','recognise-arrakis':'salusa'}};
  const archive=freshArchive();
  const safe=reportSummary(exam,progress,archive);
  assert.equal(safe.familiar,1);
  assert.equal(safe.complete,true);
  assert.deepEqual(safe.topics.map(item=>item.id),['arrakis']);
  assert.equal(safe.interpretation.total,0);
  const expanded=reportSummary(exam,progress,{...archive,spoiler:1});
  assert.equal(expanded.interpretation.total,1);
  assert.deepEqual(expanded.topics.map(item=>item.id),['drink-sand','arrakis']);
});
test('a due queue and completed collection remain consistent with a Phase 1 progress record',()=>{
  const progress=recordReview(recordReview(freshProgress(),'ekkeri',true,1),'usul',false,2);
  assert.deepEqual(dueEntries(progress,0,9e8).map(e=>e.id),['ekkeri']);
  const state=freshArchive();
  const initial=collectionStats('before',state,progress);
  assert.equal(initial.read,1);
  assert.equal(initial.complete,false);
  state.seen=lexicon.filter(e=>e.collections.includes('before')).map(e=>e.id);
  state.correct=lessonBank('before',state.spoiler).map(q=>q.id);
  state.readings=['supplies'];
  assert.equal(collectionStats('before',state,progress).complete,true);
});
test('local session state restores active reading, examination and question choices',()=>{
  const state=freshArchive();
  state.seen=['arrakis','missing','arrakis'];
  state.attempt={id:'recognise-arrakis',round:2,answer:'sietch',mode:'lesson',collection:'before'};
  state.exam={ids:['literal-sand','recognise-arrakis'],answers:{'literal-sand':'d','recognise-arrakis':'unknown'}};
  state.activeFolio='inventory';state.readingChallenge=true;
  state.readingAnswers=['inventory:1','invalid'];
  const restored=restoreArchive(JSON.stringify(state));
  assert.deepEqual(restored.seen,['arrakis']);
  assert.deepEqual(restored.attempt,state.attempt);
  assert.deepEqual(restored.exam.answers,{'literal-sand':'d'});
  assert.equal(restored.activeFolio,'inventory');
  assert.equal(restored.readingChallenge,true);
  assert.deepEqual(restored.readingAnswers,['inventory:1']);
  assert.deepEqual(restoreArchive('broken'),freshArchive());
});
