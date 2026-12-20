// Supplement to multiplayer.cjs. Run with --clock. Use real elapsed time and two separate contexts.
'use strict';
const fs=require('node:fs');
const assert=require('node:assert/strict');

module.exports=async({table,open,button,cell,all,confirm,flags,host,browser,relay})=>{
  const reconnect=flags.has('--reconnect');
  const cliff=flags.has('--late')||flags.has('--away');
  const bare=flags.has('--bare');
  const preset=flags.has('--preset');
  if([bare,cliff,preset].filter(Boolean).length>1)throw Error('Choose a single timing scenario.');
  const base=preset?180:cliff?5:bare||reconnect?20:8,plus=preset?2:cliff||bare?0:1;
  if(preset){
    await host.selectOption('#timeControl','180+2');
    await confirm(host,'#clockHint','Start mit 03:02');
  }else{
    await host.selectOption('#timeControl','custom');
    await host.fill('#timeMin','0');await host.fill('#timeSec',String(base));await host.fill('#timePlus',String(plus));
  }
  if(relay)await host.check('input[value=relay]');
  await host.click('#entry button[type=submit]');
  const code=await host.textContent('#roomCode');
  const guest=await open(browser,1);table.push(guest);
  await guest.evaluate(value=>{location.hash='raum='+value},code);
  await guest.fill('#nickname','Bea');
  const join=async()=>{
    await guest.click('#entry button[type=submit]');
    await guest.waitForSelector('#match:not([hidden]), #lobby button[data-do=ready]');
  };
  await join();
  await all('#lobby','2 von 2 verbunden');
  assert(await host.locator('[data-do=start]').isDisabled(),'Der Host muss auf die Zeitbestätigung warten.');
  await all('#lobby',preset?'3 Min. pro Seite und 2 Sek. pro Zug. Start mit 03:02':base+' Sek. pro Seite'+(plus?' und '+plus+' Sek.':' ohne Zuschlag'));
  if(flags.has('--skew'))assert(await guest.evaluate(()=>performance.now()>=14400000));
  await button(guest,'ready','#lobby');
  await confirm(guest,'#lobby','Bereit gemeldet');
  await host.waitForSelector('[data-do=start]:enabled');
  await host.waitForTimeout(720);
  const number=async pg=>pg.evaluate(()=>Array.from(document.querySelectorAll('#boardLabel [data-clock-side]'),el=>({
    ms:Math.round(Number(el.querySelector('time').dateTime.slice(2,-1))*1000),
    running:el.classList.contains('running'),text:el.querySelector('time').textContent
  })));
  const running=async id=>Promise.all(table.map(pg=>pg.waitForSelector('#boardLabel [data-clock-side="'+id+'"].running')));
  const samples=[],transitions=[];
  // Only test machines with a shared system clock can compare absolute UI event times.
  const observe=preset&&!flags.has('--skew');
  if(observe)await Promise.all(table.map(pg=>pg.evaluate(()=>{
    const face=document.querySelector('#boardLabel');
    const changes=window.firstTicks={};
    const observer=new MutationObserver(()=>{
      const reading=face.querySelector('[data-clock-side="0"] time')?.textContent;
      if(reading&&changes[reading]===undefined)changes[reading]=Date.now();
      if(reading==='02:59')observer.disconnect();
    });
    observer.observe(face,{subtree:true,childList:true,characterData:true});
  })));
  async function compare(side){
    const pair=await Promise.all(table.map(number));
    for(const times of pair)assert.deepEqual(times.map(t=>t.running),[side===0,side===1]);
    for(const i of [0,1]){
      const delta=Math.abs(pair[0][i].ms-pair[1][i].ms);
      if(side!==i)assert.equal(delta,0);
      else assert.ok(delta<=200,'Laufende Uhren zu weit auseinander: '+JSON.stringify(pair));
    }
    samples.push(pair);
    return pair[0];
  }
  async function move(i,from,to,san){
    const pg=table[i];
    await cell(pg,from);await pg.waitForSelector('#fields [data-cell="'+to+'"].can');
    await cell(pg,to);
    await all('.ledger li:last-child .scoreText',san.replace(/[QBNR]/g,p=>({Q:'D',B:'L',N:'S',R:'T'})[p]));
    if(!san.endsWith('#'))await running(1-i);
  }
  async function pgn(pg){
    const pending=pg.waitForEvent('download');
    await button(pg,'pgn','#quick');
    const dl=await pending;
    return fs.readFileSync(await dl.path(),'utf8');
  }
  async function comparePGN(result,moveCount){
    await Promise.all(table.map(pg=>button(pg,'close','#inside')));
    const [white,black]=await Promise.all(table.map(pgn));
    assert.equal(white,black);
    assert.ok(white.includes('[TimeControl "'+base+'+'+plus+'"]'));
    assert.equal((white.match(/\[%clk /g)||[]).length,moveCount);
    assert.ok(white.trimEnd().endsWith(result));
    return white;
  }
  async function again(round){
    await Promise.all(table.map(pg=>button(pg,'again','#rail')));
    await all('.round','Runde '+round);
    await running(0);
    const times=await compare(0);
    assert.equal(times[1].ms,(base+plus)*1000);
    assert(times[0].ms>(base+plus-2)*1000);
  }
  await button(host,'start');
  await running(0);
  await host.waitForTimeout(680);
  const first=await compare(0);
  assert(first[0].ms<first[1].ms);
  assert.equal(first[1].ms,(base+plus)*1000);
  if(observe){
    await Promise.all(table.map(pg=>pg.waitForFunction(()=>window.firstTicks['02:59'])));
    const [white,black]=await Promise.all(table.map(pg=>pg.evaluate(()=>window.firstTicks)));
    for(const text of ['03:01','03:00','02:59']){
      const delta=Math.abs(white[text]-black[text]);
      assert.ok(delta<=200,'Zeitwechsel '+text+' um '+delta+' ms versetzt');
      transitions.push({text,delta});
    }
  }
  if(bare){
    // Play a legal line from the initial position. Only Black's king remains when White flags.
    const line='h2h4 g7g5 h4g5 g8h6 h1h6 f7f6 h6h7 f8h6 h7h6 h8h7 g5f6 h7g7 f6g7 c7c6 h6c6 e7e6 c6e6 d8e7 e6e7 e8d8 e7d7 d8e8 d7b7 c8h3 g1h3 b8d7 b7a7 d7f8 a7a8 e8f7 g7f8q f7g6'.split(' ');
    const idx=s=>(8-Number(s[1]))*8+'abcdefgh'.indexOf(s[0]);
    for(const [j,m] of line.entries()){
      const pg=table[j%2];
      if(j===1){await button(host,'history');await host.click('.scoreDetail summary')}
      await cell(pg,idx(m));
      await pg.click('[data-cell="'+idx(m.slice(2))+'"].can');
      if(m[4])await pg.click('[data-do=promote][data-key="'+m[4]+'"]');
      await running(1-j%2);
      if(j===1){
        await host.waitForSelector('.clockLog tr:nth-child(2)');
        assert.equal(await host.locator('.clockLog tbody tr').count(),2);
        await confirm(host,'#sheetClock [data-clock-side="0"] .sr','läuft');
        await host.keyboard.press('Escape');
      }
    }
    for(const pg of table){
      assert.equal(await pg.locator('#fields [aria-label*="Schwarz"]').count(),1);
      await button(pg,'history');
      assert.equal(await pg.locator('.scoreTable .scoreTime').count(),32);
      await pg.click('.scoreDetail summary');
      assert.equal(await pg.locator('.clockLog tbody tr').count(),32);
      await pg.locator('#sheet').evaluate(el=>el.scrollTop=el.scrollHeight);
      assert(await pg.locator('#sheetClock').evaluate(el=>{
        const r=el.getBoundingClientRect();return r.y>=0&&r.bottom<=innerHeight;
      }));
    }
    await all('#inside','Kein Matt für die Gegenseite möglich');
    await all('.bigresult','Unentschieden');
    const end=await compare(-1);assert.equal(end[0].ms,0);
    const out=await comparePGN('1/2-1/2',32);
    assert(out.includes('=Q'));
    await host.click('#leave');await button(host,'confirm');
    await Promise.all(table.map(pg=>pg.waitForSelector('#homeView')));
    return {base,plus,bare,moves:line.length,samples};
  }
  if(cliff){
    if(flags.has('--away')){
      await guest.reload();await guest.waitForSelector('#inviteInput');
      await confirm(host,'#turnbar','Gast getrennt');
      await cell(host,52);await cell(host,36);
      await confirm(host,'.ledger li','e4');
      await confirm(host,'#inside','Zeitüberschreitung von Schwarz');
      await guest.click('#entry button[type=submit]');
    }else{
      await move(0,52,36,'e4');
      await cell(guest,12);await cell(guest,28);
      await guest.waitForFunction(()=>window.lateMoveHeld);
      await guest.waitForFunction(()=>window.lateMoveReleased);
    }
    await all('#inside','Zeitüberschreitung von Schwarz');
    await confirm(host,'.bigresult','Du gewinnst');
    const end=await compare(-1);assert.equal(end[1].ms,0);
    const out=await comparePGN('1-0',1);
    assert(!out.includes(' e5 '));assert(out.includes('[Termination "time forfeit"]'));
    await host.click('#leave');await button(host,'confirm');
    await Promise.all(table.map(pg=>pg.waitForSelector('#homeView')));
    return {base,plus,late:flags.has('--late'),away:flags.has('--away'),samples};
  }
  await move(0,52,36,'e4');
  await host.waitForTimeout(685);
  const second=await compare(1);
  if(observe){
    assert.ok(second[0].ms>179000&&second[0].ms<=181000);
  }else assert(second[0].ms>=first[0].ms+300);
  if(reconnect){
    await guest.reload();
    await guest.waitForSelector('#inviteInput');
    await confirm(host,'#turnbar','Gast getrennt');
    await host.waitForTimeout(1250);
    const offline=await number(host);
    assert.equal(offline[0].ms,second[0].ms);
    assert.ok(offline[1].ms<second[1].ms-900);
    await join();await running(1);await guest.waitForTimeout(520);
    const back=await compare(1);
    assert(back[1].ms<=offline[1].ms);
    assert.equal(back[0].ms,second[0].ms);
  }
  await move(1,12,28,'e5');
  await host.waitForTimeout(440);
  const before=await compare(0);
  await button(host,'offer');await guest.waitForSelector('[data-do=drawYes]');
  await host.waitForTimeout(610);
  const after=await compare(0);
  assert(after[0].ms<before[0].ms,'Remisangebot darf die Uhr nicht stoppen');
  await move(0,62,45,'Nf3');
  assert(await guest.locator('[data-do=drawYes]').isVisible());
  await move(1,1,18,'Nc6');
  assert.equal(await guest.locator('[data-do=drawYes]').count(),0);
  // Clocks remain visible in both move lists and the authoritative result closes those dialogs.
  await Promise.all(table.map(pg=>button(pg,'history')));
  // Compare each cell and its lines, independent of engine-specific tab separators between cells.
  const rowsOf=(pg,selector)=>pg.locator(selector).evaluateAll(rows=>
    rows.map(row=>Array.from(row.cells,cell=>cell.innerText.trim())));
  const shown=await Promise.all(table.map(pg=>rowsOf(pg,'.scoreTable tbody tr')));
  assert.equal(shown[0].length,2);assert.deepEqual(shown[0],shown[1]);
  await Promise.all(table.map(pg=>pg.click('.scoreDetail summary')));
  const logs=await Promise.all(table.map(pg=>rowsOf(pg,'.clockLog tbody tr')));
  assert.equal(logs[0].length,4);assert.deepEqual(logs[0],logs[1]);
  if(preset){
    await Promise.all(table.map(pg=>pg.keyboard.press('Escape')));
    await move(0,61,34,'Bc4');await move(1,6,21,'Nf6');await move(0,60,62,'O-O');
    await host.waitForTimeout(600);
    const castle=await compare(1);
    // Compare both the actual export and the clocks after castling, then resign on Black's turn.
    const [white,black]=await Promise.all(table.map(pgn));
    assert.equal(white,black);assert.ok(white.includes('O-O'));
    const times=Array.from(white.matchAll(/\[%clk (\d+):(\d+):(\d+)\.(\d{3})\]/g),
      ([_,h,m,s,ms])=>Number(h)*3600000+Number(m)*60000+Number(s)*1000+Number(ms));
    assert.equal(times.length,7);
    assert.equal(times[0],second[0].ms);assert.equal(times[1],before[1].ms);
    assert.equal(times[6],castle[0].ms);assert(castle[1].ms<times[5]);
    for(const [j,t] of times.entries())assert(t>0&&t<=(j<2?182000:times[j-2])+2000);
    await button(guest,'resign');await button(guest,'confirm','#inside');
    await all('#inside','Aufgabe');
    const end=await compare(-1);
    assert.equal(end[0].ms,castle[0].ms);
    const final=await comparePGN('1-0',7);
    assert(final.includes('[Termination "normal"]'));
    await host.click('#leave');await button(host,'confirm');
    await Promise.all(table.map(pg=>pg.waitForSelector('#homeView')));
    return {base,plus,preset,reconnect,times,transitions,samples};
  }
  if(reconnect){
    await Promise.all(table.map(pg=>pg.keyboard.press('Escape')));
    await button(host,'offer');await button(guest,'drawYes');
    await all('#inside','Remis vereinbart');
    await compare(-1);await comparePGN('1/2-1/2',4);
  }else{
    await all('#inside','Zeitüberschreitung von Weiß');
    await confirm(guest,'.bigresult','Du gewinnst');
    await confirm(host,'.bigresult','Bea gewinnt');
    const ended=await compare(-1);
    assert.equal(ended[0].ms,0);
    assert.ok(ended[1].ms>0);
    const out=await comparePGN('0-1',4);
    assert.ok(out.includes('[Termination "time forfeit"]'));
  }
  await again(2);
  for(const args of [[0,53,45,'f3'],[1,12,28,'e5'],[0,54,38,'g4'],[1,3,39,'Qh4#']])await move(...args);
  await all('#inside','Schachmatt');
  const stopped=await compare(-1);
  await host.waitForTimeout(550);
  assert.deepEqual(await compare(-1),stopped);
  await comparePGN('0-1',4);
  await host.click('#leave');await button(host,'confirm');
  await Promise.all(table.map(pg=>pg.waitForSelector('#homeView')));
  return {base,plus,reconnect,logs:logs[0],samples};
};
