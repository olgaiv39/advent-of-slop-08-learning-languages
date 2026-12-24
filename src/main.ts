import './style.css';
import { entryCopy, languages, type Language } from './content/copy.ts';
import { lessonCopy, primer, questions, readings, type Question } from './content/lessons.ts';
import { entries, type Entry } from './content/lexicon.ts';
import { sources } from './content/sources.ts';
import { classCopy, ui } from './content/ui.ts';
import {
  availableQuestions, choiceOrder, grade, languageFor, nextQuestion, readingView, recordReview, restoreProgress, visibleEntries,
} from './learning.ts';

const app=document.querySelector<HTMLElement>('#app')!;
const progressKey='arrakis-progress-v1', languageKey='arrakis-language';
function load(key:string):string|null {
  try {return localStorage.getItem(key);} catch {return null;}
}
function save(key:string,value:string){
  try {localStorage.setItem(key,value);} catch { /* The preview remains usable in memory. */ }
}
const esc = (s:string) => s.replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]!);
const preview=primer.map(id=>entries.get(id)!);
const practiceIds=new Set([...primer,'lek']);
const previewBank=availableQuestions(0,practiceIds,questions);
let lang:Language=languageFor(new URL(location.href),load(languageKey),navigator.languages);
let progress=restoreProgress(load(progressKey));
let selected:Entry=preview[0]!;
let question:Question|undefined;
let answer:string|null=null;
let attempt=0;
const t=(key:keyof typeof ui)=>ui[key][lang];
const row=(entry:Entry)=>entryCopy[entry.id]![lang];

