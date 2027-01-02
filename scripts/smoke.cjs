/* Optional browser checks. Provides no runtime dependencies to the published site. */
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const {pathToFileURL}=require("node:url");
const path=require("node:path");
const ids=[...new Set(Object.values(require("../content/index.json")).flatMap(topics=>Object.entries(topics).flatMap(([k,ls])=>[k,...ls])))];
const url=pathToFileURL(path.resolve(__dirname,"../docs/index.html")).href;
const oneFile=pathToFileURL(path.resolve(__dirname,"../release/통계위키.html")).href;
async function drag(page,selector,dx,dy){
  await page.locator('#experiment').evaluate(el=>el.scrollIntoView({block:"center"}));
  const box=await page.locator(selector).boundingBox();
  const x=box.x+box.width/2,y=box.y+box.height/2;
  await page.mouse.move(x,y);
  await page.mouse.down();
  await page.mouse.move(x+dx,y+dy,{steps:5});
  await page.mouse.up();
}
async function run(){
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined});
  const issues=[];
  try{
    const page=await browser.newPage({viewport:{width:1280,height:800},offline:true});
    page.setDefaultTimeout(3000);
    page.on("pageerror",e=>issues.push(e.message));
    page.on("request",req=>{if(/^https?:/.test(req.url()))issues.push(req.url())});
    await page.goto(url);
    const value=selector=>page.locator(selector).inputValue();
    const click=selector=>page.locator(selector).first().click();
    const wait=id=>page.waitForFunction(slug=>document.querySelector('#catalog [aria-current]')?.dataset.id===slug,id);
    await wait("regress");
    await click('[data-guess="56"]');
    assert.equal(await page.innerText("#abs"),"37");
    assert.equal(await page.innerText("#squares"),"905");
    await click('[data-guess="63"]');
    assert.equal(await page.innerText("#squares"),"758");
    await click('.page-index [data-jump="part-3"]');
    assert((await page.locator("#part-3").boundingBox()).y<45);
    for(const [mode,total] of [["mean",436],["hours",36],["both",12]]){
      await click('[data-fit="'+mode+'"]');
      assert.equal(await page.innerText("tfoot td"),String(total));
    }
    await click('.choice[data-correct="false"]');
    assert.match(await page.locator(".response").first().innerText(),/다시 생각/);
    await click('.choice[data-correct="true"]');
    assert.match(await page.locator(".response").first().innerText(),/맞았어요/);
    await click('.solutions details:last-child summary');
    assert(await page.locator(".solutions details:last-child p").first().isVisible());
    await click(".subtopics [data-id=regression]");await wait("regression");
    await click("#crumb [data-id=regress]");await wait("regress");
    await click("[data-action=words]");await click(".words-list [data-id=estimation]");
    await page.locator("#range-0").press("ArrowLeft");
    await click(".switch-view");await wait("learning");
    assert.equal(await value("#range-0"),"6");
    await click("#catalog [data-id=deep]");
    await click(".subtopics [data-id=attention]");
    await click(".tools [data-action=map]");await click(".graph [data-id=cbam]");await wait("cbam");
    await click(".related [data-id=attention]");await wait("attention");
    await click("[data-field='0']");
    await click("#catalog [data-id=summary]");
    await click(".subtopics [data-id=sd]");
    assert.equal(await value("#range-1"),"1.2");
    await drag(page,'[data-handle="0"]',65,0);
    assert(+await value("#range-0")>0);
    await drag(page,'[data-handle="1"]',50,0);
    const sigma=await value("#range-1");
    assert(+sigma>1.2);
    await click(".related [data-id=variance]");
    assert.equal(await value("#range-1"),sigma);
    await click("[data-action=back]");await wait("sd");
    assert.equal(await value("#range-1"),sigma);
    await click("[data-action=forward]");await wait("variance");
    await click("[data-level='1']");
    assert.equal(await page.locator("math").count(),0);
    await page.locator("#range-0").press("Home");
    await click(".related [data-id=sd]");
    assert.equal(await value("#range-0"),"0");
    await click("[data-level='3']");
    assert.equal(await value("#range-1"),sigma);
    await click("[data-action=reset]");
    assert.equal(await value("#range-1"),"1.2");
    await click("#compare");
    assert.equal(await page.locator(".legend .dash").count(),0);
    await click("#bookmark");
    await page.reload();
    assert.equal(await page.getAttribute("#bookmark","aria-pressed"),"true");
    await click("[data-action=saved]");await click(".result-list a");
    await page.keyboard.press("Control+k");
    await page.fill("#query","CLT");
    await page.keyboard.press("Enter");await wait("clt");
    await click("#catalog .branch-head [data-id=regress]");await click(".tools [data-action=map]");await click(".graph [data-id=regression]");
    const before=await page.innerText("#finding");
    await drag(page,"[data-point='1']",0,-65);
    assert.notEqual(await page.innerText("#finding"),before);
    const hash=new URL(page.url()).hash;
    await click("[data-action=share]");
    assert.equal(await value("#share-link"),hash);
    await page.keyboard.press("Escape");await click("[data-action=reset]");
    await page.keyboard.press("Control+k");await page.fill("#query",hash);await page.keyboard.press("Enter");
    assert.equal(new URL(page.url()).hash,hash);
    await click("[data-action=theme]");
    assert(await page.locator("html.dark").count()===1);
    for(const width of [320,390,768,1024,1440]){
      await page.setViewportSize({width,height:820});
      const problems=await page.evaluate(async(ids)=>{
        const notes=[];
        for(const id of ids)for(let l=1;l<=5;l++){
          openPage(id,l,undefined,"replace");
          document.querySelector('[data-level="'+l+'"]').click();
          const error=msg=>notes.push(id+"/"+l+" "+msg);
          if(document.querySelectorAll(".levels [aria-pressed=true]").length!==1)error("level");
          if(document.documentElement.scrollWidth>innerWidth+1)error("overflow");
          if(l===5&&!document.querySelector(".paper"))error("paper");
          if(!document.querySelector(".exercise"))error("practice");
          if(document.querySelectorAll('.part').length<2)error("empty chapter");
          for(const s of document.querySelectorAll(".solutions details"))s.open=true;
          if(document.documentElement.scrollWidth>innerWidth+1)error("solution overflow");
          if(document.querySelectorAll(".related a").length<1)error("links");
          if(!document.querySelector("#chart svg"))error("missing chart");
          if(document.querySelector(".article").innerText.includes("@"))error("unresolved formula");
          for(const el of document.querySelectorAll(".equation, .controls, #chart, .levels")){
            if(el.scrollWidth>el.clientWidth+1)error("overflow "+el.className);
          }
        }
        return notes;
      },ids);
      issues.push(...problems.map(x=>width+" "+x));
    }
    await page.setViewportSize({width:390,height:810});
    await page.goto(url+"#/summary/1");await wait("summary");await click(".top [data-action=menu]");await click("#catalog [data-id=mean]");
    await wait("mean");
    await page.goto(oneFile+"#/sd/1?a=5");
    assert.equal(await value("#range-0"),"5");
    await click("[data-level='3']");await click(".related [data-id=normal]");
    await wait("normal");
    await page.goto(oneFile+"#/regress/3");await wait("regress");
    await click(".page-menu summary");await click('.page-menu [data-jump="part-3"]');
    await click('[data-fit="hours"]');
    assert.equal(await page.innerText('tfoot td'),"36");
    assert.deepEqual(issues,[]);
    console.log("Browser passed. Five widths, all lessons, navigation, gestures and offline export.");
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
