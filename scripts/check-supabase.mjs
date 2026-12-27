import { getConfig } from './settings.mjs'
const { url, key }=getConfig()
for(const [label,path] of [['Auth','/auth/v1/settings'],['Database','/rest/v1/'],['Curriculum access','/rest/v1/topics?select=id&limit=0'],['Student access','/rest/v1/profiles?select=id&limit=0']]){
 try{
  const res=await fetch(url+path,{headers:{apikey:key},signal:AbortSignal.timeout(10000),redirect:'error'})
  const data=await res.json().catch(()=>({}))
  console.log(label,res.status,label==='Auth'&&res.ok?{email:data.external?.email,registration:!data.disable_signup,autoConfirm:data.mailer_autoconfirm}:data.code||'')
  if(label==='Auth'&&!res.ok)process.exitCode=1
 }catch(e){console.log(label,e.cause?.code||'Unable to reach Supabase');process.exitCode=1;break}
}
