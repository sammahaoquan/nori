
// Real browser SDK, simulated HTTP responses. Never send a fake login to a real project.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {randomUUID}=require('node:crypto')
const fake='https://norimockabcdefghijkl.supabase.co'
const accounts=new Map(),objects=new Map(),requests=[],failures=[]
const db={profiles:[],student_subjects:[],sources:[],curricula:[{id:randomUUID()}],topics:Array.from({length:44},(_,i)=>({code:'4ma1-'+i,id:randomUUID()}))}
function identity(email){
 if(!accounts.has(email))accounts.set(email,{id:randomUUID(),email,role:'authenticated',aud:'authenticated'})
 return accounts.get(email)
}
async function intercept(route){
 const req=route.request(),u=new URL(req.url()),method=req.method(),path=u.pathname
 if(u.hostname==='localhost'){
  if(path==='/config.js')return route.fulfill({contentType:'application/javascript',body:`window.NORI_CONFIG={url:'${fake}',key:'sb_publishable_testkey'}`})
  if(path==='/'){
   const r=await route.fetch()
   return route.fulfill({response:r,body:(await r.text()).replace(/connect-src https:\/\/[a-z0-9]+\.supabase\.co/,'connect-src '+fake)})
  }
  return route.continue()
 }
 if(u.origin!==fake){failures.push('unrecognised origin');return route.abort()}
 requests.push(method+' '+path)
 const headers={'access-control-allow-origin':'http://localhost:3000','access-control-allow-headers':req.headers()['access-control-request-headers']||'*','access-control-allow-methods':'GET, HEAD, POST, PATCH, DELETE, OPTIONS, PUT'}
 const send=(json,status=200)=>route.fulfill({headers,status,json})
 if(method==='OPTIONS')return route.fulfill({headers,status:204})
 if(path==='/auth/v1/signup')return send(identity(req.postDataJSON().email))
 if(path==='/auth/v1/recover')return send({})
 if(path==='/auth/v1/token'){
  const user=identity(req.postDataJSON().email)
  const part=x=>Buffer.from(JSON.stringify(x)).toString('base64url')
  const token=[part({alg:'HS256'}),part({sub:user.id,exp:Math.floor(Date.now()/1000)+3600}),part('test-fixture')].join('.')
  return send({access_token:token,refresh_token:'fake-refresh',token_type:'bearer',expires_in:3600,user})
 }
 if(path==='/auth/v1/logout')return route.fulfill({headers,status:204})
 const raw=req.headers().authorization?.split('.')[1]
 const user=raw&&JSON.parse(Buffer.from(raw,'base64url')).sub
 if(!user)return send({message:'not signed in'},401)
 if(path==='/auth/v1/user')return send([...accounts.values()].find(x=>x.id===user))
 if(path.startsWith('/storage/v1/object/')){
  const obj=path.split('nori-schoolwork/')[1]
  if(method==='DELETE'){
   const [id]=req.postDataJSON().prefixes
   if(!id.startsWith(user+'/'))return send([],403)
   return send(objects.delete(id)?[{name:id}]:[])
  }
  if(!obj?.startsWith(user+'/'))return send({},403)
  if(method==='POST'){objects.set(obj,true);return send({Key:obj,Id:randomUUID()})}
  return objects.has(obj)?route.fulfill({headers,body:'file',contentType:'image/png'}):send({},404)
 }
 const table=path.split('/').pop()
 assert.ok(db[table],path)
 let data=db[table].filter(x=>table==='profiles'?x.id===user:!x.student_id||x.student_id===user)
 for(const [k,v] of u.searchParams){
  if(k==='select'||table==='curricula'||table==='topics')continue
  data=data.filter(x=>String(k==='preferences->>noriRevision'?x.preferences.noriRevision:x[k])===v.slice(3))
 }
 if(method==='POST'){
  const payload=req.postDataJSON()
  assert.equal(table==='profiles'?payload.id:payload.student_id,user)
  const row={id:randomUUID(),...payload}
  const old=db[table].find(r=>r.id===row.id)
  if(old)Object.assign(old,row);else db[table].push(row)
  data=[row]
 }
 if(method==='PATCH'){
  for(const x of data)Object.assign(x,req.postDataJSON())
 }
 if(u.searchParams.get('select')==='preferences->>noriRevision')data=data.map(x=>({noriRevision:String(x.preferences.noriRevision)}))
 return send(req.headers().accept?.includes('vnd.pgrst.object')?data[0]??null:data)
}
;(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH})
 const context=await browser.newContext()
 await context.route('**/*',r=>intercept(r).catch(e=>{failures.push(e.message);return r.abort()}))
 const p=await context.newPage()
 p.setDefaultTimeout(3500)
 p.on('pageerror',e=>failures.push(e.message))
 const act=async a=>{await p.locator(`[data-do="${a}"]`).last().click();await p.waitForFunction(()=>!busy)}
 const view=k=>p.waitForFunction(k=>page===k&&!busy,k)
 const login=async(email)=>{await p.fill('#email',email+'@example.invalid');await p.fill('#pass','temporary-test-only');await act('login')}
 try{
  await p.goto('http://localhost:3000/')
  await view('signin')
  await act('register');await login('first');await view('confirmEmail');await act('go:signin')
  await login('first');await view('profile')
  await p.fill('#name','First');await p.fill('#goal','Understand algebra');await p.selectOption('#yearGroup','3');await act('savePersonal');await p.fill('#strengths','Checking arithmetic');await p.fill('#struggles','Simultaneous equations');await act('savePersonal');await view('startingPoints')
  await p.selectOption('#startTopic','25');await p.selectOption('#laterTopic','31');await act('saveFocus');await view('studyResources')
  await act('go:upload')
  const image=await p.screenshot()
  await p.setInputFiles('#file',{name:'triangle.png',mimeType:'image/png',buffer:image})
  await p.fill('#notes','Angles in a triangle add to 180 degrees.')
  await act('importWork');await act('link');await view('lesson')
  await act('lessonPlan');await act('generate');await act('accept');await view('plan')
  await act('go:practice');await act('newSet');await act('begin');await act('pick:0');await act('check');await act('next')
  await p.reload();await view('home')
  assert.deepEqual(await p.evaluate(()=>[student.name,student.files.length,student.plan.length,student.attempts.length,student.sets[0].pos]),['First',1,5,1,1])
  assert.equal(objects.size,1)
  assert.equal(await p.evaluate(()=>student.learning.struggles),'Simultaneous equations')
  assert.equal(await p.evaluate(()=>student.learning.yearGroup),'Year 11')
  assert.deepEqual(await p.evaluate(()=>[student.learning.strengths,student.learning.startTopic,student.learning.laterTopic]),['Checking arithmetic',24,30])
  await act('go:account');await act('go:files')
  const id=db.sources[0].id
  await act('source:'+id);await act('removeFile:'+id);await act('deleteFile:'+id)
  assert.equal(objects.size,0);assert.equal(db.sources[0].body,null)
  await act('go:account');await act('logout');await view('signin')
  await login('other');await view('profile')
  assert.equal(await p.evaluate(()=>student.sets.length+student.files.length+student.plan.length),0)
  await act('logout');await p.fill('#email','first@example.invalid');await act('recover');await view('resetSent')
  await act('go:signin');await act('guest');await view('profile')
  const count=requests.length
  await p.fill('#name','Guest');await p.selectOption('#yearGroup','3');await act('savePersonal');await act('skipPersonal');await p.selectOption('#startTopic','3');await act('saveFocus');await act('saveResource');await act('go:topics');await act('lesson:2')
  assert.equal(requests.length,count)
  assert.deepEqual(failures,[])
  console.log('Mocked cloud tests passed: confirmation, sign-in, recovery request, session restore, progress, Storage, ownership, guest mode.')
 }catch(e){
  console.error(await p.locator('body').innerText(),await p.locator('#notice').textContent(),requests.slice(-8),failures)
  throw e
 }finally{await browser.close()}
})()

