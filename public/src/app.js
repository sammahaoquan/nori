const cloudMode=$('#app').dataset.mode==='cloud'
const edition=cloudMode?'Supabase':'Local edition'

let page='signin',register=false,busy=false,timer
const value=id=>$('#'+id).value.trim(),num=id=>Number(value(id))
const region=(c,v)=>`<main class="main ${c}" tabindex="-1">${v}</main>`
const sectionList=rows=>wrap('ruled',rows.join(''))
const glyph=i=>tile(({Number:'Percent',Algebra:'Variable',Geometry:'Triangle',Statistics:'ChartNoAxesColumn'})[maths[i].chapter]||'BookMarked',['blue','green','clay'][i%3])
const profileText=()=>`Edexcel Maths A${student.learning?.yearGroup?' · '+esc(student.learning.yearGroup):''} · ${student.tier===2?'Shared topics':tiers[student.tier]+' tier'}`
function notice(t){clearTimeout(timer);$('#notice').textContent=t;$('#notice').className='pop';timer=setTimeout(()=>$('#notice').className='',4400)}
function closeDialog(){const d=$('#dialog');if(d.open)d.close();d.replaceChildren()}
function modal(t,html){closeDialog();const d=$('#dialog');d.innerHTML=two(`<h2 id="dialogTitle">${t}</h2>`,ib('close','X','Close'))+gap+html;d.setAttribute('aria-labelledby','dialogTitle');d.showModal()}
function header(){
 const brand=B(student?.name?'go:home':'noop',logo,'brand','','','aria-label="Nori"')
 const active=['practice','setup','exercise','result'].includes(page)?1:['progress','mistake','plan','preview','builder','session','edit'].includes(page)?2:0
 const tabs=['Learn','Practice','Progress'].map((t,i)=>B('go:'+['home','practice','progress'][i],t,'',['BookOpen','Layers','ChartNoAxesColumn'][i],'',i===active?'aria-current="page"':'')).join('')
 const person=student?.name?B('go:account',`<span class="avatar">${esc(student.name[0].toUpperCase())}</span><span class="ava-name">${esc(student.name)}</span>${icon('ChevronDown',16)}`,'','','','aria-label="Account"'):tag(edition)
 return `<header class="top">${wrap('head',brand+(student?.name?`<nav aria-label="Study areas">${tabs}</nav>`:'<span></span>')+wrap('who',person))}</header>`
}
function show(k,stay=false){
 closeDialog();releasePreview()
 if(page==='review'&&k!=='review')schoolwork=null
 page=k;document.title='Nori · '+({home:'Learn',exercise:'Practice',signin:'Welcome',plan:'Revision plan'}[k]||k[0].toUpperCase()+k.slice(1))
 $('#app').innerHTML=header()+views[k]()+wrap('localfooter',student?(session?(session.cloud?'Supabase · Signed in':'Saved in this browser · Local edition'):'Guest session · Changes disappear on reload'):cloudMode?'Supabase · Email sign-in':'Local edition · No cloud connection')
 if(!stay){window.scrollTo(0,0);$('main').focus({preventScroll:true})}
}
function topicCards(){
 const ids=[...new Set([...student.recent,student.topic,5,6,10,0])].slice(0,3)
 return wrap('trio',ids.map(i=>B('lesson:'+i,glyph(i)+`<span class="arrow">${icon('ArrowUpRight')}</span><span><span class="round">${topics[i]}</span><small>${maths[i].chapter}</small></span>`,'topic')).join(''))
}
const views={...workViews,...scheduleViews,...studyViews,
 confirmEmail(){return region('tiny',face+gap+title('Check your inbox','Confirm your email using the link from Supabase, then return here to sign in.')+tools(jump('signin','Back to sign in','btn')))},
 resetSent(){return region('tiny',title('Check your inbox','If the address is registered, a password reset link will arrive shortly. Open it in this browser.')+tools(jump('signin','Back to sign in','btn')))},
 changePassword(){return region('tiny',title('Choose a new password')+wrap('fields',input('pass','New password','','password','minlength="8" autocomplete="new-password"')+B('changePassword','Change password')))},
 cloudError(){return region('tiny',title('Could not open your profile','Check your connection. If the maths library is missing, the project owner can run 002_maths.sql in Supabase and retry.')+tools(B('refresh','Retry')+B('logoutCloud','Sign out','txt')))},
 signin(){
  if(cloudMode){
   const fields=input('email','Email address','','email','autocomplete="username" required')+
    input('pass','Password','','password',`autocomplete="${register?'new-password':'current-password'}" minlength="8" required`)+
    B('login',register?'Create account':'Sign in','btn full','','ArrowRight')+
    (register?'':B('recover','Send password reset link','txt full'))+
    B('register',register?'Already registered? Sign in':'Create an account','txt full')+
    B('guest','Try as guest','outline full')+wrap('small','Your account saves your study history and files in Supabase. Guest work stays in this tab.')
   return region('',wrap('auth',wrap('authaside',art+wrap('middle','<h2>One topic at a time.</h2>'+sub('Maths lessons, practice and revision.')))+wrap('side',title(register?'Create an account':'Study with Nori',register?'Use at least eight characters and confirm your email.':'Sign in to continue across devices.')+wrap('fields',fields))))
  }
  const side=title(register?'Create a profile':'Study with Nori',register?'Use a separate local password. Password recovery is unavailable.':'Sign in on this browser or start as a guest.')+
   wrap('fields',input('email','Email address','','email','autocomplete="username" required')+input('pass','Password','','password',`autocomplete="${register?'new-password':'current-password'}" minlength="8" required`)+
   B('login',register?'Create local account':'Sign in','btn full','','ArrowRight')+B('register',register?'Already registered? Sign in':'Create a local account','txt full')+B('guest','Try as guest','outline full')+wrap('small','Local accounts stay in this browser. Clearing its data removes them.'))
  return region('',wrap('auth',wrap('authaside',art+wrap('middle','<h2>One topic at a time.</h2>'+sub('Maths lessons, practice and revision.')))+wrap('side',side)))
 },
 profile(){
  return region('slim',(student.name?back('account','Account'):kicker('Pearson Edexcel International GCSE'))+title('Your maths profile','Mathematics A · Choose where to begin.')+
   wrap('fields',input('name','First name',student.name,'text','maxlength="28" autocomplete="given-name"')+wrap('pair prefs',select('grade','Class',['Grade 9','Grade 10'],student.grade-9)+select('tier','Tier',tiers,student.tier))+select('topic','Current topic',topics,student.topic)+input('goal','Study goal (optional)',student.goal,'text','maxlength="100"')+B('profile','Save profile','btn','','ArrowRight')+(!student.name?B('logout','Sign out','txt'):'')))
 },
 start(){return region('medium',wrap('middle mt30',face+gap+title('Where would you like to start?','Use your schoolwork or the Edexcel syllabus.'))+wrap('duo mt30',B('go:upload',tile('Upload','blue big')+'<span class="round">Add schoolwork</span><small>Notes, a chapter or a marked paper</small>','actioncard')+B('go:topics',tile('BookOpen','green big')+'<span class="round">Start without notes</span><small>Explore your maths library</small>','actioncard')))},
 home(){
  const a=pending(),unfinished=student.sets.find(x=>!x.finished)
  const heading=a?topics[a.topic]:unfinished?esc(unfinished.title):topics[student.topic]
  const line=a?`${modeLabel(a)} · ${esc(a.reason)}`:unfinished?`${modes[unfinished.format]} · ${unfinished.pos} of ${unfinished.items.length} complete`:'Worked example · Edexcel Maths A'
  const action=a?B('launch:'+a.date,['Start quiz','Review cards','Start lesson'][a.mode],'btn','','ArrowRight'):unfinished?B('openSet:'+unfinished.id,'Resume','btn','','ArrowRight'):B('lesson:'+student.topic,'Start lesson','btn','','ArrowRight')
  return region('',two(wrap('grow',title('Welcome back, '+esc(student.name),profileText())),jump('upload','Add notes','outline mini','Plus'),'titlebar')+
   wrap('hero revisionhero',wrap('grow',kicker(a?shortDay(a.date)+' · Revision':unfinished?'Continue practice':'Learn','CalendarDays')+`<h2>${heading}</h2>`+wrap('line sig',line)+tools(action+B(student.plan.length?'go:plan':'configure',student.plan.length?'View plan':'Plan revision','txt')))+art)+section(student.recent.length>=3?'Recent topics':'Explore topics',jump('topics','All topics','txt','','ChevronRight'))+topicCards())
 },
 topics(){return region('slim',back('home','Learn')+title('Choose a topic',profileText())+wrap('search mt',icon('Search')+'<input id="filter" type="search" placeholder="Search topics or chapters" aria-label="Search topics">')+wrap('topicrows mt',sectionList(maths.map(t=>row('lesson:'+t.id,t.title,t.chapter,glyph(t.id)))))+'<p id="none" hidden>Try another topic.</p>')},
 progress(){
  const a=pending()
  return region('medium',title('Your progress',profileText())+stats()+section('Revision plan',student.plan.length?jump('plan','View plan','txt','','ChevronRight'):'')+
   wrap('panelbar',a?wrap('grow',kicker(shortDay(a.date)+' · '+a.time,'CalendarDays')+wrap('round',topics[a.topic])+wrap('small mt10',modeLabel(a)+' · '+esc(a.reason)))+B('launch:'+a.date,'Start','btn mini','','ArrowRight'):wrap('grow',`<h3>${student.plan.length?'Your next week':'Make a revision plan'}</h3>`+sub('Use schoolwork and recent practice.'))+B('configure','Plan revision','btn mini'))+
   section('Mistake bank')+(student.mistakes.length?sectionList(student.mistakes.map(m=>row('mistake:'+m.id,esc(m.q),topics[m.topic],glyph(m.topic)))):sub('Save a missed question or confirm a mistake from a worksheet.')))
 },
 account(){return region('slim',back('home','Learn')+title(esc(student.name),session?esc(session.email):'Guest · Temporary session')+gap+sectionList([row('go:profile','Study profile',profileText(),tile('School')),row('go:startingPoints','My study priorities','Starting topic and topics for later',tile('BookOpen')),row('examSettings','Exam settings','Change your exam tier',tile('School')),row('go:files','My schoolwork',`${student.files.length} saved`,tile('FolderOpen')),row('go:plan','Revision plan','Review your schedule',tile('CalendarDays','green'))])+section(session?.cloud?'Your account':'Local edition')+info(session?.cloud?'Your schoolwork and study history sync with Supabase. Questions and hints still use the maths library. AI is off.':'Lessons, question generation, hints and scheduling run here. AI services and cloud sync are off. Your work stays in this browser.','Info','green')+tools(B('logout',session?'Sign out':'End guest session','outline','LogOut')))}
}
const actions={...studyActions,...workActions,...scheduleActions,
 noop(){},close:closeDialog,go(k){k==='plan'?showWeek():show(k)},
 register(){register=!register;show('signin')},
 async login(){
  const email=value('email').toLowerCase(),pass=$('#pass').value
  if(!$('#email').checkValidity()||pass.length<8)throw Error('Enter a valid email and a password of at least 8 characters.')
  if(cloudMode){
   $('#pass').value=''
   return noriCloud.login(email,pass,register)
  }
  await unlock(email,pass,register);register=false;show(student.name&&student.learning?.completed?'home':'profile')
 },
 guest(){session=null;student=emptyStudent();show('profile')},
 async profile(){
  const name=value('name')
  if(!name)throw Error('Enter your name.')
  const first=!student.name
  Object.assign(student,{name,grade:num('grade')+9,tier:num('tier'),topic:num('topic'),goal:value('goal')})
  await commit();show(first?'start':'home')
 },
 recover(){return noriCloud.recover()},
 changePassword(){return noriCloud.change()},
 refresh(){location.reload()},
 async logoutCloud(){await noriCloud.logout();actions.exit()},
 async logout(){if(session?.cloud)return actions.logoutCloud();if(session)return actions.exit();modal('End guest session?',sub('All guest work will be lost.')+tools(B('exit','End session','danger')+B('close','Cancel','txt')))},
 exit(){
  student=session=current=draft=proposal=schoolwork=settings=null;register=false;guestFiles.clear()
  show('signin')
 }
}
async function dispatch(action){
 if(busy)return
 busy=true
 document.body.classList.add('working');$('#app').setAttribute('aria-busy','true')
 const [name,...args]=action.split(':')
 const before=student&&structuredClone(student),beforeRevision=session?.revision
 try{await actions[name](...args)}
 catch(error){
  if(before&&student&&session?.revision===beforeRevision){student=before;current=student.sets.find(x=>x.id===current?.id)}
  notice(error.message||'Could not complete that action.')
 }finally{busy=false;document.body.classList.remove('working');$('#app').removeAttribute('aria-busy')}
}
document.addEventListener('click',e=>{const b=e.target.closest('button[data-do]');if(b&&!b.disabled)dispatch(b.dataset.do)})
document.addEventListener('keydown',e=>{
 if(e.key!=='Enter'||$('#dialog').open)return
 if(e.target.id==='pass')dispatch(page==='changePassword'?'changePassword':'login')
 if(e.target.id==='number'&&!item().attempt)dispatch('check')
})
document.addEventListener('input',e=>{
 if(e.target.id==='number')choice=e.target.value
 if(e.target.id==='filter'){
  all('.topicrows .listrow').forEach(b=>b.hidden=!b.textContent.toLowerCase().includes(e.target.value.toLowerCase()))
  $('#none').hidden=!!$('.topicrows .listrow:not([hidden])')
 }
})
document.addEventListener('change',e=>{
 if(page==='setup'&&e.target.id==='topic'){settings.id=+e.target.value;settings.source=null;show('setup',true)}
})
