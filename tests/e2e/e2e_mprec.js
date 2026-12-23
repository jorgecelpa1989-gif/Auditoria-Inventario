// Entrega MP · permiso de supervisor "mp_recepcion" (p. ej. jefe de producción): registra y corrige SOLO lo recibido,
// sin crear, asignar, extender, cerrar ni bloquear; y recibe un aviso con sonido cuando se le asigna una entrega nueva.
const {chromium}=require('playwright');const {execFileSync}=require('child_process');
const PG=['-h','/var/lib/postgresql/cctest/sock','-p','55432','-U','postgres','-tAq','-v','ON_ERROR_STOP=1'];
const sql=q=>execFileSync('psql',[...PG,'-c',q],{encoding:'utf8'}).trim();
function rpc(fn,args){const s=`set role anon; select rpc_test($$${fn}$$, $j$${JSON.stringify(args)}$j$::jsonb)::text;`;
  try{return {ok:true,body:execFileSync('psql',[...PG,'-c',s],{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim()||'null'}}catch(e){const m=(e.stderr||'').match(/ERROR:\s+(.*)/);return {ok:false,body:JSON.stringify({message:m?m[1].trim():'error'})}}}
const B='http://localhost:8811/index.html',SBU='https://test.supabase.co',ADMIN='clave-supervisor-123';let fail=0;const check=(c,m)=>{console.log((c?'✅ ':'❌ ')+m);if(!c)fail++};
const route=async c=>c.route(SBU+'/rest/v1/rpc/*',async r=>{const fn=r.request().url().split('/').pop();const x=rpc(fn,JSON.parse(r.request().postData()||'{}'));await r.fulfill({status:x.ok?200:400,contentType:'application/json',body:x.body})});
(async()=>{rpc('cb_configurar',{p_clave:ADMIN});sql("delete from cb_mov; delete from cb_puesto; delete from cb_sup");
 rpc('cb_catalogo_subir',{p_clave:ADMIN,p_items:[["221317","","Mos.Gal 14","m","ROLLO",90],["110107","","ALAMBRE","kg"]],p_stock:null,p_origen:'t'});
 // el servidor: lista de permisos y dependencia
 const g=JSON.parse(rpc('cb_sup_guardar',{p_clave:ADMIN,p_id:'',p_nombre:'DAVID OBREQUE',p_permisos:['mp_recepcion'],p_activo:true}).body),sid=g.id||g;
 check(sql(`select array_to_string(permisos,',') from cb_sup where id='${sid}'`).split(',').sort().join(',')==='mp_recepcion,mp_ver','Guardar "recepción" agrega solo "ver" (no solicitar ni operar)');
 const tk='tok-'+sid+'-xxxxxxxxxxxxxxxx';rpc('cb_sup_link',{p_clave:ADMIN,p_id:sid,p_token:tk});
 const g2=JSON.parse(rpc('cb_sup_guardar',{p_clave:ADMIN,p_id:'',p_nombre:'SRV',p_permisos:['mp_ver','mp_recepcion'],p_activo:true}).body),s2=g2.id||g2,t2='tok-'+s2+'-xxxxxxxxxxxxxxxx';rpc('cb_sup_link',{p_clave:ADMIN,p_id:s2,p_token:t2});
 const ses=JSON.parse(rpc('cb_sup_vincular',{p_id:s2,p_token:t2,p_equipo:'PC'}).body).ses;
 const mk=(nom)=>JSON.parse(rpc('cb_mov_crear',{p_clave:ADMIN,p_nombre:nom,p_vence:new Date(Date.now()+864e5).toISOString(),p_items:[],p_meta:{sol:[["221317",900,"Mos.Gal 14","m","ROLLO",90]],por:'JEFE',ref:'OP-'+nom}}).body).id;
 const act=i=>{rpc('cb_mov_activar',{p_clave:ADMIN,p_id:i,p_vence:new Date(Date.now()+864e5).toISOString()});rpc('cb_mov_asignar',{p_clave:ADMIN,p_id:i,p_si:true})};
 const id=mk('A');act(id);
 sql(`insert into cb_mov_lect(mov,rol,lid,data) values ('${id}','E','e1','{"lid":"e1","code":"221317","k":"221317","qty":10,"ce":"ROLLO","f":90,"um":"m","user":"FELIPE","t":"${new Date().toISOString()}"}'),('${id}','R','r1','{"lid":"r1","code":"221317","k":"221317","qty":9,"ce":"ROLLO","f":90,"um":"m","user":"DAVID","t":"${new Date().toISOString()}"}')`);
 const err=x=>x.ok?'ok':JSON.parse(x.body).message;
 const d={code:'221317',k:'221317',qty:2,ce:'ROLLO',f:90,um:'m',desc:'Mos.Gal 14'};
 check(err(rpc('cb_mov_agregar_panel',{p_clave:ses,p_id:id,p_rol:'R',p_hora:'',p_data:d}))==='ok','Servidor: puede AGREGAR lo recibido (lado R)');
 check(err(rpc('cb_mov_agregar_panel',{p_clave:ses,p_id:id,p_rol:'E',p_hora:'',p_data:d}))==='sin_permiso','Servidor: NO puede agregar lo entregado por bodega (lado E)');
 check(err(rpc('cb_mov_corregir',{p_clave:ses,p_id:id,p_rol:'R',p_lid:'r1',p_qty:10}))==='ok','Servidor: puede CORREGIR lo recibido');
 check(err(rpc('cb_mov_corregir',{p_clave:ses,p_id:id,p_rol:'E',p_lid:'e1',p_qty:1}))==='sin_permiso','Servidor: NO puede corregir lo entregado');
 const V=new Date(Date.now()+864e5).toISOString(),no=[['cb_mov_extender',{p_id:id,p_vence:V}],['cb_mov_finalizar',{p_id:id}],['cb_mov_activar',{p_id:id,p_vence:V}],['cb_mov_asignar',{p_id:id,p_si:true}],['cb_mov_crear',{p_nombre:'x',p_vence:V,p_items:[],p_meta:{}}]].map(([f,a])=>[f,err(rpc(f,{p_clave:ses,...a}))]);
 check(no.every(([,e])=>e==='sin_permiso'),'Servidor: NO puede crear, asignar, extender ni cerrar → '+no.map(x=>x.join('=')).join(' '));
 check(err(rpc('cb_mov_agregar_panel',{p_clave:ADMIN,p_id:id,p_rol:'E',p_hora:'',p_data:d}))==='ok','El administrador sigue pudiendo todo');
 // panel de David
 const b=await chromium.launch();const errs=[];const c=await b.newContext({viewport:{width:1366,height:900},timezoneId:'America/Santiago'});await route(c);
 const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
 await p.goto(`${B}?sup=${encodeURIComponent(sid)}&t=${encodeURIComponent(tk)}&u=${encodeURIComponent(SBU)}&k=anon`);await p.waitForTimeout(3500);
 await p.evaluate(()=>{const b=[...document.querySelectorAll('nav.tabs button')].find(x=>x.dataset.v==='mp');b&&b.click()});await p.waitForTimeout(2500);
 await p.evaluate(i=>{movSel=i;renderMp()},id);await p.waitForTimeout(500);
 const vis=async q=>p.isVisible(q).catch(()=>false);
 check(await vis('#mpAddTog')&&await vis('#mpModTog'),'Panel: ve «＋ Agregar registro» y «✎ Modificar»');
 check(!(await vis('#btnExt'))&&!(await vis('#btnFinMov'))&&!(await vis('#btnAct'))&&!(await vis('#actAsig')),'Panel: NO ve extender, cerrar, crear ni asignar');
 await p.click('#mpAddTog');await p.waitForTimeout(300);
 check(await p.evaluate(()=>{const s=document.querySelector('#mpAdL');return s.value==='R'&&s.disabled}),'Agregar registro: «Quién» queda fijo en «Producción recibe»');
 await p.evaluate(()=>{document.querySelector('#mpDetBox').open=true});await p.waitForTimeout(300);
 const eds=await p.$$eval('#mpDet [data-mped]',x=>x.map(e=>e.dataset.mped.split('|')[0]));
 check(eds.length>0&&eds.every(r=>r==='R'),'Modificar: solo en los registros recibidos (no en los de bodega) → '+eds.join(','));
 // aviso: se asigna una entrega nueva
 await p.evaluate(()=>{window.__beeps=0;const o=audio.beep.bind(audio);audio.beep=k=>{window.__beeps++;return o(k)}});
 const b0=await p.evaluate(()=>window.__beeps);const id2=mk('B');act(id2);
 await p.evaluate(()=>refreshMov(true));await p.waitForTimeout(2500);
 const b1=await p.evaluate(()=>window.__beeps);
 check(b1-b0>=2,'Entrega nueva asignada: suena el aviso ('+(b1-b0)+' pitidos)');
 check(/Entrega de MP por recibir[\s\S]*OP-B/.test(await p.textContent('#mpAlert'))&&!(await p.isHidden('#nSol')),'Aparece el aviso «Entrega de MP por recibir · OP-B» y el número en la pestaña');
 await p.evaluate(()=>refreshMov(true));await p.waitForTimeout(2000);
 check(await p.evaluate(()=>window.__beeps)===b1,'No vuelve a sonar por la misma entrega');
 check(errs.length===0,'Sin errores JS '+errs.join(' | '));
 await b.close();console.log(fail?'FALLAS: '+fail:'TODO OK');process.exit(fail?1:0)})();
