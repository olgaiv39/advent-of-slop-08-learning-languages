const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const { chromium } = require(process.env.ARRAKIS_PLAYWRIGHT || 'playwright');
const site = process.argv[2] || 'http://127.0.0.1:4173/advent-of-slop-08-learning-languages/';
const capture = process.env.ARRAKIS_CAPTURE === '1';

const action=(p,name,value)=>p.locator(`[data-action="${name}"]${value===undefined?'':`[data-value="${value}"]`}`);
const key='arrakis-progress-v1',journal='arrakis-journal-v2';
async function open(browser,viewport,lang='en',legacy=false){
  const mobile=viewport.width<650;
  const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('response',r=>{if(r.url().startsWith(site)&&!r.ok()&&r.status()>=400)errors.push(`${r.status()} ${r.url()}`);});
  if(legacy)await page.addInitScript(({key})=>{
    if(!localStorage.getItem(key)){
      localStorage.setItem(key,JSON.stringify({version:1,reviews:{
        ekkeri:{box:2,attempts:2,correct:2,due:0},
        arrakis:{box:1,attempts:1,correct:1,due:1},
      }}));
    }
  },{key});
  const response=await page.goto(site+'?lang='+lang);
  assert.ok(response.ok());
  await page.locator('.opening-discovery').waitFor();
  return {page,errors};
}
async function go(p,path,anchor){
  await p.evaluate(path=>location.hash='#/'+path,path);
  if(anchor)await p.locator(anchor).first().waitFor();
  await p.waitForFunction(path=>location.hash==='#/'+path,path);
  await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));
}
async function shot(p,name){
  if(!capture)return;
  await p.evaluate(()=>{
    document.activeElement?.blur();
    window.scrollTo(0,0);
  });
  await p.screenshot({path:`qa-output/${name}.jpg`,type:'jpeg',quality:92,animations:'disabled'});
}
const storage=(p,name)=>p.evaluate(({name,journal})=>{
  const saved=JSON.parse(localStorage.getItem(journal));
  return saved?saved.progress:JSON.parse(localStorage.getItem(name));
},{name,journal});
async function exercise(browser) {
  const {page:p,errors}=await open(browser,{width:1440,height:900},'en',true);
  assert.equal(await p.title(),'The Language of Arrakis');
  assert.equal(await p.locator('advent-badge[day="8"][name="Learning languages"]').count(),1);
  await p.locator('.hero-art').evaluate(img=>img.decode());
  const firstBox=await action(p,'opening').first().boundingBox();
  assert.ok(firstBox.y+firstBox.height<900);
  await shot(p,'01-opening');
  await p.locator('advent-badge').getByRole('button',{name:'Share'}).click();
  assert.ok(await p.locator('advent-badge').getByText('LinkedIn').isVisible());
  await p.keyboard.press('Escape');
  await action(p,'opening','a').click();
  assert.match(await p.locator('#opening-result').textContent(),/You drink sand/);
  assert.doesNotMatch(await p.locator('#opening-result').textContent(),/Stilgar/);

  const data=await (await p.request.get(new URL('data/arrakis.json',site).href)).json();
  assert.equal(data.entries.length,75);
  assert.equal(data.questions.length,38);
  const lessonNames=['Before the Cinema','The Desert','Faith and Prophecy','The Language of Power','Lost in Translation','Beyond Arrakis'];
  for(const [i,id] of ['before','desert','faith','power','translation','beyond'].entries()){
    await go(p,'lesson/'+id,'.lesson-content');
    assert.equal(await p.locator('h1').textContent(),lessonNames[i]);
    await action(p,'lesson-start').click();
    assert.ok(await p.locator('#question-title').isVisible());
    const exerciseId=await p.locator('[data-question]').getAttribute('data-question');
    const correct=data.questions.find(item=>item.id===exerciseId).correct;
    await action(p,'answer',correct).click();
    await p.locator('#question-feedback').waitFor();
    assert.match(await p.locator('#question-feedback').textContent(),/That fits/);
    if(id==='power'){
      assert.ok(await p.getByRole('link',{name:/Trace the Sisterhood/}).isVisible());
      await shot(p,'02-learning');
    }
  }

  await go(p,'lexicon/drink-sand','.dictionary-word');
  assert.match(await p.locator('.dictionary-word').textContent(),/outside the current spoiler/);
  await p.locator('#query').fill('zaihaash');
  assert.equal(await p.locator('.dictionary-results a').count(),0);
  await p.locator('#spoiler').selectOption('1');
  assert.equal(await p.locator('.dictionary-results a').count(),1);
  await p.locator('.dictionary-results a').click();
  assert.equal(await p.locator('#word-title').textContent(),'Zaihaash lek');
  await p.locator('.entry summary').click();
  assert.ok(await p.locator('.entry .source-list a').first().isVisible());
  await p.locator('#spoiler').selectOption('0');
  assert.equal(await p.locator('.dictionary-results a').count(),0);
  assert.doesNotMatch(await p.locator('.dictionary-word').textContent(),/Stilgar|Zaihaash/);
  await p.locator('#query').fill('');
  await go(p,'lexicon/sietch','#word-title');
  await shot(p,'03-dictionary');

  await go(p,'translation','.translation-sheet');
  assert.doesNotMatch(await p.locator('.comparison-entries').textContent(),/Zaihaash/);
  await action(p,'raise-spoiler').click();
  assert.match(await p.locator('.layer').textContent(),/You drink sand/);
  await action(p,'compare-tab','contextual').click();
  assert.match(await p.locator('.layer').textContent(),/out of your mind/);
  await shot(p,'04-translation');
  await action(p,'compare-tab','evidence').click();
  assert.ok(await p.locator('.layer .source-list a').count()>=2);
  await p.locator('#spoiler').selectOption('0');
  assert.doesNotMatch(await p.locator('.translation-word').textContent(),/Zaihaash/);

  await go(p,'reading','.reading-folio');
  await p.locator('.recall-token[data-token="ekkeri"]').click();
  assert.equal(await p.locator('.reading-gloss').textContent(),' (Water)');
  await shot(p,'05-reading');
  await action(p,'reading-challenge').click();
  await action(p,'reading-gloss').click();
  assert.match(await p.locator('.reading-check').textContent(),/noun inflection/);
  const term=await p.locator('.recalled.target').getAttribute('data-token');
  await action(p,'reading-answer',term).click();
  await p.reload();
  await p.locator('.reading-check').waitFor();
  const remaining=await p.locator('.recalled.target').getAttribute('data-token');
  await action(p,'reading-answer',remaining).click();
  assert.ok(await p.getByText('Every word in this folio matched.').isVisible());
  await action(p,'folio','inventory').click();
  assert.ok(await p.getByRole('heading',{name:'Along the route'}).isVisible());
  await action(p,'read-mark').click();
  assert.ok(await p.getByText('Folio read',{exact:true}).isVisible());

  await p.evaluate(journal=>{
    const snapshot=JSON.parse(localStorage.getItem(journal));
    snapshot.progress.reviews.arrakis.due=0;
    localStorage.setItem(journal,JSON.stringify(snapshot));
  },journal);
  await p.reload();
  await go(p,'progress','.progress-main');
  await action(p,'due-start').click();
  const active=await p.locator('[data-question]').getAttribute('data-question');
  const idsBefore=await action(p,'answer').evaluateAll(nodes=>nodes.map(el=>el.dataset.value));
  const savedBefore=await storage(p,key);
  await action(p,'lang','pl').click();
  assert.equal(await p.locator('html').getAttribute('lang'),'pl');
  assert.equal(await p.locator('[data-question]').getAttribute('data-question'),active);
  assert.deepEqual(await action(p,'answer').evaluateAll(nodes=>nodes.map(el=>el.dataset.value)),idsBefore);
  assert.deepEqual(await storage(p,key),savedBefore);
  await p.reload();
  await p.locator('[data-question]').waitFor();
  assert.equal(await p.locator('[data-question]').getAttribute('data-question'),active);
  const right=data.questions.find(q=>q.id===active).correct;
  await action(p,'answer',right).click();

  await action(p,'lang','en').click();

  await go(p,'exam','.examination');
  await action(p,'start-exam').click();
  for(let i=0;i<6;i++){
    const qId=await p.locator('[data-question]').getAttribute('data-question');
    const q=data.questions.find(item=>item.id===qId);
    const option=i===0?q.choices.find(id=>id!==q.correct):q.correct;
    if(i===2){
      await action(p,'lang','ru').click();
      assert.equal(await p.locator('[data-question]').getAttribute('data-question'),qId);
      assert.equal(await p.locator('html').getAttribute('lang'),'ru');
      await action(p,'lang','en').click();
    }
    await action(p,'exam-answer',option).click();
    await action(p,'next-exam').click();
  }
  await p.locator('#field-report').waitFor();
  assert.ok(await p.locator('#field-report .word-nav a').count()>=1);
  const pending=p.waitForEvent('download');
  await action(p,'download-report').click();
  const file=await pending;
  assert.equal(file.suggestedFilename(),'arrakis-field-report-en.png');
  const png=await fs.readFile(await file.path());
  assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[1440,1080]);
  if(capture)await file.saveAs('qa-output/06-field-report.png');
  await p.reload();
  await p.locator('#field-report').waitFor();
  await go(p,'progress','.progress-main');
  p.once('dialog',dialog=>dialog.dismiss());
  await action(p,'reset').click();
  assert.ok(Object.keys((await storage(p,key)).reviews).length>0);
  p.once('dialog',dialog=>dialog.accept());
  await action(p,'reset').click();
  assert.deepEqual((await storage(p,key)).reviews,{});
  assert.deepEqual(errors,[]);
  await p.close();
}

