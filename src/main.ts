import './style.css';
import { languages, tr, type Language } from './content/copy.ts';
import { archiveCopy } from './content/archive-copy.ts';
import { ui } from './content/ui.ts';
import { type Collection } from './content/lexicon.ts';
import { readings } from './content/lessons.ts';
import {
  freshProgress, languageFor, questionSpoiler,
  recordReview, restoreProgress, visibleEntries,
} from './learning.ts';
import {
  freshArchive, orderedLesson, planExam, questionById, reportSummary,
  restoreArchive, routeFor, visibleEntry, type Mode, type Route,
} from './archive.ts';
import { comparison, dictionary, dictionaryBody, examination, home, layout, lesson, progressPage, readingPage, type LocalView } from './views.ts';
import { makeReport } from './report.ts';
import { JournalStorage, type SaveStatus } from './journal.ts';
import { answerExam, answerPractice, practiceQuestion, startPractice } from './session.ts';

const app=document.querySelector<HTMLElement>('#app')!;
const languageKey='arrakis-language';
function load(key:string):string|null {
  try{return localStorage.getItem(key);}catch{return null;}
}
function save(key:string,value:string){
  try{localStorage.setItem(key,value);}catch{ /* The current session remains usable. */ }
}
const journal=new JournalStorage(()=>localStorage,()=>sessionStorage);
const [rawArchive,rawProgress]=journal.initial;
const archive=restoreArchive(rawArchive);
const state:LocalView={
  lang:languageFor(new URL(location.href),load(languageKey),navigator.languages),
  state:archive,
  progress:restoreProgress(rawProgress),
  route:routeFor(location.hash),
  note:'',card:'',extraWords:false,recall:0,
  query:'',classification:'',filterCollection:'',
  compareId:'habbin',compareTab:'literal',
  folio:archive.activeFolio,readingChallenge:archive.readingChallenge,readingHints:new Set(),readingMiss:'',
};
let viewedExam:string|null=null;
let presentedUrl=location.href;
const from=() => state.route;
const t=(id:keyof typeof archiveCopy)=>archiveCopy[id][state.lang];
const messages={
  unavailable:tr('Progress could not be saved. This session is still open. Retry before reloading if you want to keep these changes.','Nie udało się zapisać postępów. Sesja jest nadal otwarta. Ponów zapis przed odświeżeniem, aby zachować zmiany.','Не удалось сохранить прогресс. Сеанс всё ещё открыт. Повторите сохранение перед перезагрузкой, чтобы сохранить изменения.'),
  changed:tr('Saved progress changed in another session. This session is still open.','Zapis zmienił się w innej sesji. Ta sesja jest nadal otwarta.','Сохранённый прогресс изменился в другом сеансе. Этот сеанс всё ещё открыт.'),
  unsupported:tr('The existing saved record is unreadable or uses a different version. It has been preserved.','Istniejący zapis jest nieczytelny lub ma inną wersję. Został zachowany.','Сохранённая запись не читается или имеет другую версию. Она сохранена.'),
  recovery:tr('A previous save was interrupted. Your recovered changes are open. Retry to save them.','Poprzedni zapis został przerwany. Odzyskane zmiany są otwarte. Ponów zapis, aby je zachować.','Предыдущее сохранение было прервано. Восстановленные изменения открыты. Повторите сохранение, чтобы их записать.'),
  'blocked-recovery':tr('The saved journal could not be read. Reload to recover this tab’s pending changes.','Nie udało się odczytać zapisanego dziennika. Odśwież stronę, aby odzyskać oczekujące zmiany w tej karcie.','Не удалось прочитать сохранённый журнал. Перезагрузите страницу, чтобы восстановить ожидающие сохранения изменения в этой вкладке.'),
  'invalid-recovery':tr('The recovery copy could not be read. The saved journal was preserved.','Nie udało się odczytać kopii odzyskiwania. Zapisany dziennik został zachowany.','Не удалось прочитать копию восстановления. Сохранённый журнал оставлен без изменений.'),
  'legacy-gap':tr('This older answer is missing its review history. Please check the saved journal before relying on its schedule.','W starszej odpowiedzi brakuje historii powtórek. Sprawdź zapisany dziennik przed skorzystaniem z harmonogramu.','У этого прежнего ответа отсутствует история повторения. Проверьте сохранённый журнал, прежде чем полагаться на расписание.'),
  retry:tr('Retry saving','Ponów zapis','Повторить сохранение'),
  reopen:tr('Reload to recover changes','Odśwież, aby odzyskać zmiany','Перезагрузить для восстановления изменений'),
  reload:tr('Load saved progress','Wczytaj zapisane postępy','Загрузить сохранённый прогресс'),
  confirm:tr('Load the saved progress and discard unsaved changes in this tab?','Wczytać zapis i odrzucić niezapisane zmiany w tej karcie?','Загрузить сохранённый прогресс и отбросить несохранённые изменения в этой вкладке?'),
};
function journalBytes(){
  state.state.activeFolio=state.folio;state.state.readingChallenge=state.readingChallenge;
  return [JSON.stringify(state.state),JSON.stringify(state.progress)] as const;
}
let savedProjection=journalBytes(), journalStatus:SaveStatus=journal.startup;
function persist(retry=false){
  const values=journalBytes();
  if(!retry&&values.every((value,i)=>value===savedProjection[i]))return;
  journalStatus=journal.save(values,retry);
  if(!journalStatus)savedProjection=values;
}
function renderJournalStatus(){
  const attempt=state.state.attempt;
  const question=attempt?.answer!=null?questionById.get(attempt.id):undefined;
  const gap=question&&attempt&&(state.progress.reviews[question.entry]?.attempts??0)<=attempt.round;
  if(!journalStatus&&!gap)return;
  const panel=document.createElement('aside');
  panel.className='shell';
  const notice=document.createElement('p');
  notice.id='journal-status';notice.tabIndex=-1;notice.setAttribute('role','status');
  notice.textContent=messages[journalStatus??'legacy-gap'][state.lang];
  panel.append(notice);
  const controls=journalStatus==='blocked-recovery'?['reopen','reload'] as const:journalStatus?['retry','reload'] as const:[];
  for(const action of controls){
    const control=document.createElement('button');
    control.type='button';control.dataset.action='storage-'+action;control.textContent=messages[action][state.lang];
    panel.append(control);
  }
  app.querySelector('#content')?.prepend(panel);
}
function selectedCard(collection:Collection){
  const available=orderedLesson(collection,state.state.spoiler);
  return available.find(item=>item.id===state.card)??available[0];
}
function markSeen(id:string){
  if(!visibleEntry(id,state.state.spoiler)||state.state.seen.includes(id))return false;
  state.state.seen.push(id);
  return true;
}
function render() {
  const view=from();
  document.documentElement.lang=state.lang;
  const viewTitle=view.view==='home'?t('archive'):view.view==='lesson'?t('lessons'):
    t(view.view==='translation'?'comparison':view.view==='reading'?'read':view.view==='progress'?'journal':view.view==='exam'?'challenge':'lexicon');
  document.title=(view.view==='home'?'':viewTitle+' · ')+ui.title[state.lang];
  let body:string;
  switch(view.view){
    case 'lesson':{
      const eligible=orderedLesson(view.collection,state.state.spoiler);
      const disclosed=new Set([
        ...visibleEntries(eligible,state.progress).map(e=>e.id),
        ...eligible.filter(e=>state.state.seen.includes(e.id)).map(e=>e.id),
      ]);
      body=lesson(state,view.collection,Math.max(4,disclosed.size));
      break;
    }
    case 'lexicon':body=dictionary(state,view.id);break;
    case 'translation':body=comparison(state);break;
    case 'reading':body=readingPage(state);break;
    case 'progress':body=progressPage(state,Date.now());break;
    case 'exam':body=examination(state,viewedExam);break;
    default:body=home(state);
  }
  app.innerHTML=layout(state,body);
  renderJournalStatus();
}

