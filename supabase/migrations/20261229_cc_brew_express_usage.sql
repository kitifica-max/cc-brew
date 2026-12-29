-- CC Brew: límite de uso de Check Express. Sin cuenta ni pago, cada consulta la
-- paga nuestra cuenta de Anthropic: tope por visitante y tope global, por día.
-- visitor = hash diario de la IP (nunca la IP); '*' = contador global del día.
-- Aplicar ANTES de desplegar idea-express-verdict: sin esta RPC la función
-- rechaza las consultas en vez de gastar sin control.

create table if not exists public.cc_brew_express_usage (
  day     date not null,
  visitor text not null,
  used    integer not null default 0,
  primary key (day, visitor)
);

alter table public.cc_brew_express_usage enable row level security;

-- Devuelve 'ok', 'visitor' (tope personal) o 'daily' (tope global).
create or replace function public.cc_brew_express_take(p_visitor text, p_visitor_cap integer, p_daily_cap integer)
returns text
language plpgsql
set search_path = public
as $$
declare
  v_day date := (now() at time zone 'utc')::date;
begin
  delete from cc_brew_express_usage where day < v_day - 7;

  insert into cc_brew_express_usage (day, visitor)
  values (v_day, p_visitor), (v_day, '*')
  on conflict (day, visitor) do nothing;

  update cc_brew_express_usage set used = used + 1
  where day = v_day and visitor = p_visitor and used < p_visitor_cap;
  if not found then return 'visitor'; end if;

  update cc_brew_express_usage set used = used + 1
  where day = v_day and visitor = '*' and used < p_daily_cap;
  if not found then return 'daily'; end if;

  return 'ok';
end;
$$;

revoke execute on function public.cc_brew_express_take(text, integer, integer) from public, anon, authenticated;
grant execute on function public.cc_brew_express_take(text, integer, integer) to service_role;
-- La RPC corre con los permisos de quien la llama.
grant select, insert, update, delete on public.cc_brew_express_usage to service_role;
