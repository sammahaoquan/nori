
// Loaded only by the Supabase build. The offline app never imports this file.
const noriCloud=(()=>{
 const client=window.supabase.createClient(window.NORI_CONFIG.url,window.NORI_CONFIG.key,{
  auth:{flowType:'pkce',detectSessionInUrl:true,autoRefreshToken:true,persistSession:true}
 })
 const auth=client.auth
 const bucket=client.storage.from('nori-schoolwork')
 const callback=location.protocol==='file:'?'http://localhost:3000/':location.origin+'/'
 const missing='The maths library has not been seeded. Run 002_maths.sql in the Supabase SQL Editor and retry.'
 const conflict='Your progress changed in another tab or device. Reload to get the latest version.'
 const pathFor=(owner,id)=>`${owner}/${id}/original`
 let resetting=new URLSearchParams(location.search).get('reset')==='1'
 let active=false
 function unpack(result,message){
  if(result.error){
   if(result.error.code==='23505')throw Error(conflict)
   if(result.error.code==='42501')throw Error('Supabase denied access. Check your login and project setup.')
   throw Error(message||'Could not sync your work. Check your connection, then try again.')
  }
  return result.data
 }
 async function hydrate(user){
  const id=user.id
  const [profile,course,catalog]=await Promise.all([
   client.from('profiles').select('grade,name').eq('id',id).maybeSingle(),
   client.from('curricula').select('id').eq('version','4MA1').eq('exam_board','Pearson Edexcel').eq('course','International GCSE Mathematics A').maybeSingle(),
   client.from('topics').select('id,code').like('code','4ma1-%')
  ])
  const curriculum=unpack(course)?.id,byCode=new Map(unpack(catalog).map(t=>[t.code,t.id]))
  const topicIds=maths.map(t=>byCode.get('4ma1-'+t.id))
  if(!curriculum||topicIds.slice(0,20).some(x=>!x)){show('cloudError');throw Error(missing)}
  const personal=unpack(profile)
  const subject=personal?unpack(await client.from('student_subjects').select('id,preferences,tier,topic_id,goal')
    .eq('student_id',id).eq('curriculum_id',curriculum).maybeSingle()):null
  const prefs=subject?.preferences||{},saved=prefs.noriV1
  const data=emptyStudent()
  if(personal)Object.assign(data,{name:personal.name||'',grade:personal.grade})
  if(subject)Object.assign(data,{tier:Math.max(0,tiers.indexOf(subject.tier)),topic:Math.max(0,topicIds.indexOf(subject.topic_id)),goal:subject.goal||''})
  if(saved){
   for(const k of ['recent','sets','mistakes','attempts','plan','prefs','exam','learning','confidence','reviewMemory','topic'])data[k]=saved[k]??data[k]
   if(saved.fileIds.length){
    const rows=unpack(await client.from('sources').select('id,topic_id,filename,mime_type,body,analysis').eq('student_id',id).eq('status','confirmed'))
    const files=new Map(rows.map(f=>[f.id,{id:f.id,topic:topicIds.indexOf(f.topic_id)>=0?topicIds.indexOf(f.topic_id):(f.analysis?.topic??0),name:f.filename,mime:f.mime_type,body:f.body,marked:!!f.analysis?.marked,outline:f.analysis?.outline||[]}]))
    data.files=saved.fileIds.map(key=>files.get(key)).filter(Boolean)
   }
  }
  const currentAuth=unpack(await auth.getSession()).session
  if(currentAuth?.user.id!==id)throw Error('Sign in again to continue.')
  student=data
  session={cloud:true,id,email:user.email,curriculum,topicIds,subject:subject?.id,revision:prefs.noriRevision||0,otherPrefs:prefs,profile:personal}
  active=true
 }
 async function writeSource(meta,file){
  const id=session.id,path=file?pathFor(id,meta.id):null
  const row={id:meta.id,student_id:id,topic_id:session.topicIds[meta.topic],filename:meta.name,
   mime_type:meta.mime||null,storage_path:path,body:meta.body,status:file?'pending':'confirmed',analysis:{marked:meta.marked,outline:meta.outline||[],topic:meta.topic}}
  unpack(await client.from('sources').insert(row))
  if(file){
   const up=await bucket.upload(path,file.blob,{contentType:meta.mime,upsert:false})
   if(up.error){
    await clearSource(id,meta.id)
    throw Error('Upload failed. Check the private storage bucket and file size.')
   }
   unpack(await client.from('sources').update({status:'confirmed'}).eq('student_id',id).eq('id',meta.id).select('id').single())
  }
 }
 async function clearSource(owner,id){
  unpack(await client.from('sources').update({filename:'Removed',body:null,storage_path:null,mime_type:null,analysis:null,status:'failed'})
   .eq('student_id',owner).eq('id',id).select('id').single())
 }
 async function save(file,remove){
  const s=session
  const currentAuth=unpack(await auth.getSession()).session
  if(!s||currentAuth?.user.id!==s.id)throw Error('Session expired. Sign in again.')
  const changedProfile=!s.profile||s.profile.name!==student.name||s.profile.grade!==student.grade
  if(s.subject&&(changedProfile||file||remove||student.files.length!==(s.otherPrefs.noriV1?.fileIds?.length||0))){
   const remote=unpack(await client.from('student_subjects').select('preferences->>noriRevision').eq('id',s.subject).eq('student_id',s.id).single())
   if(Number(remote.noriRevision||0)!==s.revision)throw Error(conflict)
  }
  if(changedProfile){
   const personal={id:s.id,name:student.name,grade:student.grade}
   unpack(await client.from('profiles').upsert(personal))
   s.profile=personal
  }
  const oldIds=s.otherPrefs.noriV1?.fileIds||[]
  for(const f of student.files)if(!oldIds.includes(f.id))await writeSource(f,file?.id===f.id?file:null)
  if(remove){
   const source=unpack(await client.from('sources').select('storage_path').eq('id',remove).eq('student_id',s.id).single())
   if(source.storage_path){
    const removed=await bucket.remove([pathFor(s.id,remove)])
    if(removed.error||!removed.data?.length)throw Error('Original could not be deleted. Check the owner deletion policy in 004_private_deletion.sql.')
   }
   await clearSource(s.id,remove)
  }
  // These are the student's own resumable study data. Never write authoritative
  // grading or billing rows from a browser using a publishable key.
  const {recent,sets,mistakes,attempts,plan,prefs,exam,learning,confidence,reviewMemory}=student
  const preferences={...s.otherPrefs,noriRevision:s.revision+1,noriV1:{
   recent,sets,mistakes,attempts,plan,prefs,exam,learning,confidence,reviewMemory,topic:student.topic,fileIds:student.files.map(f=>f.id)
  }}
  const record={student_id:s.id,curriculum_id:s.curriculum,tier:tiers[student.tier],
   topic_id:s.topicIds[student.topic]||null,goal:student.goal,preferences}
  let op
  if(!s.subject)op=client.from('student_subjects').insert(record)
  else{
   op=client.from('student_subjects').update(record).eq('student_id',s.id).eq('id',s.subject)
   op=s.revision?op.eq('preferences->>noriRevision',String(s.revision)):op.is('preferences->>noriRevision',null)
  }
  const updated=unpack(await op.select('id').maybeSingle())
  if(!updated)throw Error(conflict)
  s.subject=updated.id;s.revision++;s.otherPrefs=preferences
 }
 async function login(email,password,create){
  const res=create?await auth.signUp({email,password,options:{emailRedirectTo:callback}}):await auth.signInWithPassword({email,password})
  if(res.error){
   if(res.error.status===429)throw Error('Too many sign-in attempts. Please try again later.')
   if(res.error.code==='email_not_confirmed')throw Error('Confirm your email before signing in.')
   throw Error(create?'Could not create your account. Check the email and password or try signing in.':'Unable to sign in. Check your connection, email and password.')
  }
  if(!res.data.session){register=false;show('confirmEmail');return}
  await hydrate(res.data.user)
  register=false;show(student.name&&student.learning?.completed?'home':'profile')
 }
 async function logout(){
  active=false
  const res=await auth.signOut({scope:'local'})
  if(res.error){active=true;throw Error('Unable to sign out. Reconnect and try again.')}
 }
 async function start(){
  auth.onAuthStateChange((event,next)=>{
   if(event==='PASSWORD_RECOVERY')resetting=true
   if(active&&session?.cloud&&session.id!==next?.user.id){
    active=false;actions.exit();notice('Session changed. Sign in again.')
   }
  })
  const result=await auth.getSession()
  if(result.error)throw Error('Session unavailable. Please sign in again.')
  const user=result.data.session?.user
  if(!user){
   show('signin')
   if(resetting||location.search.includes('error='))notice('This email link could not be opened. Request a new link in this browser.')
   return
  }
  if(resetting){show('changePassword');return}
  await hydrate(user);show(student.name&&student.learning?.completed?'home':'profile')
 }
 async function recover(){
  const email=value('email').toLowerCase()
  if(!$('#email').checkValidity())throw Error('Enter your email above first.')
  const r=await auth.resetPasswordForEmail(email,{redirectTo:callback+'?reset=1'})
  if(r.error)throw Error('Could not send a reset link. Please try again later.')
  show('resetSent')
 }
 async function change(){
  const password=$('#pass').value
  if(password.length<8)throw Error('Use at least eight characters.')
  const r=await auth.updateUser({password})
  if(r.error)throw Error('Request another reset link and try a new password.')
  resetting=false;history.replaceState(null,'',location.pathname)
  await logout();show('signin');notice('Password updated. Sign in again.')
 }
 return {start,save,login,logout,recover,change,
  async download(meta){
   const original=unpack(await bucket.download(pathFor(session.id,meta.id)),'Unable to open this file.')
   return original
  }
 }
})()

