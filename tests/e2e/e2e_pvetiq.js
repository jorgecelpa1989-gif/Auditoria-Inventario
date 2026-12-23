// Recepción de proveedores (módulo 5): «🏷 Etiquetas» imprime una etiqueta 10×15 por pallet del packing list,
// con referencia y contenedor (sin el nombre del proveedor); el último pallet lleva el saldo. No guarda nada.
const {chromium}=require('playwright');const {execFileSync}=require('child_process');
const PG=['-h','/var/lib/postgresql/cctest/sock','-p','55432','-U','postgres','-tAq','-v','ON_ERROR_STOP=1'];
const sql=q=>execFileSync('psql',[...PG,'-c',q],{encoding:'utf8'}).trim();
function rpc(fn,args){const s=`set role anon; select rpc_test($$${fn}$$, $j$${JSON.stringify(args)}$j$::jsonb)::text;`;
  try{return {ok:true,body:execFileSync('psql',[...PG,'-c',s],{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim()||'null'}}catch(e){const m=(e.stderr||'').match(/ERROR:\s+(.*)/);return {ok:false,body:JSON.stringify({message:m?m[1].trim():'error'})}}}
const S=process.argv[2]||'/tmp',B='http://localhost:8811/index.html',SBU='https://test.supabase.co',ADMIN='clave-supervisor-123';let fail=0;const check=(c,m)=>{console.log((c?'✅ ':'❌ ')+m);if(!c)fail++};
const route=async c=>c.route(SBU+'/rest/v1/rpc/*',async r=>{const fn=r.request().url().split('/').pop();const x=rpc(fn,JSON.parse(r.request().postData()||'{}'));await r.fulfill({status:x.ok?200:400,contentType:'application/json',body:x.body})});
(async()=>{rpc('cb_configurar',{p_clave:ADMIN});sql("delete from cb_prov");
 rpc('cb_catalogo_subir',{p_clave:ADMIN,p_items:[["110401","","CONCERTINA GAL.300MM X 10MTS.","un"],["221601","","Hex Gal 3/4BWG22=0.71(0.6x50)","m","ROLLO",50],["221404","","Hex Plas 1 BWG21=0.81(0.8x100)","m","ROLLO",100]],p_stock:null,p_origen:'t'});
 const x=JSON.parse(rpc('cb_prov_guardar',{p_clave:ADMIN,p_id:null,p_doc:{tipo:'importacion',proveedor:'SHIJIAZHUANG HONGCHENG',guia:'',referencia:'36/26 - DJ260617',contenedor:'ONEU9154322',fecha:'2026-12-23'},
   p_esperado:[{code:'110401',k:'110401',qty:2000,um:'un',bxp:60},{code:'221601',k:'221601',qty:450,f:50,ce:'ROLLO',um:'m',bxp:38},{code:'221404',k:'221404',qty:50,f:100,ce:'ROLLO',um:'m',bxp:42}]}).body),id=x.id||x;
 const b=await chromium.launch();const errs=[];const c=await b.newContext({viewport:{width:1366,height:900},deviceScaleFactor:2});await route(c);const a=await c.newPage();a.on('pageerror',e=>errs.push(e.message));
 await a.goto(B+'#panel');await a.evaluate(([u,k])=>{localStorage.clear();localStorage.setItem('inv_sb',JSON.stringify({url:u,key:'anon',admin:k,ok:true}));localStorage.setItem('inv_cfg',JSON.stringify({sup:true,dev:'pc'}))},[SBU,ADMIN]);
 await a.goto(B+'#prov');await a.reload();await a.waitForTimeout(2500);
 await a.evaluate(i=>{pvSel=i;pvRender()},id);await a.waitForTimeout(500);
 check(await a.isVisible('#pvEtqTog'),'Botón «🏷 Etiquetas» en el cuadre');
 await a.click('#pvEtqTog');await a.waitForTimeout(400);
 const t=await a.textContent('#pvEtq');
 check(/Imprimir 48 etiquetas/.test(t),'Total = 34 + 12 + 2 = 48 etiquetas (pallets del packing, redondeados hacia arriba) → '+(t.match(/Imprimir \d+ etiquetas?/)||[''])[0]);
 check(/último: 20/.test(t)&&/último: 32/.test(t)&&/último: 8/.test(t),'Último pallet con el saldo (2000−33×60=20 · 450−11×38=32 · 50−42=8)');
 await a.evaluate(()=>document.querySelector('#pvDet').scrollIntoView());
 await a.locator('#pvDet').screenshot({path:S+'/pvetq_panel.png'});
 // sin el código 110401 y del 10 al 12 en 221601
 await a.uncheck('#pvEtq [data-etc="110401"]');await a.fill('#pvEtq [data-etd="221601"]','10');await a.dispatchEvent('#pvEtq [data-etd="221601"]','change');
 check(/Imprimir 5 etiquetas/.test(await a.textContent('#pvEtqGo')),'Elegir códigos y rango: 3 (pallets 10–12) + 2 = 5');
 await a.fill('#pvEtq [data-eta="221601"]','11');await a.dispatchEvent('#pvEtq [data-eta="221601"]','change');
 check(/Imprimir 4 etiquetas/.test(await a.textContent('#pvEtqGo')),'Cambiar «al»: pallets 10–11 (2) + 2 = 4');
 await a.fill('#pvEtq [data-eta="221601"]','12');await a.dispatchEvent('#pvEtq [data-eta="221601"]','change');
 const h=await a.evaluate(i=>{const d=pvList.find(x=>x.id===i),rows=pvCuadre(d),S=pvEtqSel[i];return pvEtqHtml(d,rows.filter(r=>S[r.k]&&S[r.k].on).map(r=>({r,de:S[r.k].de,a:S[r.k].a})))},id);
 check(h.n===5&&(h.html.match(/class="lb"/g)||[]).length===5,'Se arman 5 páginas');
 check(!/SHIJIAZHUANG/.test(h.html)&&/36\/26 - DJ260617/.test(h.html)&&/ONEU9154322/.test(h.html),'La etiqueta lleva referencia y contenedor (sin el nombre del proveedor)');
 check(/>12 <span class="de">de 12/.test(h.html)&&/32 ROLLOS/.test(h.html)&&/1\.600 m/.test(h.html),'Pallet 12 de 12: 32 rollos = 1.600 m');
 // cambiar bultos x pallet (solo para imprimir)
 await a.check('#pvEtq [data-etc="110401"]');await a.fill('#pvEtq [data-etb="110401"]','100');await a.dispatchEvent('#pvEtq [data-etb="110401"]','change');await a.waitForTimeout(300);
 const t2=await a.textContent('#pvEtq');
 check(/packing: 60/.test(t2)&&await a.inputValue('#pvEtq [data-eta="110401"]')==='20'&&!/último: 20/.test(t2),'Cambiar 60 → 100 bultos x pallet: 2.000 un = 20 pallets justos (sin saldo)');
 const h2=await a.evaluate(i=>{const d=pvList.find(x=>x.id===i),rows=pvCuadre(d),S=pvEtqSel[i];return pvEtqHtml(d,[{r:rows.find(r=>r.cod==='110401'),de:20,a:20,bx:S['110401'].bx}]).html},id);
 check(/>20 <span class="de">de 20/.test(h2)&&/100 un/.test(h2),'Etiqueta: «Pallet 20 de 20 · 100 un»');
 check(sql(`select esperado->0->>'bxp' from cb_prov where id='${id}'`)==='60','El packing list guardado no cambia (sigue en 60)');
 await a.locator('#pvEtq').screenshot({path:S+'/pvetq_bxp.png'});
 // vista de las etiquetas
 const all=await a.evaluate(i=>{const d=pvList.find(x=>x.id===i),rows=pvCuadre(d);return pvEtqHtml(d,[{r:rows.find(r=>r.cod==='221601'),de:1,a:1},{r:rows.find(r=>r.cod==='110401'),de:34,a:34}]).html},id);
 const l=await b.newPage({viewport:{width:378,height:567},deviceScaleFactor:2});await l.setContent(all);await l.waitForTimeout(300);
 const lb=await l.$$('.lb');await lb[0].screenshot({path:S+'/pvetq_1.png'});await lb[1].screenshot({path:S+'/pvetq_2.png'});
 const over=await l.evaluate(()=>[...document.querySelectorAll('.lb')].map(e=>e.scrollHeight>e.clientHeight+1));
 check(over.every(x=>!x),'Todo cabe en 10×15 (nada cortado)');
 await l.emulateMedia({media:'print'});const pdf=await l.pdf({width:'100mm',height:'150mm',printBackground:true});
 const pages=(pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g)||[]).length;check(pages===2,'PDF: 2 etiquetas = 2 páginas 10×15 → '+pages);
 // permiso de supervisor «Imprimir etiquetas de recepción» (prov_etiquetas)
 const sup=async(perms)=>{const g=JSON.parse(rpc('cb_sup_guardar',{p_clave:ADMIN,p_id:'',p_nombre:'S '+perms.join(),p_permisos:perms,p_activo:true}).body),sid=g.id||g,tk='tok-'+sid+'-xxxxxxxxxxxxxxxx';rpc('cb_sup_link',{p_clave:ADMIN,p_id:sid,p_token:tk});
   const cx=await b.newContext({viewport:{width:1366,height:900}});await route(cx);const q=await cx.newPage();q.on('pageerror',e=>errs.push('sup: '+e.message));
   await q.goto(`${B}?sup=${encodeURIComponent(sid)}&t=${encodeURIComponent(tk)}&u=${encodeURIComponent(SBU)}&k=anon`);await q.waitForTimeout(3000);
   await q.evaluate(()=>{const x=[...document.querySelectorAll('nav.tabs button')].find(y=>y.dataset.v==='prov');x&&x.click()});await q.waitForTimeout(2000);
   await q.evaluate(i=>{pvSel=i;pvRender()},id);await q.waitForTimeout(400);const v=await q.isVisible('#pvEtqTog');await cx.close();return [v,sql(`select array_to_string(permisos,',') from cb_sup where id='${sid}'`)]};
 const [v1]=await sup(['prov_ver']),[v2,p2]=await sup(['prov_etiquetas']);
 check(!v1,'Supervisor solo «ver recepciones»: NO ve «🏷 Etiquetas»');
 check(v2&&p2.split(',').sort().join()==='prov_etiquetas,prov_ver','Supervisor con «Imprimir etiquetas de recepción»: ve el botón (y se le agrega «ver») → '+p2);
 check(errs.length===0,'Sin errores JS '+errs.join(' | '));
 await b.close();console.log(fail?'FALLAS: '+fail:'TODO OK');process.exit(fail?1:0)})();
