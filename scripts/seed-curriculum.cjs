
const fs=require('node:fs'),vm=require('node:vm')
const {maths,exercise}=vm.runInNewContext(['library','curriculum'].map(f=>fs.readFileSync('public/src/'+f+'.js','utf8')).join('\n')+';({maths,exercise})')
const quote=s=>"'"+String(s).replaceAll("'","''")+"'"
const rows=maths.map(t=>`(${t.id},${quote(t.chapter)},${quote(t.title)},${quote(t.hint)},${quote(t.higher?'Higher':'shared')},${quote(JSON.stringify(t.skills))}::jsonb)`).join(',\n')
let sql=`-- Run AFTER 001_schema.sql and 002_maths.sql. Safe to repeat.
-- Original focused practice, not a complete syllabus or Pearson examination questions.
-- Adds 24 topics while retaining all existing topic IDs and student records.
-- No changes to Auth, Storage, RLS or private student tables.
begin;
alter table public.topics add column if not exists tier text not null default 'shared';
alter table public.topics add column if not exists learning_objectives jsonb not null default '[]'::jsonb;
create temporary table nori_curriculum_seed(position int,chapter text,title text,summary text,tier text,objectives jsonb) on commit drop;
insert into nori_curriculum_seed values
${rows};
insert into public.chapters(curriculum_id,name,position)
select c.id,s.chapter,min(s.position) from nori_curriculum_seed s cross join public.curricula c
where c.version='4MA1' and c.exam_board='Pearson Edexcel' and c.course='International GCSE Mathematics A'
group by c.id,s.chapter on conflict(curriculum_id,name) do nothing;
insert into public.topics(chapter_id,code,name,position,tier,learning_objectives)
select h.id,'4ma1-'||s.position,s.title,s.position,s.tier,s.objectives from nori_curriculum_seed s
join public.chapters h on h.name=s.chapter join public.curricula c on c.id=h.curriculum_id
where c.version='4MA1' and c.exam_board='Pearson Edexcel' and c.course='International GCSE Mathematics A'
on conflict(code) do update set tier=excluded.tier,learning_objectives=excluded.learning_objectives;
insert into public.skills(topic_id,name,tier,level)
select t.id,s.title,s.tier,1 from nori_curriculum_seed s join public.topics t on t.code='4ma1-'||s.position
on conflict do nothing;
create temporary table nori_material_seed(position int,content_key text,kind text,difficulty int,content jsonb) on commit drop;
insert into nori_material_seed values
`
const materials=[]
for(const t of maths){
 const add=(key,kind,level,obj)=>materials.push(`(${t.id},${quote(`4ma1-${t.id}-v2-${key}`)},${quote(kind)},${level},${quote(JSON.stringify(obj))}::jsonb)`)
 add('summary','summary',0,{text:t.hint,objectives:t.skills})
 for(let level=0;level<3;level++)for(let n=0;n<5;n++){
  const q=exercise(t.id,level,n*11)
  add(`quiz-${level}-${n}`,'quiz',level,{question:q.q,answer:q.answer,explanation:q.why,answerType:'number'})
 }
 add('card','flashcard',0,{front:`What is the key method for ${t.title.toLowerCase()}?`,back:t.hint})
}
sql+=materials.join(',\n')+`;
-- Seed material stays draft until reviewed by a teacher.
insert into public.materials(skill_id,content_key,kind,difficulty,content)
select k.id,m.content_key,m.kind,m.difficulty,m.content from nori_material_seed m
join nori_curriculum_seed s on s.position=m.position
join public.topics t on t.code='4ma1-'||s.position
join public.skills k on k.topic_id=t.id and k.name=s.title and k.tier=s.tier and k.level=1
on conflict(content_key,version) do nothing;
commit;
-- Verify 44 topics, including 8 Higher-only additions.
select count(*) as topic_count from public.topics where code like '4ma1-%';
`
fs.writeFileSync('supabase/005_curriculum_and_learning.sql',sql)
console.log(`Prepared ${maths.length} topics and ${materials.length} draft materials.`)
