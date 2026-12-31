"use strict";
const WikiExamples=(()=>{
  const blue="var(--violet)",gray="var(--muted)",ink="var(--ink)",pale="var(--light)",axis="var(--axis)";
  const between=(id,...keys)=>keys.includes(id);
  const images=["공","상자"];
  const words=["고양이가","공을","쫓았다"];
  const steps=["찾기","다가가기","집기","옮기기","놓기"];
  function spec(id,l){
    const config=(key,title,ranges)=>({key,title,ranges,extra:true});
    if(between(id,"regress","multiple"))return config(id,"공부 시간과 시험 점수",[
      ["공부 시간",0,8,.5,5,"시간"],id==="multiple"?["연습 횟수",0,5,1,2,"회"]:["점수의 흩어짐",1,3,1,2,"",["작게","보통","크게"]]]);
    if(between(id,"estimation","learning"))return config("coinfit",id==="estimation"?"같은 기록에서 가장 큰 우도":"같은 기록에서 가장 작은 손실",
      [["앞면 횟수",1,9,1,7,"회"],["예상 확률",1,99,1,50,"%"]]);
    if(between(id,"machine","generalization"))return config("testcoin","연습과 새 기록의 차이",[["연습 기록의 앞면",1,9,1,7,"회"],["새 기록의 앞면",1,9,1,4,"회"]]);
    if(id==="deep")return config(id,"한 뉴런의 입력과 출력",[["꺾이는 위치",-2,2,.5,0],["기울기",.5,2,.1,1.2]]);
    if(between(id,"rnn","attention","transformer"))return config("focus","어떤 단어를 더 참고할까?",[["참고할 단어",1,3,1,2,"",words],["선택한 단어의 점수",0,5,.1,2]]);
    if(id==="gpt")return config(id,"다음 말의 확률",[["문장의 시작",1,2,1,1,"",["비가 와서","눈이 와서"]],["온도",.2,2,.1,1]]);
    if(between(id,"vision","vit"))return config("patch","한 장의 그림을 패치로 나누기",[["한 변의 조각 수",2,12,1,4,"칸"],["선택한 위치",0,100,.1,35,"%"]]);
    if(id==="cbam")return config(id,"한 채널에서 위치 강조하기",[["채널 가중치",0,100,1,85,"%"],["강조할 열",1,8,1,5,"열"]]);
    if(between(id,"multimodal","vlm","vla"))return config(id==="vla"?"robot":"objects",id==="vla"?"지시를 행동으로 바꾸기":"그림과 질문 연결하기",[
      ["찾을 물건",1,2,1,1,"",images],id==="vla"?["동작 단계",1,5,1,1,"",steps]:["왼쪽 물건",1,2,1,1,"",images]]);
    return null;
  }
  const loss=(p,q)=>-q*Math.log(p)-(1-q)*Math.log1p(-p);
  function draw(id,l,s,w,tools){
    const {graphic,frame,line,label,fmt}=tools;
    const dot=(x,y,r=4,c=blue,attr="")=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${attr}/>`;
    const rect=(x,y,width,height,c,attr="")=>`<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${c}" ${attr}/>`;
    const text=(x,y,t)=>label(x,y,t,ink,"middle",'font-size="14" font-weight="600"');
    const result=(hint,desc,legend=[],axis="")=>({svg:graphic(w,body,desc),legend,hint,axis});
    let body="";
    if(between(id,"regress","multiple")){
      const multi=id==="multiple";
      const {X,Y,grid,ticks}=frame(w,0,8,100,5,32,18);
      const extra=multi?2*s.b:0,score=x=>40+5*x+extra;
      body=grid+ticks([0,1,2,3,4,5,6,7,8],x=>x+"h");
      if(!multi){
        // Paired deviations preserve the conditional mean at each study time.
        [.2,.65,.45,.8,.35,.6,.5,.75,.28].forEach((d,x)=>{
          for(const sign of [-1,1])body+=dot(X(x),Y(score(x)+sign*d*s.b*8),4.2,"var(--faint)",'opacity=".83"');
        });
      }else body+=line(X(0),Y(40),X(8),Y(80),gray,'stroke-width="1.8" stroke-dasharray="5 4"');
      const px=X(s.a),py=Y(score(s.a));
      body+=line(X(0),Y(score(0)),X(8),Y(score(8)),blue,'stroke-width="2.6"')+
        line(px,Y(0),px,py,blue,'stroke-dasharray="4 4"')+line(X(0),py,px,py,blue,'stroke-dasharray="4 4"')+
        dot(px,py,11,"var(--band)")+dot(px,py,5,blue,'stroke="var(--paper)" stroke-width="2"');
      const bx=Math.max(61,Math.min(w-33,px));
      body+=rect(bx-30,py-42,60,27,ink,'rx="6"')+label(bx,py-24,fmt(score(s.a))+"점","var(--paper)","middle",'font-weight="650"')+dot(px,py,15,"transparent",'data-xdrag="1"');
      const desc=`${s.a}시간 공부${multi?"하고 "+s.b+"회 연습":""}했을 때 예상 점수는 <b>${fmt(score(s.a))}점</b>입니다.`;
      return result(desc+(multi?" 연습 횟수를 바꿔 두 직선을 비교해 보세요.":" 같은 시간에도 실제 점수는 다를 수 있어요."),"예시 자료, 공부 시간과 예상 점수 "+score(s.a)+"점",[[multi?"현재 예측":"예측선","solid"],[multi?"연습 0회":"학생별 예시 점수",multi?"ref":"sample"]],"점수");
    }
    if(between(id,"estimation","learning","generalization","machine")){
      const mle=id==="estimation",test=between(id,"machine","generalization");
      const q=s.a/10,p=test?q:s.b/100,other=s.b/10;
      const {X,Y,grid,ticks}=frame(w,0,1,mle?1:4.5,mle?4:3,38,20);
      body=grid+ticks([0,.25,.5,.75,1],v=>v*100+"%");
      const f=(x,r)=>mle?Math.exp(10*(loss(r,r)-loss(x,r))):loss(x,r);
      function plot(r,dashed=false){
        let d="";
        for(let i=1;i<=199;i++)d+=(i===1?"M":"L")+X(i/200).toFixed(2)+","+Y(Math.min(4.5,f(i/200,r))).toFixed(2);
        return `<path fill="none" d="${d}" stroke="${dashed?gray:blue}" stroke-width="${dashed?2:2.6}" ${dashed?'stroke-dasharray="5 5"':""}/>`;
      }
      if(test)body+=plot(other,true);
      body+=plot(q)+line(X(q),Y(0),X(q),Y(f(q,q)),blue,'stroke-dasharray="4 4"')+dot(X(q),Y(f(q,q)),5);
      body+=label(X(q),Y(f(q,q))-10,fmt(q*100)+"%",blue,"middle",'font-weight="600"');
      const y=Y(test?f(q,other):f(p,q));
      body+=dot(X(p),y,5,"var(--paper)",'stroke="var(--ink)" stroke-width="2"');
      const lab=l===1?(mle?"상대 점수":"평균 벌점"):mle?"상대우도":"평균 손실";
      const hint=test?`예측을 <b>${q*100}%</b>로 고정하면 연습 손실은 <b>${fmt(loss(q,q),3)}</b>, 새 기록의 손실은 <b>${fmt(loss(q,other),3)}</b>입니다.`:
        `10번 중 앞면이 ${s.a}번이면 <b>${q*100}%</b>에서 ${mle?"우도가 가장 큽니다":"손실이 가장 작습니다"}. 지금 고른 ${s.b}%의 ${lab}는 <b>${fmt(f(p,q),3)}</b>입니다.`;
      return result(hint,"가로축 앞면 예측 확률, "+lab+", 최적 예측 "+q,[[test?"연습 손실":lab,"solid"],[test?"새 기록":"선택한 확률",test?"ref":"ring"]],"각 10회");
    }
    if(id==="deep"){
      const {X,Y,grid,ticks}=frame(w,-3,3,10,5);
      body=grid+ticks([-3,-2,-1,0,1,2,3])+line(X(0),Y(0),X(0),Y(10),axis);
      body+=line(X(-3),Y(0),X(s.a),Y(0),blue,'stroke-width="3"')+line(X(s.a),Y(0),X(3),Y((3-s.a)*s.b),blue,'stroke-width="3"')+dot(X(s.a),Y(0),5);
      return result(`입력이 <b>${fmt(s.a)}</b> 이하이면 출력이 0이에요. 그 뒤로는 입력이 1 늘 때 출력이 ${s.b} 늘어요.`,"ReLU 함수의 꺾이는 위치 "+s.a,[["입력에 따른 출력","solid"]]);
    }
    if(between(id,"attention","rnn","transformer","gpt")){
      const gpt=id==="gpt";
      const options=gpt?(s.a===1?["폈다","접었다","잃었다"]:["만들었다","녹였다","보았다"]):words;
      const scores=gpt?[2.6/s.b,1.3/s.b,0]:words.map((_,i)=>i===s.a-1?s.b:0);
      const exp=scores.map(Math.exp),total=exp.reduce((a,b)=>a+b),probs=exp.map(x=>x/total);
      const sentence=gpt?(s.a===1?"비가 와서 우산을 …":"눈이 와서 눈사람을 …"):"고양이가 공을 쫓았다";
      body=text(w/2,31,sentence);
      probs.forEach((p,i)=>{
        const y=66+i*57,bar=w-137;
        body+=label(65,y+14,options[i],ink,"end")+rect(77,y,bar,20,"var(--hover)",'rx="4"')+rect(77,y,bar*p,20,blue,'rx="4"')+label(w-2,y+14,fmt(100*p,1)+"%",ink,"end");
      });
      const pick=gpt?0:s.a-1;
      return result(gpt?`예시 모델에서 ‘${options[0]}’의 확률은 <b>${fmt(probs[0]*100,1)}%</b>입니다. 온도를 높이면 세 후보의 확률이 비슷해져요.`:
        `예시에서 ‘${options[pick]}’에 주는 가중치는 <b>${fmt(probs[pick]*100,1)}%</b>예요. 세 점수가 같으면 각 단어를 똑같이 참고해요.`,
        options.map((k,i)=>k+" "+fmt(probs[i]*100,1)+"%").join(", "),[[gpt?"후보별 확률 · 가상 점수":"단어별 가중치 · 예시 점수","solid"]]);
    }
    if(between(id,"vision","vit","cbam")){
      const mask=id==="cbam",n=mask?8:s.a,side=Math.min(210,w-19),cell=side/n,x=(w-side)/2,y=(242-side)/2;
      const mark=Math.min(n*n-1,Math.floor(s.b/100*n*n));
      const h=side;
      if(!mask)body+=`<g transform="translate(${x} ${y}) scale(${h/200})"><rect width="200" height="200" fill="var(--light)"/><circle cx="147" cy="45" r="22" fill="var(--paper)"/><path fill="var(--faint)" d="M0 144L67 49L109 102L137 74L200 145V200H0Z"/><path fill="var(--violet)" d="M0 122L40 84L114 160L163 101L200 129V200H0Z"/><path fill="var(--ink)" opacity=".52" d="M0 163Q110 185 200 146V200H0Z"/></g>`;
      for(let k=0;k<n*n;k++){
        const col=k%n,row=Math.floor(k/n),cx=x+col*cell,cy=y+row*cell;
        const strength=s.a/100*(col===s.b-1?1:.14)*(.55+.45*Math.sin((row+1)*1.8+col)**2);
        body+=rect(cx,cy,cell,cell,mask?blue:"transparent",`fill-opacity="${mask?strength:1}" stroke="var(--paper)" stroke-opacity=".82" stroke-width="1"${mask?"":' data-patch="'+k+'"'}`);
      }
      if(!mask)body+=rect(x+mark%n*cell+1,y+Math.floor(mark/n)*cell+1,cell-2,cell-2,"none",'stroke="var(--ink)" stroke-width="2.5" pointer-events="none"');
      return result(mask?`${s.b}번째 열을 강조했어요. 채널 가중치를 줄이면 <b>지도 전체</b>가 함께 옅어져요.`:
        `${n} × ${n} = <b>${n*n}개</b>의 패치 중 ${mark+1}번째를 골랐어요.${l>2?" 패치 간 점수는 "+(n**4).toLocaleString("ko-KR")+"개입니다.":""}`,mask?"특징 지도에서 강조한 열 "+s.b:"이미지 패치 "+n*n+"개",[[mask?"마스크 적용 후 특징값":"이미지 패치","solid"]]);
    }
    const robot=id==="vla",which=s.a-1,left=robot?0:s.b-1,place=[.19*w,.49*w,.82*w];
    const target=which===left?0:1,step=robot?s.b:0;
    const objX=step>=4?place[2]:place[target],objY=step===3||step===4?115:176;
    body=text(w/2,24,robot?(which?"상자를":"공을")+" 받침대로 옮겨 줘":(which?"상자는":"공은")+" 어디에 있을까?");
    body+=line(10,194,w-10,194,axis,'stroke-width="2"');
    for(const [i,name] of images.entries()){
      const tx=which===i?objX:place[left===i?0:1],ty=which===i?objY:176;
      body+=i===0?dot(tx,ty,17,blue):rect(tx-17,ty-17,34,34,gray,'rx="3"');
      if(which===i)body+=rect(tx-23,ty-23,46,46,"none",'stroke="var(--strong)" stroke-dasharray="3 3" rx="5"');
      body+=label(tx,222,name,ink);
    }
    if(robot){
      const gx=step===1?w/2:objX,gy=step===1?88:step===2||step===5?149:objY-11;
      body+=line(place[2]-26,193,place[2]+26,193,blue,'stroke-width="5"')+line(18,50,w-18,50,axis,'stroke-width="5"')+line(gx,50,gx,gy-20,gray,'stroke-width="5"');
      body+=`<path d="M${gx-21} ${gy+8}v-13l14-14h14l14 14v13" fill="none" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>`;
      if(step<4)body+=label(place[2],222,"받침대");
    }
    return result(robot?`<b>${step} / 5 · ${steps[step-1]}</b>　${["지시한 물체를 찾았어요.","집게를 물체 위로 옮겼어요.","집게로 잡아 위로 들었어요.","받침대 위로 이동했어요.","받침대 위에 물체를 놓았어요."][step-1]}`:`${images[which]}${which?"는":"은"} <b>${target?"오른쪽":"왼쪽"}</b>에 있어요. 지시하거나 보여 주는 물건을 바꿔 보세요.`,
      images[left]+" 왼쪽에서 시작, "+(robot?steps[step-1]:"질문 대상 "+images[which]),[[robot?"규칙 기반 동작 예시":"규칙 기반 위치 찾기","solid"]]);
  }
  return {spec,draw,loss};
})();
if(typeof module!=="undefined")module.exports=WikiExamples;
