const {chromium,devices}=require('playwright');const {execFileSync}=require('child_process');
const PG=['-h','/var/lib/postgresql/cctest/sock','-p','55432','-U','postgres','-tAq','-v','ON_ERROR_STOP=1'];
const sql=q=>execFileSync('psql',[...PG,'-c',q],{encoding:'utf8'}).trim();
function rpc(fn,args){const s=`set role anon; select rpc_test($$${fn}$$, $j$${JSON.stringify(args)}$j$::jsonb)::text;`;
  try{return {ok:true,body:execFileSync('psql',[...PG,'-c',s],{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim()||'null'}}catch(e){const m=(e.stderr||'').match(/ERROR:\s+(.*)/);return {ok:false,body:JSON.stringify({message:m?m[1].trim():'error'})}}}
const B='http://localhost:8811/index.html',SBU='https://test.supabase.co',ADMIN='clave-supervisor-123';let fail=0;const check=(c,m)=>{console.log((c?'✅ ':'❌ ')+m);if(!c)fail++};
const usr=(nom,perm)=>{const id=JSON.parse(rpc('cb_u_guardar',{p_clave:ADMIN,p_id:'',p_nombre:nom,p_area:'Bodega',p_permisos:perm,p_activo:true}).body);const t='tok'+id+'xxxxxxxxxxxx';rpc('cb_puesto_link',{p_clave:ADMIN,p_puesto:id,p_token:t});return [id,t]};
const route=async c=>c.route(SBU+'/rest/v1/rpc/*',async r=>{const fn=r.request().url().split('/').pop();const x=rpc(fn,JSON.parse(r.request().postData()||'{}'));await r.fulfill({status:x.ok?200:400,contentType:'application/json',body:x.body})});
// Felipe abrió una devolución en su celular, otra persona (o el panel) la recibió: al volver a «Recepcionar devoluciones» ya no queda pegado y ve las nuevas.
(async()=>{rpc('cb_configurar',{p_clave:ADMIN});sql("delete from cb_dev; delete from cb_puesto");
 rpc('cb_catalogo_subir',{p_clave:ADMIN,p_items:[["130101","","MALLA 1G","un"],["500334","","POLIET.NEGRO","kg"]],p_stock:null,p_origen:'t'});
 const [fId,fT]=usr('Felipe',['dev_recibir']);
 const mk=g=>{const x=JSON.parse(rpc('cb_dev_crear_panel',{p_clave:ADMIN,p_area:'Picking retail',p_doc:{guia:g,factura:'',fecha:'2026-11-12'},p_lect:[{code:'130101',k:'130101',desc:'MALLA 1G',um:'un',qty:20,lid:'a'+g,t:'2026-11-12T10:00:00Z'},{code:'500334',k:'500334',desc:'POLIET.NEGRO',um:'kg',qty:150,lid:'b'+g,t:'2026-11-12T10:00:00Z'}]}).body);return x.id||x};
 const d1=mk('G-ANTIGUA');
 const b=await chromium.launch();const c=await b.newContext({viewport:{width:412,height:900},isMobile:true,hasTouch:true});await route(c);const m=await c.newPage();const errs=[];m.on('pageerror',x=>errs.push(x.message));
 await m.goto(`${B}?puesto=${fId}&t=${fT}&u=${encodeURIComponent(SBU)}&k=anon`);await m.waitForTimeout(2000);await m.fill('#puPersona','FELIPE BURGOS');await m.dispatchEvent('#puPersona','change');await m.waitForTimeout(300);
 await m.click('#puMenu [data-pk="devrec"]');await m.waitForTimeout(1500);await m.click(`#dvHome [data-dv="${d1}"]`);await m.waitForTimeout(1000);
 check(await m.isVisible('#dvWork')&&await m.evaluate(id=>dv&&dv.id===id,d1),'Felipe abre la devolución antigua');
 // otra persona la recibe (desde el panel) y llega una devolución nueva
 rpc('cb_dev_recibir_panel',{p_clave:ADMIN,p_id:d1,p_rec:[{lid:'j1',code:'130101',k:'130101',qty:20,t:'2026-11-12T16:16:00Z'},{lid:'j2',code:'500334',k:'500334',qty:150,t:'2026-11-12T16:16:00Z'}]});
 const d2=mk('G-NUEVA');
 await m.evaluate(()=>puestoMenu());await m.waitForTimeout(800);await m.click('#puMenu [data-pk="devrec"]');await m.waitForTimeout(2000);
 check(await m.isVisible('#dvHome')&&/G-NUEVA/.test(await m.textContent('#dvHome'))&&await m.evaluate(()=>!dv),'Al volver a entrar: suelta la recibida y muestra la nueva');
 // caso con lecturas sin guardar: pregunta antes de descartar
 await m.click(`#dvHome [data-dv="${d2}"]`);await m.waitForTimeout(800);
 await m.evaluate(()=>{dv.lect.push({lid:'x1',code:'130101',k:'130101',qty:1,t:new Date().toISOString(),user:'FELIPE'});dv.dirty=true;dvSave()});
 rpc('cb_dev_recibir_panel',{p_clave:ADMIN,p_id:d2,p_rec:[{lid:'j3',code:'130101',k:'130101',qty:20,t:'2026-11-12T16:20:00Z'}]});
 await m.route(SBU+'/rest/v1/rpc/cb_dev_recibir',r=>r.abort());   // sin señal: no alcanza a guardarlo
 await m.evaluate(()=>puestoMenu());await m.waitForTimeout(800);await m.click('#puMenu [data-pk="devrec"]');await m.waitForTimeout(2000);
 check(/ya fue recibida o cerrada/.test(await m.textContent('#dvConfirm')),'Con lecturas sin guardar: pregunta antes de descartar');
 await m.click('#dvConfirm #cYes');await m.waitForTimeout(800);
 check(await m.isVisible('#dvHome')&&await m.evaluate(()=>!dv),'Al confirmar: vuelve a la lista');
 check(errs.length===0,'Sin errores JS '+errs.join(' | '));
 await b.close();console.log(fail?'FALLAS: '+fail:'TODO OK');process.exit(fail?1:0)})();
