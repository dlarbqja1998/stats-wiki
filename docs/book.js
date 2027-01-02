"use strict";
// The article is rendered from the selected level only.
function chapterView(section,experiment) {
  const sections=[];
  let questions=0, q=null;
  for (const s of ["### "+section.heading,...section.body]) {
    const block=html=>sections.at(-1).parts.push(html);
    if (s.startsWith("### ")) sections.push({title:s.slice(4),parts:[]});
    else if (s==="@lab") block(experiment);
    else if (s==="@loss") block(lossView());
    else if (s==="@scores") block(scoresView());
    else if (s.startsWith("> ")) block(formula(s.slice(2)));
    else if (s.startsWith("! ")) block(`<p class="aside-note">${markup(s.slice(2))}</p>`);
    else if (s.startsWith("? ")) q={title:s.slice(2),answers:[]};
    else if (s.startsWith("~ ")) q.hint=s.slice(2);
    else if (/^[+-] /.test(s)) {
      const [option,why]=s.slice(2).split("|");
      q.answers.push({option,why,correct:s.startsWith("+")});
    } else if (s.startsWith("= ")) {
      questions++;
      block(`<section class="exercise" aria-label="연습문제 ${questions}">
        <h3>연습문제 ${questions}</h3>
        <p>${markup(q.title)}</p>
        ${q.answers.map((a,i)=>`<button class="choice" aria-pressed="false" data-correct="${a.correct}" data-reason="${esc(a.why)}"><span>${i+1}</span>${esc(a.option)}</button>`).join("")}
        <div class="response" role="status"></div>
        <div class="solutions">
          <details><summary>힌트</summary><p>${markup(q.hint)}</p></details>
          <details><summary>풀이 보기</summary>${s.slice(2).split("|").map(step=>`<p>${markup(step)}</p>`).join("")}</details>
        </div></section>`);
      q=null;
    } else block(`<p>${markup(s)}</p>`);
  }
  const num=i=>String(i+1).padStart(2,"0");
  const jumps=sections.map(({title},i)=>`<button data-jump="part-${i}"><span>${num(i)}</span>${esc(title)}</button>`).join("");
  const index=`<nav aria-label="이 글의 목차">${jumps}<button data-jump="experiment">그래프 실험으로 이동 ↓</button></nav>`;
  return `<article class="article">
      <details class="page-menu"><summary>이 글의 목차 · ${sections.length}개 절</summary>${index}</details>
      ${sections.map(({title,parts},i)=>`<section class="part" id="part-${i}" tabindex="-1"><h2><span>${num(i)}</span>${esc(title)}</h2>${parts.join("")}</section>`).join("")}
      <button class="to-top" data-jump="lesson">처음으로 돌아가기 ↑</button>
    </article>
    <aside class="rail">
      <div class="page-index"><h2>이 글의 목차</h2>${index}</div>
      <section class="related"><h2>연결된 개념</h2>
        ${relationView(current,3)}
        <button data-action="map" class="more">연결 전체 보기 · ${pages[current].related.length} ${icon("ArrowRight",15)}</button>
      </section>
    </aside>`;
}