function focus(selector:string){
  app.querySelector<HTMLElement>(selector)?.focus();
}
function update(selector?:string) {
  persist();render();
  if(selector)focus(selector);
}
function notes(id:keyof typeof archiveCopy) {
  state.note=t(id);
}
function chooseQuestion(mode:Mode,collection?:Collection,indexedId?:string,step=1){
  const attempt=startPractice(state.state,state.progress,Date.now(),mode,collection,indexedId,step);
  state.state.attempt=attempt;
  if(!attempt)notes(mode==='due'?'noDue':'empty');
  update(attempt?'#question-title':'#practice-status');
  document.querySelector('#practice')?.scrollIntoView({block:'nearest'});
}
function setSpoiler(value:string){
  state.state.spoiler=value==='1'?1:0;
  const q=state.state.attempt?questionById.get(state.state.attempt.id):undefined;
  if(q&&questionSpoiler(q)>state.state.spoiler)state.state.attempt=null;
  const examQ=viewedExam?questionById.get(viewedExam):undefined;
  if(examQ&&questionSpoiler(examQ)>state.state.spoiler)viewedExam=null;
  const route=from();
  if(route.view==='lexicon'&&route.id&&!visibleEntry(route.id,state.state.spoiler)){
    history.replaceState(null,'','#/lexicon');presentedUrl=location.href;state.route={view:'lexicon'};
  }
  if(!visibleEntry(state.compareId,state.state.spoiler)){
    state.compareId='habbin';state.compareTab='literal';
  }
  state.card='';state.recall=0;
}
function switchLanguage(lang:Language){
  state.lang=lang;
  save(languageKey,lang);
  const url=new URL(location.href);url.searchParams.set('lang',lang);
  history.replaceState(null,'',url);presentedUrl=url.href;
  render();focus(`[data-action="lang"][data-value="${lang}"]`);
}
function reset(){
  if(!window.confirm(t('resetConfirm')))return;
  const level=state.state.spoiler;
  state.state=freshArchive();state.state.spoiler=level;
  state.progress=freshProgress();state.readingHints=new Set();state.readingChallenge=false;state.folio=state.state.activeFolio;
  state.extraWords=false;state.card='';state.recall=0;viewedExam=null;
  notes('resetDone');update('#content');
}
async function downloadReport(){
  const exam=state.state.exam;
  if(!exam)return;
  const data=reportSummary(exam,state.progress,state.state);
  if(!data.complete)return;
  try{
    const blob=await makeReport(data,state.lang);
    const href=URL.createObjectURL(blob);
    const anchor=document.createElement('a');
    anchor.download=`arrakis-field-report-${state.lang}.png`;anchor.href=href;
    document.body.append(anchor);anchor.click();anchor.remove();
    window.setTimeout(()=>URL.revokeObjectURL(href),3_000);
  }catch{notes('downloadError');update('#notice');}
}

