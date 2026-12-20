// Start a complete table in separate contexts. By default only signaling is local and simulated.
// --direct and --relay opt in to external services. --pages loads the public site and checks its bytes.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require('playwright');
const kind='chess',slug='schachsalon';
const flags=new Set(process.argv.slice(2));
const external=flags.has('--direct')||flags.has('--relay');
const relay=flags.has('--relay'),pages=flags.has('--pages');
const file=path.resolve(__dirname,'..','index.html');
const bytes=fs.readFileSync(file);
const origin='https://godmodeai2025.github.io/'+slug+'/';
const url=pages?origin:pathToFileURL(file).href;
const sha256=require('node:crypto').createHash('sha256').update(bytes).digest('hex');
const engine=flags.has('--webkit')?webkit:chromium;
let guestBrowser;
if(external&&(flags.has('--lag')||flags.has('--late')))throw Error('Timing simulations require local signaling.');
const seats=kind==='orbit'?4:2;
const broker=new Map();
const errors=[],attempts=[];
const locator=(pg,s)=>pg.locator(s).first();
const button=(pg,k,parent='')=>locator(pg,parent+' [data-do="'+k+'"]').click();
const cell=(pg,i)=>pg.click('#fields [data-cell="'+i+'"]');
const confirm=async(pg,selector,part)=>{
  try{await pg.waitForFunction(([s,text])=>document.querySelector(s)?.textContent.includes(text),[selector,part])}
  catch{throw Error('Fehlender Testtext '+part+' in '+selector)}
};
const table=[];
const all=(selector,text)=>Promise.all(table.map(pg=>confirm(pg,selector,text)));
async function open(browser,seat){
  if(seat>0&&guestBrowser)browser=guestBrowser;
  const ctx=await browser.newContext({viewport:seat%2?{width:390,height:844}:{width:1280,height:890},isMobile:!!(seat%2),hasTouch:!!(seat%2),reducedMotion:'reduce'});
  if(!external){
    await ctx.routeWebSocket(/^wss:\/\/0\.peerjs\.com\//,ws=>{
      const id=new URL(ws.url()).searchParams.get('id');
      broker.set(id,ws);
      ws.onClose(()=>{if(broker.get(id)===ws)broker.delete(id)});
      ws.onMessage(data=>{
        const packet=JSON.parse(data);
        if(['OFFER','ANSWER','CANDIDATE'].includes(packet.type)){
          broker.get(packet.dst)?.send(JSON.stringify({...packet,src:id}));
        }
      });
      ws.send(JSON.stringify({type:'OPEN'}));
    });
    await ctx.addInitScript(()=>{
      const Base=window.RTCPeerConnection;
      window.RTCPeerConnection=class extends Base{
        constructor(){super({iceServers:[]})}
      };
    });
  }
  if(flags.has('--skew')&&seat===1){
    // Offset both the guest's wall clock and its time origin. Only the host can award a result.
    await ctx.addInitScript(()=>{
      const RealDate=Date,base=performance.now.bind(performance);
      globalThis.Date=class extends RealDate{
        constructor(...args){if(args.length)super(...args);else super(RealDate.now()+172800000)}
        static now(){return RealDate.now()+172800000}
      };
      performance.now=()=>base()+14400000;
    });
  }
  if(!external&&(flags.has('--lag')||flags.has('--late'))){
    await ctx.addInitScript(({lag,late})=>{
      const send=RTCDataChannel.prototype.send;
      RTCDataChannel.prototype.send=function(data){
        const msg=JSON.parse(data);
        if(late&&msg.op==='act'&&msg.action?.type==='move'){
          window.lateMoveHeld=true;
          setTimeout(()=>{
            if(this.readyState==='open')send.call(this,data);
            window.lateMoveReleased=true;
          },6200);
        }else if(lag){
          setTimeout(()=>{if(this.readyState==='open')send.call(this,data)},90);
        }else send.call(this,data);
      };
    },{lag:flags.has('--lag'),late:flags.has('--late')&&seat===1});
  }
  const pg=await ctx.newPage();
  pg.setDefaultTimeout(25000);
  pg.on('pageerror',err=>errors.push(err.message));
  pg.on('request',req=>{
    if(!pages&&/^https?:/.test(req.url()))attempts.push('HTTP');
  });
  const resp=await pg.goto(url);
  if(pages){
    assert.equal(resp.status(),200);
    assert.ok((await resp.body()).equals(bytes),'Die veröffentlichte Seite entspricht nicht dem lokalen Stand.');
  }
  return pg;
}
async function run(browser){
  const host=await open(browser,0);
  table.push(host);
  await host.click('#host');
  await host.fill('#nickname','Alex');
  if(flags.has('--clock')){
    const exercise=require('./timed-room.cjs');
    const proof=await exercise({table,open,button,cell,all,confirm,flags,host,browser,relay});
    assert.deepEqual(errors,[]);
    if(!external&&!pages)assert.deepEqual(attempts,[]);
    console.log(JSON.stringify({slug,sha256,engine:engine.name(),version:browser.version(),guestEngine:(guestBrowser||browser).browserType().name(),
      guestVersion:(guestBrowser||browser).version(),flags:[...flags],source:pages?'Pages':'file',
      connection:relay?'Relay':external?'WebRTC':'WebRTC / local signaling',proof,errors}));
    return;
  }
  if(flags.has('--recover'))await require('./recovery.cjs').setup(host,flags,kind);
  if(relay)await host.check('input[value=relay]');
  await host.click('#entry button[type=submit]');
  await host.waitForSelector('#roomCode');
  const code=await host.textContent('#roomCode');
  assert.equal(code.length,relay?82:17);
  assert(await locator(host,'[data-do=start]').isDisabled());
  await button(host,'qr','#lobby');
  assert(await locator(host,'#qrbox svg').isVisible());
  await host.keyboard.press('Escape');
  for(let i=1;i<seats;i++){
    const pg=await open(browser,i);
    table.push(pg);
    if(i===1){
      await pg.evaluate(value=>{location.hash='raum='+value},code);
      assert((await pg.locator('#inviteInput').inputValue())===code);
    }else{
      await pg.click('#join');
      await pg.fill('#inviteInput',i===2?code:origin+'#raum='+code);
    }
    await pg.fill('#nickname',['Alex','Bea','Chris','Dani'][i]);
    await pg.click('#entry button[type=submit]');
    await all('#lobby',String(i+1)+' von '+seats+' verbunden');
    if(i<seats-1)assert(await locator(host,'[data-do=start]').isDisabled());
  }
  if(flags.has('--recover')&&kind==='chess'&&(flags.has('--time')||flags.has('--flag'))){
    await button(table[1],'ready','#lobby');
    await host.waitForSelector('[data-do=start]:enabled');
  }
  assert(await locator(host,'[data-do=start]').isEnabled());
  await button(host,'start');
  await Promise.all(table.map(pg=>pg.waitForSelector('#fields [data-cell]')));
  const guest=table[1];
  const seatEngines=table.map(p=>p.context().browser().browserType().name());
  assert.equal(seatEngines.length,seats);
  for(const name of seatEngines.slice(1))assert.equal(name!==seatEngines[0],flags.has('--mixed'));
  console.log(JSON.stringify({seatEngines,guestRelease:(guestBrowser||browser).version()}));
  if(flags.has('--recover')){
    const proof=await require('./recovery.cjs').exercise({table,cell,button,confirm,all,host,guest,flags,relay,code,url,slug,kind,engine,bytes});
    assert.deepEqual(errors,[]);
    if(!pages&&!external)assert.deepEqual(attempts,[]);
    console.log(JSON.stringify({slug,sha256,engine:engine.name(),version:browser.version(),seats,source:pages?'Pages':'file',
      connection:relay?'Relay':external?'WebRTC':'WebRTC / local signaling',proof,errors}));
    return;
  }
  if(flags.has('--commentary')){
    const captions=[];
    const step=async(i,a,b,n)=>{
      const p=table[i];
      await cell(p,a);await p.waitForSelector('[data-cell="'+b+'"].can');await cell(p,b);
      await Promise.all(table.map(t=>t.waitForSelector('.ledger li:nth-child('+Math.min(n,6)+')')));
      const headlines=await Promise.all(table.map(t=>t.innerText('.insight')));
      assert.equal(headlines[0],headlines[1]);
      captions.push(await host.innerText('.insight strong'));
    };
    await step(0,52,36,1);
    await button(host,'replay');
    await host.click('#earlier');
    await step(1,12,28,2);
    assert.equal(await host.inputValue('#moveChoice'),'0');
    await host.click('#liveMove');
    assert.equal(await host.inputValue('#moveChoice'),'1');
    await host.keyboard.press('Escape');
    await step(0,62,45,3);
    await button(host,'replay');
    await step(1,1,18,4);
    await host.waitForFunction(()=>document.querySelector('#moveChoice').value==='3');
    await host.keyboard.press('Escape');
    await step(0,61,34,5);
    assert.equal(captions.at(-1),'Italienische Partie');
    await button(guest,'replay');
    assert.equal(await guest.locator('.miniSquare').first().getAttribute('data-spot'),'h1');
    await guest.keyboard.press('Escape');await button(guest,'explain');
    assert.equal(await guest.locator('.insight').count(),0);
    assert(await host.isVisible('.insight'));
    await cell(guest,6);await guest.waitForSelector('[data-cell="21"].can');await cell(guest,21);
    await all('.ledger','Sf6');
    assert.equal(await guest.locator('.insight').count(),0);
    await button(guest,'explain');
    assert.equal(await guest.innerText('.insight'),await host.innerText('.insight'));
    assert.deepEqual(errors,[]);
    if(!pages&&!external)assert.deepEqual(attempts,[]);
    console.log(JSON.stringify({slug,sha256,engine:engine.name(),version:browser.version(),captions,guestFlip:true,live:true,independent:true,flags:[...flags],errors}));
    return;
  }
  // Inspect the guest's view in this same click, before a network reply can arrive.
  for(const pg of table.slice(1))await pg.evaluate(()=>{
    window.turnChecks=[];
    window.addEventListener('click',event=>{
      const button=event.target.closest('button');
      if(!button?.matches('.square.aim,.square.can,.dice.roll,.fly'))return;
      const label=button.matches('.aim')?'Schuss':button.matches('.dice')?'Wurf':button.matches('.fly')?'Flug':'Zug';
      window.addEventListener('click',()=>{
        const fields=document.querySelector('#fields');
        const status=document.querySelector('#turnbar h2').textContent;
        const offers=document.querySelectorAll('#fields .aim,#fields .can,#fields .dice.roll,#quick .fly,#quick .rollButton').length;
        window.turnChecks.push({label,offers,busy:fields.getAttribute('aria-busy'),status});
      },{once:true});
    },true);
  });
  await button(host,'offer');await button(guest,'drawNo');
  await all('#turnbar','am Zug');
  for(const [side,a,b,move] of [[0,53,45,'f3'],[1,12,28,'e5'],[0,54,38,'g4'],[1,3,39,'Dh4#']]){
    await cell(table[side],a);
    await table[side].waitForSelector('[data-cell="'+b+'"].can');
    await cell(table[side],b);
    await all('.ledger',move);
  }
  await all('#inside','Schachmatt');
  await confirm(guest,'.bigresult','Du gewinnst');
  await confirm(host,'.bigresult','Bea gewinnt');
  if(flags.has('--concurrent-rematch')){
    await require('./recovery.cjs').concurrentRematch({host,guest,button,url,slug,all});
  }else await Promise.all(table.map(pg=>button(pg,'again','#sheet')));
  await all('.round','Runde 2');
  const guestActions=[];
  for(const pg of table.slice(1)){
    const checks=await pg.evaluate(()=>window.turnChecks);
    assert(checks.length>0,'Ein Gast hat keinen Zug ausgeführt.');
    for(const step of checks){
      assert.equal(step.offers,0,JSON.stringify(step));
      assert.equal(step.busy,'true',JSON.stringify(step));
      assert.ok(step.status.startsWith(step.label),JSON.stringify(step));
    }
    guestActions.push(checks.length);
  }
  await Promise.all(table.map(pg=>pg.waitForSelector('#fields:not([aria-busy="true"])')));
  await host.click('#leave');await button(host,'confirm');
  await Promise.all(table.map(pg=>pg.waitForSelector('#homeView')));
  assert.deepEqual(errors,[]);
  if(!external&&!pages)assert.deepEqual(attempts,[]);
  console.log(JSON.stringify({slug,sha256,guestActions,concurrentRematch:flags.has('--concurrent-rematch'),engine:engine.name(),version:browser.version(),seats,source:pages?'Pages':'file',connection:relay?'Relay':external?'WebRTC':'WebRTC / local signaling',errors}));
}
(async()=>{
  const browser=await engine.launch(engine===chromium&&process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
  try{
    if(flags.has('--mixed'))guestBrowser=engine===chromium?await webkit.launch():
      await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
    await run(browser);
  }finally{await guestBrowser?.close();await browser.close()}
})().catch(err=>{
  // Do not write live room codes to logs.
  console.error(String(err.message).replace(/(?:OR|DD|NM|SC)-[a-z0-9-]+/ig,'[Raum]'));
  process.exitCode=1;
});
