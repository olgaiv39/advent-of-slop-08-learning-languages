import { entryCopy, languages, type Language } from './content/copy.ts';
import { archiveCopy as a } from './content/archive-copy.ts';
import { classCopy, ui } from './content/ui.ts';
import { entries, lexicon, classes, type Collection, type Entry } from './content/lexicon.ts';
import { lessonCopy, readings, type Question } from './content/lessons.ts';
import { sources, type Evidence, type SourceType } from './content/sources.ts';
import { choiceOrder, grade, questionSpoiler, readingView, type Progress } from './learning.ts';
import {
  collectionOrder, collectionStats, dueEntries, examQuestions, lessonBank, orderedLesson, questionById, reportSummary,
  searchEntries, visibleEntry, type Archive, type Route,
} from './archive.ts';

export const x = (s:string) => s.replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]!);
export type LocalView = {
  lang:Language; state:Archive; progress:Progress; route:Route;
  note:string; card:string; extraWords:boolean; recall:0|1|2;
  query:string; classification:string; filterCollection:string;
  compareId:string; compareTab:'literal'|'contextual'|'cultural'|'evidence';
  folio:string; readingChallenge:boolean; readingHints:ReadonlySet<string>; readingMiss:string;
};
const caption=(c:LocalView,id:keyof typeof a)=>a[id][c.lang];
const wordCopy=(c:LocalView,entry:Entry)=>entryCopy[entry.id]![c.lang];
const cls=(c:LocalView,entry:Entry)=>classCopy[entry.classification][c.lang];
const uiText=(c:LocalView,id:keyof typeof ui)=>ui[id][c.lang];
const chapter=(c:LocalView,id:Collection)=>lessonCopy[id][c.lang][0]!;
const companion='https://olgaiv39.github.io/advent-of-slop-12-philosophers-fighting/';
export const button=(label:string,action:string,value='',sty='quiet')=>
  `<button type="button" class="${sty}" data-action="${action}" data-value="${x(value)}">${x(label)}</button>`;
const link=(label:string,url:string,sty='quiet')=>`<a class="${sty}" href="${x(url)}">${x(label)}</a>`;
const ratio=(part:number,full:number)=>`${part} / ${full}`;
const styleBySource={
  'primary-text':'primaryText','primary-production':'production','creator-interview':'interview',
  scholarship:'scholarship',reference:'reference',transcription:'transcription',
} as const satisfies Record<SourceType,keyof typeof a>;
const spanLabel=(s:string)=>`<span class="overline">${x(s)}</span>`;

export function layout(c:LocalView,body:string) {
  const view=c.route.view;
  const labels=[['lesson/before','lessons','lesson'],['lexicon','lexicon','lexicon'],['translation','comparison','translation'],
    ['reading','read','reading'],['progress','journal','progress'],['exam','challenge','exam']] as const;
  return `<a class="skip" href="#content">${x(caption(c,'skip'))}</a>
    <header class="site-header">
      <div class="shell site-top">
        <a class="wordmark" href="#/" ${view==='home'?'aria-current="page"':''}><span aria-hidden="true" class="mark"></span>${x(caption(c,'archive'))}</a>
        <div class="site-preferences">
          <label class="spoiler-label"><span>${x(caption(c,'spoiler'))}</span>
            <select id="spoiler" aria-label="${x(caption(c,'spoiler'))}"><option value="0" ${c.state.spoiler===0?'selected':''}>${x(caption(c,'safe'))}</option>
            <option value="1" ${c.state.spoiler!==0?'selected':''}>${x(caption(c,'partTwo'))}</option></select></label>
          <div class="languages" role="group" aria-label="${x(uiText(c,'language'))}">
            ${languages.map(lang=>`<button type="button" data-action="lang" data-value="${lang}" lang="${lang}" aria-label="${({en:'English',pl:'Polski',ru:'Русский'})[lang]}" aria-pressed="${lang===c.lang}">${lang.toUpperCase()}</button>`).join('')}
          </div>
        </div>
      </div>
      <nav class="major-nav shell" aria-label="${x(caption(c,'archive'))}">${labels.map(([path,key,v])=>
        `<a href="#/${path}" ${view===v?'aria-current="page"':''}>${x(caption(c,key))}</a>`).join('')}</nav>
    </header>
    <main id="content" tabindex="-1">${body}</main>
    <footer class="site-footer shell">
      <p>${x(uiText(c,'genre'))} · ${x(uiText(c,'privacy'))}</p>
      <div><a href="https://github.com/olgaiv39/advent-of-slop-08-learning-languages/blob/main/METHODOLOGY.md">${x(uiText(c,'methods'))}</a>
      <a href="./data/arrakis.json" download>${x(caption(c,'fullDataset'))}</a>
      <a href="${companion}?lang=${c.lang}">${x(uiText(c,'companion'))}</a></div>
    </footer>
    <div role="status" id="notice" class="sr-only">${x(c.note)}</div>`;
}
const header=(c:LocalView,title:string,description='',art=false)=>`
  <header class="pagehead ${art?'pagehead-art':''}">
    <div class="shell"><h1>${x(title)}</h1>${description?`<p>${x(description)}</p>`:''}</div>
  </header>`;

