// Playwright. Isolated browser, local file by default. --pages compares the deployed file too.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const pw=require('playwright');
const engine=process.argv[2]||'chromium',live=process.argv.includes('--pages');
const file=path.resolve(__dirname,'..','index.html'),bytes=fs.readFileSync(file);
const source=live?'https://godmodeai2025.github.io/schachsalon/':pathToFileURL(file).href;
const sha256=require('node:crypto').createHash('sha256').update(bytes).digest('hex');
async function profile(b,width,height,reduce){
  const mobile=width<=420&&engine!=='firefox';
  const ctx=await b.newContext({offline:!live,viewport:{width,height},locale:'de-DE',
    isMobile:mobile,hasTouch:mobile,acceptDownloads:true,reducedMotion:reduce?'reduce':'no-preference'});
  const pg=await ctx.newPage(),errors=[],network=[];
  const loc=s=>pg.locator(s).first();
  const tap=async s=>mobile?loc(s).tap():loc(s).click();
  const choose=(action,scope='#match')=>tap(scope+' [data-do="'+action+'"]');
  const cell=i=>'#fields [data-cell="'+i+'"]';
  const wait=s=>pg.waitForSelector(s);
  const close=async()=>{await pg.keyboard.press('Escape');await pg.waitForSelector('#sheet[open]',{state:'hidden'})};
  const move=async(a,t,n)=>{
    await tap(cell(a));await tap(cell(t)+'.can');
    await wait('.ledger li [data-key="'+(n-1)+'"],.ledger li:nth-child('+n+') .scoreMove[aria-current=step]');
  };
  const time=()=>pg.locator('#boardLabel time').evaluateAll(nodes=>nodes.map(el=>Number(el.dateTime.slice(2,-1))));
  const getPGN=async(where)=>{
    const event=pg.waitForEvent('download');await choose('pgn',where);
    return fs.readFileSync(await (await event).path(),'utf8');
  };
  const fit=async()=>{
    assert.deepEqual(await pg.evaluate(()=>[document.documentElement,...document.querySelectorAll(
      'dialog[open],.scorePreview,.scoreMove,.scoreTable,.scoreActions,.notation,.timeOption,button:not(.square),#boardLabel,.clockPair time'
    )].filter(e=>e.clientWidth>0&&e.scrollWidth>e.clientWidth+2).map(e=>[e.id,e.className,e.scrollWidth,e.clientWidth])),[]);
    assert.deepEqual(await pg.evaluate(()=>[...document.querySelectorAll(
      'button.scoreMove,.notation button,.timeOption button,.scoreActions button,#returnToList'
    )].filter(e=>e.offsetWidth&&(e.offsetHeight<44||e.offsetWidth<44)).map(e=>e.outerHTML.slice(0,95))),[]);
  };
  const report={engine,version:b.version(),width,height,reduce,live,sha256};
  const turn=async reversed=>{
    const button='[data-do=flip]';
    await tap(button);
    const running=await pg.evaluate(()=>{
      const plate=document.querySelector('.plate');
      const spin=plate.getAnimations().find(a=>a.effect.getKeyframes().some(f=>f.transform?.includes('rotate')));
      const man=document.querySelector('#fields .man');
      const counter=man.getAnimations().find(a=>a.effect.getKeyframes().some(f=>f.transform?.includes('rotate')));
      return spin&&counter?[spin.effect.getTiming().duration,counter.effect.getTiming().duration]:[];
    });
    if(reduce)assert.deepEqual(running,[]);
    else{assert.equal(running.length,2);assert(running[0]>100&&running[0]===running[1])}
    await wait('.plate:not(.turning)');
    assert.equal(await loc('#fields button').getAttribute('data-cell'),reversed?'63':'0');
    assert.equal(await loc('#marks .south').textContent(),reversed?'h':'a');
    assert.equal(await loc('#marks .west').textContent(),reversed?'1':'8');
    assert((await loc(button).getAttribute('aria-label')).includes(reversed?'Schwarz unten':'Weiß unten'));
    await fit();
    report.flip=(report.flip||0)+1;
  };
  pg.setDefaultTimeout(9500);
  pg.on('pageerror',err=>errors.push(err.message));
  pg.on('request',req=>{if(/^https?:/.test(req.url())&&req.url()!==source)network.push('HTTP')});
  pg.on('websocket',()=>network.push('WebSocket'));
  try{
    const response=await pg.goto(source);
    if(live)assert.equal(response.status(),200);
    assert((await response.body()).equals(bytes));
    await pg.evaluate(()=>document.fonts.ready);
    await fit();
    assert.match(await loc('#clockChoice').innerText(),/Schachuhr einstellen/);
    await tap('#shared');await wait('.timeOption');await fit();
    await choose('boardClock');assert.equal(await loc('#timeControl').inputValue(),'300+3');
    await choose('close','#clockSetup');assert.equal(await pg.locator('#boardLabel time').count(),0);
    await tap(cell(52));await wait(cell(36)+'.can');
    await turn(true);
    assert(await loc(cell(52)+'.selected').isVisible());
    await tap(cell(36)+'.can');await wait('.ledger li');
    await turn(false);
    await move(12,28,2);await move(62,45,3);await move(1,18,4);await move(61,34,5);
    const getPreview=()=>pg.locator('.scorePreview .scoreText').allTextContents();
    assert.deepEqual(await getPreview(),['e4','e5','Sf3','Sc6','Lc4']);
    await fit();
    const pgn=await getPGN('#quick');
    assert.match(pgn,/1\. e4 e5 2\. Nf3 Nc6 3\. Bc4/);
    await tap('.ledger [data-key="1"]');assert.equal(await pg.inputValue('#moveChoice'),'1');
    await close();
    await choose('history');await fit();
    assert.deepEqual(await pg.locator('.scoreTable tbody th').allTextContents(),['1.','2.','3.']);
    assert.equal(await loc('.scoreTable .unplayed').textContent(),'–');
    assert.equal(await loc('.scoreTable [aria-current=step] .scoreText').textContent(),'Lc4');
    const press=async v=>{await tap('.notation [data-key="'+v+'"]');assert.equal(await loc('.notation [aria-pressed=true]').getAttribute('data-key'),v)};
    await press('san');assert.deepEqual(await getPreview(),['e4','e5','Nf3','Nc6','Bc4']);
    assert.equal(await getPGN('#inside'),pgn);
    await press('de');assert.equal(await getPGN('#inside'),pgn);
    for(let i=0;i<5;i++){
      const cmd='.scoreTable [data-key="'+i+'"]';
      if(mobile)await tap(cmd);
      else{await loc(cmd).focus();await pg.keyboard.press(i%2?'Enter':'Space')}
      assert.equal(await pg.inputValue('#moveChoice'),String(i));
      await tap('#returnToList');
      assert.equal(await pg.evaluate(()=>document.activeElement.dataset.key),String(i));
    }
    await close();
    assert.equal(await getPGN('#quick'),pgn);
    await choose('boardClock');await pg.selectOption('#timeControl','custom');
    await pg.fill('#timeMin','0');await pg.fill('#timeSec','4');await pg.fill('#timePlus','0');
    await tap('#clockSetup button[type=submit]');await wait('#clockProblem');await fit();await close();
    assert.equal(await getPGN('#quick'),pgn);
    report.score={positions:5,german:true,international:true,unchangedPGN:true,cancel:true};
    await choose('boardClock');await pg.selectOption('#timeControl','180+2');
    await tap('#clockSetup button[type=submit]');await wait('#boardLabel [data-clock-side="0"].running');
    assert.equal(await pg.locator('.ledger li').count(),0);assert.equal(await pg.locator('.timeOption').count(),0);
    const before=await time();await turn(true);await pg.waitForTimeout(140);const after=await time();
    assert.equal(before[1],182);assert.equal(after[1],182);assert(after[0]<before[0]);
    await move(52,36,1);await move(12,28,2);await move(62,45,3);
    await choose('history');await fit();
    assert.equal(await pg.locator('#scoreBook [data-do=moveView],.ledger [data-do=moveView],#inside [data-do=replay]').count(),0);
    assert.equal(await pg.locator('.scoreTable .scoreTime').count(),3);
    await tap('.scoreDetail summary');await wait('.clockLog');await fit();
    for(const style of ['san','de']){
      await press(style);
      const old=await pg.locator('.clockLog tbody tr').evaluateAll(rr=>rr.map((r,i)=>r.cells[(i%2)+1].innerText));
      assert.equal(old.length,3);assert.deepEqual(await pg.locator('.scoreTable .scoreTime').allTextContents(),old);
      assert((await loc('.clockLog tbody tr:nth-child(3) th').innerText()).includes(style==='de'?'Sf3':'Nf3'));
    }
    await tap('.scoreDetail summary');await close();
    await choose('resign');await choose('confirm','#inside');await wait('.bigresult');await close();
    await choose('history');await tap('.scoreTable [data-key="0"]');assert.equal(await pg.inputValue('#moveChoice'),'0');
    await close();
    await tap('#leave');await wait('#bot');
    await tap('#clockChoice');await pg.selectOption('#timeControl','off');await tap('#clockSetup button[type=submit]');
    await tap('#bot');await wait('.timeOption');await choose('boardClock');
    await tap('#clockSetup button[type=submit]');await wait('#boardLabel [data-clock-side="0"].running');await fit();
    assert.equal((await time())[1],303);await move(52,36,1);
    await wait('.ledger li:nth-child(2)');await wait('#boardLabel [data-clock-side="0"].running');
    report.clock={shared:true,bot:true,afterFlip:true,details:3};
    assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
    console.log(JSON.stringify(report));
  }finally{await ctx.close()}
}
(async()=>{
  const b=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
  try{for(const cfg of [[1360,820,false],[390,844,false],[320,676,true],[820,640,true]])await profile(b,...cfg)}
  finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
