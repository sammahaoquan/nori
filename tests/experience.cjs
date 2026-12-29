
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const student={tier:0,files:[],attempts:[],sets:[],mistakes:[],recent:[],plan:[]}
const context={student,views:{lesson(){}},actions:{}}
const api=vm.runInNewContext(['library','curriculum','schedule','experience'].map(f=>fs.readFileSync('public/src/'+f+'.js','utf8')).join('\n')+';({maths,exercise,accessibleTopics,suggestTopics,recordReview,evidenceFor,ranking,today,plus,buildSchedule})',context)
assert.equal(api.maths.length,44)
assert.equal(api.accessibleTopics().length,36)
student.tier=1;assert.equal(api.accessibleTopics().length,44)
assert.equal(api.suggestTopics({struggles:'simultaneous equations'})[0].id,24)
for(const t of api.maths)for(let level=0;level<3;level++)for(let n=0;n<100;n++){
 const q=api.exercise(t.id,level,n);assert.ok(Number.isFinite(q.answer));assert.ok(q.q&&q.why)
}
const set={topic:5,format:0,items:Array.from({length:3},()=>({attempt:{ok:true,hint:false}}))}
api.recordReview(set)
assert.equal(student.reviewMemory[5].interval,3)
assert.equal(student.reviewMemory[5].due,api.plus(api.today(),3))
api.recordReview(set);assert.equal(student.reviewMemory[5].interval,3)
api.recordReview({...set,reviewedCount:0});assert.equal(student.reviewMemory[5].interval,6)
api.recordReview({topic:5,format:1,items:[{attempt:{ok:false}}]});assert.equal(student.reviewMemory[5].interval,1)
student.confidence={5:3};assert.equal(api.evidenceFor(5),'More practice needed')
student.files=[{id:'notes',topic:5,name:'Algebra',outline:[{topic:24}]}]
const prefs={sources:['notes'],topic:0,minutes:20,exam:'',days:[0,1,2,3,4,5,6]}
assert.ok(api.ranking(prefs).find(x=>x.topic===24).source==='notes')
const plan=api.buildSchedule(prefs)
assert.ok(!plan.some(x=>x.topic===5&&x.date<student.reviewMemory[5].due))
student.tier=0
assert.ok(api.buildSchedule(prefs).every(x=>!api.maths[x.topic].higher))
console.log('44-topic catalogue, tier filtering, recommendations, confidence separation, note outline and adaptive review tests passed.')
