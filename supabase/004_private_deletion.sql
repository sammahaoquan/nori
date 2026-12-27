-- Optional follow-up to 001. Only the owner can remove an original.
-- Run once to let the client remove its own uploads. Metadata is cleared by the app afterwards.
begin;
drop policy if exists nori_delete_own_original on storage.objects;
create policy nori_delete_own_original on storage.objects for delete to authenticated
using(bucket_id='nori-schoolwork' and (storage.foldername(name))[1]=(select auth.uid())::text
 and exists(select 1 from public.sources s where s.student_id=(select auth.uid()) and s.storage_path=objects.name));
commit;
