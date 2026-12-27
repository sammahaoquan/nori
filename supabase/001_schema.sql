-- Nori v1.3. Run once on a NEW Supabase project, before 002_maths.sql.
-- Uses Supabase Auth and Storage. This file contains no student data.
begin;

create table public.subjects (
 id uuid primary key default gen_random_uuid(), code text not null unique, name text not null
);
create table public.curricula (
 id uuid primary key default gen_random_uuid(), subject_id uuid not null references public.subjects,
 exam_board text not null, course text not null, version text not null, tiers text[] not null,
 unique(subject_id,exam_board,course,version)
);
create table public.chapters (
 id uuid primary key default gen_random_uuid(), curriculum_id uuid not null references public.curricula,
 name text not null, position int not null, unique(curriculum_id,name)
);
create table public.topics (
 id uuid primary key default gen_random_uuid(), chapter_id uuid not null references public.chapters,
 code text not null unique, name text not null, position int not null, unique(chapter_id,name)
);
create table public.skills (
 id uuid primary key default gen_random_uuid(), topic_id uuid not null references public.topics,
 name text not null, tier text not null, level int not null check(level between 1 and 3),
 unique(topic_id,name,tier,level)
);
create table public.materials (
 id uuid primary key default gen_random_uuid(), skill_id uuid not null references public.skills,
 content_key text not null, version int not null default 1,
 kind text not null check(kind in ('summary','example','quiz','flashcard','misconception')),
 difficulty smallint not null check(difficulty between 0 and 2),
 content jsonb not null, review_status text not null default 'draft' check(review_status in ('draft','approved','retired')),
 unique(content_key,version)
);

create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade, name text, grade smallint not null,
 created_at timestamptz not null default now()
);
create table public.student_subjects (
 id uuid primary key default gen_random_uuid(), student_id uuid not null references public.profiles on delete cascade,
 curriculum_id uuid not null references public.curricula, tier text not null,
 topic_id uuid references public.topics, goal text, preferences jsonb not null default '{}',
 unique(student_id,curriculum_id), unique(student_id,id)
);
create table public.sources (
 id uuid primary key default gen_random_uuid(), student_id uuid not null references public.profiles on delete cascade,
 topic_id uuid references public.topics, filename text not null, storage_path text unique, mime_type text,
 body text, status text not null default 'pending' check(status in ('pending','ready','confirmed','failed')),
 analysis jsonb, created_at timestamptz not null default now(),
 check(storage_path is null or storage_path = student_id::text || '/' || id::text || '/original'),
 unique(student_id,id)
);
create table public.study_sets (
 id uuid primary key default gen_random_uuid(), student_id uuid not null references public.profiles on delete cascade,
 topic_id uuid not null references public.topics, source_id uuid, title text not null,
 format text not null check(format in ('quiz','flashcard')), instructions text,
 position int not null default 0 check(position>=0), created_at timestamptz not null default now(), completed_at timestamptz,
 archived_at timestamptz,
 foreign key(student_id,source_id) references public.sources(student_id,id) on delete set null (source_id),
 unique(student_id,id)
);
create table public.items (
 id uuid primary key default gen_random_uuid(), student_id uuid not null references public.profiles on delete cascade,
 set_id uuid not null, skill_id uuid not null references public.skills, material_id uuid references public.materials,
 mistake_id uuid, position int not null, difficulty smallint not null check(difficulty between 0 and 2),
 prompt text not null, choices jsonb, answer_key jsonb not null, explanation text, marking_rule text,
 shown_at timestamptz,
 foreign key(student_id,set_id) references public.study_sets(student_id,id) on delete cascade,
 unique(set_id,position), unique(student_id,id)
);
create table public.attempts (
 id uuid primary key default gen_random_uuid(), student_id uuid not null references public.profiles on delete cascade,
 item_id uuid not null, submitted_at timestamptz not null default now(), answer text, correct boolean,
 used_hint boolean not null default false, rating text check(rating in ('known','again')), skipped boolean not null default false,
 check((skipped and correct is null and rating is null) or
       (not skipped and ((correct is null) <> (rating is null)))),
 foreign key(student_id,item_id) references public.items(student_id,id) on delete cascade,
 unique(student_id,id)
);
create table public.mistakes (
 id uuid primary key default gen_random_uuid(), student_id uuid not null references public.profiles on delete cascade,
 skill_id uuid not null references public.skills, source_id uuid, attempt_id uuid, question text not null,
 error_code text, correction text, status text not null default 'pending' check(status in ('pending','confirmed','dismissed','resolved')),
 created_at timestamptz not null default now(),
 foreign key(student_id,source_id) references public.sources(student_id,id) on delete set null (source_id),
 foreign key(student_id,attempt_id) references public.attempts(student_id,id) on delete set null (attempt_id),
 unique(student_id,id)
);
alter table public.items add foreign key(student_id,mistake_id) references public.mistakes(student_id,id) on delete set null (mistake_id);
create table public.revision_plans (
 id uuid primary key default gen_random_uuid(), student_id uuid not null references public.profiles on delete cascade,
 student_subject_id uuid not null, study_days smallint[] not null,
 daily_minutes int not null check(daily_minutes between 1 and 1440), exam_date date, version int not null default 1,
 status text not null default 'draft' check(status in ('draft','active','archived')),
 created_at timestamptz not null default now(),
 check(cardinality(study_days)>0 and study_days <@ array[0,1,2,3,4,5,6]::smallint[]),
 foreign key(student_id,student_subject_id) references public.student_subjects(student_id,id) on delete cascade,
 unique(student_subject_id,version),unique(student_id,id)
);
create unique index one_active_plan on public.revision_plans(student_subject_id) where status='active';
create table public.reviews (
 id uuid primary key default gen_random_uuid(), student_id uuid not null references public.profiles on delete cascade,
 plan_id uuid not null, skill_id uuid not null references public.skills, source_id uuid, mistake_id uuid, attempt_id uuid, set_id uuid,
 study_date date not null, start_time time, activity text not null check(activity in ('lesson','quiz','flashcard')),
 minutes int not null check(minutes>0), priority int not null default 0, reason text not null,
 edited boolean not null default false, completed_at timestamptz,
 foreign key(student_id,plan_id) references public.revision_plans(student_id,id) on delete cascade,
 foreign key(student_id,source_id) references public.sources(student_id,id) on delete set null (source_id),
 foreign key(student_id,mistake_id) references public.mistakes(student_id,id) on delete set null (mistake_id),
 foreign key(student_id,attempt_id) references public.attempts(student_id,id) on delete set null (attempt_id),
 foreign key(student_id,set_id) references public.study_sets(student_id,id) on delete set null (set_id),
 unique(plan_id,study_date) deferrable initially deferred
);
create table public.ai_usage (
 id uuid primary key default gen_random_uuid(), student_id uuid not null references public.profiles on delete cascade,
 request_id uuid not null unique, category text not null check(category in ('content','help','upload')),
 units smallint not null default 1 check(units>0), created_at timestamptz not null default now(),
 outcome text not null check(outcome in ('reserved','success','failure')), model text,
 input_tokens int check(input_tokens>=0), output_tokens int check(output_tokens>=0),
 cost_usd numeric(12,8) not null default 0 check(cost_usd>=0)
);
create index usage_by_student on public.ai_usage(student_id,created_at,category);
create index attempts_by_student on public.attempts(student_id,submitted_at desc);
create index seen_materials on public.items(student_id,material_id,shown_at);
create index review_dates on public.reviews(student_id,study_date);

