-- ChemNotebook cloud setup draft. Run in a dedicated Supabase project.
-- This does not activate hosting, authentication or synchronization.
-- Create your personal Auth account in the dashboard and disable public sign-ups.
begin;
create table public.chemnotebook_experiments (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 title text not null,
 data jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 revision bigint not null default 1
);
create index chemnotebook_owner_idx on public.chemnotebook_experiments(owner_id);
alter table public.chemnotebook_experiments enable row level security;
revoke all on public.chemnotebook_experiments from anon, authenticated;
grant select, insert, update, delete on public.chemnotebook_experiments to authenticated;
create policy chemnotebook_owner_only on public.chemnotebook_experiments
 for all to authenticated using (owner_id = (select auth.uid()))
 with check (owner_id = (select auth.uid()));
create function public.chemnotebook_touch() returns trigger language plpgsql
 set search_path = '' as $$
begin
 new.updated_at = now();
 new.revision = old.revision + 1;
 return new;
end;
$$;
create trigger chemnotebook_touch before update on public.chemnotebook_experiments
 for each row execute function public.chemnotebook_touch();
insert into storage.buckets(id,name,public)
 values ('chemnotebook-private','chemnotebook-private',false);
create policy chemnotebook_private_files on storage.objects
 for all to authenticated
 using (bucket_id = 'chemnotebook-private' and (storage.foldername(name))[1] = (select auth.uid()::text))
 with check (bucket_id = 'chemnotebook-private' and (storage.foldername(name))[1] = (select auth.uid()::text));
commit;
-- File keys must begin with the signed-in user's UUID.
-- Never use the service role or secret key in the browser or GitHub.
-- Verify anonymous and second-account access denial before entering research data.
