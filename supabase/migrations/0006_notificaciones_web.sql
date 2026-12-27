-- Notificaciones web push: un dispositivo suscrito por fila
create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null
);
create index push_subscriptions_cliente_idx on public.push_subscriptions (customer_id);
alter table public.push_subscriptions enable row level security;

-- Campañas: canales usados y resultados por canal
alter table public.campaigns
  add column canal_wallet boolean not null default true,
  add column canal_web boolean not null default false,
  add column web_enviados int not null default 0,
  add column web_fallidos int not null default 0;