function readingAction(action:string,value:string) {
  const passage=readings.find(p=>p.id===state.folio)??readings[0];
  switch(action){
    case 'folio':{
      if(!readings.some(p=>p.id===value&&p.spoiler<=state.state.spoiler))return;
      state.folio=value;state.readingChallenge=false;state.readingMiss='';
      update(`[data-action="folio"][data-value="${value}"]`);return;
    }
    case 'reading-challenge':
      state.readingChallenge=true;state.readingMiss='';update('#reading-check');return;
    case 'reading-normal':
      state.readingChallenge=false;state.readingMiss='';update('[data-action="reading-challenge"]');return;
    case 'reading-gloss':{
      const hints=new Set(state.readingHints);
      if(hints.has(value))hints.delete(value);else hints.add(value);
      state.readingHints=hints;
      update([...app.querySelectorAll<HTMLButtonElement>('[data-action="reading-gloss"]')].some(b=>b.dataset.value===value)?
        `[data-action="reading-gloss"][data-value="${CSS.escape(value)}"]`:undefined);return;
    }
    case 'read-mark':
      if(!state.state.readings.includes(passage.id))state.state.readings.push(passage.id);
      update('.reading-text h2');return;
    case 'reading-answer':{
      if(!state.readingChallenge)return;
      const slots=passage.pieces.flatMap((p,i)=>'entry' in p&&visibleEntry(p.entry,state.state.spoiler)?[{entry:p.entry,id:`${passage.id}:${i}`}]:[]);
      const target=slots.find(slot=>!state.state.readingAnswers.includes(slot.id));
      if(!target)return;
      if(target.entry===value){
        state.state.readingAnswers.push(target.id);state.readingMiss='';
        if(slots.every(slot=>state.state.readingAnswers.includes(slot.id))&&!state.state.readings.includes(passage.id))state.state.readings.push(passage.id);
      }else state.readingMiss=value;
      update('#reading-check');return;
    }
  }
}

