import test from 'node:test';
import assert from 'node:assert/strict';
import { copyIds, entryCopy, languages } from '../src/content/copy.ts';
import { classes, collections, entries, lexicon } from '../src/content/lexicon.ts';
import { lessonCopy, primer, questions, readings } from '../src/content/lessons.ts';
import { sources } from '../src/content/sources.ts';
import { availableQuestions, grade, questionSpoiler } from '../src/learning.ts';

const unique = list => new Set(list).size === list.length;
const normalise = value => value.normalize('NFKC').toLowerCase().replace(/\s+/gu,' ').trim();
function validEvidence(ref) {
  assert.ok(Object.hasOwn(sources,ref.source),ref.source);
  assert.ok(ref.locator.trim(),ref.source);
  assert.ok(['meaning','form','pronunciation','influence','context'].includes(ref.claim),ref.claim);
}
test('lexicon IDs and headwords are unique, with valid classification and complete metadata', () => {
  assert.ok(lexicon.length>=60 && lexicon.length<=100);
  assert.ok(unique(lexicon.map(e=>e.id)));
  assert.ok(unique(lexicon.map(e=>normalise(e.spelling))));
  for (const entry of lexicon) {
    assert.match(entry.id,/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.ok(entry.spelling.trim());
    assert.ok(classes.includes(entry.classification));
    assert.ok(['title','noun','verb','proper-name','phrase','particle','interjection','adverb',null].includes(entry.partOfSpeech));
    assert.ok([0,1,2].includes(entry.spoiler));
    assert.ok([1,2,3].includes(entry.difficulty));
    assert.ok(entry.collections.length && unique(entry.collections));
    assert.ok(entry.collections.every(c=>collections.includes(c)));
    assert.ok(['direct','documented-parallel'].includes(entry.confidence));
    assert.ok(entry.evidence.length>0);
    for(const id of entry.related)assert.ok(entries.has(id)&&entry.id!==id,id);
    for(const variant of entry.variants){assert.ok(variant.spelling.trim());validEvidence(variant.evidence);}
    entry.evidence.forEach(validEvidence);
    if(entry.pronunciation){assert.ok(entry.pronunciation.value.trim());validEvidence(entry.pronunciation.evidence);}
    if(entry.classification==='cinematic'){
      assert.ok(entry.evidence.some(e=>['primary-production','creator-interview'].includes(sources[e.source].type)));
    }
  }
});
test('source records use traceable locators, HTTPS URLs and dated access', () => {
  for(const record of Object.values(sources)){
    assert.equal(new URL(record.url).protocol,'https:');
    assert.match(record.accessed,/^\d{4}-\d{2}-\d{2}$/);
    for(const key of ['title','author','supports','limits'])assert.ok(record[key].trim());
  }
});
test('every word and collection has equivalent required fields and explicit optional fields in all languages', () => {
  assert.ok(unique(copyIds));
  assert.deepEqual(new Set(copyIds),new Set(lexicon.map(e=>e.id)));
  for(const entry of lexicon)for(const lang of languages){
    const row=entryCopy[entry.id][lang];
    for(const field of ['gloss','context'])assert.ok(row[field].trim(),entry.id);
    for(const field of ['literal','etymology','interpretation']){
      assert.equal(row[field]===null,entryCopy[entry.id].en[field]===null);
      if(row[field]!==null)assert.ok(row[field].trim(),entry.id);
    }
  }
  for(const id of collections)for(const lang of languages)assert.ok(lessonCopy[id][lang].every(s=>s.trim()));
  assert.ok(primer.every(id=>entries.get(id).spoiler===0));
  for(const lesson of readings)for(const piece of lesson.pieces)if('entry' in piece){
    assert.equal(entries.get(piece.entry).classification,'cinematic');
    assert.ok(entries.get(piece.entry).spoiler<=lesson.spoiler);
  }
});
test('questions have one correct answer, distinct translated options, and evidence for the intended match', () => {
  assert.ok(questions.length>=30);
  assert.ok(unique(questions.map(q=>q.id)));
  for(const q of questions){
    assert.ok(entries.has(q.entry));
    assert.equal(q.choices.length,4);
    assert.ok(unique(q.choices),q.id);
    assert.deepEqual(q.choices.filter(id=>grade(q,id)),[q.correct],q.id);
    assert.throws(()=>grade(q,'unavailable-choice'),RangeError);
    if('labels' in q){
      q.evidence.forEach(validEvidence);
      for(const lang of languages)assert.ok(q.prompt[lang].trim()&&q.explanation[lang].trim(),q.id);
    }else{
      assert.ok(q.choices.every(id=>entries.has(id)),q.id);
      if(q.kind==='related'){
        const related=entries.get(q.entry).related;
        assert.deepEqual(q.choices.filter(id=>related.includes(id)),[q.correct],q.id);
      }else assert.equal(q.correct,q.entry);
    }
    for(const lang of languages){
      const labels='labels' in q?q.labels[lang]:q.choices.map(id=>q.kind==='meaning'?entryCopy[id][lang].gloss:entries.get(id).spelling);
      assert.ok(labels.every(label=>normalise(label).length>0) && unique(labels.map(normalise)),q.id);
    }
  }
});
test('spoiler ceiling includes distractors and the question’s own declared level', () => {
  assert.ok(availableQuestions(0).every(q=>questionSpoiler(q)===0));
  const later=availableQuestions(1);
  assert.equal(later.length,questions.length);
  assert.ok(later.some(q=>q.id==='literal-sand'));
  assert.ok(availableQuestions(0).every(q=>q.entry!=='drink-sand'));
  const disguised={...questions[0],choices:['arrakis','sietch','usul','galach']};
  assert.deepEqual(availableQuestions(0,undefined,[disguised]),[]);
});
test('the sand idiom has independent evidence for spelling and use', () => {
  const expression=entries.get('drink-sand');
  assert.equal(expression.spelling,'Zaihaash lek');
  assert.ok(expression.evidence.some(e=>e.source==='dialogue'));
  assert.ok(expression.evidence.some(e=>e.source==='sandInterview'));
});
