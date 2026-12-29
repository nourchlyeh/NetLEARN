-- Apply to the intended Supabase project before enabling accounts.
create table public.netlearn_student_memory (
  user_id uuid primary key references auth.users(id) on delete cascade,
  revision bigint not null check (revision > 0 and revision <= 9007199254740991),
  memory jsonb not null check (jsonb_typeof(memory) = 'object' and octet_length(memory::text) <= 3000000),
  updated_at timestamptz not null default now()
);
alter table public.netlearn_student_memory enable row level security;
-- No public policies: only the dedicated server secret role may access this table.
revoke all on table public.netlearn_student_memory from public, anon, authenticated;
grant select, insert, update, delete on table public.netlearn_student_memory to service_role;
create function public.netlearn_memory_cas(p_user_id uuid, p_expected_revision bigint, p_memory jsonb)
returns boolean
language plpgsql security invoker set search_path = ''
as $$
declare affected integer;
begin
  if p_expected_revision < 0 or p_expected_revision >= 9007199254740991 then return false; end if;
  if p_expected_revision = 0 then
    insert into public.netlearn_student_memory(user_id,revision,memory)
    values(p_user_id,1,p_memory) on conflict (user_id) do nothing;
  else
    update public.netlearn_student_memory set revision=p_expected_revision+1,memory=p_memory,updated_at=now()
    where user_id=p_user_id and revision=p_expected_revision;
  end if;
  get diagnostics affected = row_count;
  return affected = 1;
end;
$$;
revoke all on function public.netlearn_memory_cas(uuid,bigint,jsonb) from public, anon, authenticated;
grant execute on function public.netlearn_memory_cas(uuid,bigint,jsonb) to service_role;
