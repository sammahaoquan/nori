const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const student={files:[],recent:[],attempts:[],mistakes:[],plan:[]}
const ctx={student}
const {buildSchedule,today,plus,dateAt}=vm.runInNewContext(['library','schedule'].map(f=>fs.readFileSync('public/src/'+f+'.js','utf8')).join('\n')+';({buildSchedule,today,plus,dateAt})',ctx)
const start=today(),p={days:[0,1,2,3,4],exam:plus(start,14),topic:5,minutes:15,sources:[]}
const plan=buildSchedule(p)
assert.equal(plan.length,10)
assert.equal(plan[0].topic,5)
assert.ok(plan.every(s=>s.date>=start&&s.date<p.exam&&s.minutes<=15&&p.days.includes(dateAt(s.date).getDay())))
student.files.push({topic:4,id:'worksheet',marked:true,name:'Paper 1'})
p.sources=['worksheet']
assert.equal(buildSchedule(p)[0].topic,4)
student.attempts.push({topic:7,format:0,ok:false,id:'1'},{topic:7,format:0,ok:false,id:'2'})
assert.equal(buildSchedule(p)[0].topic,7)
student.attempts.push({topic:7,format:0,ok:true,id:'3'},{topic:7,format:0,ok:true,id:'4'})
assert.equal(buildSchedule(p)[0].topic,4)
student.plan=plan
plan[0].done=true
plan[1].edited=true
plan[1].topic=12
const next=buildSchedule(p)
assert.deepEqual(next.slice(0,2),plan.slice(0,2))
assert.ok(new Set(next.map(x=>x.date)).size===next.length)
assert.throws(()=>buildSchedule({...p,exam:start}))
assert.throws(()=>buildSchedule({...p,days:[]}))
assert.throws(()=>buildSchedule({...p,minutes:5}))
console.log('Planner dates, limits, ranking, spacing, edits and completion passed.')
