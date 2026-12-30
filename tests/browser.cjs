
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {resolve}=require('node:path')
;(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined})
 const p=await browser.newPage({viewport:{width:1350,height:870}})
 const errors=[]
 p.setDefaultTimeout(8000)
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 p.on('console',m=>{if(m.type()==='error')console.log(m.text())})
 p.on('request',q=>{if(q.url().startsWith('http'))errors.push('network request')})
 const fill=(id,v)=>p.fill('#'+id,v)
 const act=async id=>{
  await p.locator(`[data-do="${id}"]`).last().click()
  await p.waitForFunction(()=>!busy)
 }
 const route=async k=>assert.equal(await p.evaluate(()=>page),k)
 const snap=async k=>{if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+k+'.png',fullPage:true})}
 const login=async (email,reg=false)=>{
  if(reg)await act('register')
  await fill('email',email+'@example.org');await fill('pass','Temporary-TEST-only')
  await act('login')
  if(reg){await route('profile');await fill('name',email);await p.selectOption('#yearGroup','3');await act('savePersonal');await act('skipPersonal');await route('startingPoints')}
 }
 try{
  await p.goto(pathToFileURL(resolve(process.env.ENTRY||'public/index.html')).href)
  await snap('login')
  await login('Sam',true)
  await act('go:upload');await fill('notes','Percentage increase. Remember to add the amount back.');await act('importWork');await act('link')
  await route('lesson');await act('lessonPlan');await act('generate');await route('preview');await act('accept');await route('plan');await snap('plan');await act('layout:calendar');await snap('calendar');await act('layout:board');await snap('board');await act('layout:agenda')
  await act('go:home');await snap('home')
  await act('go:practice');await act('newSet');await act('set:size:0');await act('begin')
  await act('hint');await act('pick:'+await p.evaluate(()=>item().options.findIndex(x=>x!==item().answer)))
  await act('check');await act('saveMistake');await act('confirmError');await act('next')
  await p.reload();await login('Sam');await route('home')
  assert.deepEqual(await p.evaluate(()=>[student.files.length,student.plan.length,student.mistakes.length,student.sets[0].pos]),[1,5,1,1])
  await act('go:practice');await act('openSet:'+await p.evaluate(()=>student.sets[0].id))
  await fill('number',await p.evaluate(()=>item().answer+'.0'));await act('check');await act('next')
  await act('skip');await act('next');await route('result');await act('suggest');await act('accept')
  await act('go:progress');await snap('progress')
  await act('go:practice');await act('newSet');await act('set:format:1');await act('set:size:0');await act('begin')
  for(let i=0;i<3;i++){await act('flip');await act('rate:'+(i%2))}
  await route('result')
  if(process.env.PDF_TEST){
   await act('go:home');await act('go:upload');await p.setInputFiles('#file',process.env.PDF_TEST)
   await act('importWork');await route('review')
   assert.ok((await p.locator('#text').inputValue()).length>40)
   await act('link');await act('go:account');await act('go:files')
   const id=await p.evaluate(()=>student.files[0].id)
   await act('source:'+id);await act('removeFile:'+id);await act('deleteFile:'+id)
   assert.equal(await p.evaluate(()=>student.files.length),1)
  }
  await p.setViewportSize({width:390,height:844})
  await act('go:home');await snap('phone')
  for(const k of ['home','progress','plan','practice','topics','account']){
   await p.evaluate(k=>actions.go(k),k)
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),k)
  }
  await act('logout');await login('Jo',true)
  assert.equal(await p.evaluate(()=>student.sets.length+student.attempts.length+student.files.length+student.plan.length),0)
  await p.selectOption('#startTopic','11');await act('saveFocus');await act('saveResource');await act('go:topics');await act('lesson:10');await act('lessonPlan');await act('generate');await act('accept')
  assert.equal(await p.evaluate(()=>student.plan[0].topic),10)
  await act('go:home');await act('go:upload')
  await p.selectOption('#kind','1')
  await fill('notes','Percentage decrease. I subtracted 10 rather than 10%.')
  await act('importWork');await fill('correction','Find 10% first, then subtract.')
  await p.check('#confirm');await act('link');await route('lesson')
  assert.equal(await p.evaluate(()=>student.mistakes.length),1)
  await act('lessonPlan');await act('generate');await act('accept')
  const d=await p.evaluate(()=>student.plan[0].date)
  await act('session:'+d);await act('go:edit');await fill('duration','5');await act('saveSession')
  await act('suggest');await act('accept')
  assert.equal(await p.evaluate(()=>student.plan[0].minutes),5)
  await act('go:account');await act('logout')
  await fill('email','Sam@example.org');await fill('pass','Incorrect-Test-Password')
  await act('login');await route('signin')
  assert.equal(await p.evaluate(()=>student),null)
  await act('guest');await fill('name','Guest');await p.selectOption('#yearGroup','3');await act('savePersonal');await act('skipPersonal')
  await p.selectOption('#startTopic','4');await act('saveFocus');await act('saveResource');await act('go:topics');await act('lesson:3');await act('practice:0');await act('begin');await route('exercise')
  await p.reload();await route('signin')
  assert.deepEqual(errors,[])
  console.log('Passed local profiles, isolation, uploads, planner, quiz resume, cards and mobile checks.')
 }catch(e){console.log(await p.locator('body').innerText().catch(()=>''));console.log(await p.locator('#notice').textContent());throw e}
 finally{await browser.close()}
})()