function initChapter() {
  for(const el of $$("[data-jump]"))el.onclick=()=>{
    const dest=document.getElementById(el.dataset.jump);
    $(".page-menu").open=false;
    dest.focus({preventScroll:true});
    dest.scrollIntoView({block:"start"});
  };
  for(const el of $$(".choice"))el.onclick=()=>{
    const task=el.closest(".exercise");
    for(const b of task.querySelectorAll(".choice"))b.setAttribute("aria-pressed",b===el);
    task.querySelector(".response").textContent=(el.dataset.correct==="true"?"맞았어요. ":"다시 생각해 보세요. ")+el.dataset.reason;
  };
  if($("#attempt")){
    const update=()=>{
      const n=$("#attempt").valueAsNumber;
      const {abs,squares}=cost(n);
      $("#guess").textContent=n+"점";
      $("#abs").textContent=abs;
      $("#squares").textContent=squares;
      $("#distances").innerHTML=[48,56,85].map(v=>`<div><span>${v}점</span><div class="track"><i style="left:${(Math.min(n,v)-40)*2}%;width:${Math.abs(n-v)*2}%"></i><b style="left:${(v-40)*2}%"></b><em style="left:${(n-40)*2}%"></em></div><span>${Labs.fmt(v-n)}</span></div>`).join("");
    };
    $("#attempt").oninput=update;
    for(const btn of $$("[data-guess]"))btn.onclick=()=>{$("#attempt").value=btn.dataset.guess;update()};
    update();
  }
  if($("#model-output")){
    const compare=mode=>{
      const {rows,total,rule}=studentFit(mode);
      for(const b of $$("[data-fit]"))b.setAttribute("aria-pressed",b.dataset.fit===mode);
      $("#model-output").innerHTML=`<strong>${rule}</strong>
        <table><caption>학생 6명의 기록과 예측 · 가상 자료</caption>
          <thead><tr>${["시간","연습","점수","예측","잔차","잔차²"].map(x=>`<th scope="col">${x}</th>`).join("")}</tr></thead>
          <tbody>${rows.map(row=>`<tr>${row.map(x=>`<td>${Labs.fmt(x)}</td>`).join("")}</tr>`).join("")}</tbody>
          <tfoot><tr><th colspan="5" scope="row">잔차제곱합 (SSE)</th><td>${total}</td></tr></tfoot>
        </table>`;
    };
    for(const btn of $$("[data-fit]"))btn.onclick=()=>compare(btn.dataset.fit);
    compare(current==="multiple"?"both":current==="regression"?"hours":"mean");
  }
}
function cost(n) {
  const d=[48,56,85].map(y=>y-n);
  return {abs:d.reduce((s,v)=>s+Math.abs(v),0),squares:d.reduce((s,v)=>s+v*v,0)};
}
function lossView(){
  return `<section class="notebook" aria-label="오차 비교">
    <label for="attempt">나의 예상 점수 <output id="guess" for="attempt"></output></label>
    <input type="range" min="40" max="90" value="60" id="attempt">
    <div class="presets"><button data-guess="56">56점</button><button data-guess="63">63점</button><button data-guess="85">85점</button></div>
    <div id="distances" aria-hidden="true"></div>
    <small>점은 실제 점수, 세로선은 예상 점수입니다. 오른쪽은 실제 점수에서 예상 점수를 뺀 값입니다.</small>
    <div class="totals" aria-live="polite">오차 절댓값의 합 <b id="abs"></b>오차 제곱의 합 <b id="squares"></b></div>
  </section>`;
}
const studentRows=[[2,0,51],[2,2,53],[4,0,58],[4,2,66],[6,0,71],[6,2,73]];
function studentFit(mode) {
  const rule={mean:"ŷ = 62",hours:"ŷ = 42 + 5x",both:"ŷ = 40 + 5x + 2z"}[mode];
  const rows=studentRows.map(([x,z,y])=>{
    const fit=mode==="mean"?62:mode==="hours"?42+5*x:40+5*x+2*z;
    return [x,z,y,fit,y-fit,(y-fit)**2];
  });
  return {rows,total:rows.reduce((s,r)=>s+r[5],0),rule};
}
function scoresView(){
  const csv="hours,practice,score\n"+studentRows.map(r=>r.join(",")).join("\n");
  return `<section class="notebook" aria-label="세 모형의 오차 비교">
    <div class="presets"><button data-fit="mean">전체 평균</button><button data-fit="hours">시간만</button><button data-fit="both">시간과 연습</button></div>
    <div id="model-output" aria-live="polite"></div>
    <a download="scores.csv" href="data:text/csv;charset=utf-8,${encodeURIComponent(csv)}">원자료 내려받기 ↓ CSV</a>
  </section>`;
}
if(typeof module!=="undefined")module.exports={studentFit,cost};
