-- =====================================================================
--  SKU activos: lista de códigos vigentes (código, descripción, familia) que el panel carga una vez
--  (cada carga reemplaza la lista) y que todos los celulares consultan en el menú «SKU activos».
--  Solo agrega: tabla nueva y 3 funciones.
-- =====================================================================
create table if not exists public.cb_sku (
  id          int primary key default 1 check (id = 1),
  items       jsonb not null default '[]'::jsonb,   -- [[código, descripción, familia], ...]
  actualizado timestamptz not null default now(),
  origen      text,
  por         text
);
alter table public.cb_sku enable row level security;
revoke all on public.cb_sku from public, anon, authenticated;

create or replace function public.cb_sku_subir(p_clave text, p_items jsonb, p_origen text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare r text := cb_puede(p_clave, 'inv_operar');
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 30000 then raise exception 'datos_invalidos'; end if;
  if exists (select 1 from jsonb_array_elements(p_items) e where jsonb_typeof(e) <> 'array' or coalesce(trim(e->>0), '') = '' or length(e->>0) > 40) then raise exception 'datos_invalidos'; end if;
  insert into cb_sku(id, items, actualizado, origen, por) values (1, p_items, now(), left(p_origen, 200), left(coalesce(cb_sup_nombre(p_clave), 'Administrador'), 80))
  on conflict (id) do update set items = excluded.items, actualizado = excluded.actualizado, origen = excluded.origen, por = excluded.por;
  return jsonb_build_object('n', jsonb_array_length(p_items), 'actualizado', now());
end $$;

create or replace function public.cb_sku_estado(p_clave text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare r text := cb_puede(p_clave, 'inv_ver');
begin
  return (select jsonb_build_object('n', jsonb_array_length(items), 'actualizado', actualizado, 'origen', origen, 'por', por,
            'familias', (select count(distinct coalesce(e->>2, '')) from jsonb_array_elements(items) e)) from cb_sku where id = 1);
end $$;

-- Celular (cualquier usuario activo): devuelve la lista solo si cambió desde la que ya tiene.
create or replace function public.cb_puesto_sku(p_puesto text, p_ses text, p_at timestamptz default null) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare s cb_sku;
begin
  perform cb_puesto_ok(p_puesto, p_ses);
  select * into s from cb_sku where id = 1;
  if not found then return jsonb_build_object('at', null); end if;
  if p_at is not null and s.actualizado <= p_at then return jsonb_build_object('at', s.actualizado); end if;
  return jsonb_build_object('at', s.actualizado, 'items', s.items);
end $$;

revoke all on function public.cb_sku_subir(text, jsonb, text), public.cb_sku_estado(text), public.cb_puesto_sku(text, text, timestamptz) from public;
grant execute on function public.cb_sku_subir(text, jsonb, text), public.cb_sku_estado(text), public.cb_puesto_sku(text, text, timestamptz) to anon, authenticated;
