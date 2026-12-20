// Playwright. Prove that pixels change only on the welcome screen and controls remain usable.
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
const folder=process.env.MOTION_IMAGES;
const still=async p=>{
  await p.waitForFunction(()=>document.querySelector('#art canvas')?.width===1);
  const a=await p.evaluate(()=>window.framesPainted);
  await p.waitForTimeout(140);assert.equal(await p.evaluate(()=>window.framesPainted),a);
};
const moving=async p=>{
  const n=await p.evaluate(()=>window.framesPainted);
  await p.waitForFunction(i=>window.framesPainted>i+2,n);
  assert(await p.locator('#art canvas').isVisible());
};
async function run(browser,width,height){
  const mobile=width<=480;
  const ctx=await browser.newContext({locale:'de-DE',viewport:{width,height},hasTouch:mobile,isMobile:mobile,
    reducedMotion:width===320?'reduce':'no-preference',offline:!live});
  try{
    await ctx.addInitScript(()=>{
      window.framesPainted=0;
      const clear=CanvasRenderingContext2D.prototype.clearRect;
      CanvasRenderingContext2D.prototype.clearRect=function(...args){
        if(this.canvas.closest('#art'))framesPainted++;
        return clear.apply(this,args);
      };
      window.sample=()=>{
        const c=document.querySelector('#art canvas'),g=c.getContext('2d');
        const image=g.getImageData(0,0,c.width,c.height).data;
        let pixels=0,light=0,diff=0;
        for(let i=3;i<image.length;i+=4){
          if(image[i]>18)pixels++;
          if(image[i]>66)light++;
          if(window.lastImage)diff+=Math.abs(image[i]-lastImage[i]);
        }
        window.lastImage=image;
        return {width:c.width,height:c.height,pixels,light,diff};
      };
    });
    const p=await ctx.newPage(),error=[],external=[];
    p.setDefaultTimeout(7500);
    p.on('pageerror',e=>error.push(String(e)));
    p.on('request',req=>{if(/^https?:/.test(req.url())&&req.url()!==url)external.push(req.resourceType())});
    const r=await p.goto(url);assert((await r.body()).equals(bytes));
    await p.evaluate(()=>document.fonts.ready);
    const motion=p.locator('#motion');
    if(width===320){
      assert(!await motion.isVisible());assert.equal(await p.evaluate(()=>framesPainted),0);
      await still(p);
      await p.emulateMedia({reducedMotion:'no-preference'});
    }
    await moving(p);
    const a=await p.evaluate(()=>sample());
    await p.waitForTimeout(410);
    const b=await p.evaluate(()=>sample());
    assert(b.diff>300&&(a.pixels>20||b.pixels>20),JSON.stringify({a,b}));
    assert(await motion.isVisible());
    assert(await p.locator('#art').evaluate(el=>el.ariaHidden==='true'&&getComputedStyle(el.querySelector('canvas')).pointerEvents==='none'));
    const layout=await p.evaluate(()=>{
      const nav=document.querySelector('nav').getBoundingClientRect();
      const brand=document.querySelector('.brand').getBoundingClientRect();
      const rect=el=>el.getBoundingClientRect();
      const targets=[...document.querySelectorAll('header button,header a,#homeView button')].filter(el=>rect(el).width>0);
      const missed=targets.filter(el=>{
        const {left,top,width,height}=rect(el);
        return (height<43.9||left<-.1||left+width>innerWidth+.1||
          (top+height/2<innerHeight&&!el.contains(document.elementFromPoint(left+width/2,top+height/2))));
      }).map(el=>el.id||el.textContent);
      const label=document.querySelector('.players-count');
      return {missed,overflow:document.documentElement.scrollWidth-innerWidth,space:Math.round(nav.left-brand.right),
        lines:Math.round(label.offsetHeight/parseFloat(getComputedStyle(label).lineHeight))};
    });
    if(folder)await p.screenshot({path:path.join(folder,meta.slug+'-'+engine+'-'+width+'.png'),fullPage:true});
    assert(layout.overflow<=1&&layout.space>=0&&!layout.missed.length,JSON.stringify(layout));
    const press=async s=>mobile?p.locator(s).first().tap():p.locator(s).first().click();
    await press('#motion');await still(p);
    assert.equal(await motion.getAttribute('aria-label'),'Hintergrundanimation starten');
    await motion.focus();await p.keyboard.press('Enter');await moving(p);
    assert.equal(await motion.getAttribute('aria-label'),'Hintergrundanimation anhalten');
    for(const trigger of ['[data-do=rules]','#sourceOpen']){
      await press(trigger);await p.waitForSelector('dialog[open]');await still(p);
      await p.keyboard.press('Escape');await moving(p);
    }
    await p.emulateMedia({reducedMotion:'reduce'});await still(p);assert(!await motion.isVisible());
    await p.emulateMedia({reducedMotion:'no-preference'});await moving(p);
    await press('#shared');
    if(meta.kind==='orbit'){
      await p.check('input[name=count][value="2"]');await press('#localSetup [type=submit]');
    }
    await p.waitForSelector('#match');await still(p);assert(!await motion.isVisible());
    await press('#leave');await press('[data-do=confirm]');await p.waitForSelector('#homeView');await moving(p);
    assert.deepEqual(error,[]);assert.deepEqual(external,[]);
    console.log(JSON.stringify({slug:meta.slug,engine,version:browser.version(),sha256,live,width,height,layout,a,b,error,external}));
  }finally{await ctx.close()}
}
(async()=>{
  const b=await pw[engine].launch({headless:true,...engine==='chromium'&&process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}});
  try{for(const dims of [[1240,820],[820,1050],[390,844],[320,736]])await run(b,...dims)}
  finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
