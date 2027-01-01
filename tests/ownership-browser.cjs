const assert=require('node:assert/strict');
const {chromium}=require(process.env.ARRAKIS_PLAYWRIGHT||'playwright');
const url=process.argv[2];
const progress='arrakis-progress-v1',archive='arrakis-archive-state-v1';
async function visit(page,id){
  await page.evaluate(id=>location.hash='#/lexicon/'+id,id);
  await page.waitForSelector('#word-title');
  assert.match(await page.locator('#word-title').textContent(),new RegExp(id,'i'));
}
const saved=(page,key)=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.ARRAKIS_CHROMIUM||undefined});
 try{
  for(const mobile of [false,true]){
   const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1440,height:900},hasTouch:mobile,isMobile:mobile});
   const a=await context.newPage(),b=await context.newPage();
   await Promise.all([a.goto(url),b.goto(url)]);
   await visit(a,'arrakis');
   await visit(b,'sietch');
   assert.deepEqual((await saved(a,archive)).seen,['arrakis']);
   assert.match(await b.locator('#journal-status').textContent(),/changed/);
   await context.close();
  }
  const p=await browser.newPage();
  await p.addInitScript(({archive,progress})=>{
   const get=Storage.prototype.getItem, set=Storage.prototype.setItem;
   let denyRead=!sessionStorage.getItem('injected-startup');
   if(denyRead){
    localStorage.setItem(progress,JSON.stringify({version:1,reviews:{arrakis:{box:2,attempts:2,correct:2,due:0}}}));
    sessionStorage.setItem('injected-startup','1');
   }
   Storage.prototype.getItem=function(key){
    if(key===progress&&denyRead){denyRead=false;throw Error('injected read denial');}
    return get.call(this,key);
   };
   Storage.prototype.setItem=function(key,value){
    if(window.denySave&&key===archive)throw Error('injected write failure');
    return set.call(this,key,value);
   };
  },{archive,progress});
  await p.goto(url);
  await visit(p,'sietch');
  assert.equal((await saved(p,progress)).reviews.arrakis.attempts,2);
  assert.match(await p.locator('#journal-status').textContent(),/could not be saved/);
  await p.locator('[data-action="storage-retry"]').click();
  assert.match(await p.locator('#journal-status').textContent(),/changed/);
  await p.reload();await p.waitForSelector('#word-title');
  await p.evaluate(()=>{window.denySave=true;});
  await visit(p,'stillsuit');
  assert.match(await p.locator('#journal-status').textContent(),/could not be saved/);
  await p.evaluate(()=>{window.denySave=false;});
  await p.locator('[data-action="storage-retry"]').click();
  assert.ok((await saved(p,archive)).seen.includes('stillsuit'));
  assert.equal(await p.locator('#journal-status').count(),0);
  await p.close();
 }finally{await browser.close();}
 console.log('Same-origin tab conflict, failed startup, denied writes and guarded retry passed.');
})().catch(error=>{console.error(error);process.exitCode=1;});
