// Start, play, lose the tab, resume, close again, cancel and confirm deletion.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const pw=require('playwright');
const {pathToFileURL}=require('node:url');
const slug='schachsalon',engine=process.argv[2]||'chromium';
const file=path.resolve(__dirname,'../index.html'),bytes=fs.readFileSync(file);
const live=process.argv.includes('--pages');
const url=live?'https://godmodeai2025.github.io/'+slug+'/':pathToFileURL(file).href;
const start=async(p,mode)=>{
  await p.click('#'+mode);
  await p.waitForSelector('#match');
};
const action=(p,key)=>p.locator('[data-do="'+key+'"]').first().click();
const cell=(p,id)=>p.click('#fields [data-cell="'+id+'"]');
const database=(p,op)=>p.evaluate(async([id,op])=>{
  const read=r=>new Promise((yes,no)=>{r.onsuccess=()=>yes(r.result);r.onerror=()=>no(r.error)});
  const db=await read(indexedDB.open(id+'-partien-v1'));
  const tx=db.transaction('partien',op==='corrupt'?'readwrite':'readonly');
  const done=new Promise((yes,no)=>{tx.oncomplete=yes;tx.onabort=no});
  const store=tx.objectStore('partien'),rows=await read(store.getAll());
  if(op==='corrupt')store.put({...rows[0],version:99});
  await done;db.close();
  return {count:rows.length,version:rows[0]?.version,state:rows[0]?.model.s};
},[slug,op]);
async function check(browser,mode,width){
  const ctx=await browser.newContext({locale:'de-DE',viewport:{width,height:778},hasTouch:width<600,reducedMotion:'reduce'});
  if(!live)await ctx.setOffline(true);
  const errors=[];
  async function open(){
    const p=await ctx.newPage();p.setDefaultTimeout(7500);
    p.on('pageerror',e=>errors.push(e.message));
    const r=await p.goto(url);assert((await r.body()).equals(bytes));
    await p.waitForSelector('#homeView');
    return p;
  }
  async function inspect(p){
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Seite breiter als Bildschirm');
    const link=p.locator('#rescue');
    await link.waitFor();
    await link.focus();await p.keyboard.press('Enter');
    await p.waitForSelector('.savedGame');
    assert.equal(await p.locator('.savedGame').count(),1);
    assert(await p.evaluate(()=>document.querySelector('#sheet').scrollWidth<=document.querySelector('#sheet').clientWidth+1));
  }
  const exit=async p=>{
    if(engine==='chromium'){
      const cdp=await ctx.newCDPSession(p);
      const crash=p.waitForEvent('crash');
      cdp.send('Page.crash').catch(()=>{});await crash;
    }else await p.close();
  };
  try{
    const p=await open();
    await start(p,mode);
    await cell(p,52);await cell(p,36);
    await p.waitForSelector(mode==='shared'?'.ledger li':'.ledger li:nth-child(2)');
    const saved=await database(p);
    assert.equal(saved.count,1);
    await exit(p);
    const q=await open();
    await inspect(q);await action(q,'resume');
    await q.waitForSelector('.ledger li');
    const actual=await database(q);
    assert.equal(actual.count,1);
    assert.deepEqual(actual.state,saved.state);
    await exit(q);
    const r=await open();
    await inspect(r);await action(r,'discard');await r.click('#inside [data-do=close]');
    assert.equal((await database(r)).count,1);
    await database(r,'corrupt');
    await inspect(r);await action(r,'resume');
    await r.waitForSelector('.savedGame [role=alert]');
    assert.equal((await database(r)).version,99);
    await r.keyboard.press('Escape');
    await inspect(r);await action(r,'discard');await action(r,'confirm');
    await r.waitForSelector('#rescue',{state:'hidden'});
    assert.equal((await database(r)).count,0);
    await r.reload();await r.waitForTimeout(330);
    assert(!await r.isVisible('#rescue'));
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({version:browser.version(),slug,engine,mode,width,live,crash:engine==='chromium',retained:true,invalidBlocked:true,discard:true}));
  }finally{await ctx.close()}
}
async function unavailable(browser){
  const p=await browser.newPage();
  try{
    await p.addInitScript(()=>Object.defineProperty(window,'indexedDB',{get(){throw new DOMException('Test','SecurityError')}}));
    await p.goto(url);await p.waitForSelector('#saveNotice');
    await start(p,'shared');
    assert.match(await p.innerText('#saveNotice'),/Keine Absturzsicherung/);
    assert(!await p.isVisible('#rescue'));
    console.log(JSON.stringify({slug,engine,blocked:'visible'}));
  }finally{await p.close()}
}
(async()=>{
  const b=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
  try{
    await check(b,'shared',320);await check(b,'bot',1100);
    await unavailable(b);
  }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
