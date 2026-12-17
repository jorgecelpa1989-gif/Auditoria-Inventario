// Módulo 9: entrega directa a picking (sin etiqueta) queda como entrega de producción y Recepción PT la cuadra con el retiro de picking.
const {chromium}=require('playwright');const {execFileSync}=require('child_process');
const PG=['-h','/var/lib/postgresql/cctest/sock','-p','55432','-U','postgres','-tAq','-v','ON_ERROR_STOP=1'];
const sql=q=>execFileSync('psql',[...PG,'-c',q],{encoding:'utf8'}).trim();
function rpc(fn,args){const s=`set role anon; select rpc_test($$${fn}$$, $j$${JSON.stringify(args)}$j$::jsonb)::text;`;
  try{return {ok:true,body:execFileSync('psql',[...PG,'-c',s],{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim()||'null'}}catch(e){const m=(e.stderr||'').match(/ERROR:\s+(.*)/);return {ok:false,body:JSON.stringify({message:m?m[1].trim():'error'})}}}
const B='http://localhost:8811/index.html',SBU='https://test.supabase.co',ADMIN='clave-supervisor-123';let fail=0;const check=(c,m)=>{console.log((c?'✅ ':'❌ ')+m);if(!c)fail++};
(async()=>{rpc('cb_configurar',{p_clave:ADMIN});sql("delete from cb_pt");sql("alter sequence cb_pt_pallet_seq restart with 1");
 const b=await chromium.launch();const c=await b.newContext({viewport:{width:1366,height:900},timezoneId:'America/Santiago'});
 await c.route(SBU+'/rest/v1/rpc/*',async r=>{const fn=r.request().url().split('/').pop();const x=rpc(fn,JSON.parse(r.request().postData()||'{}'));await r.fulfill({status:x.ok?200:400,contentType:'application/json',body:x.body})});
 const s=await c.newPage();const errs=[];const DQ=[];s.on('dialog',dl=>{const a=DQ.shift();a==null?dl.dismiss():dl.accept(a)});s.on('pageerror',e=>errs.push(e.message));
 await s.goto(B+'#panel');await s.evaluate(([u,a])=>{localStorage.setItem('inv_sb',JSON.stringify({url:u,key:'anon',admin:a,ok:true}));localStorage.setItem('inv_cfg',JSON.stringify({sup:true,dev:'pc'}))},[SBU,ADMIN]);
 await s.reload();await s.waitForTimeout(1500);await s.click('nav.tabs button[data-v="ptprod"]');await s.waitForTimeout(2000);
 check(await s.isVisible('#pdCard'),'Módulo 9: cuadro «Entrega directa a picking»');
 await s.evaluate(()=>{window.__imp=0;const o=window.ppImprimir;window.ppImprimir=(...a)=>{window.__imp++;return o(...a)}});
 await s.fill('#pdCod','140101');await s.fill('#pdQty','4');await s.click('#pdOk');await s.waitForTimeout(2000);
 const r=sql("select lado||'|'||puesto||'|'||pallet||'|'||(data->>'sn')||'|'||(data->>'dest')||'|'||(data->>'qty')||'|'||(data->>'via') from cb_pt");
 check(/^E\|panel_prod\|SN-PC-[0-9A-F]+\|true\|picking\|4\|pc$/.test(r),'Queda como entrega de producción sin N° (SN-), dest picking → '+r);
 check(sql("select last_value||'|'||is_called from cb_pt_pallet_seq")==='1|false','No usa la numeración de pallets (P000001 sigue libre)');
 const t=await s.textContent('#ppTbl');check(/Directo a picking/.test(t)&&/sin etiqueta/.test(t)&&!(await s.$('#ppTbl [data-ppre]')),'Lista del módulo 9: «Directo a picking», sin botón Reimprimir');
 check(/0 pallets · 1 directo a picking/.test(await s.textContent('#ppRes')),'Resumen separa pallets y directos');
 // pallet normal sigue igual
 await s.fill('#ppCod','140101');await s.fill('#ppQty','2');await s.click('#ppOk');await s.waitForTimeout(2000);
 check(sql("select pallet from cb_pt where data->>'dest' is null")==='P000001','Pallet con etiqueta sigue con P000001');
 // picking retail retira 4 sacos sin número → Recepción PT cuadra
 sql(`insert into cb_pt(lid,puesto,pallet,data,t,lado) values ('d1','u_ret','SN-D1',jsonb_build_object('lid','d1','sn',true,'k','140101','code','140101','qty',4,'um','KG','ce','SACO','f',25,'pallet','SN-D1','user','BARBARA','t',to_char(now() at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"')),now(),'D')`);
 await s.click('nav.tabs button[data-v="pt"]');await s.waitForTimeout(2500);
 const pt=(await s.textContent('#ptRes')).replace(/\s+/g,' ');
 check(/1 directo a picking/.test(pt)&&/P000001/.test(pt),'Recepción PT muestra el pallet P000001 y «1 directo a picking» → '+pt.slice(0,200));
 check(/^1 \/ 0/.test(await s.textContent('#ptKpis')),'KPI pallets: ni la entrega directa ni su retiro por picking cuentan como pallet (1 entregado = P000001, 0 recibidos) → '+(await s.textContent('#ptKpis')).slice(0,30));
 const L=JSON.parse(rpc('cb_pt_listar',{p_clave:ADMIN,p_desde:new Date(Date.now()-86400000).toISOString()}).body);
 check(L.pallets.filter(p=>p.puesto==='produccion').length===2,'Ambos cuentan como entrega de producción');
 // corregir/anular el directo
 await s.click('nav.tabs button[data-v="ptprod"]');await s.waitForTimeout(1500);
 const lid=sql("select lid from cb_pt where data->>'dest'='picking'");DQ.push('0','');await s.click(`#ppTbl [data-pped="${lid}"]`);await s.waitForTimeout(1500);
 check(sql(`select data->>'qty' from cb_pt where lid='${lid}'`)==='0','Se puede anular (0) como cualquier registro del PC');
 check(await s.evaluate(()=>window.__imp)===1,'Solo el pallet con etiqueta imprimió (la entrega directa no)');
 check(!rpc('cb_pt_prod_directo',{p_clave:'s_x.y',p_data:{code:'140101',qty:1}}).ok,'Sin permiso no registra');
 check(errs.length===0,'Sin errores JS '+errs.join(' | '));
 await b.close();console.log(fail?'FALLAS: '+fail:'TODO OK');process.exit(fail?1:0)})();
