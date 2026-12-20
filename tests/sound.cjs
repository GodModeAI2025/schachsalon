// Playwright. No microphone, external sample or OS volume change. Check the actual audio graph.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const pw=require('playwright');
const {pathToFileURL}=require('node:url');
const engine=process.argv[2]||'chromium',live=process.argv.includes('--pages');
const file=path.resolve(__dirname,'../index.html'),bytes=fs.readFileSync(file);
const meta=JSON.parse(bytes.toString().match(/const APP=(\{[^\n]+\});/)[1]);
const url=live?meta.url:pathToFileURL(file).href;
const sha256=require('node:crypto').createHash('sha256').update(bytes).digest('hex');
const commands={
  chess:{preview:'move',keys:['move','capture','castle','check','promote','win','draw','end']},
  dame:{preview:'move',keys:['move','jump','crown','win','draw','end']},
  sea:{preview:'ping',keys:['ping','water','hit','sunk','win','end']},
  orbit:{preview:'flight',keys:['roll','land','bonus','pass','flight','return','dock','win','end']}
}[meta.kind];
function probe(){
  const lab=window.lab={contexts:0,clips:[],peak:0,reads:0};
  const Original=window.AudioContext||window.webkitAudioContext;
  window.AudioContext=class extends Original{
    constructor(...args){super(...args);lab.contexts++}
  };
  const connect=AudioNode.prototype.connect;
  AudioNode.prototype.connect=function(destination,...args){
    if(destination===this.context.destination){
      const analyser=this.context.createAnalyser();
      analyser.fftSize=4096;
      connect.call(this,analyser);
      connect.call(analyser,destination);
      const samples=new Float32Array(analyser.fftSize);
      setInterval(()=>{
        analyser.getFloatTimeDomainData(samples);
        lab.reads++;
        for(const v of samples)if(Math.abs(v)>lab.peak)lab.peak=Math.abs(v);
      },15);
      return destination;
    }
    return connect.call(this,destination,...args);
  };
  const start=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(...args){
    lab.clips.push(this.buffer.length);
    return start.apply(this,args);
  };
}
async function run(browser){
  const ctx=await browser.newContext({locale:'de-DE',viewport:{width:390,height:844},
    isMobile:true,hasTouch:true,offline:!live,permissions:[]});
  try{
    await ctx.addInitScript(probe);
    const p=await ctx.newPage(),errors=[],requests=[];
    p.on('pageerror',e=>errors.push(String(e)));
    p.on('request',req=>{if(/^https?:/.test(req.url())&&req.url()!==url)requests.push(req.resourceType())});
    p.setDefaultTimeout(7500);
    const r=await p.goto(url);assert((await r.body()).equals(bytes));
    const press=async s=>p.locator(s).first().tap();
    const action=k=>press('[data-do="'+k+'"]');
    const cell=i=>press('#fields [data-cell="'+i+'"]');
    const move=async(a,b)=>{await cell(a);await cell(b);await p.waitForSelector('#fields[aria-busy=false]')};
    const sound=async enable=>{
      await press('#sound');
      await p.waitForSelector('#sound[aria-pressed="'+enable+'"]');
    };
    // Exercise every synthesis path in an isolated offline buffer, without exposing test hooks.
    const html=bytes.toString();
    const source=html.slice(html.indexOf('function makeSound('),html.indexOf('let speaker=null'));
    const bank=await p.evaluate(({source,keys})=>{
      const build=Function(source+'\nreturn makeSound;')();
      const test=new OfflineAudioContext(2,1,32000);
      return Object.fromEntries(keys.map(kind=>{
        const buf=build(test,kind),L=buf.getChannelData(0),R=buf.getChannelData(1);
        let peak=0,power=0,width=0;
        for(let i=0;i<L.length;i++){
          peak=Math.max(peak,Math.abs(L[i]),Math.abs(R[i]));
          power+=L[i]**2;
          width+=Math.abs(L[i]-R[i]);
        }
        return [kind,{len:L.length,peak,rms:Math.sqrt(power/L.length),stereo:width>0,tail:L[L.length-1]}];
      }));
    },{source,keys:commands.keys});
    for(const [key,c] of Object.entries(bank)){
      assert(c.stereo&&c.tail===0&&c.peak<.95&&c.peak>.035&&c.rms>.003&&c.rms<.19,key+JSON.stringify(c));
    }
    assert.equal(await p.evaluate(()=>lab.contexts),0);
    assert.equal(await p.locator('#sound').getAttribute('aria-pressed'),'false');
    await sound(true);
    await p.waitForFunction(()=>lab.peak>.01);
    const demo=await p.evaluate(()=>({...lab}));
    assert.deepEqual(demo.clips,[bank[commands.preview].len]);assert.equal(demo.contexts,1);
    await sound(false);
    await p.waitForTimeout(170);
    await press('#shared');
    if(meta.kind==='orbit'){
      await p.check('input[name=count][value="2"]');await press('#localSetup [type=submit]');
    }
    await p.waitForSelector('#match');
    const fleet=[];
    if(meta.kind==='sea')for(let i=0;i<2;i++){
      await p.waitForSelector('.vessel');
      fleet.push(await p.locator('#fields [data-cell]').evaluateAll(list=>list.filter(el=>!el.getAttribute('aria-label').includes('Wasser')).map(x=>Number(x.dataset.cell))));
      await action('ready');await action('uncover');
    }
    assert.equal(await p.evaluate(()=>lab.clips.length),1);
    await p.locator('#sound').focus();await p.keyboard.press('Space');await p.waitForSelector('#sound[aria-pressed=true]');
    await p.waitForTimeout(770);
    await p.evaluate(()=>{lab.peak=0;lab.clips.length=0});
    const expected=[];
    if(meta.kind==='chess'){
      await move(52,36);await move(11,27);await move(36,27);
      expected.push('move','move','capture');
    }else if(meta.kind==='dame'){
      await move(42,35);await move(17,26);await move(35,17);
      expected.push('move','move','jump');
    }else if(meta.kind==='sea'){
      await cell(fleet[1][0]);await action('uncover');
      await cell(Array.from({length:100},(_,i)=>i).find(i=>!fleet[0].includes(i)));
      await action('uncover');expected.push('hit','water');
    }else{
      await press('.dice');await p.waitForSelector('.dice.tossing');
      assert.deepEqual(await p.evaluate(()=>lab.clips),[bank.roll.len]);
      await p.waitForSelector('.fly');
      const n=await p.locator('.die circle').count();
      await press('.fly');await p.waitForSelector('.rollButton');
      expected.push('roll',n===6?'bonus':'land','flight');
    }
    await p.waitForFunction(()=>lab.peak>.012);
    const played=await p.evaluate(()=>({...lab}));
    assert(played.peak<1);assert.deepEqual(played.clips,expected.map(k=>bank[k].len));
    await sound(false);
    await p.waitForTimeout(175);
    if(meta.kind==='orbit'){await press('.dice');await p.waitForSelector('.dice.tossing');await p.waitForSelector('.fly')}
    else{await action('resign');await action('confirm');await p.waitForSelector('.bigresult')}
    assert.deepEqual(await p.evaluate(()=>lab.clips),played.clips);
    assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
    console.log(JSON.stringify({slug:meta.slug,engine,version:browser.version(),sha256,live,bank,demo,expected,played,errors,requests}));
  }finally{await ctx.close()}
}
(async()=>{
  const b=await pw[engine].launch({headless:true,...engine==='chromium'&&process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}});
  try{await run(b)}finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
