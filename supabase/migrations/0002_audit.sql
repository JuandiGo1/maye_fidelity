-- Historial de cambios (auditoría): qué pasó, quién lo hizo y cuándo.
-- actor_id = null significa que lo hizo el propio cliente (autoregistro).

create table public.audit_log (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  actor_id uuid references public.staff_users(id) on delete set null,
  customer_id uuid not null references public.customers(id) on delete cascade,
  accion text not null check (accion in ('registro', 'sello', 'canje', 'edicion')),
  detalle jsonb not null default '{}'::jsonb
);
create index audit_log_cliente_idx on public.audit_log (customer_id, created_at desc);
create index audit_log_fecha_idx on public.audit_log (created_at desc);
alter table public.audit_log enable row level security;

-- Relleno con lo que ya existía
insert into public.audit_log (created_at, actor_id, customer_id, accion, detalle)
select created_at, null, id, 'registro', '{}'::jsonb from public.customers;

insert into public.audit_log (created_at, actor_id, customer_id, accion, detalle)
select created_at, staff_id, customer_id, 'sello', jsonb_build_object('ciclo', ciclo) from public.stamps;

insert into public.audit_log (created_at, actor_id, customer_id, accion, detalle)
select r.created_at, r.staff_id, r.customer_id, 'canje',
       jsonb_build_object('ciclo', r.ciclo, 'hito', t.sellos_requeridos, 'producto', o.producto)
from public.redemptions r
join public.reward_tiers t on t.id = r.tier_id
join public.reward_options o on o.id = r.option_id;

-- Sumar sello: ahora deja constancia en el historial
create or replace function public.add_stamp(p_customer_id uuid, p_staff_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_card public.cards%rowtype;
  v_today date := (now() at time zone 'America/Bogota')::date;
begin
  select * into v_card from public.cards where customer_id = p_customer_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'cliente_no_existe');
  end if;

  if v_card.sellos >= 10 then
    return jsonb_build_object('ok', false, 'error', 'ciclo_completo', 'sellos', v_card.sellos);
  end if;

  if exists (select 1 from public.stamps where customer_id = p_customer_id and stamp_date = v_today) then
    return jsonb_build_object('ok', false, 'error', 'ya_sello_hoy', 'sellos', v_card.sellos);
  end if;

  insert into public.stamps (customer_id, card_id, ciclo, stamp_date, staff_id)
  values (p_customer_id, v_card.id, v_card.ciclo, v_today, p_staff_id);

  update public.cards set sellos = sellos + 1, updated_at = now() where id = v_card.id;

  insert into public.audit_log (actor_id, customer_id, accion, detalle)
  values (p_staff_id, p_customer_id, 'sello', jsonb_build_object('sellos', v_card.sellos + 1, 'ciclo', v_card.ciclo));

  return jsonb_build_object('ok', true, 'sellos', v_card.sellos + 1, 'ciclo', v_card.ciclo);
end;
$$;

-- Canjear: ahora deja constancia en el historial (con el producto elegido)
create or replace function public.redeem_reward(p_customer_id uuid, p_option_id int, p_staff_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_card public.cards%rowtype;
  v_tier public.reward_tiers%rowtype;
  v_producto text;
  v_max int;
  v_reinicio boolean;
begin
  select * into v_card from public.cards where customer_id = p_customer_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'cliente_no_existe');
  end if;

  select t.* into v_tier
  from public.reward_options o join public.reward_tiers t on t.id = o.tier_id
  where o.id = p_option_id and o.activo and t.activo;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'opcion_invalida');
  end if;
  select producto into v_producto from public.reward_options where id = p_option_id;

  if v_card.sellos < v_tier.sellos_requeridos then
    return jsonb_build_object('ok', false, 'error', 'sellos_insuficientes', 'sellos', v_card.sellos);
  end if;

  if exists (select 1 from public.redemptions
             where card_id = v_card.id and ciclo = v_card.ciclo and tier_id = v_tier.id) then
    return jsonb_build_object('ok', false, 'error', 'ya_canjeado');
  end if;

  insert into public.redemptions (customer_id, card_id, ciclo, tier_id, option_id, staff_id)
  values (p_customer_id, v_card.id, v_card.ciclo, v_tier.id, p_option_id, p_staff_id);

  select max(sellos_requeridos) into v_max from public.reward_tiers where activo;
  v_reinicio := v_tier.sellos_requeridos = v_max;
  if v_reinicio then
    update public.cards set ciclo = ciclo + 1, sellos = 0, updated_at = now() where id = v_card.id;
  end if;

  insert into public.audit_log (actor_id, customer_id, accion, detalle)
  values (p_staff_id, p_customer_id, 'canje',
          jsonb_build_object('ciclo', v_card.ciclo, 'hito', v_tier.sellos_requeridos, 'producto', v_producto, 'reinicio', v_reinicio));

  return jsonb_build_object('ok', true, 'tier', v_tier.sellos_requeridos, 'reinicio', v_reinicio);
end;
$$;
