import assert from 'node:assert/strict';
import test from 'node:test';
import { freshArchive, lessonBank, planExam } from '../src/archive.ts';
import { questions } from '../src/content/lessons.ts';
import { freshProgress } from '../src/learning.ts';
import { answerExam, answerPractice, practiceQuestion, startPractice } from '../src/session.ts';

test('practice accepts one valid answer to the question actually shown',()=>{
  const archive=freshArchive(),progress=freshProgress(),now=10;
  const question=lessonBank('before',0)[0];
  const attempt=startPractice(archive,progress,now,'lesson','before',question.id);
  const started={...archive,attempt};
  assert.equal(practiceQuestion(started,'before'),question);
  assert.equal(practiceQuestion(started,'faith'),undefined);
  assert.equal(answerPractice(started,progress,undefined,question.correct,now),undefined);
  assert.equal(answerPractice(started,progress,'before','invalid',now),undefined);
  for(const choice of question.choices){
    const fixed=answerPractice(started,progress,'before',choice,now);
    assert.deepEqual(fixed.archive.correct,choice===question.correct?[question.id]:[]);
    assert.deepEqual(fixed.archive.seen,[question.entry]);
    assert.equal(fixed.progress.reviews[question.entry].attempts,1);
    assert.equal(answerPractice(fixed.archive,fixed.progress,'before',choice,now),undefined);
  }
  assert.equal(attempt.answer,null);
});

test('exam feedback blocks another submission until the next question is displayed',()=>{
  let archive={...freshArchive(),exam:planExam(freshProgress(),0)};
  const original=archive.exam.ids.slice();
  for(const id of original){
    const q=questions.find(q=>q.id===id);
    const result=answerExam(archive,null,q.correct);
    assert.equal(result.viewed,id);
    assert.equal(answerExam({...archive,exam:result.exam},id,q.correct),undefined);
    archive={...archive,exam:result.exam};
  }
  assert.deepEqual(Object.keys(archive.exam.answers),original);
  assert.equal(answerExam(archive,null,'a'),undefined);
});

test('a shared question belongs to the collection that started the attempt',()=>{
  const archive=freshArchive(),progress=freshProgress();
  const question=lessonBank('before',0).find(q=>lessonBank('desert',0).some(item=>item.id===q.id));
  assert.ok(question,'The frozen bank has an intentionally shared question');
  const attempt=startPractice(archive,progress,0,'lesson','before',question.id);
  const started={...archive,attempt};
  assert.equal(practiceQuestion(started,'before'),question);
  assert.equal(practiceQuestion(started,'desert'),undefined);
  assert.equal(answerPractice(started,progress,'desert',question.correct,0),undefined);
});