async function layouts(browser){
  for(const [width,height,lang] of [[1440,900,'en'],[1280,800,'ru'],[768,1024,'pl'],[390,844,'pl'],[375,667,'ru']]){
    const {page:p,errors}=await open(browser,{width,height},lang);
    await p.locator('.hero-art').evaluate(img=>img.decode());
    assert.equal(await p.locator('html').getAttribute('lang'),lang);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1),`${width}×${height}`);
    const first=await action(p,'opening').first().boundingBox();
    assert.ok(first.y+first.height<height+10);
    if(width===390)await shot(p,'07-mobile');
    await go(p,'lesson/before','.lesson-content');
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1));
    if(width<650)assert.equal(await p.locator('advent-badge nav').evaluate(nav=>getComputedStyle(nav).position),'absolute');
    assert.deepEqual(errors,[]);
    await p.close();
    console.log(`ARRAKIS_VIEWPORT ${width}×${height} ${lang}`);
  }
}
(async()=>{
  if(capture)await fs.mkdir('qa-output',{recursive:true});
  const browser=await chromium.launch({executablePath:process.env.ARRAKIS_CHROMIUM||undefined});
  try{
    await exercise(browser);await layouts(browser);
    if(capture){
      const {page:p}=await open(browser,{width:1200,height:630});
      await p.locator('.hero-art').evaluate(img=>img.decode());
      await p.addStyleTag({content:`.site-top{min-height:40px}.major-nav a{min-height:35px}
        .hero{min-height:527px}.hero-copy{padding:19px 0}
        .hero h1{font-size:5.25rem}.opening-discovery{margin-top:20px;padding:16px 21px}
        .hero-links{visibility:hidden;margin-top:4px}`});
      await p.screenshot({path:'qa-output/preview.png',animations:'disabled'});
      await p.close();
    }
  }finally{await browser.close();}
  console.log('ARRAKIS_BROWSER passed all collections, locales, adaptive reviews, spoiler gates, readings, exam, PNG and Advent sharing');
})().catch(err=>{console.error(err);process.exitCode=1;});