function sourceList(c:LocalView,evidence:readonly Evidence[]) {
  return `<ul class="source-list">${evidence.map(ev=>{
    const ref=sources[ev.source];
    return `<li>${spanLabel(caption(c,styleBySource[ref.type]))}
      <a href="${x(ref.url)}" target="_blank" rel="noopener noreferrer">${x(ref.title)} ↗</a>
      <small>${x(ref.author)} · ${x(ev.locator)}</small></li>`;
  }).join('')}</ul>`;
}
function sourceDetails(c:LocalView,ev:readonly Evidence[]){
  return `<details class="evidence"><summary>${x(caption(c,'evidence'))}</summary>
    <p class="muted small">${x(caption(c,'sourceCaution'))}</p>${sourceList(c,ev)}</details>`;
}

export function home(c:LocalView) {
  const idiom=entries.get('drink-sand')!;
  const openingQuestion=questionById.get('context-sand')!;
  if(!('labels' in openingQuestion))throw new Error('Missing opening expression');
  const data=wordCopy(c,idiom), choice=c.state.opening;
  const code=choice!==null&&validChoice(openingQuestion,choice)&&grade(openingQuestion,choice);
  return `<section class="hero">
    <img class="hero-art" src="./art/archive.webp" alt="" width="1536" height="1024" fetchpriority="high">
    <div class="sand" aria-hidden="true"></div>
    <div class="shell hero-copy">
      ${spanLabel(uiText(c,'eyebrow'))}
      <h1>${x(uiText(c,'title'))}</h1>
      <p class="subtitle">${x(uiText(c,'subtitle'))}</p>
      <section class="opening-discovery" aria-labelledby="discovery">
        <div class="idiom-name"><span aria-hidden="true" class="mark"></span> ${x(idiom.spelling)}</div>
        <h2 id="discovery">${x(caption(c,'discovery'))}</h2>
        ${choice===null?`<div class="answer-list opening-answers">${choiceOrder(openingQuestion).map(id=>
          button(openingQuestion.labels[c.lang][openingQuestion.choices.indexOf(id)]!,'opening',id,'answer')).join('')}</div>`:
          `<div class="opening-result" id="opening-result" tabindex="-1">
            <p class="feedback-line">${x(code?uiText(c,'correct'):data.gloss)}</p>
            <div class="short-meanings"><p>${spanLabel(uiText(c,'literal'))}<strong>${x(data.literal!)}</strong></p>
            <p>${spanLabel(caption(c,'contextual'))}<strong>${x(data.gloss)}</strong></p></div>
            <p>${x(data.interpretation!)}</p>
            <details class="opening-evidence"><summary>${x(caption(c,'evidence'))}</summary>
              <p>${x(caption(c,'openingSource'))}</p><p class="small muted">${x(caption(c,'sourceCaution'))}</p>
              ${sourceList(c,idiom.evidence)}</details>
            <div class="actions">${link(caption(c,'startLessons'),'#/lesson/before','action')}${link(caption(c,'reveal'),'#/translation')}</div>
          </div>`}
      </section>
      ${choice===null?`<div class="hero-links">${link(caption(c,'startLessons'),'#/lesson/before')}${link(caption(c,'goLexicon'),'#/lexicon')}</div>`:''}
    </div>
  </section>
  <section class="shell archive-overview">
    <div class="archive-note"><section><h2>${x(caption(c,'map'))}</h2><p>${x(caption(c,'archiveIntro'))}</p>
      ${link(caption(c,'goReading'),'#/reading')}</section>
      <img src="./art/folio.webp" alt="" width="1100" height="619" loading="lazy"></div>
    <div class="chapter-index">${collectionOrder.map((id,i)=>`<a href="#/lesson/${id}"><span class="chapter-number">${String(i+1).padStart(2,'0')}</span>
      <div><h3>${x(chapter(c,id))}</h3><p>${x(lessonCopy[id][c.lang][1]!)}</p></div><span class="arrow" aria-hidden="true">↗</span></a>`).join('')}</div>
  </section>`;
}
const validChoice=(q:Question,id:string)=>q.choices.includes(id);
export function questionLabel(c:LocalView,q:Question,id:string){
  if('labels' in q)return q.labels[c.lang][q.choices.indexOf(id)]!;
  const option=entries.get(id)!;
  return q.kind==='meaning'?wordCopy(c,option).gloss:option.spelling;
}
function questionView(c:LocalView,q:Question,round:number,answer:string|null,exam=false){
  const entry=entries.get(q.entry)!;
  const prompt='prompt' in q?q.prompt[c.lang]:uiText(c,q.kind);
  const label=q.kind==='recognition'?wordCopy(c,entry).gloss:entry.spelling;
  const correct=answer!==null&&grade(q,answer);
  return `<div class="question" data-question="${x(q.id)}">
    <h3 id="question-title" tabindex="-1">${x(prompt)}</h3>
    ${'prompt' in q?'':`<p class="exercise-word">${x(label)}</p>`}
    <div class="answer-list">${choiceOrder(q,round).map(id=>`<button type="button" class="answer ${answer!==null&&id===q.correct?'correct':''} ${answer===id&&!correct?'incorrect':''}"
      data-action="${exam?'exam-answer':'answer'}" data-value="${x(id)}" ${answer===null?'':'disabled'}>${x(questionLabel(c,q,id))}</button>`).join('')}</div>
    ${answer===null?'':`<div class="feedback" id="question-feedback" tabindex="-1">
      <strong>${x(correct?uiText(c,'correct'):`${uiText(c,'incorrect')} «${questionLabel(c,q,q.correct)}».`)}</strong>
      <p>${x('explanation' in q?q.explanation[c.lang]:wordCopy(c,entry).context)}</p>
      ${button(uiText(c,'next'),exam?'next-exam':'next','', 'action')}</div>`}</div>`;
}

