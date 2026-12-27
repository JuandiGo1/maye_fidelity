-- Las ofertas pueden vencer: el mensaje desaparece de la tarjeta de Wallet en esa fecha
alter table public.campaigns add column vence_at timestamptz;
