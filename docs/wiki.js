"use strict";
const {pages,chapters,groups}=library;
const $=query=>document.querySelector(query);
const $$=query=>Array.from(document.querySelectorAll(query));
const icon=(key,size=18)=>`<svg aria-hidden="true" width="${size}" height="${size}" stroke="currentColor" fill="none" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">${icons[key]}</svg>`;
const esc=s=>String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const get=(key,fallback)=>{try{return JSON.parse(localStorage.getItem("wiki."+key))??fallback}catch{return fallback}};
const save=(key,value)=>{try{localStorage.setItem("wiki."+key,JSON.stringify(value))}catch{}};
const titles=Array.from({length:5},(_,i)=>"Level "+(i+1));
const ids=Object.keys(pages);
const modal=$("#overlay");
const bookmarked=new Set([].concat(get("saved",[])).filter(id=>ids.includes(id)));
const experiments=new Map();
let current,level,lab,values,noticeTimer,drag=null,idx=0,last=0;
const defaultLevel=()=>[1,2,3,4,5].includes(+get("level",3))?+get("level",3):3;


const fields=Object.keys(chapters);
let via;
const rootOf=id=>groups.find(g=>g.root===id);
const context=(id,key)=>groups.find(g=>g.root===key&&(g.root===id||g.items.includes(id)))||
  rootOf(id)||groups.find(g=>g.items.includes(id));
