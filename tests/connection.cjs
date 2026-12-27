
// Live smoke test. Signed-out requests only, no credentials or responses printed.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true})
 try{
  const p=await browser.newPage()
  p.setDefaultTimeout(7000)
  await p.route('**/*',r=>['GET','OPTIONS'].includes(r.request().method())?r.continue():r.abort())
  await p.goto('http://localhost:3000/')
  await p.waitForSelector('[data-do="login"]')
  const result=await p.evaluate(async()=>{
   const {url,key}=window.NORI_CONFIG
   const r=await fetch(url+'/auth/v1/settings',{headers:{apikey:key}})
   return [r.status,!!(await r.json()).external?.email]
  })
  assert.deepEqual(result,[200,true])
  for(const path of ['/.env.local','/supabase/001_schema.sql','/.git/config']){
   const response=await p.request.get('http://localhost:3000'+path)
   assert.equal(response.status(),404)
  }
  console.log('Browser connected to configured Auth endpoint. Email enabled. Private paths inaccessible.')
 }finally{await browser.close()}
})()