-- No anonymous access. Private foreign keys include student_id to prevent linking another student's records.
do $policies$
declare t text; owner_col text;
begin
 foreach t in array array['subjects','curricula','chapters','topics','skills','materials','profiles','student_subjects','sources','study_sets','items','attempts','mistakes','revision_plans','reviews','ai_usage'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from public, anon, authenticated',t);
  execute format('grant all on public.%I to service_role',t);
  execute format('grant select on public.%I to authenticated',t);
  if t in ('subjects','curricula','chapters','topics','skills') then
   execute format('create policy read_curriculum on public.%I for select to authenticated using (true)',t);
  elsif t='materials' then
   create policy approved_only on public.materials for select to authenticated using (review_status='approved');
  else
   owner_col:=case when t='profiles' then 'id' else 'student_id' end;
   execute format('create policy own_rows on public.%I for all to authenticated using ((select auth.uid())=%I) with check ((select auth.uid())=%I)',t,owner_col,owner_col);
   if t in ('ai_usage','items','attempts') then
    -- Future backend will validate answers and write authoritative attempts and billing.
    continue;
   end if;
   execute format('grant insert, update on public.%I to authenticated',t);
   if t in ('mistakes','reviews','revision_plans') then
    execute format('grant delete on public.%I to authenticated',t);
   end if;
  end if;
 end loop;
end;
$policies$;

-- Store each original under <student UUID>/<source UUID>/original.
-- The backend handles deletions so it can also clear extracted text and plan references.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('nori-schoolwork','nori-schoolwork',false,8388608,array['application/pdf','image/jpeg','image/png']);
create policy nori_private_read on storage.objects for select to authenticated
using(bucket_id='nori-schoolwork' and (storage.foldername(name))[1]=(select auth.uid())::text
 and exists(select 1 from public.sources s where s.student_id=(select auth.uid()) and s.storage_path=objects.name));
create policy nori_private_upload on storage.objects for insert to authenticated
with check(bucket_id='nori-schoolwork' and (storage.foldername(name))[1]=(select auth.uid())::text
 and exists(select 1 from public.sources s where s.student_id=(select auth.uid()) and s.storage_path=objects.name));
commit;
