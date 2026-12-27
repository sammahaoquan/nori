-- Read-only checks for a future Supabase test project.
select tablename, rowsecurity from pg_tables
where schemaname='public' order by tablename;
select count(*) as pilot_topics from public.topics where code like '4ma1-%';
select review_status,count(*) from public.materials where content_key like '4ma1-%' group by review_status;
select id,public,file_size_limit,allowed_mime_types from storage.buckets where id='nori-schoolwork';
select tablename,policyname,cmd,roles from pg_policies where schemaname='public'
or (schemaname='storage' and policyname like 'nori_%') order by tablename,policyname;
