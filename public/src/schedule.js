
const isoDate=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
const today=()=>isoDate(new Date())
const dateAt=s=>new Date(s+'T12:00:00')
function plus(s,n){const d=dateAt(s);d.setDate(d.getDate()+n);return isoDate(d)}
const pretty=s=>dateAt(s).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'})
const shortDay=s=>s===today()?'Today':pretty(s)
const pending=()=>student.plan.find(x=>!x.done&&x.date>=today())||student.plan.find(x=>!x.done)
const modeLabel=x=>`${modes[x.mode]} · ${x.minutes} min`
let draft,proposal,selectedDay,weekStart,edit
function ranking(p){
 const scores=new Map()
 function add(topic,points,reason,mode,source=null){
  let v=scores.get(topic)||{topic,points:0,weight:0}
  v.points+=points
  if(points>v.weight)Object.assign(v,{reason,mode,source,weight:points})
  scores.set(topic,v)
 }
 const files=student.files.filter(f=>p.sources.includes(f.id))
 for(const f of files)for(const id of new Set([f.topic,...(f.outline||[]).map(x=>x.topic)]))add(id,f.marked?13:6,f.marked?'Confirmed mistake on '+f.name:'From '+f.name,f.marked?0:2,f.id)
 for(const m of student.mistakes)if(!m.source)add(m.topic,8,'Saved quiz mistake',0)
 for(const t of maths){
  const memory=student.reviewMemory?.[t.id]
  if(memory?.due<=today())add(t.id,16,'Review due after your last practice',0)
  if(student.confidence?.[t.id]===1)add(t.id,5,'You marked this as needing work',0)
  const rec=student.attempts.filter(x=>x.topic===t.id).slice(-8)
  const quiz=rec.filter(x=>x.format===0&&!x.skip)
  const latest=quiz.slice(-2)
  const missed=quiz.filter(x=>!x.ok).length
  const independent=latest.length===2&&latest.every(x=>x.ok&&!x.hint)&&latest[0].id!==latest[1].id
  if(missed&&!independent)add(t.id,missed>1?20:7,missed>1?`${missed} recent quiz mistakes`:'Missed in a recent quiz',0)
  else if(!independent&&latest.some(x=>x.hint))add(t.id,5,'Try it without a hint',0)
  if(rec.filter(x=>x.format===1).at(-1)?.ok===false)add(t.id,10,'Card marked for review',1)
  if(independent&&scores.has(t.id))scores.get(t.id).points*=0.2
 }
 if(!scores.has(p.topic))add(p.topic,4,'Your chosen topic',2)
 for(const id of student.recent)if(!scores.has(id))add(id,2,'Recently studied',1)
 for(const t of maths)if(!scores.has(t.id))add(t.id,1,'Edexcel Maths A · '+t.chapter,2)
 return [...scores.values()].filter(x=>student.tier===1||!maths[x.topic].higher).sort((a,b)=>b.points-a.points)
}
function buildSchedule(p){
 const start=today(),end=p.exam||plus(start,7)
 if(end<=start||end>plus(start,731))throw Error('Choose a future exam within two years, or leave it blank.')
 if(!p.days.length)throw Error('Pick at least one study day.')
 const keep=student.plan.filter(x=>x.done||x.edited)
 if(keep.some(x=>!x.done&&(x.date>=end||x.minutes>p.minutes||!p.days.includes(dateAt(x.date).getDay()))))
  throw Error('An edited session conflicts with these settings. Adjust it first or keep its day and time available.')
 const priority=ranking(p),output=[...keep]
  const nextDue=new Map(priority.map(x=>[x.topic,student.reviewMemory?.[x.topic]?.due||start]))
 for(let d=start;d<end;d=plus(d,1)){
  if(!p.days.includes(dateAt(d).getDay())||keep.some(x=>x.date===d))continue
  const eligible=priority.filter(x=>nextDue.get(x.topic)<=d)
  if(!eligible.length)continue
  const item=eligible[0]
  nextDue.set(item.topic,plus(d,student.reviewMemory?.[item.topic]?.interval||3))
  const repeated=output.some(x=>x.topic===item.topic)
  const mode=repeated?0:item.mode
  const reason=repeated?'Spaced review · '+item.reason:item.reason
  output.push({date:d,topic:item.topic,source:item.source,mode,minutes:Math.min(p.minutes,[20,10,15][mode]),time:'16:30',reason})
 }
 if(!output.some(x=>x.date>=start&&x.date<end))throw Error('Choose a study day before the exam.')
 return output.sort((a,b)=>a.date.localeCompare(b.date))
}
function configure(source){
 const def={topic:student.topic,minutes:20,days:[0,1,2,3,4].map(n=>dateAt(plus(today(),n)).getDay()),sources:student.files.map(x=>x.id),exam:student.exam}
 draft=structuredClone(student.prefs||def)
 if(source){draft.sources=[source];draft.topic=fileById(source).topic}
 if(draft.exam<=today())draft.exam=''
 show('builder')
}
function showWeek(preview=false){
 const list=preview?proposal:student.plan
 weekStart=list.find(x=>!x.done&&x.date>=today())?.date||list.at(-1)?.date||today()
 if(weekStart>=today()&&weekStart<plus(today(),7))weekStart=today()
 show(preview?'preview':'plan')
}
function planView(preview){
 const plan=preview?proposal:student.plan
 if(!plan.length)return region('slim',back('progress','Progress')+title('Your revision plan','Choose your study days and a daily time limit. Nori uses your selected schoolwork, recent practice and maths level.')+tools(B('configure','Create plan','btn','CalendarDays')))
 const end=plus(weekStart,7),week=plan.filter(x=>x.date>=weekStart&&x.date<end)
 const nav=wrap('weeknav',B('week:-1','','icon','ChevronLeft','',`aria-label="Previous week" ${plan[0].date>=weekStart?'disabled':''}`)+B('week:1','','icon','ChevronRight','',`aria-label="Next week" ${plan.at(-1).date<end?'disabled':''}`))
 const exam=(preview?draft:student.prefs)?.exam
 const heading=two(wrap('grow',title(preview?'Review your plan':'Your revision plan',exam?'Exam on '+pretty(exam):'A week at a time · '+profileText())),preview?jump('builder','Edit settings','outline mini'):B('configure','Plan settings','outline mini','SlidersHorizontal'),'titlebar')
 const rows=week.map(x=>{
  const d=dateAt(x.date),text=topics[x.topic]
  const date=`<span class="caldate">${x.date===today()?'Today':d.toLocaleDateString('en-GB',{weekday:'short'})}<b>${d.getDate()}</b></span>`
  const old=student.plan.find(o=>o.date===x.date)
  const reason=preview&&old&&old.topic!==x.topic?`Replaces ${topics[old.topic]} · ${x.reason}`:x.reason
  const body=date+`<span class="grow"><span class="round">${text}</span><small>${esc(reason)}</small></span><span class="sessiontype">${modeLabel(x)}</span><span class="slotstatus">${x.done?tag('Done','green','Check'):preview?'':icon('ChevronRight')}</span>`
  return wrap('agendaRow '+(x.date===today()?'today ':'')+(x.done?'finished':''),preview?wrap('slot',body):B('session:'+x.date,body,'slot')+(x.date===today()&&!x.done?B('launch:'+x.date,'Start','btn mini','','ArrowRight'):''))
 }).join('')
 return region('flow planner weekplan',(preview?'':back('progress','Progress'))+heading+two(wrap('row',`<h2>${pretty(weekStart)}</h2>`+nav),wrap('small',`${week.filter(x=>x.done).length} of ${week.length} complete`),'weekline')+wrap('view-switch', ['agenda','calendar','board'].map(k=>B('layout:'+k,k[0].toUpperCase()+k.slice(1),planLayout===k?'pale mini':'outline mini','','',`aria-pressed="${planLayout===k}"`)).join(''))+(planLayout==='agenda'?wrap('agenda',rows||sub('No sessions this week.')):alternativePlan(week,preview))+
 (preview?tools(B('accept','Use this plan','btn','Check')+B('discard',student.plan.length?'Keep my plan':'Cancel','txt')):tools(B('suggest','Suggest changes','txt','RefreshCw'))))
}
const sessionFor=d=>student.plan.find(x=>x.date===d)
const scheduleViews={
 plan:()=>planView(false),preview:()=>planView(true),
 builder(){
  const files=student.files.map(f=>`<label class="pickfile"><input type="checkbox" name="sources" value="${f.id}" ${draft.sources.includes(f.id)?'checked':''}>${esc(f.name)} · ${topics[f.topic]}</label>`).join('')
  const days=[1,2,3,4,5,6,0].map(i=>`<label><input type="checkbox" name="days" value="${i}" ${draft.days.includes(i)?'checked':''}><span>${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][i]}</span></label>`).join('')
  return region('slim planner',back('progress','Progress')+title('Plan your revision',profileText())+wrap('fields',select('focus','Starting topic',topics,draft.topic)+(files?field('Include schoolwork',wrap('sources',files)):'')+field('Study days each week',wrap('daygrid localdays',days))+wrap('pair prefs',select('minutes','Minutes per day',[10,15,20,30],[10,15,20,30].indexOf(draft.minutes))+input('exam','Exam date (optional)',draft.exam,'date',`min="${plus(today(),1)}"`)))+wrap('footplan','Nori uses saved topics and practice results. Your edits and completed sessions stay in place.')+tools(B('generate','Preview plan','btn','','ArrowRight')+jump('upload','Add schoolwork','txt','Plus')))
 },
 session(){
  const a=sessionFor(selectedDay),f=fileById(a.source)
  return region('slim',back('plan','Revision plan')+kicker(pretty(a.date)+' · '+a.time,'CalendarDays')+title(topics[a.topic],modeLabel(a))+wrap('panel mt',kicker('Why this session?')+sub(esc(a.reason))+(f?B('source:'+f.id,esc(f.name),'txt mt','FileText'):''))
   +(a.done?tag('Completed','green'):tools(B('launch:'+a.date,'Start session','btn','','ArrowRight')+jump('edit','Edit session')+B('done:'+a.date,'Mark complete','txt','Check'))))
 },
 edit(){
  const x=sessionFor(selectedDay)
  return region('slim',back('session','Session')+title('Edit session')+wrap('fields',select('topic','Topic',topics,x.topic)+select('mode','Activity',modes,x.mode)+wrap('pair prefs',input('date','Date',x.date,'date',`min="${today()}"`)+input('time','Start time',x.time,'time'))+input('duration','Minutes',x.minutes,'number',`min="1" max="${student.prefs.minutes}"`))+tools(B('saveSession','Save changes')))
 }
}
const scheduleActions={
 configure,suggest(){draft=structuredClone(student.prefs);draft.sources=student.files.map(x=>x.id);proposal=buildSchedule(draft);showWeek(true)},
 generate(){
  draft={topic:num('focus'),sources:all('[name=sources]:checked').map(x=>x.value),days:all('[name=days]:checked').map(x=>+x.value),minutes:[10,15,20,30][num('minutes')],exam:value('exam')}
  proposal=buildSchedule(draft);showWeek(true)
 },
 async accept(){student.plan=proposal;student.prefs=draft;student.exam=draft.exam;await commit();showWeek()},
 discard(){student.plan.length?showWeek():show('progress')},
 week(i){weekStart=plus(weekStart,+i*7);show(page)},
 session(date){selectedDay=date;show('session')},
 async done(date){sessionFor(date).done=true;await commit();showWeek()},
 async saveSession(){
  const x=sessionFor(selectedDay),date=value('date'),time=value('time')
  if(!date||!time||date<today()||date>=(student.exam||plus(today(),7))||!student.prefs.days.includes(dateAt(date).getDay()))throw Error('Choose an available study day within your plan and enter a start time.')
  if(!Number.isInteger(num('duration'))||num('duration')<1||num('duration')>student.prefs.minutes)throw Error('Stay within your daily time limit.')
  const swap=sessionFor(date)
  if(swap&&swap!==x){
   if(swap.done||swap.edited||x.date<today())throw Error('That date is already reserved.')
   swap.date=x.date
  }
  if(x.topic!==num('topic'))x.source=null
  Object.assign(x,{date,time,mode:num('mode'),topic:num('topic'),minutes:num('duration'),edited:true,reason:'Edited by you'})
  student.plan.sort((a,b)=>a.date.localeCompare(b.date))
  await commit();weekStart=date;show('plan')
 },
 async launch(date){
  const a=sessionFor(date)
  if(a.mode===2)return lesson(a.topic,a.source,date)
  const saved=student.sets.find(x=>x.date===date&&!x.finished&&x.topic===a.topic&&x.format===a.mode)
  if(saved)return openSet(saved.id)
  await createSet(a.topic,a.mode,defaultLevel(),a.minutes<15?3:5,date,a.source)
 }
}

