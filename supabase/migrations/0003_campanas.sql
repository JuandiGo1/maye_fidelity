-- Campañas de marketing enviadas como mensajes en la tarjeta de Google Wallet
create table public.campaigns (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff_users(id) on delete set null,
  titulo text not null,
  mensaje text not null,
  audiencia text not null check (audiencia in ('todos', 'cumpleanos_hoy')),
  notificar boolean not null default true,
  destinatarios int not null default 0,
  enviados int not null default 0,
  sin_tarjeta int not null default 0,
  fallidos int not null default 0
);
create index campaigns_fecha_idx on public.campaigns (created_at desc);
alter table public.campaigns enable row level security;