const anchor=(id,name,key,extra="")=>`<a href="#/${id}/${level}${key?"?via="+key:""}" data-id="${id}" ${extra}>${name}</a>`;
function catalog(){
  const group=context(current,via);
  $("#fields").innerHTML=fields.map((field,i)=>`<button data-field="${i}" aria-pressed="${field===group.field}">${field}</button>`).join("");
  const nav=$("#catalog");
  nav.innerHTML=groups.filter(g=>g.field===group.field).map(({root,items})=>{
    const expanded=root===group.root;
    const active=id=>id===current&&expanded?'aria-current="page"':"";
    return `<div class="branch">
      <div class="branch-head">${anchor(root,pages[root].title,root,active(root))}
      <button data-expand="${root}" aria-expanded="${expanded}" aria-controls="list-${root}" aria-label="${pages[root].title} 세부 목차">${icon("ChevronDown",15)}</button></div>
      <div class="children" id="list-${root}" ${expanded?"":"hidden"}>
      ${items.map(id=>anchor(id,pages[id].title,root,active(id))).join("")}</div></div>`;
  }).join("");
  const top=nav.querySelector('[aria-current="page"]');
  if(top && top.offsetTop+top.offsetHeight>nav.scrollTop+nav.clientHeight) nav.scrollTop=top.offsetTop-nav.clientHeight/2;
  if(top && top.offsetTop<nav.scrollTop)nav.scrollTop=0;
  const crumb=icon("ChevronRight",14);
  $("#crumb").innerHTML=`<button data-action="map">${group.field}</button>${crumb}${group.root===current?"":anchor(group.root,pages[group.root].title,group.root)+crumb}<span>${pages[current].title}</span>`;
}
function childrenView(){
  const g=rootOf(current);
  if(!g)return "";
  return `<nav class="subtopics" aria-label="세부 개념"><span>세부 개념</span>${g.items.map(id=>anchor(id,pages[id].title+icon("ArrowUpRight",13),current)).join("")}</nav>`;
}
function relationView(id,limit){
  const list=pages[id].related;
  const sorted=limit?list.filter(e=>!rootOf(id)?.items.includes(e.id)).concat(list.filter(e=>rootOf(id)?.items.includes(e.id))):list;
  return sorted.slice(0,limit||list.length).map(e=>anchor(e.id,
    `<span><strong>${pages[e.id].title}</strong><small>${esc(e.kind)}</small>${icon("ChevronRight",14)}</span><span class="why">${esc(e.why)}</span>`,
    rootOf(id)?.items.includes(e.id)?id:undefined,'class="connection"')).join("");
}
function wordView(){
  const pairs=[
    ["estimation","모수 추정","learning","모델 학습","추정할 값과 학습할 파라미터가 같은 경우가 있어요. 학습에는 함수나 표현을 찾는 일도 포함됩니다."],
    ["estimation","최대우도","learning","교차 엔트로피","같은 베르누이 모형에서 우도를 최대화하는 값은 가중치와 규제가 없는 이진 교차 엔트로피를 최소화해요."],
    ["multiple","설명변수","machine","특징","모형에 쓰이는 입력이라는 점은 비슷해요. 특징에는 신경망이 만든 표현도 포함됩니다."],
    ["regression","회귀계수","deep","가중치","선형 모델에서는 같은 역할을 할 수 있어요. 깊은 신경망의 가중치 하나를 전체 효과로 읽기는 어려워요."],
    ["inference","통계적 추론","machine","모델 추론","통계에서는 모집단에 대해 결론을 내리고, 모델 추론에서는 학습된 모형으로 출력을 계산해요."],
    ["se","표준오차","generalization","일반화 오차","앞은 추정량의 변동, 뒤는 새 자료에서의 예측 손실입니다. 서로 바꾸어 쓸 수 없어요."]
  ];
  return `<div class="words-list">${pairs.map(([a,ta,b,tb,why])=>`<div><div>${link(a,ta)}${icon("MoveHorizontal",16)}${link(b,tb)}</div><p>${why}</p></div>`).join("")}</div>`;
}
function init(){
  $$("[data-icon]").forEach(tag=>tag.outerHTML=icon(tag.dataset.icon));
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
  return {id:m[1],l:+m[2]||defaultLevel(),key:params.via,params:params.a!==undefined?params:undefined};
}
function route(){
  return "#/"+current+"/"+level+"?"+new URLSearchParams({...values,via});
}
function replace(){
  history.replaceState({step:idx},"",route());
}
function showHash() {
  const {id,l,params,key}=parse(location.hash)||{id:"regress",l:defaultLevel()};
  openPage(id,l,params,"replace",key);
}
function openPage(id,l=level,params,mode="push",key) {
  if(modal.open)modal.close();
  menu(false);
  drag=null;
  via=context(id,key||(mode==="level"?via:null)).root;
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
  catalog();
  $('[data-action="back"]').disabled=idx===0;
  $('[data-action="forward"]').disabled=idx>=last;
  updateBookmark();
  $("#lesson").innerHTML=`
    <div class="lesson-head">
      <h1>${p.title}<span lang="en">${p.en}</span></h1>
      <div class="levels" role="group" aria-label="설명 레벨"><span>Level</span>
        ${titles.map((name,i)=>`<button data-level="${i+1}" aria-label="${name}" title="${name}" aria-pressed="${level===i+1}">${i+1}</button>`).join("")}
      </div>
    </div>
    <p class="intro">${markup(section.intro)}</p>
    ${childrenView()}
    <section class="experiment" aria-label="시각화 실험">
      <div class="lab-head"><h2>${icon("ChartSpline",21)}${lab.title}</h2>
      <button class="reset" data-action="reset">${icon("RotateCcw",14)}초기화</button></div>
      <div class="lab-grid">
        <div class="chart-wrap"><div class="legend"></div><div id="chart"></div></div>
        <div class="controls">
          ${lab.ranges.map(([name,min,max,step,def,suffix="",options],i)=>`<div class="control">
            <label for="range-${i}">${name}<output for="range-${i}" id="num-${i}"></output></label>
            <input id="range-${i}" type="range" min="${min}" max="${max}" step="${step}" value="${values["ab"[i]]}">
            <div class="limits"><span>${options?.[0]??(Labs.fmt(min)+suffix)}</span><span>${options?.at(-1)??(max+suffix)}</span></div>
          </div>`).join("")}
          ${lab.toggle?`<label class="compare"><input type="checkbox" id="compare">${lab.toggle}</label>`:""}
        </div>
      </div>
          ${["learning","estimation"].includes(current)?link(current==="learning"?"estimation":"learning",`<span class="switch-view">${current==="learning"?"같은 기록으로 최대우도 보기":"같은 기록으로 교차 엔트로피 보기"} ${icon("ArrowRight",15)}</span>`):""}
      <div class="finding">${icon("Lightbulb",18)}<span id="finding" aria-live="polite"></span></div>
    </section>
    <div class="reading">
      <section class="article">
        <h2>${icon("BookOpen",20)}${esc(section.heading)}</h2>
        ${section.body.map(str=>str.startsWith("> ")?formula(str.slice(2)):`<p>${markup(str)}</p>`).join("")}
      </section>
      <section class="related"><h2>${icon("Network",19)}연결된 개념</h2>
        ${relationView(current,3)}
        <button data-action="map" class="more">연결 전체 보기 · ${p.related.length} ${icon("ArrowRight",15)}</button>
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
  if(current==="regress"||current==="multiple"){
    chart.onpointerdown=e=>{
      e.preventDefault();
      chart.setPointerCapture(e.pointerId);
      drag={id:e.pointerId};
      move(e);
    };
    function move(e){
      if(e.pointerId!==drag?.id)return;
      values.a=Labs.clamp(Math.round((e.clientX-chart.getBoundingClientRect().left-32)*16/(chart.clientWidth-50))/2,0,8);
      updateLab();
    }
    chart.onpointermove=move;
    chart.className="predict";
  }else if(["vision","vit"].includes(current)){
    chart.onclick=e=>{
      const tile=e.target.closest("[data-patch]");
      if(!tile)return;
      values.b=Math.round((+tile.dataset.patch+.5)*1000/(values.a**2))/10;
      updateLab();
    };
  }else if(lab.key==="bell"){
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
  lab.ranges.forEach(([,min,max,step,def,suffix="",options],i)=>{
    const val=values["ab"[i]];
    const el=$("#range-"+i);
    el.value=val;
    el.style.setProperty("--pct",(val-min)/(max-min)*100+"%");
    const text=options?.[val-min]??(val.toFixed(step<1?1:0).replace("-","−")+suffix);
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
  return list.map(id=>link(id,`<span>${pages[id].title}</span><small>${pages[id].en}</small>${icon("ChevronRight",15)}`)).join("");
}
function mapView(){
  const p=pages[current],edges=p.related;
  const spots=[[20,15],[80,15],[20,85],[80,85],[17,50],[83,50]];
  const links=edges.slice(0,6).map((e,i)=>({...e,x:spots[i][0],y:spots[i][1]}));
  const paths=links.map(e=>`<line x1="50%" y1="50%" x2="${e.x}%" y2="${e.y}%" stroke="var(--axis)" stroke-width="1.5"/>`).join("");
  return `<div class="graph"><svg aria-hidden="true" width="100%" height="100%">${paths}</svg>
    <a class="here" data-action="close" href="#close" style="left:50%;top:50%">${p.title}</a>
    ${links.map(e=>anchor(e.id,pages[e.id].title,null,`style="left:${e.x}%;top:${e.y}%" title="${esc(e.why)}"`)).join("")}</div>
    <div class="all-links"><h2>${p.title}에서 이어지는 개념 · ${edges.length}</h2>${relationView(current)}</div>`;
}
function openDialog(action) {
  menu(false);
  $("#dialog-title").textContent=({words:"통계학과 머신러닝의 용어",map:"개념 지도",saved:"북마크",search:"개념 검색",share:"현재 화면 공유"})[action];
  modal.className=action;
  const content=$("#modal");
  if(action==="saved"){
    content.innerHTML=bookmarked.size?`<div class="result-list">${results([...bookmarked])}</div>`:
      `<p class="empty">오른쪽 위 북마크 아이콘을 누르면 여기에 모아 볼 수 있어요.</p>`;
  }
  if(action==="map")content.innerHTML=mapView();
  if(action==="words")content.innerHTML=wordView();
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
      if(saved)openPage(saved.id,saved.l,saved.params,"push",saved.key);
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
    if(to)openPage(to.id,to.l,to.params,"push",to.key);
    return;
  }
  if(el.dataset.level){openPage(current,+el.dataset.level,undefined,"level");return}
  if(el.dataset.expand){
    const list=$("#list-"+el.dataset.expand);
    list.hidden=!list.hidden;el.setAttribute("aria-expanded",String(!list.hidden));return;
  }
  if(el.dataset.field!==undefined){
    const mobileOpen=!$("#shade").hidden;
    const field=fields[+el.dataset.field];
    const match=groups.find(g=>g.field===field&&(g.root===current||g.items.includes(current)));
    if(field!==context(current,via).field){
      openPage(match?current:field===fields[0]?"regress":"machine",level,undefined,"push",match?.root);
      if(mobileOpen)menu(true);
    }
    return;
  }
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
    case "words":case "search":case "saved":case "map":case "share":openDialog(el.dataset.action);
  }
}
init();
