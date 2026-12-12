alter table public.works add column if not exists workspace jsonb;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'works' and policyname = 'users can update own works'
  ) then
    create policy "users can update own works" on public.works
      for update to authenticated
      using (auth.uid() = user_id)
      with check (auth.uid() = user_id);
  end if;
end
$$;
