begin;
select plan(20);

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'owner@example.com'),
  ('22222222-2222-2222-2222-222222222222', 'other@example.com');

insert into public.categories (id, owner_id, name, purpose) values
  ('44444444-4444-4444-4444-444444444444', '11111111-1111-1111-1111-111111111111', 'Watch Later', 'watch_later');

set local role anon;
select throws_ok($$select * from public.categories$$, '42501', null, 'anon cannot read categories');
select throws_ok($$insert into public.categories (owner_id, name) values ('11111111-1111-1111-1111-111111111111', 'Recipes')$$, '42501', null, 'anon cannot create categories');
select throws_ok($$update public.categories set name = 'Changed'$$, '42501', null, 'anon cannot rename categories');
select throws_ok($$delete from public.categories$$, '42501', null, 'anon cannot delete categories');

set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select is(
  (select count(*) from public.ensure_default_categories()),
  4::bigint,
  'default categories are initialized for the owner'
);
select is(
  (select count(*) from public.ensure_default_categories()),
  4::bigint,
  'default category initialization is idempotent'
);
select results_eq(
  $$insert into public.categories (id, owner_id, name) values ('33333333-3333-3333-3333-333333333333', '11111111-1111-1111-1111-111111111111', 'Recipes') returning name$$,
  array['Recipes'],
  'an owner creates a category'
);
select results_eq(
  $$select name from public.categories where id = '33333333-3333-3333-3333-333333333333'$$,
  array['Recipes'],
  'an owner reads their category'
);
select is(
  (select is_pinned from public.categories where id = '33333333-3333-3333-3333-333333333333'),
  false,
  'a new category starts unpinned'
);
select results_eq(
  $$update public.categories set name = 'Food' where id = '33333333-3333-3333-3333-333333333333' returning name$$,
  array['Food'],
  'an owner renames their category'
);
select results_eq(
  $$update public.categories set is_pinned = true where id = '33333333-3333-3333-3333-333333333333' returning is_pinned$$,
  array[true],
  'an owner pins their category'
);
select is_empty(
  $$delete from public.categories where id = '44444444-4444-4444-4444-444444444444' returning id$$,
  'the built-in queue category cannot be deleted'
);

set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select throws_ok(
  $$insert into public.categories (owner_id, name) values ('11111111-1111-1111-1111-111111111111', 'Injected')$$,
  '42501', null, 'another user cannot create a category for the owner'
);
select is_empty($$select * from public.categories$$, 'another user sees no owner categories');
select is_empty(
  $$update public.categories set name = 'Stolen' where id = '33333333-3333-3333-3333-333333333333' returning id$$,
  'another user cannot rename the owner category'
);
select is_empty(
  $$update public.categories set is_pinned = false where id = '33333333-3333-3333-3333-333333333333' returning id$$,
  'another user cannot change the owner category pin'
);
select is_empty(
  $$delete from public.categories where id = '33333333-3333-3333-3333-333333333333' returning id$$,
  'another user cannot delete the owner category'
);

set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select results_eq(
  $$select name from public.categories where id = '33333333-3333-3333-3333-333333333333'$$,
  array['Food'],
  'the denied writes left the owner category intact'
);
select is(
  (select is_pinned from public.categories where id = '33333333-3333-3333-3333-333333333333'),
  true,
  'the denied pin update left the owner pin intact'
);
select results_eq(
  $$delete from public.categories where id = '33333333-3333-3333-3333-333333333333' returning name$$,
  array['Food'],
  'an owner deletes their custom category'
);

select * from finish();
rollback;
