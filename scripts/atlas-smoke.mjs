import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const executablePath=process.env.CHROMIUM_BIN;
const args=['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'];
const browser=await chromium.launch({executablePath,args});
const url=process.env.ATLAS_URL||'http://127.0.0.1:4173/empowered-talent-factory/';
const errors=[];
async function go(viewport,opt={},route=''){
 const p=await browser.newPage({viewport,...opt});p.on('pageerror',e=>errors.push(e.message));await p.goto(url+route,{waitUntil:'domcontentloaded'});return p;
}
async function snap(p,n){if(process.env.ATLAS_SHOTS){await p.waitForTimeout(1600);await p.screenshot({path:`atlas-${n}.png`})}}
async function make(p,scenario,plan,size){
 const a=p.locator('#opening.atlas');await a.waitFor({timeout:30000});await snap(p,size+'-signal');
 if(size==='desktop'){
  const pin=a.locator('.at-pin').first();
  const before=await pin.evaluate(n=>n.style.transform);
  await p.mouse.move(1020,244);await p.mouse.down();await p.mouse.move(1110,248,{steps:8});await p.mouse.up();
  await p.waitForFunction(before=>document.querySelector('.at-pin')?.style.transform!==before,before);
 }
 const pick=a.getByRole('button',{name:scenario===0?'Move critical services to the cloud':'Put AI into an operations workflow'});
 if(size==='phone')await pick.tap();else await pick.click();
 await a.getByRole('heading',{name:/Inspect the work/}).waitFor();
 await a.getByRole('button',{name:scenario===0?'Cloud fundamentals lab':'Prompt design exercise'}).click();
 assert.match(await a.locator('.at-inspect').innerText(),/does not yet/);
 assert.equal(await a.getByRole('button',{name:'Continue with this work sample'}).count(),0);
 await a.getByRole('button',{name:scenario===0?'Migration rehearsal':'Exception-routing prototype'}).click();
 await snap(p,size+'-evidence');
 await a.getByRole('button',{name:'Continue with this work sample'}).click();
 await a.getByRole('heading',{name:'Choose what you need to own.'}).waitFor();
 await snap(p,size+'-team');
 await a.getByRole('button',{name:plan===0?/Embed a specialist/:/Scope a managed POD/}).click();
 await a.getByRole('heading',{name:'A team lands with a purpose.'}).waitFor();
 assert.match(await a.locator('.at-brief').innerText(),plan===0?/Embed a specialist/:/Scope a managed POD/);
 await snap(p,size+'-deploy');
 await a.getByRole('button',{name:'Explore workforce options'}).click();
 await a.waitFor({state:'hidden'});
 await p.waitForURL(plan===0?'**/workforce/verified-talent/':'**/workforce/product-engineering/',{timeout:20000});
}
try{
 const desk=await go({width:1440,height:900});
 await make(desk,0,0,'desktop');await desk.close();
 const phone=await go({width:390,height:844},{isMobile:true,hasTouch:true});await make(phone,1,1,'phone');await phone.close();
 const k=await go({width:1060,height:740},{reducedMotion:'reduce'});
 const a=k.locator('#opening.atlas');await a.waitFor();
 await a.getByRole('button',{name:'Move critical services to the cloud'}).focus();await k.keyboard.press('Enter');await a.getByRole('heading',{name:/Inspect the work/}).waitFor();
 await a.getByRole('button',{name:'Signal',exact:true}).click(); await a.getByRole('heading',{name:/Good teams/}).waitFor();
 await a.getByRole('button',{name:'Text view'}).click();await a.waitFor({state:'hidden'});await k.locator('#flat').waitFor({state:'visible'});await k.close();
 const direct=await go({width:1024,height:740},{},'career/launch/');await direct.waitForFunction(()=>!!window.FACTORY);assert.equal(await direct.locator('#opening.atlas').isVisible(),false);await direct.close();
 const noGL=await chromium.launch({executablePath,args:['--no-sandbox','--disable-webgl']});
 const p=await noGL.newPage();await p.goto(url+'taas/');await p.locator('#flat').waitFor({state:'visible'});assert.match(await p.locator('#flatAtlas h2').innerText(),/demand to deployment/i);await noGL.close();
 const share=await go({width:1000,height:710},{},'taas/');await share.locator('#opening.atlas').waitFor();await share.close();
 assert.deepEqual(errors,[]);
 console.log('PASS desktop and touch, both demands, proof gating, both engagement routes, keyboard, reduced motion and text fallback.');
}finally{await browser.close()}
