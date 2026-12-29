
let pdfReady,schoolwork,previewUrl
const fileById=id=>student.files.find(f=>f.id===id)
function releasePreview(){if(previewUrl)URL.revokeObjectURL(previewUrl);previewUrl=null}
function loadPdf(){
 return pdfReady??=new Promise((resolve,reject)=>{
  const s=document.createElement('script')
  s.src='vendor/pdf-bundle.js'
  s.onerror=()=>reject(Error('The PDF reader is missing. Paste the chapter text instead.'))
  s.onload=async()=>{
   try{
    const urls=window.pdfModules.map(part=>URL.createObjectURL(new Blob([Uint8Array.from(atob(part),c=>c.charCodeAt(0))],{type:'text/javascript'})))
    const lib=await import(urls[0])
    lib.GlobalWorkerOptions.workerSrc=urls[1]
    resolve(lib)
   }catch(e){reject(e)}
  }
  document.head.append(s)
 })
}
async function readPdf(file){
 const lib=await loadPdf()
 const task=lib.getDocument({data:await file.arrayBuffer(),isEvalSupported:false,useWasm:false,useSystemFonts:true})
 try{
  const pdf=await task.promise
  if(pdf.numPages>5)throw Error('Choose a PDF with five pages or fewer.')
  const pages=[]
  for(let i=1;i<=pdf.numPages;i++){
   const page=await pdf.getPage(i)
   const text=await page.getTextContent()
   pages.push(text.items.map(x=>x.str).join(' '))
  }
  return pages.join('\n').trim().slice(0,24000)
 }finally{await task.destroy()}
}
async function importWork(file){
 const marked=$('#kind').value==='1'
 let body=value('notes'),name=value('filename')||file?.name||'Pasted notes'
 if(file){
  if(!['application/pdf','image/jpeg','image/png'].includes(file.type)||file.size>8*1024**2)throw Error('Choose a JPG, PNG or PDF under 8 MB.')
  if(file.type==='application/pdf'){
   try{const extracted=await readPdf(file);body=body||extracted}
   catch(e){throw Error(e.message.includes('five pages')?e.message:'Unable to read that PDF. Try an unlocked PDF or paste the relevant text.')}
  }else{
   const image=await createImageBitmap(file)
   image.close()
  }
 }
 if(!body&&!file)throw Error('Paste notes or choose a file.')
 const match=detectTopic(body+' '+name)
 schoolwork={file,name,body,marked,topic:match??student.topic,matched:match!==undefined,outline:maths.filter(t=>new RegExp('\\b('+t.match+')','i').test(body+' '+name)).slice(0,8).map(t=>({topic:t.id,excerpt:body.slice(0,180)}))}
 show('review')
}
function showUpload(){
 return region('slim',back('home','Learn')+title('Add your schoolwork','Nori reads selectable PDF text locally. For photos and scanned pages, enter the relevant part yourself.')+
 wrap('fields',select('kind','Material',['Notes or chapter','Marked answer sheet'],0)+
 `<label>File (optional)<input type="file" id="file" accept="image/jpeg,image/png,application/pdf"></label><small>JPG, PNG or PDF · Up to 5 pages · 8 MB</small>`+
 input('filename','Title (optional)','','text','placeholder="Chapter or worksheet name" maxlength="120"')+
 `<label>Paste notes or describe your work<textarea rows="4" id="notes" maxlength="24000" placeholder="What are you studying?"></textarea></label>`)+tools(B('importWork','Review material','btn','','ArrowRight')+jump('topics','Start without notes')))
}
function showReview(){
 const m=schoolwork
 if(m.file)previewUrl=URL.createObjectURL(m.file)
 const original=m.file?(m.file.type==='application/pdf'?`<a href="${previewUrl}" target="_blank" rel="noopener" class="txt">Open original PDF ↗</a>`:`<img class="schoolphoto" src="${previewUrl}" alt="Original schoolwork">`):''
 return region('slim',back('upload','Schoolwork')+title('Check your material',esc(m.name))+original+wrap('fields',
 select('topic',m.matched?'Suggested topic · Check before saving':'Choose the matching topic',topics,m.topic)+
 `<label>${m.marked?'Question and your answer':'Study notes'}<textarea rows="5" id="text" maxlength="24000">${esc(m.body)}</textarea></label>`+
 (m.outline?.length?field('Topic outline · Check the matches',wrap('sources',m.outline.map(x=>`<label class=pickfile><input type=checkbox name=outline value=${x.topic} checked>${esc(topics[x.topic])}</label>`).join('')))+sub('Matched from the text, not an AI diagnosis. Uncheck anything unrelated.'):sub('No clear topic outline found. Select the topic above.'))+
 (m.marked?`<label>What was wrong and how should you correct it?<textarea rows="3" id="correction"></textarea></label><label class="pickfile"><input type="checkbox" id="confirm"> I checked this correction against my marked work.</label>`:''))+
 tools(B('link',m.marked?'Confirm mistake and learn':'Save and learn','btn','Check')+jump('home','Cancel')))
}
const workViews={upload:showUpload,review:showReview,
 files(){return region('slim',back('account','Account')+title('My schoolwork')+gap+sectionList(student.files.map(f=>row('source:'+f.id,esc(f.name),topics[f.topic],tile('FileText'))))+tools(jump('upload','Add schoolwork','btn','Plus')))}
}
const workActions={
 importWork(){return importWork($('#file').files[0])},
 async link(){
  const m=schoolwork,body=value('text'),topic=num('topic')
  if(!body)throw Error('Enter the part you want to study.')
  if(m.marked&&(!value('correction')||!$('#confirm').checked))throw Error('Write and confirm the correction first.')
  const id=uid(),record={id,topic,name:m.name,marked:m.marked,body,mime:m.file?.type,outline:all('[name=outline]:checked').map(x=>({topic:+x.value,excerpt:body.slice(0,180)}))}
  student.files.unshift(record)
  if(m.marked)student.mistakes.unshift({id:uid(),topic,q:body.slice(0,200),reason:value('correction'),source:id,level:defaultLevel(),at:Date.now()})
  student.topic=topic
  student.recent=[topic,...student.recent.filter(t=>t!==topic)].slice(0,12)
  await commit(m.file?{id,blob:m.file}:null)
  schoolwork=null
  topicID=topic;sourceID=id;lessonDate=null;show('lesson')
 },
 async source(id){
  const f=fileById(id)
  let original=''
  if(f.mime){
   releasePreview();previewUrl=URL.createObjectURL(await getFile(f))
   original=`<a class="txt" href="${previewUrl}" target="_blank" rel="noopener">Open original file ↗</a>`
  }
  modal(esc(f.name),wrap('notepaper mt',esc(f.body))+original+tools(B('studyFile:'+id,'Study topic')+B('sourceQuiz:'+id,'Quiz','outline')+B('sourceCards:'+id,'Flashcards','outline')+B('configure:'+id,'Plan revision','txt')+B('removeFile:'+id,'Remove','txt red')))
 },
 sourceQuiz(id){setup(fileById(id).topic,0,id)},
 sourceCards(id){setup(fileById(id).topic,1,id)},
 studyFile(id){return lesson(fileById(id).topic,id)},
 removeFile(id){modal('Remove schoolwork?',sub('Nori will remove the file, text and linked mistake. Completed practice results stay in your history.')+tools(B('deleteFile:'+id,'Remove','danger')+B('close','Cancel','txt')))},
 async deleteFile(id){
  student.files=student.files.filter(f=>f.id!==id)
  student.mistakes=student.mistakes.filter(m=>m.source!==id)
  if(student.prefs)student.prefs.sources=student.prefs.sources.filter(k=>k!==id)
  for(const x of [...student.sets,...student.plan])if(x.source===id){x.source=null;x.reason='Saved topic'}
  await commit(null,id);show('files')
 }
}

