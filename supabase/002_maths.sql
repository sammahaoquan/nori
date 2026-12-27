-- Initial local course mapping. Run after 001_schema.sql. Safe to repeat.
-- Starter summaries remain drafts pending a teacher's review.
begin;
insert into public.subjects(code,name) values ('maths','Mathematics') on conflict(code) do nothing;
insert into public.curricula(subject_id,exam_board,course,version,tiers)
select id,'Pearson Edexcel','International GCSE Mathematics A','4MA1',array['Foundation','Higher']
from public.subjects where code='maths' on conflict do nothing;

create temporary table seed_maths (position int primary key,chapter text,topic text,summary text) on commit drop;
insert into seed_maths values
(0, 'Number', 'Percentage increase', 'Multiply the original amount by 1 plus the rate divided by 100.'),
(1, 'Number', 'Percentage decrease', 'Subtract the discount from the original amount.'),
(2, 'Number', 'Fractions of amounts', 'Divide by the denominator, then multiply by the numerator.'),
(3, 'Number', 'Ratio sharing', 'Divide by the total number of parts to find the value of one part.'),
(4, 'Number', 'Simple interest', 'Multiply the original amount by the annual rate and the number of years.'),
(5, 'Algebra', 'Linear equations', 'Undo addition or subtraction first, then divide both sides by the coefficient of x.'),
(6, 'Algebra', 'Expanding brackets', 'Multiply every term inside the brackets by the outside factor.'),
(7, 'Algebra', 'Substitution', 'Replace each variable with its value before doing the arithmetic.'),
(8, 'Algebra', 'Arithmetic sequences', 'Find the common difference and add it to the last term.'),
(9, 'Graphs', 'Straight-line graphs', 'In y = mx + c, multiply x by the gradient m and add the intercept c.'),
(10, 'Geometry', 'Angles in a triangle', 'The interior angles of a triangle add to 180°.'),
(11, 'Geometry', 'Rectangle area', 'Multiply the length by the width. Write the area in square units.'),
(12, 'Geometry', 'Triangle area', 'Multiply the base by the perpendicular height, then halve the result.'),
(13, 'Geometry', 'Circle circumference', 'Multiply the diameter by π. The diameter is twice the radius.'),
(14, 'Geometry', 'Volume of cuboids', 'Multiply length, width and height, using the same units throughout.'),
(15, 'Statistics', 'Mean', 'Add every value and divide the sum by the number of values.'),
(16, 'Statistics', 'Range', 'Subtract the smallest value from the largest value.'),
(17, 'Probability', 'Probability', 'The probabilities of an event and its complement add to 100%.'),
(18, 'Measures', 'Speed and distance', 'Multiply speed by time to find distance. Check the units first.'),
(19, 'Number', 'Negative numbers', 'Subtracting a negative number is the same as adding its positive opposite.');

insert into public.chapters(curriculum_id,name,position)
select c.id,s.chapter,min(s.position) from seed_maths s cross join public.curricula c
join public.subjects b on b.id=c.subject_id
where c.version='4MA1' and b.code='maths' and c.exam_board='Pearson Edexcel' and c.course='International GCSE Mathematics A'
group by c.id,s.chapter on conflict do nothing;
insert into public.topics(chapter_id,code,name,position)
select h.id,'4ma1-'||s.position,s.topic,s.position from seed_maths s
join public.chapters h on h.name=s.chapter join public.curricula c on c.id=h.curriculum_id
join public.subjects b on b.id=c.subject_id where c.version='4MA1' and b.code='maths' and c.exam_board='Pearson Edexcel' and c.course='International GCSE Mathematics A'
on conflict do nothing;
insert into public.skills(topic_id,name,tier,level)
select t.id,s.topic,'shared',1 from seed_maths s join public.topics t on t.code='4ma1-'||s.position
on conflict do nothing;
insert into public.materials(skill_id,content_key,kind,difficulty,content)
select k.id,t.code||'-summary','summary',1,jsonb_build_object('text',s.summary)
from seed_maths s join public.topics t on t.code='4ma1-'||s.position
join public.skills k on k.topic_id=t.id and k.name=s.topic and k.tier='shared' and k.level=1
on conflict do nothing;
commit;
