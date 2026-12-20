// Real UCI worker, board actions and IndexedDB. Failure modes run only in fresh profiles.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const {createHash} = require('node:crypto');
const pw = require('playwright');
const kind = process.argv[2] || 'chromium';
const live = process.argv.includes('--pages');
const source = path.resolve(__dirname, '../index.html');
const bytes = fs.readFileSync(source);
const digest = createHash('sha256').update(bytes).digest('hex');
const url = live ? 'https://godmodeai2025.github.io/schachsalon/' : pathToFileURL(source).href;
const square = s => '[data-cell="'+((8-Number(s[1]))*8+'abcdefgh'.indexOf(s[0]))+'"]';
const levels = [[0,180,3],[5,350,7],[12,650,13],[20,1100,28]];

// Record the protocol at the native Worker boundary. In normal runs every reply
// comes from the bundled JS and WASM. Injected failures have separate profiles.
function observe(fault) {
  const Native = window.Worker;
  window.trace = [];
  window.Worker = class extends Native {
    constructor(...args) {
      const sf = args[1]?.name === 'Stockfish 19 Lite';
      if(sf && fault==='unavailable') throw new Error('test: Worker blocked');
      super(...args);
      if(!sf) return;
      this.sf = {out:[], incoming:[], closed:false};
      trace.push(this.sf);
      this.addEventListener('message',e=>{
        if(typeof e.data !== 'string') return;
        if(/^(id name|uciok|readyok|bestmove|info depth )/.test(e.data)) this.sf.incoming.push(e.data.slice(0,120));
        if(e.data.startsWith('bestmove ') && e.isTrusted && (fault==='illegal' ||
           (fault==='second' && this.sf.out.filter(s=>s.startsWith('go ')).length===2))) {
          e.stopImmediatePropagation();
          this.dispatchEvent(new MessageEvent('message',{data:'bestmove a8a1'}));
        }
      });
    }
    postMessage(data,...args) {
      if(this.sf) {
        this.sf.out.push(data);
        if(fault==='pending' && data.startsWith('go ')) return;
      }
      return super.postMessage(data,...args);
    }
    terminate() {
      if(this.sf) this.sf.closed = true;
      return super.terminate();
    }
  };
}

async function saved(page) {
  return page.evaluate(async()=>{
    function read(req) {
      return new Promise((ok,no)=>{req.onsuccess=()=>ok(req.result);req.onerror=()=>no(req.error)});
    }
    const db = await read(indexedDB.open('schachsalon-partien-v1'));
    const rows = await read(db.transaction('partien').objectStore('partien').getAll());
    db.close();
    if(rows.length!==1) throw Error('Expected exactly one checkpoint, got '+rows.length);
    const {model:{s,strength}} = rows[0];
    const game = new ChessLib.Chess();
    const uci = s.moves.map(san=>{
      const m = game.move(san,{strict:true});
      return m.from + m.to + (m.promotion||'');
    });
    if(game.fen()!==s.fen) throw Error('Board diverged from move list');
    return {uci,strength,turn:s.turn,log:s.clock?.log,fen:s.fen};
  });
}
async function board(page,move) {
  await page.click(square(move.slice(0,2)));
  await page.click(square(move.slice(2,4)));
}
async function pgn(page,black) {
  const wait=page.waitForEvent('download');
  await page.locator('#quick [data-do=pgn]').click();
  const file=await wait;
  assert.equal(file.suggestedFilename(),'Schachsalon.pgn');
  const text=fs.readFileSync(await file.path(),'utf8');
  const actual=await page.evaluate(raw=>{
    const chess=new ChessLib.Chess();
    chess.loadPgn(raw,{strict:true});
    return {fen:chess.fen(),name:chess.getHeaders().Black};
  },text);
  assert.equal(actual.name,black);
  assert.equal(actual.fen,(await saved(page)).fen);
  return actual.name;
}

