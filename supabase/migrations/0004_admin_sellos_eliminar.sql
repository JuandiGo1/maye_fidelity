-- Admin: quitar sellos y eliminar clientes

-- Nueva acción en el historial
alter table public.audit_log drop constraint audit_log_accion_check;
alter table public.audit_log add constraint audit_log_accion_check
  check (accion in ('registro', 'sello', 'canje', 'edicion', 'quitar_sello'));

-- Constancia de clientes eliminados. Sin datos personales: solo quién y cuándo.
create table public.eliminaciones (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  actor_id uuid references public.staff_users(id) on delete set null,
  customer_id uuid not null,
  sellos int not null default 0
);
alter table public.eliminaciones enable row level security;

-- Quita los últimos N sellos del ciclo actual (no deja menos sellos que un premio ya canjeado)
create or replace function public.quitar_sellos(p_customer_id uuid, p_staff_id uuid, p_cantidad int, p_motivo text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_card public.cards%rowtype;
  v_nuevos int;
  v_hito int;
begin
  select * into v_card from public.cards where customer_id = p_customer_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'cliente_no_existe');
  end if;

  if p_cantidad < 1 or p_cantidad > v_card.sellos then
    return jsonb_build_object('ok', false, 'error', 'cantidad_invalida', 'sellos', v_card.sellos);
  end if;

  v_nuevos := v_card.sellos - p_cantidad;

  select max(t.sellos_requeridos) into v_hito
  from public.redemptions r join public.reward_tiers t on t.id = r.tier_id
  where r.card_id = v_card.id and r.ciclo = v_card.ciclo;

  if v_hito is not null and v_nuevos < v_hito then
    return jsonb_build_object('ok', false, 'error', 'canje_vigente', 'hito', v_hito, 'sellos', v_card.sellos);
  end if;

  delete from public.stamps where id in (
    select id from public.stamps
    where card_id = v_card.id and ciclo = v_card.ciclo
    order by created_at desc
    limit p_cantidad
  );

  update public.cards set sellos = v_nuevos, updated_at = now() where id = v_card.id;

  insert into public.audit_log (actor_id, customer_id, accion, detalle)
  values (p_staff_id, p_customer_id, 'quitar_sello',
          jsonb_build_object('cantidad', p_cantidad, 'sellos', v_nuevos, 'ciclo', v_card.ciclo, 'motivo', nullif(trim(p_motivo), '')));

  return jsonb_build_object('ok', true, 'sellos', v_nuevos);
end;
$$;

revoke all on function public.quitar_sellos(uuid, uuid, int, text) from public, anon, authenticated;
grant execute on function public.quitar_sellos(uuid, uuid, int, text) to service_role;
