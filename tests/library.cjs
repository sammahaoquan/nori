const {readFileSync}=require('node:fs')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const sandbox={student:{sets:[]}}
const {maths,exercise,detectTopic,freshItem}=vm.runInNewContext(readFileSync('public/src/library.js','utf8')+';({maths,exercise,detectTopic,freshItem})',sandbox)
const expected=[
 (a,p)=>a*(100+p)/100,(a,p)=>a*(100-p)/100,(a,b,c)=>c*a/b,
 (a,b,c)=>a*c/(b+c),(a,b,c)=>a*b*c/100,(a,b,c)=>(c-b)/a,
 (a,b)=>a*b,(a,b,c)=>a*b+c,(a,b,c)=>c+b-a,(m,c,x)=>m*x-c,
 (a,b)=>180-a-b,(a,b)=>a*b,(a,b)=>a*b/2,r=>r*2,(a,b,c)=>a*b*c,
 (a,b,c)=>(a+b+c)/3,(...v)=>Math.max(...v)-Math.min(...v),a=>100-a,(a,b)=>a*b,(a,b)=>b-a
]
assert.equal(maths.length,20)
for(const t of maths){
 assert.equal(detectTopic(t.title),t.id)
 for(let l=0;l<3;l++){
  const prompts=new Set()
  for(let n=0;n<100;n++){
   const v=exercise(t.id,l,n)
   const nums=v.q.match(/\d+/g).map(Number)
   assert.equal(v.answer,expected[t.id](...nums),v.q)
   assert.ok(!prompts.has(v.q),v.q)
   prompts.add(v.q)
   if(t.id===17)assert.ok(v.answer>=0&&v.answer<=100)
   if(t.id===10)assert.ok(v.answer>0&&v.answer<180)
  }
  const set=[]
  for(let i=0;i<8;i++){
   const item=freshItem(t.id,l,0,set)
   if(i%2===0){assert.equal(new Set(item.options).size,4);assert.ok(item.options.includes(item.answer))}
   set.push(item)
  }
 }
}
console.log('20 topics, 6,000 numeric answers, per-level uniqueness and multiple-choice checks passed.')