async function choose(page,level) {
  await page.selectOption('#strength',String(level));
  assert.equal(await page.inputValue('#strength'),String(level));
}
const trace = page => page.evaluate(()=>window.trace);
async function ready(page,n=0) {
  await page.waitForSelector('#engineState:has-text("Lokal")');
  await page.waitForFunction(n=>window.trace[n]?.incoming.includes('readyok'),n);
  const rec = (await trace(page))[n];
  assert(rec.incoming.includes('id name Stockfish 19 Lite WASM'));
  assert.deepEqual(rec.out.slice(0,4),['uci','setoption name Hash value 8','ucinewgame','isready']);
}
async function response(page,count) {
  await page.waitForFunction(count=>{
    const list=document.querySelector('.ledger ol');
    return list && list.start + list.children.length - 1 === count;
  },count);
  await page.waitForSelector('#strength:enabled');
  const data = await saved(page);
  assert.equal(data.uci.length,count);
  assert.equal(data.turn,0);
  return data;
}
async function run(browser,width,fault,scenario) {
  const mobile = width < 500;
  const ctx = await browser.newContext({locale:'de-DE',viewport:{width,height:mobile?782:880},
    isMobile:mobile && kind!=='firefox',hasTouch:mobile,offline:!live,
    reducedMotion:'reduce',serviceWorkers:'block'});
  const errors = [], external = [];
  ctx.on('request',r=>{if(/^https?:/.test(r.url()) && r.url()!==url) external.push(r.url().split('?')[0])});
  async function open(state=fault) {
    const p = await ctx.newPage();
    p.setDefaultTimeout(10000);
    p.on('pageerror',e=>errors.push(e.message.slice(0,150)));
    await p.addInitScript(observe,state);
    const r = await p.goto(url);
    if(r) assert((await r.body()).equals(bytes));
    else {
      // Firefox returns no network response for a local file.
      assert(!live && kind==='firefox' && p.url()===url && fs.readFileSync(source).equals(bytes));
      for(const id of ['stockfish-js','stockfish-wasm']) {
        const part = await p.locator('#'+id).textContent();
        assert(bytes.includes(Buffer.from(part.trim())));
      }
    }
    await p.waitForSelector('#homeView');
    assert.equal((await trace(p)).length,0);
    return p;
  }
  try {
    const p = await open();
    const result = await scenario(p,open);
    assert.deepEqual(errors,[]);
    assert.deepEqual(external,[]);
    console.log(JSON.stringify({kind,width,case:scenario.name,fault:fault||null,external,errors,result}));
  } finally {await ctx.close()}
}

async function checkAndShared(page) {
  await page.locator('[data-do=check]:visible').first().click();
  await page.waitForSelector('#testEngine strong:has-text("Bereit")');
  const [rec] = await trace(page);
  assert(rec.closed && rec.incoming.some(x=>x.startsWith('bestmove ')));
  assert(rec.out.includes('go depth 1'));
  await page.keyboard.press('Escape');
  await page.click('#host');
  await page.waitForSelector('#inside');
  await page.keyboard.press('Escape');
  await page.click('#shared');
  await board(page,'e2e4');
  await page.waitForSelector('.ledger li');
  assert.equal(await page.locator('#computerPanel').count(),0);
  assert.deepEqual((await saved(page)).uci,['e2e4']);
  assert.deepEqual(await trace(page),[rec]);
  return {probe:rec.out,humanMoves:1,gameEngines:0};
}

