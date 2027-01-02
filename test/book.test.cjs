const {test}=require('node:test');
const assert=require('node:assert/strict');
const {studentFit,cost}=require('../docs/book.js');

test("Both loss minima and every slider step agree with the worked example",()=>{
  assert.deepEqual(cost(56),{abs:37,squares:905});
  assert.deepEqual(cost(63),{abs:44,squares:758});
  for(let n=40;n<=90;n++){
    assert.equal(cost(n).squares,758+3*(n-63)**2);
    assert.equal(cost(n).abs===37,n===56);
  }
});
test("Nested regressions reproduce all score rows and normal equations",()=>{
  for(const [mode,total,columns] of [['mean',436,0],['hours',36,1],['both',12,2]]){
    const fit=studentFit(mode);
    assert.equal(fit.rows.length,6);
    assert.equal(fit.total,total);
    assert.equal(fit.rows.reduce((sum,row)=>sum+row[4],0),0);
    for(const [,,y,pred,e,sq] of fit.rows){
      assert.equal(y-pred,e);
      assert.equal(sq,e**2);
    }
    for(let j=0;j<columns;j++){
      assert.equal(fit.rows.reduce((sum,row)=>sum+row[j]*row[4],0),0);
    }
  }
});