app.addEventListener('click',event=>{
  const target=event.target as Element;
  if(target.closest('.skip')){
    event.preventDefault();focus('#content');return;
  }
  const trigger=target.closest<HTMLButtonElement>('button[data-action]');
  if(!trigger)return;
  const action=trigger.dataset.action!,value=trigger.dataset.value??'',route=from();
  const lessonId=route.view==='lesson'?route.collection:undefined;
  state.note='';
  switch(action){
    case 'lang':{
      const lang=languages.find(lang=>lang===value);
      if(lang)switchLanguage(lang);
      break;
    }
    case 'opening':{
      const q=questionById.get('context-sand')!;
      if(state.state.opening===null&&q.choices.includes(value)){
        state.state.opening=value;update('#opening-result');
      }
      break;
    }
    case 'card':
      if(lessonId&&orderedLesson(lessonId,state.state.spoiler).some(e=>e.id===value)){
        state.card=value;state.recall=0;markSeen(value);update('#word-title');
      }
      break;
    case 'show-words':
      state.extraWords=true;update('.word-nav button:last-of-type');break;
    case 'recall':
      state.recall=1;update('[data-action="recall-reveal"]');break;
    case 'recall-reveal':
      state.recall=2;update('[data-action="recall-grade"]');break;
    case 'recall-grade':{
      const [id,success]=value.split(';');
      if(!id||!visibleEntry(id,state.state.spoiler)||state.recall!==2)break;
      state.progress=recordReview(state.progress,id,success==='yes',Date.now());
      state.recall=0;markSeen(id);notes('recalled');update('#word-title');break;
    }
    case 'lesson-start':
    case 'select-question':
      if(lessonId)chooseQuestion('lesson',lessonId,action==='select-question'?value:undefined);
      break;
    case 'due-start':
      if(route.view==='progress')chooseQuestion('due');break;
    case 'early-start':
      if(route.view==='progress')chooseQuestion('early');break;
    case 'next':{
      const attempt=state.state.attempt;
      if((route.view!=='lesson'&&route.view!=='progress')||attempt?.answer==null||!practiceQuestion(state.state,lessonId))break;
      if((attempt.step??1)>=5){
        state.state.attempt=null;notes('sessionDone');update('#practice-status');
      }else if(attempt)chooseQuestion(attempt.mode,attempt.collection,undefined,(attempt.step??1)+1);
      break;
    }
    case 'answer':{
      if(route.view!=='lesson'&&route.view!=='progress')break;
      const next=answerPractice(state.state,state.progress,lessonId,value,Date.now());
      if(next){state.state=next.archive;state.progress=next.progress;update('#question-feedback');}
      break;
    }
    case 'compare-entry':
      if(visibleEntry(value,state.state.spoiler)){
        state.compareId=value;state.compareTab='literal';update(`[data-action="compare-entry"][data-value="${value}"]`);
      }
      break;
    case 'compare-tab':
      if(value==='literal'||value==='contextual'||value==='cultural'||value==='evidence'){
        state.compareTab=value;update(`[data-action="compare-tab"][data-value="${value}"]`);
      }
      break;
    case 'raise-spoiler':
      setSpoiler('1');state.compareId='drink-sand';state.compareTab='literal';update('.translation-word h2');break;
    case 'filters-clear':
      state.query='';state.classification='';state.filterCollection='';render();focus('#query');break;
    case 'storage-retry':
      persist(true);render();focus(journalStatus?'#journal-status':'#content');break;
    case 'storage-reopen':
      if(window.confirm(messages.confirm[state.lang]))location.reload();break;
    case 'storage-reload':
      if(window.confirm(messages.confirm[state.lang])){
        if(journal.discardRecovery())location.reload();
        else {journalStatus='unavailable';render();focus('#journal-status');}
      }
      break;
    case 'reset':
      reset();break;
    case 'start-exam':
      state.state.exam=planExam(state.progress,state.state.spoiler);viewedExam=null;update('#question-title');break;
    case 'exam-answer':{
      if(route.view!=='exam')break;
      const result=answerExam(state.state,viewedExam,value);
      if(result){state.state.exam=result.exam;viewedExam=result.viewed;update('#question-feedback');}
      break;
    }
    case 'next-exam':
      viewedExam=null;update(state.state.exam&&reportSummary(state.state.exam,state.progress,state.state).complete?'#report-title':'#question-title');break;
    case 'download-report':
      void downloadReport();break;
    default:
      if(route.view==='reading')readingAction(action,value);
  }
});
function updateDictionary() {
  const route=from();
  const content=app.querySelector('#dictionary-body');
  if(content&&route.view==='lexicon')content.innerHTML=dictionaryBody(state,route.id);
}
app.addEventListener('input',event=>{
  const el=event.target as HTMLInputElement;
  if(el.id==='query'){
    state.query=el.value;
    updateDictionary();
  }
});
app.addEventListener('change',event=>{
  const el=event.target as HTMLSelectElement;
  if(el.id==='spoiler'){
    setSpoiler(el.value);update('#spoiler');
  }else if(el.id==='class-filter'||el.id==='collection-filter'){
    if(el.id==='class-filter')state.classification=el.value;
    else state.filterCollection=el.value;
    updateDictionary();
  }
});

function syncLocation(){
  const url=new URL(location.href);
  if(url.href===presentedUrl)return;
  presentedUrl=url.href;
  const past=from(),next=routeFor(url.hash);
  state.lang=languageFor(url,load(languageKey),navigator.languages);
  state.route=next;state.note='';state.card='';state.extraWords=false;state.recall=0;
  recordVisibleCard(next);
  render();
  if(past.view==='lexicon'&&next.view==='lexicon'&&next.id)focus('#word-title');
  else {window.scrollTo({top:0,behavior:'instant'});app.querySelector<HTMLElement>('#content')?.focus({preventScroll:true});}
}
window.addEventListener('popstate',syncLocation);
window.addEventListener('hashchange',syncLocation);
function recordVisibleCard(route:Route){
  const id=route.view==='lexicon'?route.id:route.view==='lesson'?selectedCard(route.collection)?.id:undefined;
  if(id&&markSeen(id))persist();
}
recordVisibleCard(from());
render();
