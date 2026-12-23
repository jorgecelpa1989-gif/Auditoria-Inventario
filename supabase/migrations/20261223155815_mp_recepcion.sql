-- =====================================================================
--  Entrega MP · permiso nuevo de supervisor "mp_recepcion": registrar y corregir lo RECIBIDO
--  (lado R) desde el panel, sin crear, asignar, extender, cerrar, liberar ni bloquear entregas.
--  Reemplaza 3 funciones (mismo código + el permiso nuevo); lo demás no cambia.
-- =====================================================================
create or replace function public.cb_mov_agregar_panel(p_clave text, p_id uuid, p_rol text, p_hora text, p_data jsonb) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare m cb_mov; v_t timestamptz; v_lid text; v_dia date; r text := cb_puede(p_clave, 'mp_operar|mp_recepcion');
begin
  -- "mp_recepcion": solo el lado Recibe (producción); el lado Entrega sigue exigiendo "mp_operar"
  if p_rol not in ('E','R') then raise exception 'datos_invalidos'; end if;
  if p_rol <> 'R' and r = 'sup' and not cb_sup_tiene(p_clave, 'mp_operar') then raise exception 'sin_permiso'; end if;
  select * into m from cb_mov where id = p_id;
  if not found then raise exception 'no_existe'; end if;
  if coalesce(p_data->>'code','') = '' or coalesce((p_data->>'qty')::numeric, 0) <= 0 or (p_data->>'qty')::numeric > 1000000 then raise exception 'datos_invalidos'; end if;
  v_dia := (m.creado at time zone 'America/Santiago')::date;
  begin v_t := (v_dia + coalesce(nullif(p_hora,'')::time, (m.creado at time zone 'America/Santiago')::time)) at time zone 'America/Santiago';
  exception when others then raise exception 'datos_invalidos'; end;
  if v_t > now() then v_t := now(); end if;
  v_lid := 'man-' || encode(extensions.gen_random_bytes(8), 'hex');
  insert into cb_mov_lect(mov, rol, lid, data)
  values (p_id, p_rol, v_lid, p_data || jsonb_build_object('lid', v_lid, 't', v_t, 'user', coalesce(cb_sup_nombre(p_clave), p_data->>'user', 'Supervisor'),
          'manual', jsonb_build_object('por', left(coalesce(cb_sup_nombre(p_clave), p_data->>'user', 'Supervisor'), 80), 'at', now(), 'via', 'panel')));
  return jsonb_build_object('lid', v_lid, 't', v_t);
end $$;

create or replace function public.cb_mov_corregir(p_clave text, p_id uuid, p_rol text, p_lid text, p_qty numeric) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare r text := cb_puede(p_clave, 'mp_operar|mp_recepcion'); m cb_mov; d jsonb; v_por text := left(coalesce(cb_sup_nombre(p_clave), 'Supervisor'), 80);
begin
  if p_rol not in ('E','R') then raise exception 'datos_invalidos'; end if;
  if p_rol <> 'R' and r = 'sup' and not cb_sup_tiene(p_clave, 'mp_operar') then raise exception 'sin_permiso'; end if;   -- "mp_recepcion": solo lo recibido
  if p_qty is null or p_qty < 0 or p_qty > 1000000 then raise exception 'cantidad_invalida'; end if;
  select * into m from cb_mov where id = p_id;
  if not found then raise exception 'no_existe'; end if;
  select data into d from cb_mov_lect where mov = p_id and rol = p_rol and lid = p_lid for update;
  if not found then raise exception 'no_existe'; end if;
  update cb_mov_lect set data = d || jsonb_build_object('qty', p_qty, 'ed', coalesce(d->'ed', '[]'::jsonb)
           || jsonb_build_array(jsonb_build_object('de', d->'qty', 'a', p_qty, 'por', v_por, 't', now())))
   where mov = p_id and rol = p_rol and lid = p_lid;
  return jsonb_build_object('lid', p_lid, 'qty', p_qty);
end $$;

-- Permiso nuevo en la lista de supervisores (exige "mp_ver").
create or replace function public.cb_sup_guardar(p_clave text, p_id text, p_nombre text, p_permisos jsonb, p_activo boolean default true)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare v_id text := nullif(trim(coalesce(p_id,'')), ''); v_perm text[]; par record;
begin
  perform cb_check(p_clave);
  if coalesce(trim(p_nombre),'') = '' then raise exception 'falta_nombre'; end if;
  if p_permisos is null or jsonb_typeof(p_permisos) <> 'array' then raise exception 'datos_invalidos'; end if;
  select coalesce(array_agg(distinct x), '{}') into v_perm from jsonb_array_elements_text(p_permisos) x;
  if exists (select 1 from unnest(v_perm) x where x not in ('inv_ver','inv_operar','mp_ver','mp_solicitar','mp_operar','mp_eliminar',
      'pt_ver','pt_corregir','pt_producir','mp_recepcion','dev_ver','dev_crear','dev_todas','dev_cerrar','dev_eliminar','usr_admin',
      'prov_ver','prov_operar','prov_eliminar','ubi_ver','ubi_operar')) then raise exception 'datos_invalidos'; end if;
  -- para operar o eliminar hay que poder ver el módulo
  for par in select * from (values ('inv_operar','inv_ver'),('mp_solicitar','mp_ver'),('mp_operar','mp_ver'),('mp_operar','mp_solicitar'),('mp_eliminar','mp_ver'),
      ('pt_corregir','pt_ver'),('mp_recepcion','mp_ver'),('dev_crear','dev_ver'),('dev_todas','dev_ver'),('dev_cerrar','dev_ver'),('dev_eliminar','dev_ver'),
      ('prov_operar','prov_ver'),('prov_eliminar','prov_ver'),('ubi_operar','ubi_ver')) v(hijo, padre) loop
    if par.hijo = any(v_perm) and not (par.padre = any(v_perm)) then v_perm := v_perm || par.padre; end if;
  end loop;
  if v_id is null then
    if (select count(*) from cb_sup) >= 50 then raise exception 'datos_invalidos'; end if;
    v_id := 's_' || encode(extensions.gen_random_bytes(5), 'hex');
    insert into cb_sup(id, nombre, permisos, activo) values (v_id, left(trim(p_nombre), 80), v_perm, coalesce(p_activo, true));
  else
    update cb_sup set nombre = left(trim(p_nombre), 80), permisos = v_perm, activo = coalesce(p_activo, activo) where id = v_id;
    if not found then raise exception 'no_existe'; end if;
  end if;
  return v_id;
end $$;
