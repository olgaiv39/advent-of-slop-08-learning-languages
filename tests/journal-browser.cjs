const assert=require('node:assert/strict');
const {chromium}=require(process.env.ARRAKIS_PLAYWRIGHT||'playwright');
const url=process.argv[2];
const journal='arrakis-journal-v2', recovery='arrakis-journal-recovery-v1';
const legacyArchive='arrakis-archive-state-v1',legacyProgress='arrakis-progress-v1';
const now=1798761600000;
const empty=JSON.stringify({version:1,reviews:{}});
async function open(browser,mobile=false,seed={}){
  const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1440,height:900},
    hasTouch:mobile,isMobile:mobile});
  await context.addInitScript(({seed,journal,recovery})=>{
    if(!sessionStorage.getItem('journal-fixture-loaded')){
      for(const [key,value] of Object.entries(seed))localStorage.setItem(key,value);
      sessionStorage.setItem('journal-fixture-loaded','true');
    }
    const get=Storage.prototype.getItem,write=Storage.prototype.setItem;
    Storage.prototype.getItem=function(key){
      if(window.rejectJournalRead&&key===journal)throw new DOMException('Denied browser read','SecurityError');
      return get.call(this,key);
    };
    window.rejections=[];
    Storage.prototype.setItem=function(key,value){
      if(window.rejectJournalKey===key||window.rejectRecovery&&key===recovery){
        window.rejections.push({key,value});
        throw new DOMException('Selective browser quota fault','QuotaExceededError');
      }
      return write.call(this,key,value);
    };
  },{seed,journal,recovery});
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.clock.setFixedTime(new Date(now));
  await page.goto(url+'?lang=en');
  const panel=page.locator('#journal-status');
  const click=selector=>mobile?page.locator(selector).tap():page.locator(selector).click();
  async function close(){assert.deepEqual(errors,[]);await context.close();}
  return {context,page,panel,click,close};
}
const read=(page,key=journal)=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
const pending=page=>page.evaluate(key=>JSON.parse(sessionStorage.getItem(key)),recovery);
async function pendingSnapshot(page){
  const receipt=await pending(page);
  assert(receipt,'An interrupted save must leave a recovery snapshot');
  return JSON.parse(receipt.snapshot);
}
const deny=(page,key)=>page.evaluate(key=>{window.rejectJournalKey=key;},key);
const expected=choice=>choice==='arrakis'
  ?{box:1,attempts:1,correct:1,due:now+86400000}
  :{box:0,attempts:1,correct:0,due:now+600000};
async function lesson(f){
  await f.page.evaluate(()=>{location.hash='#/lesson/before';});
  await f.click('[data-action="lesson-start"]');
  assert.equal(await f.page.locator('[data-question]').getAttribute('data-question'),'recognise-arrakis');
}
const answer=(f,choice)=>f.click(`[data-action="answer"][data-value="${choice}"]`);
const feedback=p=>p.locator('#question-feedback').waitFor();
function correct(snapshot,choice){
  assert.equal(snapshot.archive.attempt.answer,choice);
  assert.equal(snapshot.archive.correct.includes('recognise-arrakis'),choice==='arrakis');
  assert.deepEqual(snapshot.progress.reviews.arrakis,expected(choice));
}

