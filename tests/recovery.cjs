// Called from multiplayer.cjs --recover. Real WebRTC and isolated browser profiles.
// Chromium kills only the disposable host renderer. Other engines close the tab normally.
'use strict';
const assert=require('node:assert/strict');

exports.setup=async(host,flags,kind)=>{
  if(kind!=='chess'||!flags.has('--time')&&!flags.has('--flag'))return;
  await host.selectOption('#timeControl','custom');
  await host.fill('#timeMin','0');
  await host.fill('#timeSec',flags.has('--flag')?'5':'55');
  await host.fill('#timePlus',flags.has('--flag')?'0':'2');
};

async function holdWrites(ctx,url,slug){
  const blocker=await ctx.newPage();
  await blocker.goto(url);
  await blocker.evaluate(name=>new Promise((resolve,reject)=>{
    const req=indexedDB.open(name+'-partien-v1');
    req.onerror=()=>reject(Error('Keine Testdatenbank'));
    req.onsuccess=()=>{
      const db=req.result;
      const tx=db.transaction('partien','readwrite'), store=tx.objectStore('partien');
      const deadline=Date.now()+15000;
      window.holdTransaction=true;
      const next=()=>{
        if(!window.holdTransaction||Date.now()>deadline){db.close();return}
        store.get('hold').onsuccess=()=>{resolve();next()};
      };
      next();
    };
  }),slug);
  return blocker;
}

// The local player may ask for a new round while the guest's vote is still saving.
exports.concurrentRematch=async({host,guest,button,url,slug,all})=>{
  const blocker=await holdWrites(host.context(),url,slug);
  try{
    await button(guest,'again','#sheet');
    await host.waitForSelector('#fields[aria-busy="true"]');
    await button(host,'again','#sheet');
  }finally{
    await blocker.evaluate(()=>{window.holdTransaction=false});
    await blocker.close();
  }
  await host.waitForFunction(()=>document.querySelector('.round')?.textContent.includes('Runde 2'),null,{timeout:3500})
    .catch(()=>{throw Error('Die Revanche des Hosts ging während der Speicherung verloren.')});
  await all('.round','Runde 2');
};

