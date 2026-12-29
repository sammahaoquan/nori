
let current,choice=null,revealed=false,topicID,sourceID,lessonDate,settings
function defaultLevel(){return student.tier===1&&student.grade===10?1:0}
async function lesson(id,source=null,date=null){
 topicID=+id;sourceID=source;lessonDate=date
 student.topic=topicID;student.recent=[topicID,...student.recent.filter(x=>x!==topicID)].slice(0,12)
 await commit();show('lesson')
}
function setup(id,format,source=null){settings={id:+id,format:+format,level:defaultLevel(),size:1,source};show('setup')}
function openSet(id){current=student.sets.find(s=>s.id===id);choice=null;revealed=false;show(current.finished?'result':'exercise')}
async function createSet(topic,format,level,count,date=null,source=null){
 const items=[]
 for(let i=0;i<count;i++)items.push(freshItem(topic,level,format,items))
 const set={id:uid(),title:topics[topic],topic,format,level,items,pos:0,date,source}
 student.sets.unshift(set)
 await commit();openSet(set.id)
}
const item=()=>current.items[current.pos]
function quizView(){
 const v=item(),a=v.attempt,card=current.format===1
 const nav=two(back('practice','Practice'),wrap('small',`${card?'Card':'Question'} ${current.pos+1} of ${current.items.length}`))
 const rail=wrap('rail',current.items.map((_,i)=>`<i class="${i<current.pos?'done':i===current.pos?'live':''}"></i>`).join(''))
 const top=two(kicker(topics[current.topic]),B('difficulty',levels[current.level],'switch','SlidersHorizontal'),'mt30')
 if(card)return region('focus',nav+rail+top+B('flip',kicker(revealed?'Answer':'Recall')+wrap('serif',revealed?String(v.answer):v.q)+wrap('small',revealed?v.why:'Tap to reveal the method'),'cardface '+(revealed?'answering':''))+
 (revealed?tools(B('rate:0','Review again','outline','RotateCcw')+B('rate:1','Got it','btn','Check')):tools(B('flip','Flip card','btn','Layers')+B('extra','Add card','txt','Plus'))))
 const picks=v.options?wrap('choices',v.options.map((o,i)=>{
  const chosen=String(o)===(a?a.user:choice)
  return B('pick:'+i,`<span class="key">${'ABCD'[i]}</span>${o}`+(chosen?icon(a&&!a.ok?'X':'Check'):''),'choice '+(a?o===v.answer?'right':chosen?'wrong':'':chosen?'on':''),'','',a?'disabled':'')
 }).join('')):`<input id="number" class="answer" type="text" aria-label="Numerical answer" placeholder="Enter a number" value="${esc(a?.user??choice)}" ${a?'readonly':''}>`
 const feedback=a?wrap('feedback '+(a.ok?'':'bad'),icon(a.ok?'CircleCheck':'Lightbulb')+wrap('',`<strong>${a.ok?'Correct':a.skip?'Skipped':'Check the method'}</strong>${v.why}`)):v.hintUsed?info(v.hint,'Lightbulb'):''
 const left=a?!a.ok&&!a.skip?B('saveMistake',a.saved?'Saved':'Save mistake','txt','Bookmark'):tag(a.skip?'Skipped':a.hint?'Assisted':'Independent'):wrap('line',B('hint','Hint','txt','Lightbulb')+B('skip','Skip','txt'))
 return region('focus',nav+rail+top+wrap('questions',`<h1 class="mainq">${v.q}</h1>`+picks+feedback+two(left,a?B('next',current.pos===current.items.length-1?'See results':'Next question','btn','','ArrowRight'):B('check','Check answer','btn','Check'),'qafoot')))
}
async function record(user,skip=false){
 const q=item()
 if(q.attempt)return
 const ok=!skip&&(current.format?user==='1':Number(user)===q.answer)
 const a={id:q.id,topic:current.topic,format:current.format,level:q.level,user,ok,skip,hint:!!q.hintUsed,at:Date.now(),set:current.id}
 q.attempt=a;student.attempts.push({...a})
 if(current.format)return advance()
 await commit();show('exercise',true)
}
async function advance(){
 if(!item().attempt)return
 choice=null;revealed=false
 if(current.pos+1<current.items.length)current.pos++
 else{
  current.finished=true
  recordReview(current)
  const planned=sessionFor(current.date)
  if(planned&&planned.topic===current.topic&&planned.mode===current.format)planned.done=true
 }
 await commit();show(current.finished?'result':'exercise')
}
function stats(){
 const quiz=student.attempts.filter(x=>!x.format)
 const seen=new Set(),first=quiz.filter(x=>!seen.has(x.id)&&seen.add(x.id))
 const fresh=first.filter(x=>!x.skip)
 const retries=quiz.filter(a=>!a.skip&&student.mistakes.some(m=>m.topic===a.topic&&m.level===a.level&&m.at<a.at&&m.questionId!==a.id))
 const metric=(label,total,value,desc)=>wrap('panel',wrap('round',label)+wrap('num mt10',total?`${value} / ${total}`:'—')+wrap('small mt10',desc))
 return wrap('stats mt',metric('Retry misses',retries.length,retries.filter(a=>!a.ok).length,'Same topic and level after a saved mistake')+metric('Correct without hints',fresh.length,fresh.filter(x=>x.ok&&!x.hint).length,`Fresh questions · ${quiz.filter(x=>x.skip).length} skipped`))
}
const studyViews={
 lesson(){
  const t=maths[topicID],v=exercise(topicID,defaultLevel(),0),f=fileById(sourceID)
  return region('slim',back('home','Learn')+two(kicker(t.chapter),f?B('source:'+f.id,'Notes + syllabus','tag blue','FileText'):tag('From the syllabus'),'barspace')+title(t.title,t.hint)+(f?wrap('mt',info(esc(f.body.slice(0,320)),'FileText')):'')+wrap('worked mt',kicker('Worked example')+wrap('serif',v.q)+sub(v.why))+
   tools(lessonDate?B('done:'+lessonDate,'Finish lesson','btn','Check'):B('practice:0','Try a quiz','btn','','ArrowRight')+B('practice:1','Flashcards','outline','Layers'))+
   wrap('lessonplan',B('lessonPlan',f?'Plan revision from this work':'Plan revision for this topic','txt','CalendarDays')))
 },
 practice(){
  return region('flow',two(wrap('grow',title('Practice','Quizzes and flashcards · Edexcel Maths A')),B('newSet','New set','btn','Plus'),'titlebar')+section('Saved sets')+
   (student.sets.length?sectionList(student.sets.map(x=>two(row('openSet:'+x.id,esc(x.title),`${modes[x.format]} · ${x.finished?'Complete':x.pos+' of '+x.items.length} · ${levels[x.level]}`,tile(x.format?'Layers':'ListChecks',x.format?'blue':'green')),ib('manage:'+x.id,'Ellipsis','Manage set'),'fileline'))):sub('Your first set will appear here. You can stop and return at any time.'))+section('Choose a topic',jump('topics','All topics','txt','','ChevronRight'))+topicCards())
 },
 setup(){
  const d=settings,f=fileById(d.source)
  return region('slim',back('practice','Practice')+title(d.format?'New flashcards':'New quiz')+wrap('fields',select('topic','Topic',topics,d.id)+field('Format',seg('format',modes.slice(0,2),d.format))+field('Difficulty',seg('level',levels,d.level))+field('Set size',seg('size',['3','5','8'],d.size)))+wrap('footplan',f?'Topic from '+esc(f.name)+' · Library practice':'Maths library · No AI requests')+tools(B('begin',d.format?'Start flashcards':'Start quiz','btn','','ArrowRight')))
 },
 exercise:quizView,
 result(){
  const a=current.items.map(x=>x.attempt),n=a.filter(v=>v.ok).length
  const desc=current.format?`${n} known · ${a.length-n} to review`:`${a.filter(v=>v.ok&&!v.hint).length} independent · ${a.filter(v=>v.ok&&v.hint).length} assisted · ${a.filter(v=>v.skip).length} skipped`
  return region('slim',back('practice','Practice')+kicker(esc(current.title))+title(`${modes[current.format]} complete`,desc)+wrap('num mt',`${n} / ${a.length}`)+tools(B(student.plan.length?'suggest':'configure',student.plan.length?'Review plan update':'Plan revision','btn','CalendarDays')+B('extra',current.format?'New card':'New question','txt','Plus')+B('again','Fresh set','txt','RefreshCw'))+section('Review your answers')+current.items.map(x=>`<details><summary>${x.attempt.ok?'✓':x.attempt.skip?'Skipped':'Review'} · ${x.q}</summary>${sub(current.format?x.why:`Your answer was ${esc(x.attempt.user||'skipped')}. ${x.why}`)}</details>`).join(''))
 },
 mistake(){
  const m=student.mistakes.find(x=>x.id===mistakeId),f=fileById(m.source)
  return region('slim',back('progress','Progress')+kicker(topics[m.topic])+title(esc(m.q))+wrap('mt',info(esc(m.reason),'Lightbulb'))+(f?B('source:'+f.id,esc(f.name),'txt mt','FileText'):'')+tools(B('retry','Try a fresh question','btn','','ArrowRight')+B('forget','Remove mistake','txt','Trash2')))
 }
}
let mistakeId
const studyActions={
 lesson,openSet,newSet(){setup(student.topic,0)},practice(n){setup(topicID,n,sourceID)},
 lessonPlan(){configure(sourceID);draft.topic=topicID;show('builder')},
 set(k,n){settings[k]=+n;show('setup',true)},
 begin(){const x=settings;return createSet(x.id,x.format,x.level,[3,5,8][x.size],null,x.source)},
 pick(i){choice=String(item().options[i]);show('exercise',true)},
 async hint(){item().hintUsed=true;await commit();show('exercise',true)},
 check(){
  const v=(item().options?choice:value('number'))?.trim().replace('−','-')
  if(!v||!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(v))throw Error('Select an option or enter a number.')
  return record(v)
 },
 skip(){return record('',true)},next:advance,
 flip(){revealed=!revealed;show('exercise',true)},rate(n){return record(n)},
 saveMistake(){
  if(item().attempt.saved)return notice('This mistake is already saved.')
  modal('Save this mistake?',input('reason','What went wrong?',item().why)+tools(B('confirmError','Save mistake')))
 },
 async confirmError(){
  const v=item()
  student.mistakes.unshift({id:uid(),topic:current.topic,q:v.q,reason:value('reason')||v.why,at:Date.now(),level:v.level,questionId:v.id})
  v.attempt.saved=true;await commit();show('exercise',true)
 },
 difficulty(){modal('Next item difficulty',wrap('stack mt',levels.map((x,i)=>B('level:'+i,x,i===current.level?'pale':'outline')).join('')))},
 async level(n){
  current.level=+n
  for(let i=current.pos+1;i<current.items.length;i++){
   const v=freshItem(current.topic,+n,current.format,current.items.slice(0,i))
   if(v)current.items[i]=v
  }
  await commit();show('exercise',true);notice('Difficulty updated for new items.')
 },
 again(){return createSet(current.topic,current.format,current.level,5,null,current.source)},
 async extra(){
  const v=freshItem(current.topic,current.level,current.format,current.items)
  if(!v)throw Error('This set is full. Start a fresh set.')
  current.items.push(v)
  if(current.finished){current.finished=false;current.pos++;revealed=false;choice=null}
  await commit();show('exercise',true);notice('Added to your set.')
 },
 manage(id){const x=student.sets.find(s=>s.id===id);modal('Manage set',input('name','Name',x.title,'text','maxlength="80"')+tools(B('rename:'+id,'Save')+B('removeSet:'+id,'Delete set','txt red')))},
 async rename(id){student.sets.find(x=>x.id===id).title=value('name')||'Maths';await commit();show('practice')},
 removeSet(id){modal('Delete this set?',sub('Your practice history will remain.')+tools(B('deleteSet:'+id,'Delete','danger')+B('close','Cancel','txt')))},
 async deleteSet(id){student.sets=student.sets.filter(s=>s.id!==id);await commit();show('practice')},
 mistake(id){mistakeId=id;show('mistake')},
 retry(){const m=student.mistakes.find(x=>x.id===mistakeId);return createSet(m.topic,0,m.level,3)},
 async forget(){student.mistakes=student.mistakes.filter(m=>m.id!==mistakeId);await commit();show('progress')}
}

