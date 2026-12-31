"use strict";
const {pages,chapters}=library;
const $=query=>document.querySelector(query);
const $$=query=>Array.from(document.querySelectorAll(query));
const icon=(key,size=18)=>`<svg aria-hidden="true" width="${size}" height="${size}" stroke="currentColor" fill="none" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">${icons[key]}</svg>`;
const esc=s=>String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const get=(key,fallback)=>{try{return JSON.parse(localStorage.getItem("wiki."+key))??fallback}catch{return fallback}};
const save=(key,value)=>{try{localStorage.setItem("wiki."+key,JSON.stringify(value))}catch{}};
const titles=["입문","기초","학부","심화","논문"];
const ids=Object.keys(pages);
const chapterOf=id=>Object.keys(chapters).find(key=>chapters[key].includes(id));
const modal=$("#overlay");
const bookmarked=new Set([].concat(get("saved",[])).filter(id=>ids.includes(id)));
const experiments=new Map();
let current,level,lab,values,noticeTimer,drag=null,idx=0,last=0;
const defaultLevel=()=>[1,2,3,4,5].includes(+get("level",3))?+get("level",3):3;

function spark(id,big=false) {
  const paths={
    mean:'<path d="M2 9h26M5 16v-3m5 3V6m5 10v-4m5 4V3m5 13v-4"/>',
    median:'<path d="M3 11h24M6 9v4m5-6v8M15 3v15m5-11v8m5-6v4"/>',
    sd:'<path d="M1 17C10 17 9 3 15 3s5 14 14 14M15 7v10" />',
    variance:'<path d="M3 10h24M6 4v6m6 0v6m6-13v7m6 0v6"/><path d="M4 4h4m2 12h4m2-13h4m2 13h4"/>',
    normal:'<path d="M1 17C10 17 9 3 15 3s5 14 14 14"/>',
    zscore:'<path d="M2 15h26M4 11v-4m5 4V5m6 6V2m6 9V5m5 6V7"/>',
    se:'<path d="M2 17C8 17 9 8 15 8s7 9 13 9M6 17c7 0 5-15 9-15s2 15 9 15"/>',
    clt:'<path d="M3 17v-3m4 3v-7m4 7V6m4 11V3m4 14V6m4 11v-7m4 7v-3" stroke-width="2.8"/>',
    correlation:'<path d="M4 16h.1M7 10h.1M12 14h.1M13 8h.1M19 11h.1M20 5h.1M25 3h.1" stroke-width="3.6"/>',
    regression:'<path d="m2 18 26-15M5 12h.1M10 16h.1M15 6h.1M21 10h.1M23 3h.1"/>'
  };
  const fill=big&&["sd","normal","se"].includes(id)?'<path d="M1 17C10 17 9 3 15 3s5 14 14 14Z" fill="currentColor" opacity=".15" stroke="none"/>':"";
  return `<svg aria-hidden="true" width="${big?30:22}" height="${big?23:18}" viewBox="0 0 30 20" stroke="currentColor" stroke-width="${big?1.8:2}" stroke-linecap="round" stroke-linejoin="round" fill="none">${fill}${paths[id]}</svg>`;
}

