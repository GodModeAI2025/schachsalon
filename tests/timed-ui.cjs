// Real browser clicks on the delivered page, plus one explicit simulation of a delayed timer.
'use strict';
const fs=require('node:fs');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const playwright=require('playwright');
const source=join(__dirname,'..','index.html'),html=fs.readFileSync(source);
const sha256=require('node:crypto').createHash('sha256').update(html).digest('hex');
const engine=process.argv[2]||'chromium',live=process.argv.includes('--pages');
const url=live?'https://godmodeai2025.github.io/schachsalon/':pathToFileURL(source).href;
async function profile(b,width,height){
  const mobile=width<600&&engine!=='firefox';
  const context=await b.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,offline:!live,reducedMotion:'reduce'});
  const pg=await context.newPage(),errors=[],network=[];
  const loc=s=>pg.locator(s).first();
  const tap=s=>mobile?loc(s).tap():loc(s).click();
  const close=()=>pg.keyboard.press('Escape');
  const press=k=>tap('[data-do="'+k+'"]');
  const active=i=>pg.waitForSelector('#boardLabel .running[data-clock-side="'+i+'"]');
  const button=s=>tap('#inside [data-do="'+s+'"]');
  const time=()=>pg.locator('#boardLabel time').evaluateAll(nodes=>nodes.map(el=>Math.round(Number(el.dateTime.slice(2,-1))*1000)));
  const move=async(f,t)=>{
    await tap('[data-cell="'+f+'"]');
    await tap('[data-cell="'+t+'"].can');
  };
  const submit=()=>tap('#clockSetup button[type=submit]');
  const apply=async val=>{
    await tap('#clockChoice');
    await pg.selectOption('#timeControl',val);
    await submit();
    await pg.waitForSelector('#sheet[open]',{state:'hidden'});
  };
  const fit=async()=>{
    assert(await pg.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
      [...document.querySelectorAll('.clockPair, .clockPair time, .clockLog, dialog[open]')].every(e=>e.scrollWidth<=e.clientWidth+2)));
  };
  pg.on('pageerror',err=>errors.push(err.message));
  pg.on('request',req=>{if(/^https?:/.test(req.url())&&req.url()!==url)network.push('HTTP')});
  pg.on('websocket',()=>network.push('WebSocket'));
  pg.setDefaultTimeout(7500);
  try{
    const res=await pg.goto(url);
    if(live){assert.equal(res.status(),200);assert((await res.body()).equals(html))}
    await pg.evaluate(()=>document.fonts.ready);
    assert.equal(await loc('#clockChoiceValue').textContent(),'Aus');
    await press('check');
    await pg.waitForSelector('#testClock:has-text("Bereit")');
    await close();
    await tap('#clockChoice');
    const choices=await pg.locator('#timeControl option').evaluateAll(os=>os.map(o=>o.value));
    assert.deepEqual(choices,['off','60+0','120+1','180+0','180+2','300+0','300+3','600+0','900+10','1800+0','5400+30','custom']);
    for(const choice of choices){
      await pg.selectOption('#timeControl',choice);
      if(choice.includes('+')){
        const [seconds,add]=choice.split('+').map(Number);
        const info=await loc('#clockHint').innerText();
        assert(info.includes(seconds/60+' Min.'));
        assert(info.includes(add?add+' Sek. pro Zug':'ohne Zuschlag'));
      }
      await fit();
    }
    await pg.fill('#timeMin','180');await pg.fill('#timeSec','1');await submit();
    await pg.waitForSelector('#clockProblem:visible');
    await pg.fill('#timeMin','0');await pg.fill('#timeSec','4');await submit();
    await pg.waitForSelector('#clockProblem:visible');
    await pg.fill('#timeSec','20');await pg.fill('#timePlus','61');
    assert(!(await pg.locator('#clockSetup').evaluate(e=>e.checkValidity())));
    await pg.fill('#timePlus','1');await submit();
    await pg.waitForSelector('#sheet[open]',{state:'hidden'});
    await tap('#host');assert.equal(await loc('#timeSec').inputValue(),'20');
    await pg.selectOption('#timeControl','off');await close();
    assert.match(await loc('#clockChoiceValue').innerText(),/0:20/);
    await tap('#shared');await active(0);await fit();
    const first=await time();assert.equal(first[1],21000);
    await press('flip');await press('flip');await move(52,36);await active(1);
    const start=await time();assert(start[0]>0);assert(start[1]<=21000);
    await press('history');
    await pg.waitForSelector('#sheetClock [data-clock-side="1"].running');
    await pg.waitForTimeout(425);const next=await time();
    assert.equal(start[0],next[0]);assert(start[1]>next[1]);await fit();
    await close();
    await press('restart');await button('confirm');await active(0);
    assert.equal((await time())[1],21000);
    // Promotion selection consumes the mover's time. The increment is paid once, on selection.
    for(const [a,b] of [[48,32],[15,31],[32,24],[31,39],[24,16],[39,47],[16,9],[47,54],[9,0]]){
      await move(a,b);
    }
    await pg.waitForSelector('[data-do=promote]');
    await pg.waitForSelector('#sheetClock [data-clock-side="0"].running');
    const still=await time();await pg.waitForTimeout(485);
    const later=await time();
    assert(later[0]<still[0]);assert.equal(later[1],still[1]);await fit();
    await tap('[data-do=promote][data-key=n]');await active(1);
    assert.match(await loc('[data-cell="0"]').getAttribute('aria-label'),/Weiß Springer/);
    const promoted=await time();assert(promoted[0]>later[0]&&promoted[0]<=later[0]+1000);
    await press('resign');await button('confirm');
    await pg.waitForSelector('.bigresult');assert.match(await loc('#inside').innerText(),/Aufgabe/);
    const final=await time();
    await pg.waitForTimeout(450);assert.deepEqual(final,await time());
    await button('again');await active(0);assert.equal((await time())[1],21000);
    // Simulate the event loop resuming with a legal move queued after the flag fell.
    // Advance only the page clock during the target click, before the move handler runs.
    await tap('[data-cell="52"]');
    await pg.evaluate(()=>{
      const now=performance.now.bind(performance);
      document.querySelector('[data-cell="36"]').addEventListener('click',()=>{
        performance.now=()=>now()+30000;
      },{capture:true,once:true});
    });
    await tap('[data-cell="36"].can');
    await pg.waitForSelector('.bigresult');
    assert.match(await loc('#inside').innerText(),/Zeitüberschreitung von Weiß/);
    assert.deepEqual(await time(),[0,21000]);assert.equal(await pg.locator('.ledger li').count(),0);
    await pg.evaluate(()=>{delete performance.now});
    await button('leave');await tap('#bot');await active(0);
    await move(52,36);await pg.waitForSelector('.ledger li:nth-child(2)');await active(0);
    await tap('#leave');await button('confirm');
    await apply('off');await tap('#shared');await pg.waitForSelector('#fields [data-cell]');
    assert.equal(await pg.locator('.clockPair').count(),0);
    await tap('#leave');await button('confirm');await fit();
    assert.deepEqual(network,[]);assert.deepEqual(errors,[]);
    console.log(JSON.stringify({sha256,engine,browser:b.version(),width,height,live,mobile,choices:choices.length,first,start,next,still,later,promoted,final,errors,network}));
  }finally{await context.close()}
}
// Simulate older browsers without decompressing or compiling the local detector.
// Failure must be visible and the untimed game must still start.
async function unsupported(b,feature){
  const ctx=await b.newContext({offline:!live,reducedMotion:'reduce'});
  const pg=await ctx.newPage(),errors=[];
  pg.on('pageerror',err=>errors.push(err.message));
  pg.setDefaultTimeout(7500);
  try{
    await pg.addInitScript(key=>{Object.defineProperty(window,key,{value:undefined})},feature);
    const res=await pg.goto(url);
    if(live){assert.equal(res.status(),200);assert((await res.body()).equals(html))}
    await pg.locator('[data-do=check]').first().click();
    await pg.waitForSelector('#testClock:has-text("Fehlt")');
    await pg.keyboard.press('Escape');
    await pg.click('#clockChoice');
    await pg.selectOption('#timeControl','180+2');
    await pg.click('#clockSetup button[type=submit]');
    await pg.waitForSelector('#clockProblem:visible');
    assert.match(await pg.innerText('#clockProblem'),/Mattprüfung.*Ohne Uhr/);
    await pg.selectOption('#timeControl','off');
    await pg.click('#clockSetup button[type=submit]');
    await pg.click('#shared');
    await pg.click('[data-cell="52"]');
    await pg.click('[data-cell="36"].can');
    await pg.waitForSelector('.ledger li:has-text("e4")');
    assert.equal(await pg.locator('.clockPair').count(),0);
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({sha256,engine,browser:b.version(),live,simulatedMissing:feature,untimedMove:'e4',errors}));
  }finally{await ctx.close()}
}
(async()=>{
  const b=await playwright[engine].launch(engine==='chromium'&&process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
  try{
    for(const [w,h] of [[1360,820],[390,844],[320,676]])await profile(b,w,h);
    for(const feature of ['DecompressionStream','WebAssembly'])await unsupported(b,feature);
  }
  finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
