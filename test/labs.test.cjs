const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const {spec,clean,draw,fit,variance,binomial,gaussian}=require("../docs/plots.js");
const chapters=JSON.parse(fs.readFileSync(new URL("../content/index.json",require("node:url").pathToFileURL(__filename))));
const close=(a,b,tol=1e-10)=>assert(Math.abs(a-b)<tol, a+" != "+b);
test("Thirty blocks are conserved and population SD is correct",()=>{
  for(let d=0;d<=6;d++){
    const data=[6-d,6,6,6,6+d];
    assert.equal(data.reduce((x,y)=>x+y),30);
    close(variance(data),2*d*d/5);
    const cfg=spec("sd",1);
    const view=draw("sd",1,cfg,clean(cfg,{a:d}),300);
    assert.equal(view.svg.match(/<rect /g).length,30);
    assert(view.hint.includes(String(Number(Math.sqrt(2*d*d/5).toFixed(2)))));
  }
});
test("Binomial masses sum to one and have the expected first moment",()=>{
  for(let n=1;n<=60;n++) for(let p=10;p<=90;p+=5){
    const mass=binomial(n,p/100);
    close(mass.reduce((sum,x)=>sum+x,0),1);
    close(mass.reduce((sum,x,i)=>sum+x*i,0),n*p/100);
  }
});
test("Normal probability between the two handles is independent of scale",()=>{
  for(const s of [.6,1.2,3]){
    let prob=0;
    for(let i=0;i<2000;i++) prob+=gaussian(3-s+s*(i+.5)/1000,3,s)*s/1000;
    close(prob,.682689492,.000001);
  }
});
test("Linear fit handles negative, positive and constant series",()=>{
  const positive=fit([3,5,7,9]);
  close(positive.slope,2);close(positive.intercept,1);close(positive.r,1);
  close(fit([30,20,10]).r,-1);assert.equal(fit([5,5,5]).r,null);
});
test("No non-finite chart coordinates or unexpanded placeholders",()=>{
  for(const id of Object.values(chapters).flat())for(let level=1;level<=5;level++){
    const cfg=spec(id,level);
    for (const args of [{},{a:-100,b:-100},{a:1000,b:1000},{a:1,b:5,c:0},{a:"NaN",b:"bad",points:[Infinity]}]){
      const result=draw(id,level,cfg,clean(cfg,args),260);
      assert.doesNotMatch(result.svg+result.hint,/NaN|Infinity|undefined|\$\{/);
      assert(result.svg.includes('role="img"'));
    }
  }
});
