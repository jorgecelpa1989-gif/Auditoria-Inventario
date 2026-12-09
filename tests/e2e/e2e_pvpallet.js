// Packing list con columna «Pallet» (pallets por SKU) y sin «Bultos x pallet»: la app muestra los pallets esperados.
const {chromium}=require('playwright');const {execFileSync}=require('child_process');
const PG=['-h','/var/lib/postgresql/cctest/sock','-p','55432','-U','postgres','-tAq','-v','ON_ERROR_STOP=1'];
function rpc(fn,args){const s=`set role anon; select rpc_test($$${fn}$$, $j$${JSON.stringify(args)}$j$::jsonb)::text;`;
  try{return {ok:true,body:execFileSync('psql',[...PG,'-c',s],{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim()||'null'}}catch(e){const m=(e.stderr||'').match(/ERROR:\s+(.*)/);return {ok:false,body:JSON.stringify({message:m?m[1].trim():'error'})}}}
const B='http://localhost:8811/index.html',SBU='https://test.supabase.co',ADMIN='clave-supervisor-123';let fail=0;const check=(c,m)=>{console.log((c?'✅ ':'❌ ')+m);if(!c)fail++};
const CSV=`REF.,Contenedor,SKU,Producto,un. En Cont.,ML/KG Cont.,Pallet,ABC
32-26,OERU4822817,140104,CLAVO 4 BWG8,480,"12,000",12.0,A
32-26,OERU4822817,140105,CLAVO 1 1/2,40,"1,000",1.0,B
32-26,OERU4822817,140101,CLAVO 2  BWG12,20,500,0.5,B
32-26,OERU4822817,221208,"Harn.N 8 BWG 25=0.51 (0,6x30)",70,"2,100",1.2,NSO
32-26,OERU4822817,221210,"Harn.N 12 BWG 27=0.41 (0,6x30)",15,450,0.3,NSO
32-26,OERU4822817,221561,Sol.Gal 1/2BWG22=0.71(1.2x30),85,"2,550",3.4,OU
32-26,OERU4822817,221802,Sol.Plas 1/2BWG22=0.71(0.9x30,450,"13,500",22.5,B
32-26,OERU4822817,131551,Pa.Sol.Plas.2 BWG 12 0.75x1.5,55,"2,200",2.8,NSO
`;
(async()=>{rpc('cb_configurar',{p_clave:ADMIN});
 const b=await chromium.launch();const c=await b.newContext({viewport:{width:1366,height:900}});
 await c.route(SBU+'/rest/v1/rpc/*',async r=>{const fn=r.request().url().split('/').pop();const x=rpc(fn,JSON.parse(r.request().postData()||'{}'));await r.fulfill({status:x.ok?200:400,contentType:'application/json',body:x.body})});
 const a=await c.newPage();const errs=[];a.on('pageerror',x=>errs.push(x.message));
 await a.goto(B+'#panel');await a.evaluate(([u,k])=>{localStorage.clear();localStorage.setItem('inv_sb',JSON.stringify({url:u,key:'anon',admin:k,ok:true}));localStorage.setItem('inv_cfg',JSON.stringify({sup:true,dev:'pc'}))},[SBU,ADMIN]);
 await a.goto(B+'#prov');await a.reload();await a.waitForTimeout(2500);
 const r=await a.evaluate(t=>{const x=pvFilas(csvFilas(t,","));const L=x.out.map(o=>pvLinea(o.code,o.qty,false,o.desc,o));return {n:x.out.length,pal:L.map(l=>Math.round(l.qty/l.bxp*100)/100),ref:x.ref,cont:x.cont,abc:x.out.map(l=>l.abc).join(",")}},CSV);
 check(r.n===8&&JSON.stringify(r.pal)==='[12,1,0.5,1.2,0.3,3.4,22.5,2.8]','Lee los pallets por SKU de la columna «Pallet» → '+JSON.stringify(r.pal));
 check(r.ref==='32-26'&&r.cont==='OERU4822817'&&r.abc==='A,B,B,NSO,NSO,OU,B,NSO','Referencia, contenedor y ABC siguen bien');
 const e=await a.evaluate(()=>{const o={code:'140101',qty:500,pal:0.5};const l=pvLinea(o.code,o.qty,true,'',o);return {q:l.qty,f:l.f,p:Math.round(l.qty/l.bxp*100)/100}});
 check(e.p===0.5&&e.q===20,'En «unidad del ERP» (500 kg = 20 sacos), los pallets siguen siendo 0,5 → '+JSON.stringify(e));
 await a.click('#pvNewTog');await a.waitForTimeout(500);
 await a.setInputFiles('#pvFile',{name:'CTR_DICIEMBRE.csv',mimeType:'text/csv',buffer:Buffer.from(CSV)});await a.waitForTimeout(1200);
 const t=(await a.textContent('#pvLines')).replace(/\s+/g,' ');
 check(/Pallets/.test(t)&&/22,5/.test(t)&&/43,7/.test(t),'La tabla del packing list muestra los pallets (22,5 del SKU 221802) y el total 43,7 → '+t.slice(-160));
 // números con separador de miles: CSV "1,800" y Excel 1800 con formato #,##0 → 1800 (no 1,8); decimales "1,5" siguen siendo 1,5
 const n=await a.evaluate(()=>{const x=pvFilas(csvFilas('SKU,Producto,Cantidad,Pallet\n140101,A,"1,800",2\n110107,B,2.5,1\n221503,C,"12,500.5",1\n',','));return x.out.map(o=>o.qty)});
 check(JSON.stringify(n)==='[1800,2.5,12500.5]','CSV en formato inglés: "1,800" = 1800 · "2.5" = 2,5 · "12,500.5" = 12500,5 → '+JSON.stringify(n));
 const xb=Buffer.from(await a.evaluate(()=>{const ws=XLSX.utils.aoa_to_sheet([["SKU","Producto","Cantidad","Pallet"],["140101","A",1800,2],["110107","B",2.5,1],["221503","C",1.125,0.5]]);ws.C2.z="#,##0";ws.C3.z="#,##0.00";ws.C4.z="#,##0.000";const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,"PL");return XLSX.write(wb,{type:"base64",bookType:"xlsx"})}),'base64');
 await a.evaluate(()=>{pvEd.lines=[];pvFormRender()});
 await a.setInputFiles('#pvFile',{name:'PL_miles.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:xb});await a.waitForTimeout(1200);
 const xq=await a.evaluate(()=>pvEd.lines.map(l=>[l.code,l.qty,Math.round(l.qty/l.bxp*100)/100]));
 check(JSON.stringify(xq)==='[["140101",1800,2],["110107",2.5,1],["221503",1.125,0.5]]','Excel: 1800 con formato de miles = 1800 (no 1,8) y 1,125 = 1,125 (no 1125); pallets bien → '+JSON.stringify(xq));
 const cl=await a.evaluate(()=>pvFilas(csvFilas('SKU;Producto;Cantidad\n140101;A;1,250\n110107;B;1,5\n221503;C;2.300,5\n',';')).out.map(o=>o.qty));
 check(JSON.stringify(cl)==='[1.25,1.5,2300.5]','CSV chileno (coma decimal): "1,250" = 1,25 · "1,5" = 1,5 · "2.300,5" = 2300,5 → '+JSON.stringify(cl));
 check(errs.length===0,'Sin errores JS '+errs.join(' | '));
 await b.close();console.log(fail?'FALLAS: '+fail:'TODO OK');process.exit(fail?1:0)})();
