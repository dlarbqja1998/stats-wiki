const test=require("node:test");
const assert=require("node:assert/strict");
const {readFileSync}=require("node:fs");
const {resolve}=require("node:path");
const {runInNewContext}=require("node:vm");
const {loss}=require("../docs/examples.js");
const {pages,groups}=runInNewContext(readFileSync(resolve(__dirname,"../docs/lessons.js"),"utf8")+"\nlibrary");
test("Every relation has a reciprocal explanation and all concepts can be reached",()=>{
  const seen=new Set(["regress"]);
  let count=0;
  for(const id of seen){
    for(const e of pages[id].related) {
      assert(e.why && e.kind);
      assert(pages[e.id].related.some(r=>r.id===id));
      seen.add(e.id);count++;
    }
  }
  assert.equal(seen.size,Object.keys(pages).length);
  console.log(seen.size+" concepts and "+count/2+" unique relationships");
});
test("Cross-listed lessons have one source and meaningful parents",()=>{
  for(const id of ["clt","regress","zscore","attention","vit"]) {
    assert(groups.filter(g=>g.root===id||g.items.includes(id)).length>=2);
    assert.equal(pages[id].levels.length,5);
  }
});
test("MLE agrees with the minimum binary cross entropy for each sample",()=>{
  for(let k=1;k<10;k++){
    const q=k/10;
    for(let i=1;i<100;i++){
      const p=i/100;
      assert(loss(p,q)>=loss(q,q)-1e-12);
      assert(Math.abs(loss(p,q)+(k*Math.log(p)+(10-k)*Math.log1p(-p))/10)<1e-12);
    }
  }
});
