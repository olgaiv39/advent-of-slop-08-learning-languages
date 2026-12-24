const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const { chromium } = require(process.env.ARRAKIS_PLAYWRIGHT || 'playwright');

const site = process.argv[2] || 'http://127.0.0.1:4173/advent-of-slop-08-learning-languages/';
const capture = process.env.ARRAKIS_CAPTURE === '1';

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.ARRAKIS_CHROMIUM || undefined });
  try {
    const desktop = await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
    const errors=[];
    desktop.on('pageerror', e=>errors.push(String(e)));
    assert.ok((await desktop.goto(site+'?lang=en')).ok());
    await desktop.getByRole('heading',{name:'The Language of Arrakis',exact:true}).waitFor();
    assert.equal(await desktop.locator('advent-badge[day="8"][name="Learning languages"]').count(),1);
    const jump=desktop.getByRole('link',{name:'Open the vocabulary preview'});
    await jump.click();
    assert.match(desktop.url(),/#preview$/);
    await desktop.locator('[data-word="sietch"]').click();
    assert.equal(await desktop.locator('#word-title').textContent(),'Sietch');
    assert.match(await desktop.locator('.definition').textContent(),/cave settlement/);
    await desktop.locator('.entry summary').click();
    assert.ok(await desktop.getByRole('link',{name:'Dune · Terminology of the Imperium'}).isVisible());
    await desktop.locator('[data-word="arrakis"]').click();
    assert.match(await desktop.locator('.exercise-word').textContent(),/Desert planet/);
    await desktop.getByRole('button',{name:'Arrakis',exact:true}).last().click();
    assert.match(await desktop.locator('.feedback').textContent(),/That fits/);
    const getProgress=()=>desktop.evaluate(()=>localStorage.getItem('arrakis-progress-v1'));
    const saved=await getProgress();
    assert.equal(JSON.parse(saved).reviews.arrakis.correct,1);
    await desktop.locator('[data-lang="pl"]').click();
    assert.equal(await desktop.locator('html').getAttribute('lang'),'pl');
    assert.equal(await desktop.title(),'Język Arrakis');
    assert.equal(await getProgress(),saved);
    assert.match(await desktop.locator('.feedback').textContent(),/właściwa odpowiedź/);
    await desktop.locator('[data-lang="ru"]').click();
    assert.equal(await desktop.title(),'Язык Арракиса');
    assert.match(await desktop.locator('blockquote').textContent(),/Вода/);
    await desktop.reload();
    await desktop.getByRole('heading',{name:'Язык Арракиса',exact:true}).waitFor();
    assert.equal(await getProgress(),saved);
    assert.equal(await desktop.locator('.feedback').count(),0);
    const transfer=await desktop.request.get(new URL('data/arrakis.json',site).href);
    assert.ok(transfer.ok());
    const artifact=await transfer.json();
    assert.equal(artifact.version,1);
    assert.equal(artifact.entries.length,75);
    assert.equal(artifact.questions.length,38);
    assert.equal(artifact.readings.length,2);
    assert.deepEqual(errors,[]);
    await desktop.close();

    for (const [lang, heading] of [['en','The Language of Arrakis'],['pl','Język Arrakis'],['ru','Язык Арракиса']]) {
      const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
      assert.ok((await mobile.goto(site+'?lang='+lang)).ok());
      await mobile.getByRole('heading',{name:heading,exact:true}).waitFor();
      assert.ok(await mobile.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1));
      assert.ok(await mobile.locator('[data-lang="'+lang+'"][aria-pressed=true]').isVisible());
      await mobile.locator('[data-word="sa-fadla"]').tap();
      assert.equal(await mobile.locator('#word-title').textContent(),'Sa fadla');
      assert.equal(await mobile.evaluate(()=>document.activeElement.id),'word-title');
      assert.equal(await mobile.locator('advent-badge nav').evaluate(nav=>getComputedStyle(nav).position),'absolute');
      if(capture&&lang==='pl')await mobile.screenshot({path:'qa-output/arrakis-mobile.png',fullPage:true});
      await mobile.close();
    }

    if(capture){
      const cover=await browser.newPage({viewport:{width:1200,height:630},reducedMotion:'reduce'});
      await cover.goto(site+'?lang=en');
      await cover.getByRole('heading',{name:'The Language of Arrakis',exact:true}).waitFor();
      await cover.screenshot({path:'qa-output/arrakis-preview.png'});
      await cover.close();
    }
  } finally { await browser.close(); }
  console.log('ARRAKIS_BROWSER passed three languages, saved progress, vocabulary sources, questions, static export and mobile layouts');
})().catch(err=>{console.error(err);process.exitCode=1;});