async function allLevels(page) {
  await page.click('#bot');
  await ready(page);
  assert.equal(await page.inputValue('#strength'),'5');
  assert.deepEqual(await page.locator('#strength option').allTextContents(),['Einstieg','Geübt','Stark','Sehr stark']);
  assert.equal(await page.locator('#strength').evaluate(el=>el.labels[0].firstChild.textContent.trim()),'Spielstärke');
  assert(!/Du · Du/.test(await page.innerText('#rail')));
  const size=await page.locator('#strength').evaluate(el=>{
    const b=el.getBoundingClientRect();
    const reach=el.closest('#computerPanel').getBoundingClientRect();
    return {width:b.width,height:b.height,inside:b.left>=reach.left && b.right<=reach.right+1};
  });
  assert(size.width>=120 && size.height>=44 && size.inside,JSON.stringify(size));
  const results=[];
  let fen;
  for(const [i,[skill,ms,depth]] of levels.entries()) {
    await choose(page,skill);
    const action = await page.evaluate(f=>{
      const c=new ChessLib.Chess(f);
      const opts=c.moves({verbose:true}).filter(m=>!m.promotion).map(m=>m.from+m.to);
      return ['e2e4','g1f3','f1c4','e1g1','d2d3','b1c3'].find(m=>opts.includes(m))||opts[0];
    },fen);
    await board(page,action);
    const state=await response(page,(i+1)*2);
    fen=state.fen;
    assert.equal(state.strength,skill);
    assert.equal(state.uci.at(-2),action);
    const all=await trace(page);
    assert.equal(all.length,1);
    const rec=all[0];
    assert(!rec.closed);
    const line='position startpos moves '+state.uci.slice(0,-1).join(' ');
    assert.deepEqual(rec.out.slice(-3),['setoption name Skill Level value '+skill,line,'go movetime '+ms+' depth '+depth]);
    const answers=rec.incoming.filter(s=>s.startsWith('bestmove '));
    assert.equal(answers.length,i+1);
    assert.equal(answers[i].split(' ')[1],state.uci.at(-1));
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
    results.push({skill,ms,depth,action,reply:state.uci.at(-1)});
  }
  await pgn(page,'Stockfish 19 Lite');
  await page.click('#leave');await page.click('#inside [data-do=confirm]');
  await page.waitForSelector('#homeView');
  assert((await trace(page))[0].closed);
  return {size,results};
}

async function timed(page) {
  await page.click('#clockChoice');
  await page.selectOption('#timeControl','custom');
  await page.fill('#timeMin','0');await page.fill('#timeSec','18');await page.fill('#timePlus','1');
  await page.click('#clockSetup button[type=submit]');
  await page.click('#bot');await ready(page);await choose(page,20);
  await board(page,'d2d4');
  const data = await response(page,2);
  assert.equal(data.log.length,2);
  // Initial 18 s plus the first Fischer second, then 1 s for the next turn.
  assert(data.log.every(t=>t>1000 && t<=20000));
  const [rec]=await trace(page);
  const search = rec.out.find(s=>s.startsWith('go '));
  const found=/^go movetime (\d+) depth 28$/.exec(search);
  assert(found && +found[1]>0 && +found[1]<=Math.floor(19000*.042));
  assert.equal(data.uci[1],rec.incoming.find(s=>s.startsWith('bestmove ')).split(' ')[1]);
  return {search,log:data.log,uci:data.uci};
}

async function recover(page,open) {
  await page.click('#bot');await ready(page);await choose(page,12);
  await board(page,'e2e4');
  await page.waitForFunction(()=>trace[0].out.some(s=>s.startsWith('go ')));
  assert(await page.isDisabled('#strength'));
  const interrupted=await saved(page);
  assert.deepEqual(interrupted.uci,['e2e4']);
  if(kind==='chromium') {
    const cdp=await page.context().newCDPSession(page);
    const event=page.waitForEvent('crash');
    cdp.send('Page.crash').catch(()=>{});await event;
  } else await page.close();
  const next=await open(null);
  await next.click('#rescue');await next.click('#inside [data-do=resume]');
  await ready(next);
  const data=await response(next,2);
  const [rec]=await trace(next);
  assert.equal(data.strength,12);
  assert.equal(await next.inputValue('#strength'),'12');
  assert.equal(data.uci[0],'e2e4');
  assert.deepEqual(rec.out.slice(4),['setoption name Skill Level value 12','position startpos moves e2e4','go movetime 650 depth 13']);
  assert.equal(data.uci[1],rec.incoming.find(s=>s.startsWith('bestmove ')).split(' ')[1]);
  return {loss:kind==='chromium'?'Page.crash':'close',before:interrupted.uci,after:data.uci,level:data.strength};
}

