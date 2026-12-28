-- Panel de inicio: estado de Wallet por cliente y consultas agregadas
alter table public.customers
  add column wallet_guardada boolean not null default false,
  add column wallet_verificada_at timestamptz;

-- Ranking de clientes por sellos recibidos (en un rango de fechas, o histórico si no se indican)
create or replace function public.ranking_sellos(p_desde date default null, p_hasta date default null, p_limite int default 5)
returns table (customer_id uuid, nombre text, total int)
language sql
security definer
set search_path = public
as $$
  select c.id, c.nombre, count(*)::int as total
  from public.stamps s
  join public.customers c on c.id = s.customer_id
  where (p_desde is null or s.stamp_date >= p_desde)
    and (p_hasta is null or s.stamp_date <= p_hasta)
  group by c.id, c.nombre
  order by total desc, c.nombre asc
  limit p_limite;
$$;

create or replace function public.resumen_dashboard()
returns jsonb
language sql
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'registrados', (select count(*) from public.customers),
    'con_wallet', (select count(*) from public.customers where wallet_guardada),
    'con_avisos', (select count(distinct customer_id) from public.push_subscriptions),
    'verificada_at', (select max(wallet_verificada_at) from public.customers)
  );
$$;

revoke all on function public.ranking_sellos(date, date, int) from public, anon, authenticated;
revoke all on function public.resumen_dashboard() from public, anon, authenticated;
grant execute on function public.ranking_sellos(date, date, int) to service_role;
grant execute on function public.resumen_dashboard() to service_role;
