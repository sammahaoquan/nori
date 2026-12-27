
// Local storage and cloud adapter. No password or session key is saved to disk.
let student=null,session=null,dbPromise,guestFiles=new Map()
const uid=()=>crypto.randomUUID()
const encode=value=>new TextEncoder().encode(value)
const randomBytes=n=>crypto.getRandomValues(new Uint8Array(n))
function emptyStudent(){return {name:'',grade:10,tier:2,topic:0,goal:'',exam:'',recent:[],files:[],sets:[],mistakes:[],attempts:[],plan:[],prefs:null}}
function database(){
 return dbPromise??=new Promise((resolve,reject)=>{
  const req=indexedDB.open('NoriMathsLocal',1)
  req.onupgradeneeded=()=>{for(const name of ['students','files'])req.result.createObjectStore(name)}
  req.onerror=()=>reject(req.error)
  req.onsuccess=()=>resolve(req.result)
 })
}
async function read(store,key){
 const db=await database()
 return new Promise((resolve,reject)=>{
  const q=db.transaction(store).objectStore(store).get(key)
  q.onsuccess=()=>resolve(q.result)
  q.onerror=()=>reject(q.error)
 })
}
async function vault(email,password,salt){
 const secret=await crypto.subtle.importKey('raw',encode(password),'PBKDF2',false,['deriveKey'])
 const key=await crypto.subtle.deriveKey({name:'PBKDF2',iterations:600000,hash:'SHA-256',salt},secret,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
 return {key,salt,email,revision:0}
}
async function seal(data,id){
 const iv=randomBytes(12)
 const bytes=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:encode(id)},session.key,data)
 return {iv,bytes}
}
function unseal(record,id){
 return crypto.subtle.decrypt({name:'AES-GCM',iv:record.iv,additionalData:encode(id)},session.key,record.bytes)
}
async function unlock(email,password,register){
 const record=await read('students',email)
 if(register&&record)throw Error('A local profile already uses this email. Sign in instead.')
 if(!register&&!record)throw Error('Check your email and password, or create a local account in this browser.')
 session=await vault(email,password,record?.salt||randomBytes(16))
 if(register){
  student=emptyStudent()
  try{await commit()}catch(e){student=session=null;throw e}
 }else{
  try{
   student=JSON.parse(new TextDecoder().decode(await unseal(record,email)))
   session.revision=record.revision
  }catch{student=session=null;throw Error('Could not unlock this profile. Check your email and password.')}
 }
}
// Optimistic version check prevents two open tabs from silently replacing each other's progress.
async function commit(file=null,remove=null){
 if(session?.cloud)return noriCloud.save(file,remove)
 if(!session){
  if(file)guestFiles.set(file.id,file.blob)
  if(remove)guestFiles.delete(remove)
  return
 }
 const {email,salt,revision}=session
 const profile=await seal(encode(JSON.stringify(student)),email)
 const payload=file?await seal(await file.blob.arrayBuffer(),file.id):null
 const db=await database()
 await new Promise((resolve,reject)=>{
  const tx=db.transaction(['students','files'],'readwrite')
  const users=tx.objectStore('students'),files=tx.objectStore('files')
  const q=users.get(email)
  tx.onabort=()=>reject(Error('Could not save. Check browser storage, then reload before continuing.'))
  tx.oncomplete=()=>{session.revision++;resolve()}
  q.onsuccess=()=>{
   if((q.result?.revision||0)!==revision){
    reject(Error('Another tab saved changes. Reload this page and sign in again.'))
    tx.abort();return
   }
   users.put({...profile,revision:revision+1,salt},email)
   if(file)files.put(payload,file.id)
   if(remove)files.delete(remove)
  }
 })
}
async function getFile(meta){
 if(session?.cloud)return noriCloud.download(meta)
 if(!session)return guestFiles.get(meta.id)
 return new Blob([await unseal(await read('files',meta.id),meta.id)],{type:meta.mime})
}

