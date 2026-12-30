
// Personal onboarding and transparent, evidence-based revision.
let onboardingStep=0,planLayout='agenda'
const learningData=()=>student.learning||{}
const yearGroups=['Choose your year group','Year 9','Year 10','Year 11','Year 12','Year 13','Other / not sure']
function personalFields(step){
 const d=learningData()
 if(step===0)return input('name','What should Nori call you?',student.name,'text','maxlength="28" autocomplete="given-name"')+select('yearGroup','What year group are you in?',yearGroups,Math.max(0,yearGroups.indexOf(d.yearGroup)))+input('goal','What would you like to achieve? (optional)',d.goal||student.goal,'text','maxlength="200" placeholder="Understand algebra, avoid sign errors or feel ready for my exam"')
 return [['strengths','What already goes well in maths?','Topics you feel comfortable with, checking answers or spotting patterns'],['struggles','Where do you get stuck?','A topic, understanding the steps, remembering methods or exam timing'],['history','How do you usually study?','Tell us what you do first and what helps or distracts you']].map(([key,label,hint])=>`<label>${label}<textarea id="${key}" rows="2" maxlength="500" placeholder="${hint}">${esc(d[key]||'')}</textarea></label>`).join('')+select('support','How would you like Nori to explain things?',['No preference yet','Small steps with a worked example','A short explanation first','Explain why the method works'],d.support||0)

}
views.profile=()=>{
 const intro=kicker(onboardingStep?'A little more about you · Optional':'Getting to know you')+title(onboardingStep?'How does studying feel for you?':'Let’s find your starting point',onboardingStep?'Your strengths, challenges and habits help us understand what support you want. Every answer is optional.':'Just your name and year group to begin. You can add more later.')
 const buttons=tools(B('savePersonal',onboardingStep?'Choose topics':'Continue','btn','','ArrowRight')+(onboardingStep?B('skipPersonal','Skip for now','txt')+B('personalBack','Back','txt'):student.learning?.completed?jump('home','Cancel','txt'):B('logout','Sign out','txt')))
 return region('onboarding'+(onboardingStep?' onboarding-split':''),onboardingStep?wrap('onboarding-left',wrap('onboarding-intro',intro)+wrap('onboarding-actions',buttons))+wrap('fields optional-grid',personalFields(1)):intro+wrap('fields',personalFields(0))+buttons)
}
function readOptionalPersonal(){return {strengths:value('strengths'),history:value('history'),struggles:value('struggles'),support:num('support')}}
actions.savePersonal=async()=>{
 if(!onboardingStep){
  if(!value('name'))throw Error('Enter your first name.')
  if(!num('yearGroup'))throw Error('Choose your year group, or select Other / not sure.')
  Object.assign(student,{name:value('name'),goal:value('goal'),learning:{...learningData(),yearGroup:yearGroups[num('yearGroup')],goal:value('goal')}})
  await commit();onboardingStep=1;show('profile');return
 }
 student.learning={...learningData(),...readOptionalPersonal(),completed:true}
 await commit();onboardingStep=0;show('startingPoints')
}
actions.skipPersonal=()=>actions.savePersonal()
actions.personalBack=()=>{student.learning={...learningData(),...readOptionalPersonal()};onboardingStep=0;show('profile')}
actions.examSettings=()=>modal('Exam settings',sub('Choose your exam tier if you know it. Your average grade does not decide your tier.')+select('examTier','Exam tier',tiers,student.tier)+tools(B('saveExamTier','Save')))
actions.saveExamTier=async()=>{student.tier=num('examTier');await commit();show('account')}
views.startingPoints=()=>{
 const d=learningData(),choices=['Choose a topic',...topics]
 return region('slim onboarding',kicker('Your priorities')+title('Where would you like to begin?','Choose what matters now and what you want to return to later. These are your priorities, not a diagnosis.')+wrap('fields',select('startTopic','What area of maths would you like to start with?',choices,Number.isInteger(d.startTopic)?d.startTopic+1:0)+select('laterTopic','What would you like to study later? (optional)',['Nothing yet',...topics],Number.isInteger(d.laterTopic)?d.laterTopic+1:0))+tools(B('saveFocus','Show my study resources','btn','','ArrowRight')+jump('upload','Use my notes instead','txt','Upload')))
}
actions.saveFocus=async()=>{
 const start=num('startTopic')-1,later=num('laterTopic')-1
 if(!maths[start])throw Error('Choose a topic to start with, or use your notes instead.')
 if(start===later)throw Error('Choose a different topic for later, or select Nothing yet.')
 student.learning={...learningData(),startTopic:start,laterTopic:later<0?null:later}
 student.topic=start
 await commit();show('studyResources')
}
views.studyResources=()=>{
 const d=learningData(),t=maths[d.startTopic],example=exercise(t.id,0,0)
 const support=['Start with the key idea, then read the example.','Follow the worked example one step at a time.','Read the key idea first; open the example when you want more detail.','Read the method, then use your notes to explore why it works.'][d.support||0]
 return region('slim',back('startingPoints','Change my topics')+kicker('Your study resources')+title(t.title,'Selected because you chose this as your first topic.')+(d.goal?sub('Your goal: '+esc(d.goal)):'')+sub(support)+wrap('panel mt',kicker('Key idea · Maths library')+sub(esc(t.hint)))+`<details class="resource-example" ${d.support===1?'open':''}><summary>Worked example</summary><p>${esc(example.q)}</p><p>${esc(example.why)}</p></details>`+section('Make it about your schoolwork')+sub('Add your notes, a question or a marked answer. Nori’s current upload flow lets you review the text and link it to a topic. AI chat explanations are still being built.')+tools(jump('upload','Add my notes or question','btn','Upload')+B('saveResource','Save for later','txt'))+(Number.isInteger(d.laterTopic)?wrap('panel mt',kicker('For later')+`<h3>${esc(topics[d.laterTopic])}</h3>`+sub('Saved in your study profile. Change your priorities whenever you need.')):'')+sub('These are library explanations, not an AI assessment of your strengths or weaknesses.'))
}
actions.saveResource=()=>{show('home');notice('Your starting topic and later topic are saved in your study profile.')}
const confidenceLabels=['Not rated','Needs work','Reviewing','Feeling confident']
function evidenceFor(id){
 const a=student.attempts.filter(x=>x.topic===id&&x.format===0).slice(-5)
 return a.length>=3&&a.every(x=>x.ok&&!x.hint&&!x.skip)?'Recent independent success':a.some(x=>!x.ok)?'Practice gap identified':'More practice needed'
}
views.topics=()=>region('flow',back('home','Learn')+title('Your maths library',`${accessibleTopics().length} focused topics for your tier · Pearson Edexcel International GCSE Maths A`)+sub('Confidence is your own rating. Practice evidence is tracked separately. This library is growing and does not yet cover every syllabus skill.')+wrap('search mt',icon('Search')+'<input id="filter" type="search" placeholder="Find a topic, chapter or status" aria-label="Search topics">')+wrap('topicrows mt',sectionList(accessibleTopics().map(t=>row('lesson:'+t.id,t.title,`${t.chapter} · ${t.higher?'Higher':'Shared'} · ${confidenceLabels[student.confidence?.[t.id]||0]} · ${evidenceFor(t.id)}`,glyph(t.id)))))+'<p id="none" hidden>No matching topics.</p>')
const originalLesson=views.lesson
views.lesson=()=>{
 const t=maths[topicID]
 return originalLesson().replace('</main>',section('Your confidence')+sub('A personal check-in, separate from quiz results.')+wrap('confidence',confidenceLabels.slice(1).map((label,i)=>B('confidence:'+(i+1),label,(student.confidence?.[topicID]===i+1?'pale':'outline')+' mini','','',`aria-pressed="${student.confidence?.[topicID]===i+1}"`)).join(''))+section('Skills to work towards')+wrap('skilllist',t.skills.map(s=>`<p>${icon('Circle',16)} ${esc(s)}</p>`).join(''))+info(evidenceFor(topicID),'Info','green')+'</main>')
}
actions.confidence=async n=>{student.confidence={...student.confidence,[topicID]:+n};await commit();show('lesson',true)}
actions.layout=key=>{planLayout=key;show(page,true)}
function alternativePlan(week,preview){
 const card=x=>B(preview?'noop':'session:'+x.date,`<strong>${esc(topics[x.topic])}</strong><small>${pretty(x.date)} · ${modeLabel(x)}</small><small>${esc(x.reason)}</small>`,'revision-card')
 if(planLayout==='calendar')return wrap('revision-calendar',Array.from({length:7},(_,i)=>{const d=plus(weekStart,i),items=week.filter(x=>x.date===d);return wrap('revision-day',`<h3>${pretty(d)}</h3>`+(items.map(card).join('')||sub('Rest day')))}).join(''))
 return wrap('revision-board',[['To review',week.filter(x=>!x.done&&x.date<=today())],['Coming up',week.filter(x=>!x.done&&x.date>today())],['Complete',week.filter(x=>x.done)]].map(([name,items])=>wrap('revision-column',`<h3>${name} · ${items.length}</h3>`+(items.map(card).join('')||sub('Nothing here yet.')))).join(''))
}
function recordReview(set){
 const count=set.items.length
 if(set.reviewedCount===count)return
 const a=set.items.slice(set.reviewedCount||0).map(x=>x.attempt).filter(Boolean)
 if(!a.length)return
 const independent=set.format===0&&a.length>=3&&a.every(x=>x.ok&&!x.hint&&!x.skip)
 const success=a.every(x=>x.ok&&!x.skip)
 const prev=student.reviewMemory?.[set.topic]
 const days=independent?Math.min(30,Math.max(3,(prev?.interval||1)*2)):success?2:1
 student.reviewMemory={...student.reviewMemory,[set.topic]:{interval:days,due:plus(today(),days),reviewed:today(),independent}}
 set.reviewedCount=count;set.completedAt=Date.now()
}


const exitExperience=actions.exit,guestExperience=actions.guest
actions.exit=()=>{onboardingStep=0;planLayout='agenda';exitExperience()}
actions.guest=()=>{onboardingStep=0;guestExperience()}
