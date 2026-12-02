begin;
select plan(14);

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'owner@example.com'),
  ('22222222-2222-2222-2222-222222222222', 'other@example.com');

insert into public.categories (id, owner_id, name, purpose) values
  ('44444444-4444-4444-4444-444444444444', '11111111-1111-1111-1111-111111111111', 'Read Later', 'read_later'),
  ('66666666-6666-6666-6666-666666666666', '22222222-2222-2222-2222-222222222222', 'Repositories', 'github_repos');
insert into public.saved_items (id, owner_id, title, url) values
  ('55555555-5555-5555-5555-555555555555', '11111111-1111-1111-1111-111111111111', 'Owner Item', 'https://example.com/owner'),
  ('77777777-7777-7777-7777-777777777777', '22222222-2222-2222-2222-222222222222', 'Other Item', 'https://example.com/other');
insert into public.item_categories (owner_id, saved_item_id, category_id)
values ('22222222-2222-2222-2222-222222222222', '77777777-7777-7777-7777-777777777777', '66666666-6666-6666-6666-666666666666');

set local role anon;
select throws_ok($$select * from public.item_categories$$, '42501', null, 'anon cannot read item categories');
select throws_ok($$insert into public.item_categories (owner_id, saved_item_id, category_id) values ('11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-555555555555', '44444444-4444-4444-4444-444444444444')$$, '42501', null, 'anon cannot create item categories');
select throws_ok($$update public.item_categories set completed_at = now()$$, '42501', null, 'anon cannot update item categories');
select throws_ok($$delete from public.item_categories$$, '42501', null, 'anon cannot delete item categories');

set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select results_eq(
  $$insert into public.item_categories (owner_id, saved_item_id, category_id) values ('11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-555555555555', '44444444-4444-4444-4444-444444444444') returning saved_item_id$$,
  array['55555555-5555-5555-5555-555555555555'::uuid],
  'an owner categorizes their item'
);
select results_eq(
  $$update public.item_categories set completed_at = now() where saved_item_id = '55555555-5555-5555-5555-555555555555' returning category_id$$,
  array['44444444-4444-4444-4444-444444444444'::uuid],
  'an owner completes a queue membership'
);
select results_eq(
  $$select category_id from public.item_categories where saved_item_id = '55555555-5555-5555-5555-555555555555'$$,
  array['44444444-4444-4444-4444-444444444444'::uuid],
  'an owner reads their membership'
);

set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select throws_ok(
  $$update public.item_categories set completed_at = now() where saved_item_id = '77777777-7777-7777-7777-777777777777' returning saved_item_id$$,
  '23514', null, 'non-queue categories cannot be marked complete'
);
select throws_ok(
  $$insert into public.item_categories (owner_id, saved_item_id, category_id) values ('22222222-2222-2222-2222-222222222222', '55555555-5555-5555-5555-555555555555', '66666666-6666-6666-6666-666666666666')$$,
  '42501', null, 'another user cannot attach an owner item to their category'
);
select is_empty(
  $$select * from public.item_categories where saved_item_id = '55555555-5555-5555-5555-555555555555'$$,
  'another user sees no owner memberships'
);
select is_empty(
  $$update public.item_categories set completed_at = null where saved_item_id = '55555555-5555-5555-5555-555555555555' returning saved_item_id$$,
  'another user cannot update the owner membership'
);
select is_empty(
  $$delete from public.item_categories where saved_item_id = '55555555-5555-5555-5555-555555555555' returning saved_item_id$$,
  'another user cannot delete the owner membership'
);

set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select ok(
  (select completed_at is not null from public.item_categories where saved_item_id = '55555555-5555-5555-5555-555555555555'),
  'the denied writes left the owner completion intact'
);
select results_eq(
  $$delete from public.item_categories where saved_item_id = '55555555-5555-5555-5555-555555555555' returning saved_item_id$$,
  array['55555555-5555-5555-5555-555555555555'::uuid],
  'an owner removes their membership'
);

select * from finish();
rollback;
