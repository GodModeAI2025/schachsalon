// Playwright. Tests only the delivered file unless --pages is requested.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const pw=require('playwright');
const {pathToFileURL}=require('node:url');
const file=path.resolve(__dirname,'../index.html'),bytes=fs.readFileSync(file);
const engine=process.argv[2]||'chromium',live=process.argv.includes('--pages');
const url=live?'https://godmodeai2025.github.io/schachsalon/':pathToFileURL(file).href;
async function check(browser,width,height){
  const mobile=width<600;
  const ctx=await browser.newContext({locale:'de-DE',viewport:{width,height},hasTouch:mobile,offline:!live,reducedMotion:'reduce'});
  const pg=await ctx.newPage(),errors=[],network=[];
  const loc=selector=>pg.locator(selector).first();
  const tap=selector=>mobile?loc(selector).tap():loc(selector).click();
  const command=cmd=>tap('[data-do="'+cmd+'"]');
  const wait=selector=>pg.waitForSelector(selector);
  const title=async expected=>{await pg.waitForFunction(t=>document.querySelector('#studyCaption h3')?.innerText===t,expected)};
  const close=()=>pg.keyboard.press('Escape');
  const step=async(a,b,count)=>{
    await tap('[data-cell="'+a+'"]');await tap('[data-cell="'+b+'"].can');
    await wait('.ledger li:nth-child('+count+')');
  };
  const fit=async()=>{
    const wrong=await pg.evaluate(()=>[document.documentElement,...document.querySelectorAll('dialog[open],#rail,.insight,button,.study,.studyTools,.diagram')].filter(e=>e.clientWidth>0&&e.scrollWidth>e.clientWidth+2).map(e=>[e.id,e.className,e.scrollWidth,e.clientWidth]));
    assert.deepEqual(wrong,[]);
    const controls=await pg.evaluate(()=>Array.from(document.querySelectorAll('.study button,.study select,.explainToggle,.insight')).filter(e=>e.clientWidth&&e.getBoundingClientRect().height<43.9).map(e=>e.id||e.className));
    assert.deepEqual(controls,[]);
  };
  const selected=async(id,value)=>assert.equal(await loc(id).getAttribute('aria-pressed'),String(value));
  pg.setDefaultTimeout(7500);
  pg.on('pageerror',err=>errors.push(err.message));
  pg.on('request',req=>{if(/^https?:/.test(req.url())&&req.url()!==url)network.push('HTTP')});
  pg.on('websocket',()=>network.push('WebSocket'));
  try{
    const response=await pg.goto(url);
    assert((await response.body()).equals(bytes));
    await pg.evaluate(()=>document.fonts.ready);await fit();
    await tap('#discover');await title('Springergabel');await fit();
    assert.equal(await pg.locator('.miniSquare').count(),64);
    assert.deepEqual(await pg.locator('.motif').evaluateAll(nodes=>nodes.map(el=>el.dataset.spot)),['d8','h8']);
    assert.equal(await pg.locator('.arrival .man.pawn').count(),0);
    await selected('#later',true);await tap('#earlier');await selected('#earlier',true);
    assert.equal(await pg.locator('.arrival .man.pawn').count(),1);
    assert.equal(await pg.locator('.origin .man').count(),1);
    await tap('#later');assert.equal(await pg.locator('.origin .man').count(),0);
    assert(await loc('#nextMove').isDisabled());
    await tap('#backMove');assert.equal(await loc('#moveChoice').inputValue(),'9');
    await tap('#nextMove');await title('Springergabel');
    await pg.selectOption('#moveChoice','0');await title('Königsbauerneröffnung');
    assert(await loc('#backMove').isDisabled());
    await loc('#earlier').focus();await pg.keyboard.press('ArrowRight');await title('Offenes Spiel');
    await pg.keyboard.press('ArrowLeft');await title('Königsbauerneröffnung');
    await pg.keyboard.press('End');await title('Springergabel');await pg.keyboard.press('Home');await title('Königsbauerneröffnung');
    const expected=['Springergabel','Spanische Partie','Damengambit','Sizilianische Verteidigung','Fesselung','Schäfermatt','Narrenmatt'];
    for(let i=0;i<expected.length;i++){
      await pg.selectOption('#demoChoice',String(i));
      await title(expected[i]);await fit();
      await tap('#earlier');await selected('#earlier',true);
      await tap('#later');await selected('#later',true);
      if(i===3)assert.match(await loc('#studyCaption').innerText(),/Najdorf/);
    }
    await tap('.studyNote summary');await wait('.studyNote details[open]');await fit();
    await close();
    await tap('#shared');await wait('#fields button');
    await step(52,36,1);await wait('.insight');await fit();
    assert.match(await loc('.insight').innerText(),/Königsbauerneröffnung/);
    await command('explain');await selected('.explainToggle',false);
    assert.equal(await pg.locator('.insight').count(),0);
    await step(12,28,2);
    assert.equal(await pg.locator('.insight').count(),0);
    await command('explain');await selected('.explainToggle',true);
    await step(62,45,3);await step(1,18,4);await step(61,25,5);
    assert.match(await loc('.insight').innerText(),/Spanische Partie/);
    await fit();const ledger=await loc('.ledger').innerText();
    await command('flip');await tap('.insight');await title('Spanische Partie');
    assert.equal(await loc('.miniSquare').getAttribute('data-spot'),'h1');
    await tap('#backMove');await tap('#liveMove');await title('Spanische Partie');
    await close();
    assert.equal(await loc('.ledger').innerText(),ledger);
    await command('history');await tap('#inside [data-do=replay]');await title('Spanische Partie');
    await close();await pg.reload();await tap('#rescue');await command('resume');
    await wait('.insight');assert.equal(await loc('.ledger').innerText(),ledger);
    await tap('.insight');await title('Spanische Partie');await close();
    await tap('#leave');await command('confirm');await wait('#homeView');
    await tap('#clockChoice');await pg.selectOption('#timeControl','custom');
    await pg.fill('#timeMin','1');await pg.fill('#timeSec','0');await pg.fill('#timePlus','1');
    await tap('#clockSetup button[type=submit]');await tap('#shared');await wait('#boardLabel time');
    await step(53,45,1);await command('history');
    assert.equal(await pg.locator('.insight,.explainToggle,[data-do=replay]').count(),0);
    assert.equal(await loc('#spokenLesson').textContent(),'');
    await close();await step(12,28,2);await step(54,38,3);await step(3,39,4);
    await wait('.bigresult');await tap('#inside [data-do=replay]');await title('Narrenmatt');await fit();
    const recorded=await pg.locator('#boardLabel time').allTextContents();
    await tap('#earlier');await tap('#backMove');await tap('#nextMove');await title('Narrenmatt');
    assert.deepEqual(await pg.locator('#boardLabel time').allTextContents(),recorded);
    await close();await command('result');await tap('#inside [data-do=again]');
    await pg.waitForFunction(()=>document.querySelector('.round')?.innerText==='Runde 2');
    assert.equal(await pg.locator('.insight,.ledger li,[data-do=replay]').count(),0);
    assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
    console.log(JSON.stringify({version:browser.version(),engine,width,height,live,examples:expected.length,orientation:true,toggle:true,restore:true,timed:true,rematch:true,network,errors}));
  }finally{await ctx.close()}
}
(async()=>{
  const b=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
  try{for(const dims of [[1360,820],[390,844],[320,676]])await check(b,...dims)}
  finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