function init(){
  $$("[data-icon]").forEach(tag=>tag.outerHTML=icon(tag.dataset.icon));
  $("#catalog").innerHTML=Object.entries(chapters).map(([title,items])=>`<details open>
    <summary>${title}${icon("ChevronDown",15)}</summary>
    ${items.map(id=>`<a href="#/${id}" data-id="${id}">${spark(id)}${pages[id].title}</a>`).join("")}
    </details>`).join("");
  setDark(get("dark",false));
  showHash();
  window.addEventListener("hashchange",()=>{
    if(location.hash===route())return;
    const step=history.state?.step;
    if(Number.isInteger(step))idx=step;
    else {idx++;last=idx}
    showHash();
  });
  document.addEventListener("click",handleClick);
  document.addEventListener("keydown",e=>{
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();openDialog("search")}
    if(e.key==="Escape")menu(false);
  });
  modal.addEventListener("click",e=>{if(e.target===modal)modal.close()});
  $("#shade").onclick=()=>menu(false);
  window.matchMedia("(max-width: 850px)").addEventListener("change",()=>menu(false));
  window.addEventListener("pointerup",()=>{drag=null});
  window.addEventListener("pointercancel",()=>{drag=null});
}
function setDark(dark) {
  document.documentElement.classList.toggle("dark",dark);
  $('[data-action="theme"]').setAttribute("aria-checked",String(dark));
}
function menu(open){
  document.body.classList.toggle("menu-open",open);
  $("#shade").hidden=!open;
  $(".workspace").inert=open;
  if(open)$("#sidebar button").focus();
}
function parse(hash){
  const m=/^#\/([a-z]+)(?:\/([1-5]))?(?:\?(.*))?$/.exec(hash);
  if(!m || !ids.includes(m[1]))return null;
  const params=Object.fromEntries(new URLSearchParams(m[3]));
  if (typeof params.points==="string")params.points=params.points.split(",").map(Number);
  return {id:m[1],l:+m[2]||defaultLevel(),params:m[3]?params:undefined};
}
function route(){
  return "#/"+current+"/"+level+"?"+new URLSearchParams(values);
}
function replace(){
  history.replaceState({step:idx},"",route());
}
function showHash() {
  const {id,l,params}=parse(location.hash)||{id:"sd",l:defaultLevel()};
  openPage(id,l,params,"replace");
}
function openPage(id,l=level,params,mode="push") {
  if(modal.open)modal.close();
  menu(false);
  drag=null;
  current=id;level=l;lab=Labs.spec(id,l);
  values=Labs.clean(lab,params||experiments.get(lab.key)||get("lab."+lab.key,{}));
  remember();
  save("level",l);
  if(mode==="push"&&route()!==location.hash) {
    idx++;last=idx;history.pushState({step:idx},"",route());
  }else replace();
  render();
  if(mode==="level") {
    $(".levels [aria-pressed=true]").focus({preventScroll:true});
  } else {
    window.scrollTo(0,0);
    $("#lesson").focus({preventScroll:true});
  }
}
function remember(){
  experiments.set(lab.key,values);
  save("lab."+lab.key,values);
}
function link(id,text){
  return `<a href="#/${id}/${level}" data-id="${id}">${text}</a>`;
}
function markup(s) {
  return esc(s).replace(/\[([^\]]+)\]\(([^)]+)\)/g,(_,name,to)=>to.startsWith("https://")?
    `<a class="paper" href="${to}" target="_blank" rel="noreferrer">${icon("ExternalLink",16)}<span>${name}</span></a>`:link(to,name));
}
function formula(s){
  const sum='<munderover><mo>∑</mo><mrow><mi>i</mi><mo>=</mo><mn>1</mn></mrow><mi>N</mi></munderover>';
  const xi="<msub><mi>x</mi><mi>i</mi></msub>";
  const sq='<msup><mrow><mo>(</mo>'+xi+'<mo>−</mo><mi>μ</mi><mo>)</mo></mrow><mn>2</mn></msup>';
  const vari='<mfrac><mn>1</mn><mi>N</mi></mfrac>'+sum+sq;
  const eq={
    "@sd":'<mi>σ</mi><mo>=</mo><msqrt>'+vari+'</msqrt>',
    "@variance":'<msup><mi>σ</mi><mn>2</mn></msup><mo>=</mo>'+vari,
    "@mean":'<mover><mi>x</mi><mo>¯</mo></mover><mo>=</mo><mfrac><mn>1</mn><mi>n</mi></mfrac>'+sum.replace(">N<",">n<")+xi,
    "@se":'<mi>SE</mi><mo>(</mo><mover><mi>X</mi><mo>¯</mo></mover><mo>)</mo><mo>=</mo><mfrac><mi>σ</mi><msqrt><mi>n</mi></msqrt></mfrac>',
    "@zscore":'<mi>z</mi><mo>=</mo><mfrac><mrow><mi>x</mi><mo>−</mo><mi>μ</mi></mrow><mi>σ</mi></mfrac>',
    "@normal":'<mi>f</mi><mo>(</mo><mi>x</mi><mo>)</mo><mo>=</mo><mfrac><mn>1</mn><mrow><mi>σ</mi><msqrt><mn>2</mn><mi>π</mi></msqrt></mrow></mfrac><msup><mi>e</mi><mrow><mo>−</mo><mfrac>'+sq.replace(xi,"<mi>x</mi>")+'<mrow><mn>2</mn><msup><mi>σ</mi><mn>2</mn></msup></mrow></mfrac></mrow></msup>',
    "@clt":'<mfrac><mrow><msqrt><mi>n</mi></msqrt><mo>(</mo><mover><mi>X</mi><mo>¯</mo></mover><mo>−</mo><mi>μ</mi><mo>)</mo></mrow><mi>σ</mi></mfrac><mover><mo>→</mo><mi>d</mi></mover><mi>N</mi><mo>(</mo><mn>0</mn><mo>,</mo><mn>1</mn><mo>)</mo>'
  };
  return `<div class="equation">${eq[s]?'<math display="block">'+eq[s]+'</math>':esc(s)}</div>`;
}
function render() {
  const p=pages[current],section=p.levels[level-1];
  document.title=p.title+" · "+titles[level-1]+" | 통계위키";
  $$("#catalog a").forEach(a=>{
    if(a.dataset.id===current){a.setAttribute("aria-current","page");a.closest("details").open=true}
    else a.removeAttribute("aria-current");
    a.href="#/"+a.dataset.id+"/"+level;
  });
  $('[data-action="back"]').disabled=idx===0;
  $('[data-action="forward"]').disabled=idx>=last;
  $("#crumb").innerHTML=`<button data-action="map">${chapterOf(current)}</button>${icon("ChevronRight",15)}<span>${p.title}</span>`;
  updateBookmark();
  $("#lesson").innerHTML=`
    <div class="lesson-head">
      <h1>${p.title}<span lang="en">${p.en}</span></h1>
      <div class="levels" role="group" aria-label="설명 레벨">
        ${titles.map((name,i)=>`<button data-level="${i+1}" aria-label="레벨 ${i+1} ${name}" aria-pressed="${level===i+1}"><span>${i+1}</span>${name}</button>`).join("")}
      </div>
    </div>
    <p class="intro">${markup(section.intro)}</p>
    <section class="experiment" aria-label="시각화 실험">
      <div class="lab-head"><h2>${icon("ChartSpline",21)}${lab.title}</h2>
      <button class="reset" data-action="reset">${icon("RotateCcw",14)}초기화</button></div>
      <div class="lab-grid">
        <div class="chart-wrap"><div class="legend"></div><div id="chart"></div></div>
        <div class="controls">
          ${lab.ranges.map(([name,min,max,step,def,suffix=""],i)=>`<div class="control">
            <label for="range-${i}">${name}<output for="range-${i}" id="num-${i}"></output></label>
            <input id="range-${i}" type="range" min="${min}" max="${max}" step="${step}" value="${values["ab"[i]]}">
            <div class="limits"><span>${Labs.fmt(min)}${suffix}</span><span>${max}${suffix}</span></div>
          </div>`).join("")}
          ${lab.toggle?`<label class="compare"><input type="checkbox" id="compare">${lab.toggle}</label>`:""}
        </div>
      </div>
      <div class="finding">${icon("Lightbulb",18)}<span id="finding" aria-live="polite"></span></div>
    </section>
    <div class="reading">
      <section class="article">
        <h2>${icon("BookOpen",20)}${esc(section.heading)}</h2>
        ${section.body.map(str=>str.startsWith("> ")?formula(str.slice(2)):`<p>${markup(str)}</p>`).join("")}
      </section>
      <section class="related"><h2>${icon("Network",19)}연결된 개념</h2>
        ${p.related.map(id=>link(id,`<span class="spark">${spark(id,true)}</span><span>${pages[id].title}</span>${icon("ChevronRight",16)}`)).join("")}
      </section>
    </div>`;
  $$(".controls input[type=range]").forEach((el,i)=>{
    el.oninput=()=>{
      values["ab"[i]]=el.valueAsNumber;
      if(values.points){
        if(i===0)values.b=values.points[values.a-1];
        else values.points[values.a-1]=values.b;
      }
      updateLab();
    };
  });
  if(lab.toggle)$("#compare").onchange=e=>{values.c=+e.target.checked;updateLab()};
  const chart=$("#chart");
  if(lab.key==="bell"){
    chart.onpointerdown=e=>{
      const handle=e.target.closest("[data-handle]");
      if(!handle)return;
      e.preventDefault();
      chart.setPointerCapture(e.pointerId);
      const dir=+handle.dataset.handle;
      drag={id:e.pointerId,dir,x:e.clientX,start:dir?values.b:values.a};
    };
    chart.onpointermove=e=>{
      if(e.pointerId!==drag?.id)return;
      const delta=12*(e.clientX-drag.x)/(chart.clientWidth-49);
      const i=drag.dir?1:0;
      const [,min,max]=lab.ranges[i];
      values["ab"[i]]=+Labs.clamp(drag.start+(drag.dir||1)*delta,min,max).toFixed(1);
      updateLab();
    };
  }else if(values.points){
    chart.className="draggable";
    chart.onpointerdown=e=>{
      const pt=e.target.closest("[data-point]");
      if(!pt)return;
      e.preventDefault();
      chart.setPointerCapture(e.pointerId);
      drag={id:e.pointerId,y:e.clientY,start:values.points[+pt.dataset.point-1]};
      values.a=+pt.dataset.point;
      values.b=drag.start;
      updateLab();
    };
    chart.onpointermove=e=>{
      if(e.pointerId!==drag?.id)return;
      values.b=+Labs.clamp(drag.start+(drag.y-e.clientY)*12/188,0,12).toFixed(1);
      values.points[values.a-1]=values.b;
      updateLab();
    };
  }
  resize.disconnect();
  resize.observe(chart);
  updateLab(false);
}
const resize=new ResizeObserver(()=>paint());
function paint(){
  const el=$("#chart");
  const result=Labs.draw(current,level,lab,values,Math.max(220,el.clientWidth));
  el.innerHTML=result.svg;
  $(".legend").innerHTML=result.legend.map(([text,style])=>`<span><i class="${style}"></i>${text}</span>`).join("");
  if(result.axis)$(".legend").insertAdjacentHTML("beforeend",`<span class="axis-note">세로축 · ${result.axis}</span>`);
  if($("#finding").innerHTML!==result.hint)$("#finding").innerHTML=result.hint;
}
function updateLab(changed=true) {
  lab.ranges.forEach(([,min,max,step,def,suffix=""],i)=>{
    const val=values["ab"[i]];
    const el=$("#range-"+i);
    el.value=val;
    el.style.setProperty("--pct",(val-min)/(max-min)*100+"%");
    const text=val.toFixed(step<1?1:0).replace("-","−")+suffix;
    $("#num-"+i).textContent=text;
    el.setAttribute("aria-valuetext",text);
  });
  if(lab.toggle)$("#compare").checked=!!values.c;
  paint();
  if(changed){remember();replace()}
}
function updateBookmark(){
  const saved=bookmarked.has(current);
  $("#saved-count").textContent=bookmarked.size;
  $("#bookmark").setAttribute("aria-pressed",saved);
  $("#bookmark").title=saved?"북마크 해제":"북마크 추가";
  $("#bookmark").setAttribute("aria-label",$("#bookmark").title);
}
function notify(text) {
  clearTimeout(noticeTimer);
  $("#notice").textContent=text;
  $("#notice").classList.add("visible");
  noticeTimer=setTimeout(()=>$("#notice").classList.remove("visible"),1900);
}
function results(list) {
  return list.map(id=>link(id,`${spark(id)}<span>${pages[id].title}</span><small>${pages[id].en}</small>${icon("ChevronRight",15)}`)).join("");
}
function mapView(){
  const pos={mean:[17,10],median:[50,10],variance:[17,37],sd:[50,37],normal:[82,37],zscore:[82,10],se:[50,63],clt:[82,63],correlation:[17,90],regression:[50,90]};
  const edges=[["mean","median"],["mean","variance"],["variance","sd"],["mean","sd"],["sd","normal"],["sd","zscore"],["normal","zscore"],["sd","se"],["normal","clt"],["se","clt"],["sd","correlation"],["correlation","regression"],["se","regression"],["variance","se"]];
  const active=edges.filter(pair=>pair.includes(current)).flat();
  return `<div class="graph"><svg aria-hidden="true" width="100%" height="100%">${edges.map(([a,b])=>`<line x1="${pos[a][0]}%" y1="${pos[a][1]}%" x2="${pos[b][0]}%" y2="${pos[b][1]}%" stroke="${a===current||b===current?"var(--violet)":"var(--axis)"}" stroke-width="1.6"/>`).join("")}</svg>
    ${ids.map(id=>`<a href="#/${id}/${level}" data-id="${id}" style="left:${pos[id][0]}%;top:${pos[id][1]}%" class="${id===current?"here":active.includes(id)?"neighbor":""}">${spark(id)}${pages[id].title}</a>`).join("")}</div>`;
}
function openDialog(action) {
  menu(false);
  $("#dialog-title").textContent=({map:"개념 지도",saved:"북마크",search:"개념 검색",share:"현재 화면 공유"})[action];
  modal.className=action;
  const content=$("#modal");
  if(action==="saved"){
    content.innerHTML=bookmarked.size?`<div class="result-list">${results([...bookmarked])}</div>`:
      `<p class="empty">오른쪽 위 북마크 아이콘을 누르면 여기에 모아 볼 수 있어요.</p>`;
  }
  if(action==="map")content.innerHTML=mapView();
  if(action==="search"){
    content.innerHTML=`<label class="query">${icon("Search")}<input type="search" id="query" placeholder="개념 이름, 영문명, 키워드" aria-label="검색어" autocomplete="off"></label><div class="result-list"></div>`;
    const search=$("#query");
    search.oninput=()=>{
      const norm=s=>s.toLowerCase().replace(/\s+/g,"");
      const q=norm(search.value);
      const matches=ids.filter(id=>norm([id,pages[id].title,pages[id].en,pages[id].tags].join(" ")).includes(q));
      $(".result-list").innerHTML=results(matches)||'<p class="empty">일치하는 개념이 없어요.</p>';
    };
    search.oninput();
    search.onkeydown=e=>{
      if(e.key!=="Enter"||e.isComposing)return;
      const saved=parse(search.value.trim());
      if(saved)openPage(saved.id,saved.l,saved.params);
      else $(".result-list a")?.click();
    };
  }
  if(action==="share"){
    const offline=location.protocol==="file:";
    content.innerHTML=`<p>${offline?"같은 위키를 가진 사람에게 아래 코드를 보내세요. 개념 검색에 붙여 넣고 Enter를 누르면 같은 실험을 볼 수 있어요.":"링크에 현재 개념, 레벨, 실험값이 함께 저장됩니다."}</p>
      <div class="copy-row"><input id="share-link" readonly aria-label="공유할 내용"><button data-action="copy">${icon("Copy",16)}복사</button></div>`;
    $("#share-link").value=offline?route():location.href;
  }
  if(!modal.open)modal.showModal();
  if(action==="search")$("#query").focus();
}
async function handleClick(e) {
  const el=e.target.closest("button,a");
  if(!el||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  if(el.classList.contains("skip")){e.preventDefault();$("#lesson").focus();return}
  if(el.hasAttribute("href")&&el.getAttribute("href").startsWith("#/")){
    e.preventDefault();
    const to=parse(el.getAttribute("href"));
    if(to)openPage(to.id,to.l,to.params);
    return;
  }
  if(el.dataset.level){openPage(current,+el.dataset.level,undefined,"level");return}
  switch(el.dataset.action){
    case "theme": {
      const dark=!document.documentElement.classList.contains("dark");
      setDark(dark);save("dark",dark);break;
    }
    case "menu":menu($("#shade").hidden);break;
    case "bookmark":
      if(bookmarked.has(current))bookmarked.delete(current);
      else bookmarked.add(current);
      save("saved",[...bookmarked]);updateBookmark();
      notify(bookmarked.has(current)?"북마크에 추가했어요.":"북마크에서 삭제했어요.");
      break;
    case "copy": {
      const link=$("#share-link");link.select();
      try {await navigator.clipboard.writeText(link.value);modal.close();notify("복사했어요.")}
      catch{if(document.execCommand("copy")){modal.close();notify("복사했어요.")}else el.textContent="Ctrl+C"}
      break;
    }
    case "back": history.back();break;
    case "forward":history.forward();break;
    case "close":modal.close();break;
    case "reset":values=Labs.clean(lab);updateLab();break;
    case "search":case "saved":case "map":case "share":openDialog(el.dataset.action);
  }
}
init();