function picker(entry:Entry) {
  return `<button type="button" class="word" data-word="${entry.id}" aria-pressed="${selected.id===entry.id}">
    <span>${esc(entry.spelling)}</span><small>${esc(classCopy[entry.classification][lang])}</small></button>`;
}
function detail() {
  const data=row(selected);
  const cite=selected.evidence.filter(e=>e.source!=='transcript');
  return `<article class="entry" aria-labelledby="word-title">
    <p class="label">${esc(classCopy[selected.classification][lang])}</p>
    <h3 id="word-title" tabindex="-1">${esc(selected.spelling)}</h3>
    <p class="definition">${esc(data.gloss)}</p><p>${esc(data.context)}</p>
    ${data.literal?`<p><b>${esc(t('literal'))}</b> · ${esc(data.literal)}</p>`:''}
    ${data.interpretation?`<p><b>${esc(t('interpretation'))}</b> · ${esc(data.interpretation)}</p>`:''}
    ${selected.pronunciation?`<p class="cue"><b>${esc(t('pronunciation'))}</b> · ${esc(selected.pronunciation.value)}</p>`:''}
    <details><summary>${esc(t('guide'))}</summary>
      ${data.etymology?`<p><b>${esc(t('etymology'))}</b> · ${esc(data.etymology)}</p>`:''}
      ${selected.variants.length?`<p><b>${esc(t('variants'))}</b> · ${selected.variants.map(item=>`<a href="${esc(sources[item.evidence.source].url)}">${esc(item.spelling)}</a>`).join(', ')}</p>`:''}
      <ul>${cite.map(e=>`<li><a href="${esc(sources[e.source].url)}">${esc(sources[e.source].title)}</a><small>${esc(e.locator)}</small></li>`).join('')}</ul>
    </details></article>`;
}
function questionLabel(q:Question,id:string) {
  if('labels' in q)return q.labels[lang][q.choices.indexOf(id)]!;
  const option=entries.get(id)!;
  return q.kind==='meaning'?row(option).gloss:option.spelling;
}
function exercise() {
  if(!question)return `<p>${esc(t('done'))}</p><button class="action" data-action="again">${esc(t('again'))}</button>`;
  const q=question;
  const prompt='prompt' in q?q.prompt[lang]:t(q.kind);
  const entry=entries.get(q.entry)!;
  const label=q.kind==='recognition'?row(entry).gloss:entry.spelling;
  const feedback=answer===null?'':grade(q,answer)?t('correct'):`${t('incorrect')} «${questionLabel(q,q.correct)}».`;
  return `<h3 id="prompt" tabindex="-1">${esc(prompt)}</h3>
    ${'prompt' in q?'':`<p class="exercise-word">${esc(label)}</p>`}
    <div class="answers">${choiceOrder(q,attempt).map(id=>`<button type="button" data-choice="${esc(id)}" ${answer===null?'':'disabled'}
      class="${answer!==null&&id===q.correct?'correct':''} ${answer===id&&id!==q.correct?'incorrect':''}">${esc(questionLabel(q,id))}</button>`).join('')}</div>
    ${answer===null?'':`<div class="feedback" role="status" tabindex="-1">${esc(feedback)}
      <p>${esc('explanation' in q?q.explanation[lang]:row(entry).context)}</p>
      <button class="action" type="button" data-action="next">${esc(t('next'))}</button></div>`}`;
}
function reading() {
  return readingView(readings[0].pieces,lang,progress,0).map(piece=>
    piece.state==='known'?`<span class="recalled" title="${esc(piece.gloss!)}">${esc(piece.text)}</span>`:esc(piece.text)).join('');
}
function choose(allowEarly=false) {
  const visible=new Set(visibleEntries(preview,progress).map(e=>e.id));
  const eligible=previewBank.filter(q=>visible.has(q.entry));
  question=nextQuestion(eligible,progress,Date.now(),allowEarly);
  attempt=question?progress.reviews[question.entry]?.attempts??0:0;
  answer=null;
}
function render() {
  document.documentElement.lang=lang;
  document.title=t('title');
  document.querySelector('meta[name=description]')?.setAttribute('content',t('subtitle')+' '+t('eyebrow'));
  const [chapter,summary]=lessonCopy.before[lang];
  app.innerHTML=`
    <header class="topline">
      <span class="label">${esc(t('genre'))}</span>
      <nav class="languages" aria-label="${esc(t('language'))}">
        ${languages.map(language=>`<button type="button" data-lang="${language}" aria-pressed="${language===lang}"
          lang="${language}" aria-label="${({en:'English',pl:'Polski',ru:'Русский'})[language]}">${language.toUpperCase()}</button>`).join('')}
      </nav>
    </header>
    <section class="intro" aria-labelledby="title">
      <p class="label">${esc(t('eyebrow'))}</p>
      <h1 id="title">${esc(t('title'))}</h1>
      <p class="subtitle">${esc(t('subtitle'))}</p>
      <p class="lede">${esc(t('introduction'))}</p>
      <a class="action" href="#preview">${esc(t('start'))}</a>
      <small class="development">${esc(t('development'))}</small>
    </section>
    <section id="preview" class="preview" aria-labelledby="lesson-title">
      <header><h2 id="lesson-title">${esc(chapter!)}</h2><p>${esc(summary!)}</p></header>
      <div class="lexicon">
        <nav class="words" aria-label="${esc(t('list'))}">
          <p class="label">${esc(t('inspect'))}</p>${preview.map(picker).join('')}
        </nav>
        ${detail()}
      </div>
    </section>
    <section class="practice" aria-labelledby="practice-title">
      <h2 id="practice-title">${esc(t('practice'))}</h2>${exercise()}
    </section>
    <section class="reading" aria-labelledby="reading-title">
      <h2 id="reading-title">${esc(t('reading'))}</h2><p>${esc(t('readingNote'))}</p><blockquote>${reading()}</blockquote>
    </section>
    <footer>
      <p>${esc(t('privacy'))}</p>
      <div><a href="https://github.com/olgaiv39/advent-of-slop-08-learning-languages/blob/main/METHODOLOGY.md">${esc(t('methods'))}</a>
      <a href="./data/arrakis.json" download>${esc(t('dataset'))}</a>
      <a href="https://olgaiv39.github.io/advent-of-slop-12-philosophers-fighting/?lang=${lang}">${esc(t('companion'))}</a></div>
    </footer>`;
}
app.addEventListener('click',event=>{
  const button=(event.target as Element).closest('button');
  if(!button)return;
  const language=button.dataset.lang;
  if(languages.some(item=>item===language)){
    lang=language as Language;
    save(languageKey,lang);
    const url=new URL(location.href);url.searchParams.set('lang',lang);history.replaceState(null,'',url);
    render();app.querySelector<HTMLButtonElement>(`[data-lang="${lang}"]`)?.focus();return;
  }
  const word=button.dataset.word;
  if(word&&entries.has(word)){
    selected=entries.get(word)!;render();
    const target=matchMedia('(max-width: 650px)').matches?'#word-title':`[data-word="${word}"]`;
    app.querySelector<HTMLElement>(target)?.focus();return;
  }
  if(button.dataset.choice&&question&&answer===null){
    answer=button.dataset.choice;
    progress=recordReview(progress,question.entry,grade(question,answer),Date.now());
    save(progressKey,JSON.stringify(progress));render();
    app.querySelector<HTMLElement>('.feedback')?.focus();return;
  }
  if(button.dataset.action){
    choose(button.dataset.action==='again');render();
    app.querySelector<HTMLElement>('#prompt, [data-action="again"]')?.focus();
  }
});
choose();render();
