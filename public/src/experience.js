
// Personal onboarding and transparent, evidence-based revision.
let onboardingStep=0,planLayout='agenda'
const learningData=()=>student.learning||{}
const yearGroups=['Choose your year group','Year 9','Year 10','Year 11','Year 12','Year 13','Other / not sure']
function personalFields(step){
 const d=learningData()
 if(step===0)return input('name','What should Nori call you?',student.name,'text','maxlength="28" autocomplete="given-name"')+select('yearGroup','What year group are you in?',yearGroups,Math.max(0,yearGroups.indexOf(d.yearGroup)))+input('goal','What would you like to achieve? (optional)',d.goal||student.goal,'text','maxlength="200" placeholder="Feel confident in my next maths exam"')
 return input('averageGrade','Your usual maths grade or score (optional)',d.averageGrade||'','text','maxlength="60" placeholder="For example, Grade 6 or 70%"')+['struggles','history','achievements'].map((key,i)=>`<label>${['What feels difficult right now?','How has studying maths been so far?','What are you proud of, however small?'][i]}<textarea id="${key}" rows="2" maxlength="500" placeholder="${['A topic, exam pressure or knowing where to start','Your routine or past experience','A breakthrough, a habit or a recent result'][i]}">${esc(d[key]||'')}</textarea></label>`).join('')
}
views.profile=()=>{
 const intro=kicker(onboardingStep?'A little more about you · Optional':'Getting to know you')+title(onboardingStep?'Anything else you’d like to share?':'Let’s find your starting point',onboardingStep?'Share what feels useful, or skip straight to choosing a topic.':'Just your name and year group to begin. You can add more later.')
 const buttons=tools(B('savePersonal',onboardingStep?'Choose topics':'Continue','btn','','ArrowRight')+(onboardingStep?B('skipPersonal','Skip for now','txt')+B('personalBack','Back','txt'):student.learning?.completed?jump('home','Cancel','txt'):B('logout','Sign out','txt')))
 return region('onboarding'+(onboardingStep?' onboarding-split':''),onboardingStep?wrap('onboarding-left',wrap('onboarding-intro',intro)+wrap('onboarding-actions',buttons))+wrap('fields optional-grid',personalFields(1)):intro+wrap('fields',personalFields(0))+buttons)
}
function readOptionalPersonal(){return {averageGrade:value('averageGrade'),history:value('history'),struggles:value('struggles'),achievements:value('achievements')}}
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
views.startingPoints=()=>region('slim topic-picker',kicker('Your choice')+title('What would you like to study?','Select a topic to start learning. You can choose another any time.')+tools(jump('upload','Use my notes instead','outline','Upload'))+wrap('search mt',icon('Search')+'<input id="filter" type="search" placeholder="Search topics or chapters" aria-label="Search topics">')+wrap('topicrows mt',sectionList(accessibleTopics().map(t=>row('lesson:'+t.id,t.title,t.chapter+(t.higher?' · Higher':''),glyph(t.id)))))+'<p id="none" hidden>No matching topics.</p>')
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
