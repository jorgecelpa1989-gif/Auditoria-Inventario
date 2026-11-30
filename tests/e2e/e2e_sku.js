// SKU activos: el panel 1 carga Código · Producto · FAMILIA (reemplaza la lista); todos los celulares buscan por código/nombre y filtran por familia.
const {chromium}=require('playwright');const {execFileSync}=require('child_process');
const PG=['-h','/var/lib/postgresql/cctest/sock','-p','55432','-U','postgres','-tAq','-v','ON_ERROR_STOP=1'];
const sql=q=>execFileSync('psql',[...PG,'-c',q],{encoding:'utf8'}).trim();
function rpc(fn,args){const s=`set role anon; select rpc_test($$${fn}$$, $j$${JSON.stringify(args)}$j$::jsonb)::text;`;
  try{return {ok:true,body:execFileSync('psql',[...PG,'-c',s],{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim()||'null'}}catch(e){const m=(e.stderr||'').match(/ERROR:\s+(.*)/);return {ok:false,body:JSON.stringify({message:m?m[1].trim():'error'})}}}
const B='http://localhost:8811/index.html',SBU='https://test.supabase.co',ADMIN='clave-supervisor-123';let fail=0;const check=(c,m)=>{console.log((c?'✅ ':'❌ ')+m);if(!c)fail++};
const route=async c=>c.route(SBU+'/rest/v1/rpc/*',async r=>{const fn=r.request().url().split('/').pop();const x=rpc(fn,JSON.parse(r.request().postData()||'{}'));await r.fulfill({status:x.ok?200:400,contentType:'application/json',body:x.body})});
(async()=>{rpc('cb_configurar',{p_clave:ADMIN});
 const b=await chromium.launch();const c=await b.newContext({viewport:{width:1366,height:900},timezoneId:'America/Santiago'});await route(c);const a=await c.newPage();const errs=[];a.on('pageerror',x=>errs.push(x.message));
 await a.goto(B+'#panel');await a.evaluate(([u,k])=>{localStorage.clear();localStorage.setItem('inv_sb',JSON.stringify({url:u,key:'anon',admin:k,ok:true}));localStorage.setItem('inv_cfg',JSON.stringify({sup:true,dev:'pc'}))},[SBU,ADMIN]);
 await a.goto(B+'#erp');await a.reload();await a.waitForTimeout(2500);
 const xl=async rows=>Buffer.from(await a.evaluate(r=>{const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(r),"SKU");return XLSX.write(wb,{type:"base64",bookType:"xlsx"})},rows),'base64');
 check(await a.isVisible('#skuCard')&&/Todavía no hay SKU activos/.test(await a.textContent('#skuEstado')),'Panel 1: tarjeta «Carga de SKU activos» visible');
 await a.setInputFiles('#skuFile',{name:'SKU_ACTIVOS.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:await xl([["Listado SKU activos"],[],["Código","Producto","FAMILIA"],["110401","CONCERTINA GAL.300MM X 1OMTS.","Dist. - Importado"],["221503","Sol.Gal 3/4BWG20=0.89(0.9x30)","Galvanizados"],["230183","M.Plas.Blanco 1,25x5","Plásticos"],["110401","CONCERTINA GAL.300MM X 10MTS.","Dist. - Importado"],["","",""]])});
 await a.waitForTimeout(800);
 check(/3 SKU · 3 familias/.test(await a.textContent('#skuInfo')),'Lee el archivo: 3 SKU (sin duplicados) y 3 familias → '+(await a.textContent('#skuInfo')).slice(0,80));
 await a.click('#skuOk');await a.waitForTimeout(1500);
 check(sql("select jsonb_array_length(items)||'|'||origen from cb_sku")==='3|SKU_ACTIVOS.xlsx'&&/3 SKU/.test(await a.textContent('#skuEstado')),'Guardado en Supabase y el panel muestra el estado');
 // celular de cualquier usuario
 const uid=JSON.parse(rpc('cb_u_guardar',{p_clave:ADMIN,p_id:'',p_nombre:'Ana',p_area:'Bodega',p_permisos:['pt_recibir'],p_activo:true}).body);const tk='tok'+uid+'xxxxxxxxxxxx';rpc('cb_puesto_link',{p_clave:ADMIN,p_puesto:uid,p_token:tk});
 const cc=await b.newContext({viewport:{width:412,height:900},timezoneId:'America/Santiago',isMobile:true,hasTouch:true});await route(cc);const m=await cc.newPage();m.on('pageerror',x=>errs.push(x.message));
 await m.goto(`${B}?puesto=${uid}&t=${tk}&u=${encodeURIComponent(SBU)}&k=anon`);await m.waitForTimeout(2000);await m.fill('#puPersona','ANA');await m.dispatchEvent('#puPersona','change');await m.waitForTimeout(300);
 check(await m.isVisible('#puMenu [data-pk="sku"]'),'Celular: menú «SKU activos» para todos los usuarios');
 await m.click('#puMenu [data-pk="sku"]');await m.waitForTimeout(1500);
 check(await m.$$eval('#skFam option',o=>o.length)===4&&await m.isVisible('#v-skucel'),'Filtro con «Todas» + 3 familias');
 await m.fill('#skQ','221503');await m.waitForTimeout(200);
 let t=await m.textContent('#skRes');check(/SKU activo/.test(t)&&/Sol\.Gal 3\/4BWG20/.test(t)&&/Familia: Galvanizados/.test(t),'Digita el SKU y sale descripción y familia');
 await m.fill('#skQ','');await m.selectOption('#skFam','Plásticos');await m.waitForTimeout(200);
 t=await m.textContent('#skRes');check(/230183/.test(t)&&!/221503/.test(t)&&/1 SKU/.test(t),'Filtro por familia: solo Plásticos');
 await m.selectOption('#skFam','*');await m.fill('#skQ','concertina');await m.waitForTimeout(200);
 t=await m.textContent('#skRes');check(/110401/.test(t)&&/10MTS/.test(t),'Busca por nombre (y queda la última versión del duplicado)');
 await m.fill('#skQ','999999');await m.waitForTimeout(200);check(/no está en los SKU activos/.test(await m.textContent('#skRes')),'Código que no está: lo avisa');
 // nueva carga reemplaza la lista; el celular la actualiza al volver a entrar
 await a.setInputFiles('#skuFile',{name:'SKU2.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:await xl([["Código","Producto","FAMILIA"],["120262","ROMBO STANDARD","Mallas"]])});
 await a.waitForTimeout(600);await a.click('#skuOk');await a.waitForTimeout(1500);
 await m.evaluate(()=>puestoMenu());await m.waitForTimeout(500);await m.click('#puMenu [data-pk="sku"]');await m.waitForTimeout(1500);
 check(await m.evaluate(()=>skuCel.items.length)===1&&/1 SKU activos/.test(await m.textContent('#skAt')),'Nueva carga reemplaza la lista y el celular la recibe');
 check(!rpc('cb_sku_subir',{p_clave:'s_x.y',p_items:[["1","a","b"]],p_origen:'x'}).ok,'Sin permiso no carga');
 check(errs.length===0,'Sin errores JS '+errs.join(' | '));
 await b.close();console.log(fail?'FALLAS: '+fail:'TODO OK');process.exit(fail?1:0)})();
