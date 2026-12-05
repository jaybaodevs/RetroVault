begin;
select plan(13);

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'owner@example.com'),
  ('22222222-2222-2222-2222-222222222222', 'other@example.com');

set local role anon;
select throws_ok($$select * from public.saved_items$$, '42501', null, 'anon cannot read saved items');
select throws_ok($$insert into public.saved_items (owner_id, title, url) values ('11111111-1111-1111-1111-111111111111', 'Recipe', 'https://example.com/recipe')$$, '42501', null, 'anon cannot create saved items');
select throws_ok($$update public.saved_items set title = 'Changed'$$, '42501', null, 'anon cannot update saved items');
select throws_ok($$delete from public.saved_items$$, '42501', null, 'anon cannot delete saved items');

set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select results_eq(
  $$insert into public.saved_items (id, owner_id, title, url, notes, is_favorite, is_quick_access) values ('55555555-5555-5555-5555-555555555555', '11111111-1111-1111-1111-111111111111', 'Recipe', 'https://example.com/recipe', 'Sauce notes', true, true) returning title$$,
  array['Recipe'],
  'an owner creates a saved item'
);
select results_eq(
  $$select title from public.saved_items where id = '55555555-5555-5555-5555-555555555555'$$,
  array['Recipe'],
  'an owner reads their saved item'
);
select results_eq(
  $$update public.saved_items set title = 'Pasta Recipe' where id = '55555555-5555-5555-5555-555555555555' returning title$$,
  array['Pasta Recipe'],
  'an owner updates their saved item'
);

set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select throws_ok(
  $$insert into public.saved_items (owner_id, title, url) values ('11111111-1111-1111-1111-111111111111', 'Injected', 'https://example.com/injected')$$,
  '42501', null, 'another user cannot create an item for the owner'
);
select is_empty($$select * from public.saved_items$$, 'another user sees no owner items');
select is_empty(
  $$update public.saved_items set title = 'Stolen' where id = '55555555-5555-5555-5555-555555555555' returning id$$,
  'another user cannot update the owner item'
);
select is_empty(
  $$delete from public.saved_items where id = '55555555-5555-5555-5555-555555555555' returning id$$,
  'another user cannot delete the owner item'
);

set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select results_eq(
  $$select title from public.saved_items where id = '55555555-5555-5555-5555-555555555555'$$,
  array['Pasta Recipe'],
  'the denied writes left the owner item intact'
);
select results_eq(
  $$delete from public.saved_items where id = '55555555-5555-5555-5555-555555555555' returning title$$,
  array['Pasta Recipe'],
  'an owner deletes their saved item'
);

select * from finish();
rollback;
