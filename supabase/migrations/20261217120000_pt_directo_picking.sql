-- =====================================================================
--  Producción PT (módulo 9): entrega DIRECTA A PICKING, sin etiqueta ni N° de pallet.
--  Queda como entrega de producción (lado E) "sin número", marcada dest='picking', para que
--  Recepción PT la cuadre por producto con lo que retira Picking retail. Solo agrega una función.
-- =====================================================================
create or replace function public.cb_pt_prod_directo(p_clave text, p_data jsonb) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare v_lid text; v_t timestamptz := now(); v_q numeric; v_f numeric; v_d jsonb;
begin
  perform cb_puede(p_clave, 'pt_producir');
  if coalesce(trim(p_data->>'code'), '') = '' then raise exception 'datos_invalidos'; end if;
  begin v_q := (p_data->>'qty')::numeric; v_f := coalesce(nullif(p_data->>'f', '')::numeric, 1);
  exception when others then raise exception 'cantidad_invalida'; end;
  if v_q is null or v_q <= 0 or v_q > 1000000 then raise exception 'cantidad_invalida'; end if;
  v_lid := 'pc-' || encode(extensions.gen_random_bytes(8), 'hex');
  v_d := jsonb_build_object('lid', v_lid, 'pallet', 'SN-' || upper(v_lid), 'sn', true, 'dest', 'picking', 'code', left(trim(p_data->>'code'), 40),
    'k', left(trim(coalesce(nullif(p_data->>'k', ''), p_data->>'code')), 40), 'desc', left(coalesce(p_data->>'desc', ''), 200),
    'um', left(coalesce(p_data->>'um', ''), 20), 'qty', v_q, 'user', left(coalesce(cb_sup_nombre(p_clave), nullif(p_data->>'user', ''), 'Supervisor'), 80),
    't', v_t, 'via', 'pc');
  if coalesce(p_data->>'ce', '') <> '' and v_f > 0 and v_f <> 1 then
    v_d := v_d || jsonb_build_object('ce', left(p_data->>'ce', 20), 'f', v_f);
  end if;
  insert into cb_pt(lid, puesto, pallet, data, t, lado) values (v_lid, 'panel_prod', v_d->>'pallet', v_d, v_t, 'E');
  return v_d;
end $$;

revoke all on function public.cb_pt_prod_directo(text, jsonb) from public;
grant execute on function public.cb_pt_prod_directo(text, jsonb) to anon, authenticated;
