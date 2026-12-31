"use strict";
const Examples=typeof module!=="undefined"?require("./examples.js"):WikiExamples;
const Labs = (() => {
  const purple = "var(--violet)", mint = "var(--mint)", ink = "var(--ink)", muted = "var(--muted)";
  const clamp = (x,a,b)=>Math.max(a,Math.min(x,b));
  const fmt = (x,d=2)=>Number(x.toFixed(d)).toString().replace("-","−");
  const mean = data=>data.reduce((s,x)=>s+x,0)/data.length;
  const variance = data=>{const m=mean(data);return mean(data.map(x=>(x-m)**2))};
  const gaussian = (x,m,s)=>Math.exp(-0.5*((x-m)/s)**2)/(s*Math.sqrt(2*Math.PI));
  const bell = ["sd","variance","normal"];
  const reuse={summary:"mean",distribution:"normal",inference:"se"};
  function spec(id,level) {
    id=reuse[id]||id;
    const extra=Examples.spec(id,level);
    if(extra)return extra;
    const easy=level<=2;
    if (bell.includes(id) && id!=="normal" && level===1)
      return {key:"blocks",title:"블록 30개 나눠 갖기",ranges:[["유나가 민호에게 준 블록",0,6,1,4,"개"]]};
    if (id==="mean"||id==="median")
      return {key:"center",title:"블록 하나가 바꾸는 대푯값",ranges:[["민호의 블록",0,16,1,12,"개"]]};
    if (bell.includes(id)) {
      return {key:"bell",title:({sd:"표준편차와 분포의 모양",variance:"표준편차를 바꾸면 분산은?",normal:"정규분포의 모양"})[id],
        ranges:[[easy?"평균":"평균 μ",-3,3,0.1,0],[easy?"표준편차":"표준편차 σ",0.6,3,0.1,1.2]],
        toggle:"비교 곡선 표시"};
    }
    if (id==="zscore") return {key:id,title:"내 점수의 위치",ranges:[["내 점수",40,100,1,85,"점"],["표준편차",5,15,1,10,"점"]]};
    if (id==="se") return {key:id,title:"표본 크기와 평균의 퍼짐",ranges:[[easy?"뽑는 인원":"표본 크기 n",1,100,1,16,"명"],[easy?"개인 간 표준편차":"모표준편차 σ",5,20,1,10]],toggle:"비교 곡선 표시"};
    if (id==="clt") return {key:id,title:"한 판에 나온 앞면의 비율",ranges:[["한 판의 던지기 횟수",1,60,1,12,"회"],["앞면이 나올 확률",10,90,5,50,"%"]]};
    if(!["regression","correlation"].includes(id))throw new Error("Register an experiment for "+id);
    return {key:"scatter",title:id==="correlation"?"산점도와 상관계수":"점 하나와 회귀선",
      ranges:[["움직일 점의 가로 위치",1,10,1,9],["선택한 점의 높이",0,12,0.1,9]],toggle:level===1?"예상선 표시":"회귀선 표시"};
  }
  const basePoints=[2.1,4.2,2.5,5.9,4.8,7.6,6.2,8,9,8.1];
  function clean(cfg,input={}) {
    const s={};
    cfg.ranges.forEach(([,min,max,step,def],i)=>{
      const k="ab"[i],val=Number(input[k]??def);
      s[k]=Number.isFinite(val)?+clamp(Math.round(val/step)*step,min,max).toFixed(3):def;
    });
    if (cfg.toggle) s.c=Number(input.c)!==0?1:0;
    if(cfg.key==="scatter"){
      s.points=basePoints.map((d,i)=>Number.isFinite(input.points?.[i])?+clamp(input.points[i],0,12).toFixed(1):d);
      s.points[s.a-1]=s.b;
    }
    return s;
  }
  function line(x,y,x2,y2,c="var(--grid)",attr="") {
    return `<line x1="${x}" x2="${x2}" y1="${y}" y2="${y2}" stroke="${c}" ${attr}/>`;
  }
  function label(x,y,msg,c=muted,anchor="middle",attr="") {
    return `<text x="${x}" y="${y}" fill="${c}" text-anchor="${anchor}" ${attr}>${msg}</text>`;
  }
  function frame(w,l,r,max,n=4,left=33,right=14) {
    const bottom=211,top=23;
    const X=x=>left+(w-left-right)*(x-l)/(r-l);
    const Y=y=>bottom-(bottom-top)*y/max;
    const grid=Array.from({length:n+1},(_,i)=>{
      const v=i*max/n;
      return line(left,Y(v),w-right,Y(v),i?"var(--grid)":"var(--axis)",i?'stroke-dasharray="3 4"':"")+label(left-9,Y(v)+4,fmt(v,3),muted,"end");
    }).join("");
    const ticks=(vals,fn=fmt)=>vals.map(val=>label(X(val),bottom+22,fn(val))).join("");
    return {X,Y,grid,bottom,ticks};
  }
  function graphic(w,body,desc) {
    return `<svg role="img" aria-label="${desc}" width="100%" height="242" viewBox="0 0 ${w} 242">${body}</svg>`;
  }
  function density(id,level,s,w) {
    const se=id==="se", z=id==="zscore", v=id==="variance";
    const m=se?0:z?70:s.a, sigma=se?s.b/Math.sqrt(s.a):s.b;
    const ref=se?s.b:2, withRef=!!s.c;
    const half=se?2*s.b:z?40:6;
    const l=(z?70:0)-half,r=l+2*half;
    const peak=gaussian(m,m,sigma);
    const unit=z?0.02:se?0.01:0.1;
    const count=Math.max(se?1:4,Math.ceil(peak/unit));
    const divisions=se?4:count;
    const ymax=se?Math.ceil(peak*1.12/(4*unit))*4*unit:count*unit;
    const {X,Y,grid,bottom,ticks}=frame(w,l,r,ymax,divisions,z?43:35);
    const divs=z?(w>415?8:4):se?4:w>360?6:4;
    let body=grid+ticks(Array.from({length:divs+1},(_,i)=>l+i*2*half/divs));
    const path=(start,end,sd)=>{
      const pts=[];
      for(let j=0;j<=220;j++) {
        const x=start+(end-start)*j/220;
        pts.push(X(x).toFixed(2)+","+Y(gaussian(x,m,sd)).toFixed(2));
      }
      return "M"+pts.join("L");
    };
    const area=(a,b,sd,fill)=>`<path d="${path(a,b,sd)}L${X(b)} ${bottom}H${X(a)}Z" fill="${fill}"/>`;
    body+=`<defs><linearGradient id="tint" x2="0" y2="1"><stop stop-color="${purple}" stop-opacity=".26"/><stop offset="1" stop-color="${purple}" stop-opacity=".045"/></linearGradient></defs>`;
    if(withRef)body+=area(l,r,ref,"var(--teal-faint)");
    body+=area(l,r,sigma,"url(#tint)");
    const low=z?Math.min(s.a,m):m-sigma,high=z?Math.max(s.a,m):m+sigma;
    body+=area(low,high,sigma,"var(--band)");
    const rule=`stroke-width="1.3" stroke-dasharray="4 4"`;
    for (const x of [low,high]) {
      body+=line(X(x),bottom,X(x),Y(gaussian(x,m,sigma)),purple,rule+' opacity=".65"');
    }
    if(withRef) body+=`<path d="${path(l,r,ref)}" stroke="${mint}" stroke-width="2.2" stroke-dasharray="6 5" fill="none" stroke-linecap="round"/>`;
    body+=line(X(m),bottom,X(m),Y(peak),purple,rule)+`<path d="${path(l,r,sigma)}" stroke="${purple}" stroke-width="3" fill="none" stroke-linejoin="round"/>
      <circle cx="${X(m)}" cy="${Y(peak)}" r="4.5" fill="${purple}" stroke="var(--paper)" stroke-width="2"/>`;
    const topMsg=(level<3?"평균 ":"μ = ")+fmt(m);
    const labelY=Y(withRef?Math.max(peak,gaussian(m,m,ref)):peak)-11;
    body+=label(X(m),labelY,topMsg,"var(--strong)","middle",'font-weight="650"');
    if(z) body+=line(X(s.a),bottom,X(s.a),Y(gaussian(s.a,m,sigma)),mint,'stroke-width="2" stroke-dasharray="4 3"')+
      `<circle cx="${X(s.a)}" cy="${Y(gaussian(s.a,m,sigma))}" r="5" fill="${mint}" stroke="var(--paper)" stroke-width="2"/>`;
    if(!z&&!se) {
      for (const dir of [-1,1,0]) {
        const x=m+dir*sigma, cx=X(x),cy=Y(gaussian(x,m,sigma));
        if(dir)body+=`<circle cx="${cx}" cy="${cy}" r="4" fill="var(--paper)" stroke="${purple}" stroke-width="2"/>`;
        body+=`<circle data-handle="${dir}" cx="${cx}" cy="${cy}" r="13" fill="transparent"><title>좌우로 끌어서 ${dir?"표준편차":"평균"} 조절</title></circle>`;
      }
    }
    const bounds=fmt(low)+" ~ "+fmt(high);
    let hint=`정규분포에서 평균을 기준으로 <b>±1σ</b> 범위인 <b>${bounds}</b> 구간에 전체의 약 <b>68.3%</b>가 들어갑니다.`;
    if(id==="sd"&&level===2)hint=`가운데 진한 부분(${bounds})에 약 <b>68.3%</b>가 모여요. 표준편차를 키우면 이 구간도 넓어져요.`;
    if(id==="normal"&&level<=2)hint=`산 꼭대기는 <b>${fmt(m)}</b> 위에 있어요. 표준편차를 키우면 산이 낮고 넓어져요.`;
    if(v)hint=`표준편차가 <b>${fmt(sigma)}</b>이면 분산은 <b>${fmt(sigma)} × ${fmt(sigma)} = ${fmt(sigma*sigma)}</b>입니다. 표준편차가 2배가 되면 분산은 4배가 됩니다.`;
    if(se)hint=`${s.a}명씩 독립적으로 뽑을 때 평균의 표준오차는 <b>${fmt(sigma,3)}</b>입니다. 표본 크기를 4배로 늘리면 절반으로 줄어듭니다.`;
    if(z)hint=`${s.a}점은 평균 70점보다 <b>${fmt(Math.abs(s.a-m)/sigma)} 표준편차</b>만큼 ${s.a<m?"낮습니다":s.a>m?"높습니다":"차이가 납니다"}. 표준점수는 <b>${fmt((s.a-m)/sigma)}</b>입니다.`;
    if(z&&s.a===m)hint="내 점수가 평균인 70점과 같아서 표준점수는 <b>0</b>이에요.";
    if(z&&level===1)hint=`한 눈금은 <b>${s.b}점</b>이에요. ${s.a}점은 평균과 <b>${fmt(Math.abs(s.a-m)/sigma)}눈금</b> 차이가 나요.`;
    if(se&&level===1)hint=`한 번에 <b>${s.a}명</b>씩 뽑아요. 인원을 늘릴수록 평균이 가운데로 더 모여요.`;
    const legend=[[se?"평균의 분포":z?"점수 분포":"현재 분포","solid"]];
    if(withRef)legend.push([se?"개인의 분포":level<3?"비교 분포 (표준편차 2)":"비교 분포 (σ = 2)","dash"]);
    if(z)legend.push(["내 점수","dash"]);
    return {legend,axis:level>=3?"확률밀도":"",svg:graphic(w,body,`정규분포, 가로축 값, 세로축 확률밀도. 평균 ${fmt(m)}, 표준편차 ${fmt(sigma,3)}`),hint};
  }
  function blocks(id,s,w) {
    const centered=id==="mean"||id==="median";
    const data=centered?[2,4,5,7,s.a]:[6-s.a,6,6,6,6+s.a];
    const names=["유나","지우","서준","수빈","민호"];
    const m=mean(data),median=[...data].sort((a,b)=>a-b)[2],v=variance(data);
    const ref=id==="median"?median:m;
    const pad=8,bw=(w-pad*2)/5,height=centered?11:15,bottom=211;
    let body=line(pad,bottom,w-pad,bottom,"var(--axis)");
    data.forEach((n,i)=>{
      const x=pad+bw*(i+.5),size=Math.min(56,bw*.64);
      for(let k=0;k<n;k++){
        const accent=centered?i===4:k>=6||i===0;
        body+=`<rect x="${x-size/2}" y="${bottom-(k+1)*height}" width="${size}" height="${height-2}" fill="${accent?mint:purple}" rx="2.6" opacity="${accent?1:0.82}"/>`;
      }
      const y=bottom-n*height-8,guide=bottom-height*ref;
      body+=label(x,Math.abs(y-guide)<12?guide-10:y,n+"개",ink)+label(x,233,names[i]);
    });
    body+=line(pad,bottom-height*ref,w-pad,bottom-height*ref,"var(--ink)",'stroke-dasharray="4 4" stroke-width="1.5"');
    const hint=centered?`블록 수를 작은 순서로 놓으면 ${[...data].sort((a,b)=>a-b).join(", ")}개예요. <b>가운데는 ${median}개</b>, 골고루 나누면 <b>평균 ${fmt(m)}개</b>예요.`:
      `한 명당 평균은 <b>6개</b>예요. 다섯 명 전체의 ${id==="sd"?"표준편차는 <b>"+fmt(Math.sqrt(v))+"개":"분산은 <b>"+fmt(v)+"개²"}</b>예요.`;
    return {svg:graphic(w,body,"다섯 명의 블록 수 "+data.join(", ")),legend:[["친구들의 블록","solid"],[(id==="median"?"중앙값 ":"평균 ")+fmt(ref)+"개","ref"]],hint};
  }
  function binomial(n,p) {
    const pmf=[(1-p)**n];
    for (let x=1;x<=n;x++) pmf.push(pmf[x-1]*(n-x+1)/x*p/(1-p));
    return pmf;
  }
  function coin(s,w) {
    const n=s.a,p=s.b/100,data=binomial(n,p);
    const max=Math.ceil(Math.max(...data)*5)*20;
    const {X,Y,grid,ticks,bottom}=frame(w,-0.5/n,1+0.5/n,max,4,35,22);
    const bw=(X(1)-X(0))/n*.81;
    const fractions=n===1?[0,1]:n===2||w<300?[0,.5,1]:[0,.25,.5,.75,1];
    let body=grid+ticks(fractions,v=>v*100+"%");
    data.forEach((mass,i)=>{
      const y=Y(mass*100);
      body+=`<rect x="${X(i/n)-bw/2}" y="${y}" width="${bw}" height="${bottom-y}" fill="${purple}" opacity=".8" rx="${Math.min(3,bw/4)}"><title>앞면 ${i}회 · ${fmt(mass*100,3)}%</title></rect>`;
    });
    body+=line(X(p),bottom,X(p),12,mint,'stroke-dasharray="5 4" stroke-width="2"');
    return {svg:graphic(w,body,`앞면 횟수별 확률, 동전 ${n}회, 앞면 확률 ${s.b}퍼센트`),legend:[["확률 (%)","solid"],["평균 비율 "+s.b+"%","dash"]],
      hint:`${n}번 던지면 앞면 비율은 <b>${n+1}가지</b>가 가능해요. 앞면이 <b>${data.indexOf(Math.max(...data))}번</b> 나오는 확률은 약 <b>${fmt(Math.max(...data)*100,1)}%</b>예요.`};
  }
  function fit(y) {
    const x=y.map((_,i)=>i+1),mx=mean(x),my=mean(y),cov=mean(x.map((v,i)=>(v-mx)*(y[i]-my)));
    const slope=cov/variance(x);
    return {slope,intercept:my-mx*slope,r:variance(y)>0?cov/Math.sqrt(variance(x)*variance(y)):null};
  }
  function dots(id,level,s,w) {
    const {X,Y,grid,ticks,bottom}=frame(w,0,11,12,4,30,9);
    const {slope,intercept,r}=fit(s.points);
    let body=grid+ticks([1,2,3,4,5,6,7,8,9,10]);
    body+=`<defs><clipPath id="axes"><rect x="30" y="23" width="${w-39}" height="${bottom-23}"/></clipPath></defs>`;
    if(s.c)body+=line(X(0),Y(intercept),X(11),Y(intercept+11*slope),mint,'clip-path="url(#axes)" stroke-width="2.4"');
    s.points.forEach((v,i)=>{
      const x=X(i+1),y=Y(v),active=s.a===i+1;
      if(active)body+=line(x,y,x,bottom,purple,'stroke-dasharray="3 3"')+`<circle cx="${x}" cy="${y}" r="13" fill="var(--band)"/>`;
      body+=`<circle cx="${x}" cy="${y}" r="${active?7:5.5}" fill="${purple}" stroke="var(--paper)" stroke-width="1.5"/><circle data-point="${i+1}" cx="${x}" cy="${y}" r="14" fill="transparent"/>`;
    });
    const eq=`ŷ = ${fmt(slope)}x ${intercept<0?"−":"+"} ${fmt(Math.abs(intercept))}`;
    const rtxt=r===null?"정의되지 않음":fmt(r,3);
    const simple=level===1||level===2&&id==="regression";
    const outcome=simple?(Math.abs(slope)<.001?"선이 수평이에요.":slope>0?"오른쪽으로 갈수록 선이 올라가요.":"오른쪽으로 갈수록 선이 내려가요."):
      id==="correlation"?"상관계수 <b>r = "+rtxt+"</b>":"회귀식 <b>"+eq+"</b>";
    return {svg:graphic(w,body,"산점도, 상관계수 "+rtxt+", "+eq),legend:[[level===1?"친구의 기록":"관측값","dot"],...(s.c?[[level===1?"예상선":"회귀선","teal"]]:[])],
      hint:(simple&&!s.c?"":outcome+" ")+"점을 위아래로 끌어 변화를 확인하세요."};
  }
  function draw(id,level,cfg,s,w) {
    id=reuse[id]||id;
    if(cfg.extra)return Examples.draw(id,level,s,w,{graphic,frame,line,label,fmt});
    if(cfg.key==="blocks"||cfg.key==="center")return blocks(id,s,w);
    if(cfg.key==="scatter")return dots(id,level,s,w);
    if(id==="clt")return coin(s,w);
    return density(id,level,s,w);
  }
  return {spec,clean,draw,basePoints,fit,variance,binomial,gaussian,fmt,clamp};
})();
if (typeof module!=="undefined") module.exports=Labs;