function learnedStatus(c:LocalView,entry:Entry){
  const review=c.progress.reviews[entry.id];
  return caption(c,(review?.box??0)>=2?'familiar':review?'learning':'newWord');
}

function entryDetail(c:LocalView,e:Entry,rehearse=false){
  const data=wordCopy(c,e), related=e.related.flatMap(id=>visibleEntry(id,c.state.spoiler)??[]);
  return `<article class="entry" aria-labelledby="word-title">
    <p class="entry-tag">${spanLabel(cls(c,e))}<span class="familiarity">${x(learnedStatus(c,e))}</span></p>
    <h2 id="word-title" tabindex="-1">${x(e.spelling)}</h2>
    ${rehearse&&c.recall===1?`<div class="actions">${button(caption(c,'revealMeaning'),'recall-reveal','','action')}</div>`:`
      <p class="definition">${x(data.gloss)}</p><p>${x(data.context)}</p>
      ${data.literal?`<p class="entry-note"><b>${x(uiText(c,'literal'))}</b> · ${x(data.literal)}</p>`:''}
      ${data.etymology?`<p class="entry-note"><b>${x(uiText(c,'etymology'))}</b> · ${x(data.etymology)}</p>`:''}
      ${data.interpretation?`<p class="entry-note editorial"><b>${x(uiText(c,'interpretation'))}</b> · ${x(data.interpretation)}</p>`:''}
      ${e.pronunciation?`<p class="entry-note"><b>${x(uiText(c,'pronunciation'))}</b> · <span class="mono">${x(e.pronunciation.value)}</span></p>`:''}
      ${e.variants.length?`<p class="entry-note"><b>${x(uiText(c,'variants'))}</b> · ${e.variants.map(item=>
        `<a href="${x(sources[item.evidence.source].url)}" title="${x(item.evidence.locator)}">${x(item.spelling)}</a>`).join(', ')}</p>`:''}
      ${related.length?`<div class="related"><span class="overline">${x(caption(c,'related'))}</span><div>${related.map(item=>link(item.spelling,`#/lexicon/${item.id}`)).join('')}</div></div>`:''}
      ${sourceDetails(c,[...e.evidence,...e.variants.map(item=>item.evidence),...(e.pronunciation?[e.pronunciation.evidence]:[])])}
      ${rehearse?`<div class="actions">${c.recall===2?button(caption(c,'remembered'),'recall-grade',e.id+';yes','action')+
        button(caption(c,'missed'),'recall-grade',e.id+';no'):button(caption(c,'learn'),'recall',e.id)}</div>`:''}`}
    </article>`;
}

function practicePanel(c:LocalView,collection?:Collection){
  const fromLesson=collection!==undefined;
  const attempt=c.state.attempt;
  const open=attempt&&(fromLesson?attempt.mode==='lesson'&&attempt.collection===collection:attempt.mode!=='lesson');
  const q=open?questionById.get(attempt.id):undefined;
  const canShow=q&&questionSpoiler(q)<=c.state.spoiler&&(!fromLesson||lessonBank(collection!,c.state.spoiler).includes(q));
  return `<section id="practice" class="practice">
    <h2>${x(uiText(c,'practice'))}</h2>
    ${open&&canShow?questionView(c,q,attempt.round,attempt.answer):`
      <div class="actions">${fromLesson?button(caption(c,'practiceLesson'),'lesson-start',collection,'action'):
        button(caption(c,'startDue'),'due-start','','action')+button(caption(c,'earlyPractice'),'early-start')}</div>`}
    ${c.note?`<p id="practice-status" tabindex="-1" class="muted">${x(c.note)}</p>`:''}
    ${fromLesson?`<details class="question-index"><summary>${x(caption(c,'questionIndex'))}</summary>
      <div class="index-buttons">${lessonBank(collection,c.state.spoiler).map((question,i)=>{
        const target=entries.get(question.entry)!;
        return button(`${String(i+1).padStart(2,'0')} · ${target.spelling}${c.state.correct.includes(question.id)?' ✓':''}`,'select-question',question.id);
      }).join('')}</div></details>`:''}</section>`;
}

export function lesson(c:LocalView,collection:Collection,visibleCount:number) {
  const items=orderedLesson(collection,c.state.spoiler);
  const term=items.find(item=>item.id===c.card)??items[0]!;
  const stats=collectionStats(collection,c.state,c.progress);
  const count=c.extraWords?items.length:visibleCount;
  return `${header(c,chapter(c,collection),lessonCopy[collection][c.lang][1],true)}
    <div class="shell lesson-layout">
      <aside class="lesson-sidebar"><h2>${x(caption(c,'map'))}</h2>
        <nav class="shelf" aria-label="${x(caption(c,'map'))}">${collectionOrder.map((id,i)=>`<a href="#/lesson/${id}" ${id===collection?'aria-current="page"':''}>
          <span class="chapter-number">${String(i+1).padStart(2,'0')}</span>${x(chapter(c,id))}</a>`).join('')}</nav>
        <div class="lesson-stats"><p>${x(caption(c,'examined'))} <strong>${ratio(stats.read,stats.total)}</strong></p>
        <p>${x(caption(c,'checked'))} <strong>${ratio(stats.correct,stats.questions)}</strong></p>
        ${stats.complete?`<p class="positive">${x(caption(c,'complete'))}</p>`:''}</div>
      </aside>
      <div class="lesson-content">
        <section class="lesson-terms"><h2>${x(caption(c,'fieldWords'))}</h2>
          <div class="word-nav">${items.slice(0,count).map(item=>`<button type="button" data-action="card" data-value="${item.id}"
            aria-pressed="${term.id===item.id}">${x(item.spelling)}</button>`).join('')}
            ${count<items.length?button(caption(c,'showMore'),'show-words'):''}</div>
          ${entryDetail(c,term,true)}
        </section>
        ${collection==='power'||collection==='faith'?`<aside class="connected">${link(caption(c,'powerCompanion'),`${companion}?lang=${c.lang}#/sisterhood`)}
          ${collection==='power'?link(caption(c,'powerPrimer'),`${companion}?lang=${c.lang}#/imperium`):''}</aside>`:''}
        ${collection==='translation'?link(caption(c,'reveal'),'#/translation','action'):''}
        ${collection==='before'||collection==='desert'?link(caption(c,'goReading'),'#/reading','quiet'):''}
        ${practicePanel(c,collection)}
      </div>
    </div>`;
}

export function dictionaryBody(c:LocalView,id?:string){
  const matches=searchEntries(c.query,c.classification,c.filterCollection,c.state.spoiler,c.lang);
  const selected=id?visibleEntry(id,c.state.spoiler):undefined;
  const count=ratio(matches.length,lexicon.filter(e=>e.spoiler<=c.state.spoiler).length);
  return `<nav class="dictionary-results" aria-label="${x(caption(c,'counts'))}">
    <p class="overline" role="status" id="result-count">${x(caption(c,'counts'))} · ${count}</p>
    ${matches.length?matches.map(item=>`<a href="#/lexicon/${item.id}" ${item.id===selected?.id?'aria-current="page"':''}>
      <strong>${x(item.spelling)}</strong><small>${x(wordCopy(c,item).gloss)}</small></a>`).join(''):
      `<p>${x(caption(c,'empty'))}</p>${button(caption(c,'clearFilters'),'filters-clear')}`}
    </nav>
    <div class="dictionary-word">${selected?entryDetail(c,selected,true):
      `<article class="entry blank-entry"><p>${x(caption(c,id?'unavailable':'chooseWord'))}</p>
      ${link(caption(c,'goReading'),'#/reading')}</article>`}</div>`;
}
export function dictionary(c:LocalView,id?:string){
  return `${header(c,caption(c,'lexicon'),'')}
    <section class="shell glossary">
      <div class="filters">
        <label class="search"><span>${x(caption(c,'lookUp'))}</span><input id="query" type="search" value="${x(c.query)}" autocomplete="off"></label>
        <label><span>${x(caption(c,'classification'))}</span><select id="class-filter">
          <option value="">${x(caption(c,'anyClassification'))}</option>${classes.map(item=>`<option value="${item}" ${c.classification===item?'selected':''}>${x(classCopy[item][c.lang])}</option>`).join('')}</select></label>
        <label><span>${x(caption(c,'collection'))}</span><select id="collection-filter">
          <option value="">${x(caption(c,'anyCollection'))}</option>${collectionOrder.map(item=>`<option value="${item}" ${c.filterCollection===item?'selected':''}>${x(chapter(c,item))}</option>`).join('')}</select></label>
      </div>
      <div class="dictionary-grid" id="dictionary-body">${dictionaryBody(c,id)}</div>
    </section>`;
}

export function comparison(c:LocalView) {
  const choices=['habbin','lisan-al-gaib','sietch','mahdi','kwisatz','shadout','drink-sand','usul']
    .flatMap(id=>visibleEntry(id,c.state.spoiler)??[]);
  const entry=choices.find(e=>e.id===c.compareId)??choices[0]!;
  const data=wordCopy(c,entry), tab=c.compareTab;
  const activeTab=tab==='literal'&&!data.literal&&!data.etymology?'contextual':tab;
  const labels={literal:uiText(c,'literal'),contextual:caption(c,'contextual'),cultural:caption(c,'cultural'),evidence:caption(c,'evidence')};
  const layers={
    literal:`${!data.literal&&data.etymology?spanLabel(uiText(c,'etymology')):''}<p class="large-line">${x(data.literal??data.etymology??data.gloss)}</p>${data.etymology&&data.literal?`<p>${x(data.etymology)}</p>`:''}`,
    contextual:`<p class="large-line">${x(data.gloss)}</p><p>${x(data.context)}</p>`,
    cultural:data.interpretation?`<p class="overline">${x(caption(c,'interpretationNote'))}</p><p>${x(data.interpretation)}</p>`:
      `<p>${x(caption(c,'noInterpretation'))}</p>`,
    evidence:`<p class="overline">${x(cls(c,entry))} · ${x(caption(c,entry.confidence==='direct'?'direct':'parallel'))}</p>
      ${sourceList(c,entry.evidence)}<p class="small muted">${x(caption(c,'sourceCaution'))}</p>`,
  };
  return `${header(c,chapter(c,'translation'),caption(c,'translationIntro'),true)}
    <section class="shell translation-room">
      <div class="word-nav comparison-entries">${choices.map(e=>`<button type="button" aria-pressed="${e.id===entry.id}" data-action="compare-entry" data-value="${e.id}">${x(e.spelling)}</button>`).join('')}
      ${c.state.spoiler===0?button(caption(c,'spoilerLink'),'raise-spoiler'):''}</div>
      <div class="translation-sheet">
        <div class="translation-word">${spanLabel(caption(c,'original'))}<h2>${x(entry.spelling)}</h2><p>${x(cls(c,entry))}</p>
          ${entry.pronunciation?`<p class="mono">${x(entry.pronunciation.value)}</p>`:''}
          ${link(caption(c,'lexicon'),`#/lexicon/${entry.id}`)}
        </div>
        <div class="translation-reading">
          <div class="segmented" role="group" aria-label="${x(caption(c,'comparison'))}">
            ${(Object.keys(labels) as Array<keyof typeof labels>).map(id=>`<button type="button" aria-pressed="${id===activeTab}" data-action="compare-tab" data-value="${id}" ${id==='literal'&&!data.literal&&!data.etymology?'disabled':''}>${x(labels[id])}</button>`).join('')}
          </div>
          <div class="layer" aria-live="polite">${layers[activeTab]}</div>
        </div>
      </div>
    </section>`;
}

export function readingPage(c:LocalView) {
  const passage=readings.find(p=>p.id===c.folio&&p.spoiler<=c.state.spoiler)??readings[0];
  const parts=readingView(passage.pieces,c.lang,c.progress,c.state.spoiler);
  const targets=passage.pieces.flatMap((part,i)=>'entry' in part&&visibleEntry(part.entry,c.state.spoiler)?[i]:[]);
  const solved=targets.every(i=>c.state.readingAnswers.includes(`${passage.id}:${i}`));
  const next=targets.find(i=>!c.state.readingAnswers.includes(`${passage.id}:${i}`));
  const piece=next===undefined?undefined:passage.pieces[next];
  const target=piece&&'entry' in piece?visibleEntry(piece.entry,c.state.spoiler):undefined;
  const hintId=`test:${passage.id}:${next}`;
  const options=target?[target.id,...['ekkeri','lek','shadvi','dumin','habib'].filter(id=>id!==target.id)].slice(0,4)
    .sort((aa,bb)=>wordCopy(c,entries.get(aa)!).gloss.localeCompare(wordCopy(c,entries.get(bb)!).gloss,c.lang)):[];
  return `${header(c,caption(c,'read'),caption(c,'readingIntro'))}
    <section class="shell reading-room">
      <div class="word-nav" role="group" aria-label="${x(caption(c,'read'))}">${readings.filter(p=>p.spoiler<=c.state.spoiler).map(p=>`<button type="button" data-action="folio" data-value="${p.id}" aria-pressed="${passage.id===p.id}">${x(caption(c,p.id))}</button>`).join('')}</div>
      <article class="reading-folio">
        <img src="./art/folio.webp" width="1100" height="619" alt="" loading="lazy">
        <div class="reading-text">${spanLabel(caption(c,'readingType'))}<h2 tabindex="-1">${x(caption(c,passage.id))}</h2>
          ${c.readingChallenge?`<p class="muted">${x(caption(c,'readTestIntro'))}</p>`:''}
          <blockquote>${parts.map((part,i)=>{
            const token=passage.pieces[i]!;
            const id=`${passage.id}:${i}`;
            if(!('entry' in token)||part.state==='hidden')return x(part.text);
            const term=visibleEntry(token.entry,c.state.spoiler);
            if(!term)return x(part.text);
            if(c.readingChallenge)return `<span data-token="${term.id}" class="recalled ${i===next?'target':''}">${x(term.spelling)}</span>`;
            if(part.state==='known')return `<button type="button" class="recall-token" data-token="${term.id}" data-action="reading-gloss" data-value="${id}" title="${x(part.gloss!)}" aria-expanded="${c.readingHints.has(id)}">${x(part.text)}</button>${c.readingHints.has(id)?`<small class="reading-gloss"> (${x(part.gloss!)})</small>`:''}`;
            return `<span data-token="${term.id}" class="translated-cue">${x(part.text)}</span>`;
          }).join('')}</blockquote>
          ${c.readingChallenge?
            `<div class="reading-check" id="reading-check" tabindex="-1">
              ${solved?`<p class="positive">${x(caption(c,'readSolved'))}</p>`:target?
              `<h3>${x(caption(c,'matchTerm'))} · ${x(target.spelling)}</h3>
                <div class="answer-list">${options.map(id=>button(wordCopy(c,entries.get(id)!).gloss,'reading-answer',id,'answer')).join('')}</div>
                ${c.readingMiss?`<p role="status">${x(caption(c,'tryWord'))}</p>`:''}
                ${button(caption(c,c.readingHints.has(hintId)?'hideHint':'hint'),'reading-gloss',hintId)}${c.readingHints.has(hintId)?`<p class="small">${x(wordCopy(c,target).context)}</p>`:''}`:''}
              ${button(caption(c,'readNormal'),'reading-normal')}</div>`:
            `<div class="actions">${button(caption(c,'readTest'),'reading-challenge','','action')}
              ${c.state.readings.includes(passage.id)?`<span class="positive">${x(caption(c,'readDone'))}</span>`:button(caption(c,'readMark'),'read-mark',passage.id)}</div>`}
        </div>
      </article>
    </section>`;
}

export function progressPage(c:LocalView,now:number) {
  const due=dueEntries(c.progress,c.state.spoiler,now);
  const stats=collectionOrder.map(id=>[id,collectionStats(id,c.state,c.progress)] as const);
  const familiar=lexicon.filter(e=>e.spoiler<=c.state.spoiler&&(c.progress.reviews[e.id]?.box??0)>=2).length;
  return `${header(c,caption(c,'journal'),caption(c,'progressIntro'))}
    <div class="shell progress-layout">
      <section class="progress-main">
        <h2>${x(caption(c,'due'))} <span class="inline-count">${due.length}</span></h2>
        ${due.length?`<div class="word-nav">${due.map(e=>link(e.spelling,`#/lexicon/${e.id}`)).join('')}</div>`:
          `<p>${x(caption(c,'noDue'))}</p>`}
        ${practicePanel(c)}
        <section class="completion">
          <h2>${x(caption(c,'collectionsDone'))} <span class="inline-count">${ratio(stats.filter(([,s])=>s.complete).length,stats.length)}</span></h2>
          ${stats.map(([id,item])=>`<div class="collection-row"><a href="#/lesson/${id}">${x(chapter(c,id))}</a>
            <span>${x(caption(c,'examined'))} ${ratio(item.read,item.total)} · ${x(caption(c,'checked'))} ${ratio(item.correct,item.questions)}
            ${item.passages?` · ${x(caption(c,'foliosRead'))} ${ratio(item.passagesRead,item.passages)}`:''}</span>
            ${item.complete?`<span class="positive">${x(caption(c,'complete'))}</span>`:''}</div>`).join('')}
        </section>
      </section>
      <aside class="journal-aside">
        ${spanLabel(caption(c,'familiar'))}<strong class="big-number">${familiar}</strong><p>${x(caption(c,'progressNote'))}</p>
        ${spanLabel(caption(c,'foliosRead'))}<strong class="big-number">${c.state.readings.length} / ${readings.length}</strong>
        <p>${x(uiText(c,'privacy'))}</p>
        ${link(caption(c,'challenge'),'#/exam','action')}
        ${button(caption(c,'reset'),'reset','','text-button')}
      </aside>
    </div>`;
}

export function examination(c:LocalView,viewed:string|null){
  const exam=c.state.exam;
  const available=exam?examQuestions(exam,c.state.spoiler):[];
  const current=exam?(available.find(q=>q.id===viewed)??available.find(q=>!exam.answers[q.id])):undefined;
  const report=exam?reportSummary(exam,c.progress,c.state):null;
  return `${header(c,caption(c,'challenge'),caption(c,'examIntro'),true)}
    <section class="shell examination">
      ${exam&&current?`<p class="overline">${x(caption(c,'examQuestion'))} · ${ratio(available.indexOf(current)+1,available.length)}</p>
        ${questionView(c,current,0,exam.answers[current.id]??null,true)}`:
        report?.complete?`<article class="field-report" id="field-report" aria-labelledby="report-title">
          <header><span class="mark" aria-hidden="true"></span><h2 id="report-title" tabindex="-1">${x(caption(c,'fieldReport'))}</h2></header>
          <dl><div><dt>${x(caption(c,'familiar'))}</dt><dd>${ratio(report.familiar,report.terms)}</dd></div>
            <div><dt>${x(caption(c,'comprehension'))}</dt><dd>${ratio(report.comprehension.correct,report.comprehension.total)}</dd></div>
            <div><dt>${x(caption(c,'cultureScore'))}</dt><dd>${ratio(report.interpretation.correct,report.interpretation.total)}</dd></div></dl>
          <h3>${x(caption(c,'revisit'))}</h3>
          ${report.topics.length?`<div class="word-nav">${report.topics.map(e=>link(e.spelling,`#/lexicon/${e.id}`)).join('')}</div>`:
            `<p>${x(caption(c,'noRevisit'))}</p>`}
          <p class="report-scope">${x(caption(c,'reportScope'))}</p>
          <div class="actions">${button(caption(c,'download'),'download-report','','action')}${button(caption(c,'repeatExam'),'start-exam')}</div>
        </article>`:button(caption(c,'beginExam'),'start-exam','','action')}
    </section>`;
}
