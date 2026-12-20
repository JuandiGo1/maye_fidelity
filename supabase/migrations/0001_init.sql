-- Fidelización: esquema inicial
-- Acceso: todo pasa por el servidor (service_role). RLS activado sin políticas públicas.

create extension if not exists pgcrypto;

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  celular text not null unique,
  email text,
  fecha_nacimiento date not null,
  acepta_marketing boolean not null default false,
  consentimiento_at timestamptz not null default now(),
  wallet_object_id text unique,
  created_at timestamptz not null default now()
);

create table public.cards (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null unique references public.customers(id) on delete cascade,
  ciclo int not null default 1,
  sellos int not null default 0 check (sellos between 0 and 10),
  updated_at timestamptz not null default now()
);

create table public.staff_users (
  id uuid primary key references auth.users(id) on delete cascade,
  nombre text not null,
  rol text not null check (rol in ('cajero','admin')),
  activo boolean not null default true
);

create table public.stamps (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  card_id uuid not null references public.cards(id) on delete cascade,
  ciclo int not null,
  stamp_date date not null,
  staff_id uuid references public.staff_users(id),
  created_at timestamptz not null default now(),
  unique (customer_id, stamp_date)   -- un sello por día
);

create table public.reward_tiers (
  id serial primary key,
  sellos_requeridos int not null unique check (sellos_requeridos > 0),
  nombre text not null,
  activo boolean not null default true
);

create table public.reward_options (
  id serial primary key,
  tier_id int not null references public.reward_tiers(id) on delete cascade,
  producto text not null,
  activo boolean not null default true
);

create table public.redemptions (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  card_id uuid not null references public.cards(id) on delete cascade,
  ciclo int not null,
  tier_id int not null references public.reward_tiers(id),
  option_id int not null references public.reward_options(id),
  staff_id uuid references public.staff_users(id),
  created_at timestamptz not null default now(),
  unique (card_id, ciclo, tier_id)   -- un canje por hito y ciclo
);

alter table public.customers      enable row level security;
alter table public.cards          enable row level security;
alter table public.staff_users    enable row level security;
alter table public.stamps         enable row level security;
alter table public.reward_tiers   enable row level security;
alter table public.reward_options enable row level security;
alter table public.redemptions    enable row level security;

-- Datos iniciales (editables luego desde el panel admin)
insert into public.reward_tiers (sellos_requeridos, nombre) values
  (5,  'Premio de 5 sellos'),
  (10, 'Premio de 10 sellos');

insert into public.reward_options (tier_id, producto)
select id, 'Perro caliente sencillo' from public.reward_tiers where sellos_requeridos = 5;

insert into public.reward_options (tier_id, producto)
select t.id, p from public.reward_tiers t,
  unnest(array['Pizza personal','Salchipapa personal','Hamburguesa','Perro caliente']) p
where t.sellos_requeridos = 10;

-- Sumar sello (atómico, 1 por día en hora de Bogotá)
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

  return jsonb_build_object('ok', true, 'sellos', v_card.sellos + 1, 'ciclo', v_card.ciclo);
end;
$$;

-- Canjear hito (no descuenta sellos; al canjear el mayor hito el ciclo se reinicia)
create or replace function public.redeem_reward(p_customer_id uuid, p_option_id int, p_staff_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_card public.cards%rowtype;
  v_tier public.reward_tiers%rowtype;
  v_max int;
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
  if v_tier.sellos_requeridos = v_max then
    update public.cards set ciclo = ciclo + 1, sellos = 0, updated_at = now() where id = v_card.id;
  end if;

  return jsonb_build_object('ok', true, 'tier', v_tier.sellos_requeridos, 'reinicio', v_tier.sellos_requeridos = v_max);
end;
$$;

revoke all on function public.add_stamp(uuid, uuid) from public, anon, authenticated;
revoke all on function public.redeem_reward(uuid, int, uuid) from public, anon, authenticated;
grant execute on function public.add_stamp(uuid, uuid) to service_role;
grant execute on function public.redeem_reward(uuid, int, uuid) to service_role;
