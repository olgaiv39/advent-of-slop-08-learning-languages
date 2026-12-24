import test from 'node:test';
import assert from 'node:assert/strict';
import { entries } from '../src/content/lexicon.ts';
import { primer, questions, readings } from '../src/content/lessons.ts';
import { adaptiveDifficulty, availableQuestions, choiceOrder, freshProgress, languageFor, nextQuestion, readingView,
  recordReview, restoreProgress, visibleEntries } from '../src/learning.ts';

const day=86_400_000, now=day*100;
test('a successful review schedules a longer interval and a lapse brings it forward', () => {
  const empty=freshProgress();
  const first=recordReview(empty,'ekkeri',true,now);
  const second=recordReview(first,'ekkeri',true,now+day);
  const lapse=recordReview(second,'ekkeri',false,now+2*day);
  assert.deepEqual(empty.reviews,{});
  assert.equal(first.reviews.ekkeri.due,now+day);
  assert.equal(second.reviews.ekkeri.due,now+4*day);
  assert.equal(lapse.reviews.ekkeri.box,1);
  assert.equal(lapse.reviews.ekkeri.due,now+2*day+600_000);
  assert.throws(()=>recordReview(empty,'missing',true,now));
});
test('spaced reviews precede novelty when due, and replay uses a stable order', () => {
  const pool=availableQuestions(0,new Set(primer));
  const progress=recordReview(freshProgress(),'arrakis',true,now);
  assert.notEqual(nextQuestion(pool,progress,now)?.entry,'arrakis');
  assert.equal(nextQuestion(pool,progress,now+day)?.entry,'arrakis');
  const q=questions[0];
  assert.deepEqual(choiceOrder(q,3),choiceOrder(q,3));
  assert.deepEqual(new Set(choiceOrder(q,3)),new Set(q.choices));
  assert.ok(new Set(Array.from({length:10},(_,i)=>choiceOrder(q,i).join(','))).size>3);
});
test('successful reviews widen the lesson window and high accuracy unlocks higher difficulty', () => {
  const lesson=primer.map(id=>entries.get(id));
  let progress=freshProgress();
  assert.equal(visibleEntries(lesson,progress).length,4);
  for(let i=0;i<4;i++)progress=recordReview(progress,primer[i],true,now);
  assert.equal(visibleEntries(lesson,progress).length,8);
  assert.equal(adaptiveDifficulty(progress),2);
  for(let i=0;i<8;i++)progress=recordReview(progress,'arrakis',true,now);
  assert.equal(adaptiveDifficulty(progress),3);
  assert.equal(adaptiveDifficulty(freshProgress()),1);
});
test('reading replaces only recalled verified words and preserves spoiler filtering', () => {
  const empty=freshProgress();
  const passage=readings[0].pieces;
  assert.equal(readingView(passage,'pl',empty,0).some(p=>p.text==='Woda'),true);
  const progress=recordReview(recordReview(empty,'ekkeri',true,now),'ekkeri',true,now+day);
  for(const lang of ['en','pl','ru']){
    const parts=readingView(passage,lang,progress,0);
    assert.equal(parts.find(p=>p.state==='known').text,'Ekkeri');
    assert.equal(parts.filter(p=>p.state==='gloss').length,1);
  }
  assert.deepEqual(readingView([{entry:'drink-sand'}],'en',empty,0),[{text:'…',state:'hidden'}]);
});
test('language changes leave stable progress and choices intact, including after reload', () => {
  const url = lang => new URL('https://example.test/arrakis/?lang='+lang);
  const progress=recordReview(freshProgress(),'lek',true,now);
  for(const lang of ['en','pl','ru']){
    assert.equal(languageFor(url(lang),'en',['pl-PL']),lang);
    assert.deepEqual(restoreProgress(JSON.stringify(progress)),progress);
  }
  assert.equal(languageFor(url('xx'),'ru',['pl-PL']),'ru');
  assert.equal(languageFor(url('xx'),null,['fr-FR','pl-PL']),'pl');
  assert.equal(languageFor(url('xx'),null,[]),'en');
  assert.deepEqual(restoreProgress('{broken'),freshProgress());
  assert.deepEqual(restoreProgress(JSON.stringify({version:1,reviews:{...progress.reviews,alien:progress.reviews.lek}})),progress);
});
