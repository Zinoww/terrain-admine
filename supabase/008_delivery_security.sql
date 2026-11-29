-- À exécuter APRÈS 007, dans le projet Supabase commun aux deux apps.
-- Peut être relancé. Ne supprime aucune donnée. Tout est appliqué, ou rien.
begin;

-- 1. Un technicien ne peut changer QUE le statut de ses interventions.
--    Toutes les autres colonnes sont protégées, y compris celles ajoutées plus tard.
--    Sans utilisateur connecté (SQL Editor, maintenance), ce contrôle ne s'applique pas ;
--    les accès anonymes restent bloqués par les règles RLS.
create or replace function public.guard_intervention_update() returns trigger
language plpgsql set search_path=public as $$
begin
  if auth.uid() is not null and not is_admin() and (to_jsonb(new) - 'status') is distinct from (to_jsonb(old) - 'status') then
    raise exception 'Modification non autorisée';
  end if;
  return new;
end $$;
drop trigger if exists guard_int on public.interventions;
create trigger guard_int before update on public.interventions
  for each row execute function public.guard_intervention_update();

-- 2. Une quantité négative ou nulle n'a aucun effet (avant, une quantité négative augmentait le stock).
--    Pas d'erreur : elle bloquerait l'envoi sur les téléphones qui ont encore une ancienne saisie.
create or replace function public.use_stock(item uuid, n int) returns void
language sql security definer set search_path=public as $$
  update stock_items set qty=greatest(qty-n,0) where id=item and assigned_to=auth.uid() and n>0
$$;
revoke all on function public.use_stock(uuid, int) from public, anon;
grant execute on function public.use_stock(uuid, int) to authenticated;

-- 3. Droits sur les PV : reprend ceux déjà en place sur le projet en ligne, pour qu'une
--    nouvelle installation ait les mêmes. Un technicien ne crée un PV que pour une
--    intervention qui lui est affectée, et seul un administrateur peut supprimer un PV.
alter table public.pv enable row level security;
drop policy if exists pv_rw on public.pv;
drop policy if exists pv_sel on public.pv;
drop policy if exists pv_ins on public.pv;
drop policy if exists pv_upd on public.pv;
drop policy if exists pv_del on public.pv;
create policy pv_sel on public.pv for select using(tech_id=auth.uid() or is_admin());
create policy pv_ins on public.pv for insert with check(
  is_admin() or (tech_id=auth.uid() and exists(
    select 1 from public.interventions i where i.id=pv.intervention_id and i.assigned_to=auth.uid())));
create policy pv_upd on public.pv for update using(tech_id=auth.uid() or is_admin()) with check(
  is_admin() or (tech_id=auth.uid() and exists(
    select 1 from public.interventions i where i.id=pv.intervention_id and i.assigned_to=auth.uid())));
create policy pv_del on public.pv for delete using(is_admin());

commit;