async function fallback(page) {
  await page.click('#bot');
  await board(page,'e2e4');
  await page.waitForSelector('#engineState:has-text("Ersatz aktiv")');
  await page.waitForSelector('.ledger li:nth-child(2)');
  assert.match(await page.innerText('#computerPanel'),/Einfacher Gegner/);
  assert.equal(await page.locator('#strength').count(),0);
  const rec=await trace(page);
  if(rec.length) assert(rec[0].closed);
  const data=await saved(page);
  assert.equal(data.uci.length,2);
  assert.equal(data.uci[0],'e2e4');
  assert.notEqual(data.uci[1],'a8a1');
  return {uci:data.uci,pgn:await pgn(page,'Einfacher Computer')};
}

async function mixed(page) {
  await page.click('#bot');await ready(page);await choose(page,5);
  await board(page,'e2e4');await response(page,2);
  const a=await pgn(page,'Stockfish 19 Lite');
  await board(page,'g1f3');
  await page.waitForSelector('#engineState:has-text("Ersatz aktiv")');
  await page.waitForSelector('.ledger li:nth-child(4)');
  const b=await pgn(page,'Computer');
  const data=await saved(page);
  assert.equal(data.uci.length,4);
  return {uci:data.uci,black:[a,b]};
}

async function newGame(page) {
  await page.click('#bot');await ready(page);await choose(page,0);
  await board(page,'d2d4');await response(page,2);
  await page.click('#rail [data-do=resign]');await page.click('#inside [data-do=confirm]');
  await page.waitForSelector('.bigresult');
  assert((await trace(page))[0].closed);
  await page.click('#inside [data-do=again]');await ready(page,1);
  assert.equal(await page.inputValue('#strength'),'0');
  await board(page,'c2c4');const fresh=await response(page,2);
  const [first,second]=await trace(page);
  assert(first.closed && !second.closed);
  assert.deepEqual(first.out.filter(s=>s.startsWith('position ')),['position startpos moves d2d4']);
  assert.deepEqual(second.out.filter(s=>s.startsWith('position ')),['position startpos moves c2c4']);
  assert.equal(fresh.uci[0],'c2c4');
  return {rematch:fresh.uci};
}

async function cancel(page) {
  await page.click('#bot');await ready(page);
  await board(page,'e2e4');
  await page.waitForFunction(()=>trace[0].out.some(s=>s.startsWith('go ')));
  await page.click('#leave');await page.click('#inside [data-do=confirm]');
  await page.click('#shared');
  await board(page,'d2d4');
  await page.waitForSelector('.ledger li');
  assert((await trace(page))[0].closed);
  await page.waitForTimeout(2800);
  const state=await saved(page);
  assert.deepEqual(state.uci,['d2d4']);
  assert.equal((await trace(page)).length,1);
  return state.uci;
}

(async()=>{
  const browser=await pw[kind].launch(kind==='chromium' && process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH}:{});
  try {
    console.log(JSON.stringify({version:browser.version(),live,digest}));
    await run(browser,1290,null,checkAndShared);
    await run(browser,1290,null,allLevels);
    await run(browser,320,null,allLevels);
    await run(browser,390,null,timed);
    await run(browser,1290,'pending',recover);
    await run(browser,390,'unavailable',fallback);
    await run(browser,1290,'illegal',fallback);
    await run(browser,320,'pending',fallback);
    await run(browser,1290,'second',mixed);
    await run(browser,390,null,newGame);
    await run(browser,1290,'pending',cancel);
    console.log('Stockfish verified');
  } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