async function selectiveLegacyFault(browser,mobile,choice){
  const f=await open(browser,mobile,{[legacyProgress]:empty});
  await lesson(f);
  await deny(f.page,legacyProgress);
  await answer(f,choice);
  await feedback(f.page);
  assert.equal(await f.panel.count(),0,'The obsolete progress key must not be written');
  assert.deepEqual(await f.page.evaluate(()=>window.rejections),[]);
  correct(await read(f.page),choice);
  assert.deepEqual(await read(f.page,legacyProgress),JSON.parse(empty));
  assert.equal(await read(f.page,legacyArchive),null);
  await f.page.reload();
  await feedback(f.page);
  correct(await read(f.page),choice);
  await f.close();
}
async function recoverAnswer(browser,mobile,choice){
  const f=await open(browser,mobile);
  await lesson(f);
  const old=await read(f.page);
  await deny(f.page,journal);
  await answer(f,choice);
  await feedback(f.page);
  assert.match(await f.panel.textContent(),/could not be saved/);
  assert.deepEqual(await read(f.page),old);
  correct(await pendingSnapshot(f.page),choice);
  for(let i=0;i<2;i++){
    await f.page.reload();
    await feedback(f.page);
    assert.match(await f.panel.textContent(),/recovered changes/);
    await deny(f.page,journal);
    await f.click('[data-action="storage-retry"]');
    assert.match(await f.panel.textContent(),/could not be saved/);
    assert.deepEqual(await read(f.page),old);
  }
  await deny(f.page,null);
  await f.click('[data-action="storage-retry"]');
  assert.equal(await f.panel.count(),0);
  assert.equal(await pending(f.page),null);
  correct(await read(f.page),choice);
  await f.page.reload();
  await feedback(f.page);
  assert.equal(await f.page.locator('[data-action="answer"]:enabled').count(),0);
  correct(await read(f.page),choice);
  // A later review works normally and the first credit is carried forward exactly once.
  await f.click('[data-action="next"]');
  const question=await f.page.locator('[data-question]').getAttribute('data-question');
  const data=await (await f.page.request.get(url+'data/arrakis.json')).json();
  const choiceTwo=data.questions.find(item=>item.id===question).correct;
  await answer(f,choiceTwo);
  const subsequent=await read(f.page);
  assert.equal(Object.values(subsequent.progress.reviews).reduce((n,r)=>n+r.attempts,0),2);
  await f.close();
}
async function firstWrite(browser){
  const f=await open(browser);
  await deny(f.page,journal);
  await lesson(f);
  assert.equal(await read(f.page),null);
  const snapshot=await pendingSnapshot(f.page);
  assert.equal(snapshot.archive.attempt.id,'recognise-arrakis');
  await f.page.reload();
  await f.page.locator('[data-question]').waitFor();
  assert.match(await f.panel.textContent(),/recovered changes/);
  for(const [lang,copy] of [['pl',/Odzyskane zmiany/],['ru',/Восстановленные изменения/],['en',/recovered changes/]]){
    await f.click(`[data-action="lang"][data-value="${lang}"]`);
    assert.match(await f.panel.textContent(),copy);
  }
  await f.click('[data-action="storage-retry"]');
  assert.equal((await read(f.page)).archive.attempt.answer,null);
  await f.close();
}
async function conflict(browser,deleted){
  const f=await open(browser);
  await lesson(f);
  const before=await read(f.page);
  await deny(f.page,journal);
  await answer(f,'arrakis');
  const receipt=await pending(f.page);
  const other=await f.context.newPage();
  await other.goto(url);
  await other.evaluate(({key,deleted})=>{
    if(deleted)localStorage.removeItem(key);
    else {
      const saved=JSON.parse(localStorage.getItem(key));
      saved.archive.seen.push('sietch');
      localStorage.setItem(key,JSON.stringify(saved));
    }
  },{key:journal,deleted});
  await deny(f.page,null);
  await f.click('[data-action="storage-retry"]');
  assert.equal(await f.panel.count(),1,'Retry must report that saved progress changed');
  assert.match(await f.panel.textContent(),/changed/);
  await f.page.reload();
  assert.equal(await f.panel.count(),1,'Reload must report that saved progress changed');
  assert.match(await f.panel.textContent(),/changed/);
  assert.equal(await f.page.locator('#question-feedback').count(),0);
  await f.click('[data-action="storage-retry"]');
  assert.deepEqual(await pending(f.page),receipt);
  assert.deepEqual(await read(f.page),deleted?null:{...before,archive:{...before.archive,seen:[...before.archive.seen,'sietch']}});
  if(!deleted){
    f.page.once('dialog',dialog=>dialog.dismiss());
    await f.click('[data-action="storage-reload"]');
    assert.deepEqual(await pending(f.page),receipt);
    f.page.once('dialog',dialog=>dialog.accept());
    await Promise.all([f.page.waitForEvent('load'),f.click('[data-action="storage-reload"]')]);
    assert.equal(await pending(f.page),null);
    assert.equal(await f.panel.count(),0);
  }
  await f.close();
}
async function interruptedRead(browser){
  const f=await open(browser);
  await lesson(f);
  const old=await read(f.page);
  await f.page.evaluate(()=>{window.rejectJournalRead=true;});
  await answer(f,'arrakis');
  await feedback(f.page);
  assert.match(await f.panel.textContent(),/could not be saved/);
  correct(await pendingSnapshot(f.page),'arrakis');
  await f.page.reload();
  await feedback(f.page);
  assert.match(await f.panel.textContent(),/recovered changes/);
  assert.deepEqual(await read(f.page),old);
  await f.click('[data-action="storage-retry"]');
  correct(await read(f.page),'arrakis');
  await f.close();
}
async function exhaustedAndCorrupt(browser){
  const f=await open(browser);
  await lesson(f);
  const durable=await read(f.page);
  await deny(f.page,journal);
  await f.page.evaluate(()=>{window.rejectRecovery=true;});
  await answer(f,'salusa');
  assert.match(await f.panel.textContent(),/could not be saved/);
  assert.equal(await pending(f.page),null);
  await f.page.reload();
  await f.page.locator('[data-question]').waitFor();
  assert.deepEqual(await read(f.page),durable);
  assert.equal(await f.page.locator('#question-feedback').count(),0);
  await f.page.evaluate(key=>sessionStorage.setItem(key,'{"version":1,"before":[null,null,null]}'),recovery);
  await f.page.reload();
  assert.match(await f.panel.textContent(),/recovery copy could not be read/);
  await f.click('[data-action="storage-retry"]');
  assert.deepEqual(await read(f.page),durable);
  await f.close();
}
async function legacyGap(browser){
  const old={version:1,seen:['arrakis'],correct:['recognise-arrakis'],
    attempt:{id:'recognise-arrakis',round:0,step:1,answer:'arrakis',mode:'lesson',collection:'before'}};
  const f=await open(browser,false,{[legacyArchive]:JSON.stringify(old),[legacyProgress]:empty});
  await f.page.evaluate(()=>{location.hash='#/lesson/before';});
  await feedback(f.page);
  assert.match(await f.panel.textContent(),/older answer is missing its review history/);
  assert.deepEqual((await read(f.page,legacyProgress)).reviews,{});
  assert.equal(await read(f.page),null);
  await f.close();
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.ARRAKIS_CHROMIUM||undefined});
  try{
    await selectiveLegacyFault(browser,false,'arrakis');
    await selectiveLegacyFault(browser,true,'salusa');
    await firstWrite(browser);
    await recoverAnswer(browser,false,'arrakis');
    await recoverAnswer(browser,true,'salusa');
    await conflict(browser,false);
    await conflict(browser,true);
    await interruptedRead(browser);
    await exhaustedAndCorrupt(browser);
    await legacyGap(browser);
  }finally{await browser.close();}
  console.log('Ten native journal scenarios passed, including exact counts and due dates.');
})().catch(err=>{console.error(err);process.exitCode=1;});