exports.exercise=async({table,cell,button,confirm,all,host,guest,flags,relay,code,url,slug,kind,engine,bytes})=>{
  const proof={};
  const problems=[];
  const fromDisk=pg=>pg.evaluate(async name=>new Promise((resolve,reject)=>{
    const req=indexedDB.open(name+'-partien-v1');
    req.onerror=()=>reject(Error('IndexedDB'));
    req.onsuccess=()=>{
      const db=req.result;
      const r=db.transaction('partien').objectStore('partien').getAll();
      r.onsuccess=()=>{
        // Keep private names, codes, seat credentials and fleets out of the report.
        const x=r.result[0],s=x?.model.s;
        resolve({count:r.result.length,moveCount:s?.moves.length,turn:s?.turn,roll:s?.roll,
          clock:s?.clock?.left,log:s?.clock?.log,flag:s?.end?.flag,
          singleFleet:!!x?.own?.fleet&&s.fleet.every(v=>v===null),
          players:x?.model.players.filter(p=>p.online).length,
          clean:!x||!('turn' in x||'wire' in x||'password' in x||'credential' in x)});
        db.close();
      };
    };
  }),slug);
  const number=async(pg,n)=>pg.waitForFunction(count=>document.querySelectorAll('.ledger li').length===count,n);
  const step=async(pg,a,b)=>{await cell(pg,a);await pg.waitForSelector('[data-cell="'+b+'"].can');await cell(pg,b)};
  const fly=async pg=>{
    await pg.click('.dice.roll');
    await pg.waitForFunction(()=>document.querySelector('.fly,.ledger li'));
    if(await pg.locator('.fly').count())await pg.locator('.fly').first().click();
  };
  if(kind==='dame')await step(host,42,35);
  if(kind==='chess')await step(host,52,36);
  if(kind==='sea'){
    await button(host,'ready');await confirm(guest,'[data-player="0"]','Bereit');
    await button(guest,'ready');await host.waitForSelector('.aim');
    await host.locator('.aim').first().click();
  }
  if(kind==='orbit')await fly(host);
  await Promise.all(table.map(pg=>number(pg,1)));
  const text=await guest.locator('.ledger li').first().textContent();
  const prior=proof.before=await fromDisk(host);
  assert.equal(prior.count,1);assert.equal(prior.moveCount,1);assert(prior.clean);
  if(kind==='sea')assert(prior.singleFleet);
  assert.equal((await fromDisk(guest)).count,0);
  const ctx=host.context();
  const another=async()=>{
    const page=await ctx.newPage();
    page.on('pageerror',e=>problems.push(e.message));
    page.setDefaultTimeout(25000);
    const response=await page.goto(url);
    if(flags.has('--pages'))assert((await response.body()).equals(bytes));
    await page.click('#rescue');
    return page;
  };
  // Wait for a real IDB write in a separate tab. A guest must never see a
  // revision that has not passed the storage barrier, even if the host disappears.
  const pending=flags.has('--pending'),failure=flags.has('--write-failure');
  let blocker;
  if(pending||failure){
    assert(!flags.has('--flag')&&!(pending&&failure));
    if(pending){
      blocker=await holdWrites(ctx,url,slug);
    }else{
      await host.evaluate(name=>{
        const make=IDBDatabase.prototype.transaction;
        IDBDatabase.prototype.transaction=function(...args){
          const tx=make.apply(this,args);
          if(this.name===name+'-partien-v1'&&args[1]==='readwrite'){
            IDBDatabase.prototype.transaction=make;
            queueMicrotask(()=>tx.abort());
          }
          return tx;
        };
      },slug);
    }
    if(kind==='chess')await step(guest,12,28);
    if(kind==='dame')await step(guest,17,26);
    if(kind==='sea')await guest.locator('.aim').first().click();
    if(kind==='orbit')await table[prior.turn].click('.dice.roll');
    if(pending){
      await host.waitForSelector('#fields[aria-busy="true"]');
      await host.waitForTimeout(540);
      assert(await blocker.evaluate(()=>window.holdTransaction));
      for(const page of table){
        assert.equal(await page.locator('.ledger li').count(),1);
        assert.equal(await page.locator('.ledger li').first().textContent(),text);
      }
      proof.pendingNotPublished=true;
    }else{
      await host.waitForSelector('#homeView:not([hidden])');
      await confirm(host,'#saveNotice','Speichern fehlgeschlagen');
      assert.equal((await fromDisk(host)).moveCount,1);
      proof.failedUpdateStopped=true;
    }
  }
  const crashStart=Date.now();
  if(failure){
    proof.interruption='Transaction abort';
    await host.close();
  }else if(engine.name()==='chromium'&&!flags.has('--close')){
    const c=await ctx.newCDPSession(host);
    const crashed=host.waitForEvent('crash',{timeout:8500});
    c.send('Page.crash').catch(()=>{});
    await crashed;
    proof.interruption='Page.crash';
  }else{
    await host.close();
    proof.interruption='Tab closed';
  }
  if(blocker){
    await blocker.evaluate(()=>{window.holdTransaction=false});
    await blocker.close();
  }
  if(flags.has('--flag'))await guest.waitForTimeout(5400);
  if(flags.has('--time'))await guest.waitForTimeout(1300);
  const next=table[0]=await another();
  await button(next,'resume');
  await number(next,1);
  assert.equal(await next.locator('.ledger li').first().textContent(),text);
  const restored=proof.after=await fromDisk(next);
  assert.equal(restored.moveCount,1);
  if(kind==='sea')assert(restored.singleFleet);
  if(prior.clock){
    assert.deepEqual(prior.log,restored.log);
    assert.equal(restored.clock[0],prior.clock[0]);
    assert(restored.clock[1]<prior.clock[1]);
    if(flags.has('--flag')){
      assert.equal(restored.flag,1);
      await confirm(next,'.bigresult','gewinnst');
      await next.keyboard.press('Escape');
    }else{
      const charged=prior.clock[1]-restored.clock[1],elapsed=Date.now()-crashStart;
      assert(charged>=1250&&charged<=elapsed+2000);
      proof.elapsed={charged,elapsed};
    }
  }
  const twin=await another();
  await button(twin,'resume');
  await confirm(twin,'#recoveryList .error','anderen Tab');
  assert(await twin.locator('#homeView').isVisible());
  await twin.close();
  proof.otherTabBlocked=true;
  if(relay){
    await next.waitForFunction(()=>document.querySelector('#network')?.textContent.includes('Relay-Link'));
    await button(next,'invite');
    const fresh=await next.textContent('#roomCode');
    assert.equal(fresh.length,82);
    assert.equal(fresh.slice(0,17),code.slice(0,17));
    assert(fresh!==code);
    await next.keyboard.press('Escape');
    for(const [i,p] of table.entries()){
      if(!i)continue;
      if(await p.locator('#sheet').isVisible())await p.keyboard.press('Escape');
      await button(p,'leave','header');await button(p,'confirm');
      await p.click('#join');await p.fill('#inviteInput',fresh);
      await p.click('#entry button[type=submit]');
    }
  }
  await Promise.all(table.map(p=>p.waitForSelector('#match:not([hidden]) #rail .people')));
  await Promise.all(table.map(p=>p.waitForFunction(()=>!document.querySelector('.offline-box'),null,{timeout:42000})));
  proof.online=(await fromDisk(next)).players;
  assert.equal(proof.online,table.length);
  if(flags.has('--flag'))await confirm(guest,'.bigresult','gewinnt');
  else{
    if(kind==='chess')await step(guest,12,28);
    if(kind==='dame')await step(guest,17,26);
    if(kind==='sea')await guest.locator('.aim').first().click();
    if(kind==='orbit'){
      const player=table[restored.turn];
      await player.click('.dice.roll');
      await player.waitForFunction(()=>document.querySelector('.fly')||document.querySelectorAll('.ledger li').length===2);
      if(await player.locator('.fly').count())await player.locator('.fly').first().click();
    }
    await Promise.all(table.map(pg=>number(pg,2)));
    for(const pg of table)assert.deepEqual(await pg.locator('.ledger li').allTextContents(),await next.locator('.ledger li').allTextContents());
    proof.afterNextMove=(await fromDisk(next)).moveCount;
    assert.equal(proof.afterNextMove,2);
  }
  await button(next,'leave','header');await button(next,'confirm');
  await next.waitForFunction(()=>!document.querySelector('#homeView').hidden);
  await assert.doesNotReject(async()=>{
    for(let i=0;i<50;i++){
      if((await fromDisk(next)).count===0)return;
      await next.waitForTimeout(30);
    }
    throw Error('Sicherung nach Verlassen noch vorhanden.');
  });
  proof.removed=true;
  assert.deepEqual(problems,[]);
  return proof;
};
