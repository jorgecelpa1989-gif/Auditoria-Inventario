// Recepción PT: cada pallet etiquetado (P000004, P000005…) en su propia línea aunque sea del mismo código; lo recibido sin N° se reparte entre ellos.
const {chromium}=require('playwright');const {execFileSync}=require('child_process');
const PG=['-h','/var/lib/postgresql/cctest/sock','-p','55432','-U','postgres','-tAq','-v','ON_ERROR_STOP=1'];
const sql=q=>execFileSync('psql',[...PG,'-c',q],{encoding:'utf8'}).trim();
function rpc(fn,args){const s=`set role anon; select rpc_test($$${fn}$$, $j$${JSON.stringify(args)}$j$::jsonb)::text;`;
  try{return {ok:true,body:execFileSync('psql',[...PG,'-c',s],{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim()||'null'}}catch(e){const m=(e.stderr||'').match(/ERROR:\s+(.*)/);return {ok:false,body:JSON.stringify({message:m?m[1].trim():'error'})}}}
const B='http://localhost:8811/index.html',SBU='https://test.supabase.co',ADMIN='clave-supervisor-123';let fail=0;const check=(c,m)=>{console.log((c?'✅ ':'❌ ')+m);if(!c)fail++};
const ins=(lid,puesto,lado,pallet,qty,min,extra)=>sql(`insert into cb_pt(lid,puesto,pallet,data,t,lado) values ('${lid}','${puesto}','${pallet}',jsonb_build_object('lid','${lid}','k','221382','code','221382','desc','Mos.Gal 14','qty',${qty},'um','m','ce','ROLLO','f',5,'pallet','${pallet}','user','X','t',to_char((now()-interval '${min} minutes') at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"'))${extra||''},now()-interval '${min} minutes','${lado}')`);
(async()=>{rpc('cb_configurar',{p_clave:ADMIN});sql("delete from cb_pt");
 // 3 pallets del PC (100 rollos c/u) + 1 registro sin N° del celular de producción (50) ; bodega recibe sin N°: 100 y 100
 ins('p4','panel_prod','E','P000004',100,60,"||'{\"via\":\"pc\"}'::jsonb");ins('p5','panel_prod','E','P000005',100,50,"||'{\"via\":\"pc\"}'::jsonb");ins('p6','panel_prod','E','P000006',100,40,"||'{\"via\":\"pc\"}'::jsonb");
 ins('s1','u_prod','E','SN-S1',50,30,"||'{\"sn\":true}'::jsonb");
 ins('r1','u_bod','R','SN-R1',100,20,"||'{\"sn\":true}'::jsonb");ins('r2','u_bod','R','SN-R2',100,10,"||'{\"sn\":true}'::jsonb");
 const b=await chromium.launch();const c=await b.newContext({viewport:{width:1366,height:900},timezoneId:'America/Santiago'});
 await c.route(SBU+'/rest/v1/rpc/*',async r=>{const fn=r.request().url().split('/').pop();const x=rpc(fn,JSON.parse(r.request().postData()||'{}'));await r.fulfill({status:x.ok?200:400,contentType:'application/json',body:x.body})});
 const s=await c.newPage();const errs=[];s.on('pageerror',e=>errs.push(e.message));
 await s.goto(B+'#panel');await s.evaluate(([u,a])=>{localStorage.setItem('inv_sb',JSON.stringify({url:u,key:'anon',admin:a,ok:true}));localStorage.setItem('inv_cfg',JSON.stringify({sup:true,dev:'pc'}))},[SBU,ADMIN]);
 await s.reload();await s.waitForTimeout(1500);await s.click('nav.tabs button[data-v="pt"]');await s.waitForTimeout(3000);
 const T=await s.evaluate(()=>ptTabla().T.map(r=>[r.pallet,r.pe,r.pr,r.st]));
 const f=p=>T.find(r=>String(r[0]).startsWith(p));
 check(T.filter(r=>/^P00000[456]$/.test(r[0])).length===3,'Cada pallet P000004/5/6 en su propia línea → '+JSON.stringify(T));
 check(f('P000004')[3]==='ok'&&f('P000005')[3]==='ok'&&f('P000006')[3]==='transito','Lo recibido sin N° (2×100) cubre P000004 y P000005; P000006 en tránsito');
 const sn=T.find(r=>/Sin N°/.test(r[0]));check(sn&&sn[1]===250&&sn[2]==null,'La línea «Sin N°» queda solo con el registro sin número de producción (50 rollos = 250 m) → '+JSON.stringify(sn));
 const t=(await s.textContent('#ptRes')).replace(/\s+/g,' ');check(/P000004/.test(t)&&/P000005/.test(t)&&/P000006/.test(t)&&/recibido sin N°/.test(t),'La tabla muestra cada pallet y «recibido sin N°»');
 check(/^4 \/ 2/.test(await s.textContent('#ptKpis')),'KPI pallets: 4 entregados / 2 recibidos (3 con N° + 1 sin N° = 4) → '+(await s.textContent('#ptKpis')).slice(0,20));
 // caso 2: 1 pallet de 100 que bodega recibe en 2 lecturas (50 + 50), sin otros registros
 sql("delete from cb_pt");ins('q1','panel_prod','E','P000010',100,60,"||'{\"via\":\"pc\"}'::jsonb");
 ins('b1','u_bod','R','SN-B1',50,20,"||'{\"sn\":true}'::jsonb");ins('b2','u_bod','R','SN-B2',50,10,"||'{\"sn\":true}'::jsonb");
 await s.click('#ptTraer');await s.waitForTimeout(2500);
 const T2=await s.evaluate(()=>ptTabla().T.map(r=>[r.pallet,r.pe,r.pr,r.st]));
 check(T2.length===2&&T2[0][0]==='P000010'&&T2[0][3]==='ok'&&/repartida en P000010/.test(T2[1][0])&&T2[1][3]==='repartido','Pallet recibido en 2 lecturas: OK, sin línea «Sin N°» vacía → '+JSON.stringify(T2));
 check(/^1 \/ 1/.test(await s.textContent('#ptKpis')),'KPI pallets 1 / 1 (no 1 / 2) → '+(await s.textContent('#ptKpis')).slice(0,12));
 check(!!(await s.$('#ptRes [data-ptsn="221382"]')),'Las recepciones sin N° repartidas se pueden seguir viendo y corrigiendo');
 // caso 3: 3 lecturas de 50 para un pallet de 100 → el sobrante es 1 lectura (no 2)
 ins('b3','u_bod','R','SN-B3',50,5,"||'{\"sn\":true}'::jsonb");await s.click('#ptTraer');await s.waitForTimeout(2500);
 const T3=await s.evaluate(()=>ptTabla().T.map(r=>[r.pallet,r.pe,r.pr,r.st]));
 check(T3[0][3]==='ok'&&/^1 \/ 2/.test(await s.textContent('#ptKpis'))&&T3.some(r=>r[2]===250&&r[3]==='sinprod'),'3 lecturas para 1 pallet: el pallet OK y el sobrante cuenta 1 recepción (KPI 1 / 2) → '+JSON.stringify(T3));
 // caso 4: entrega directa 80 que retail retira (80) + pallet 100 que bodega recibe 50 + 50 → sobrante sin N° = 1 recepción (la de retail)
 sql("delete from cb_pt");ins('q4','panel_prod','E','P000020',100,90,"||'{\"via\":\"pc\"}'::jsonb");
 ins('dd','panel_prod','E','SN-PC-DD',80,85,"||'{\"via\":\"pc\",\"sn\":true,\"dest\":\"picking\"}'::jsonb");
 ins('rr','u_ret','D','SN-RR',80,80,"||'{\"sn\":true}'::jsonb");ins('c1','u_bod','R','SN-C1',50,20,"||'{\"sn\":true}'::jsonb");ins('c2','u_bod','R','SN-C2',50,10,"||'{\"sn\":true}'::jsonb");
 await s.click('#ptTraer');await s.waitForTimeout(2500);
 const T4=await s.evaluate(()=>ptTabla().T.map(r=>[r.pallet,r.pe,r.pr,r.st,r.nr]));
 check(T4.find(r=>r[0]==='P000020')[3]==='ok'&&T4.some(r=>r[4]===1&&r[3]==='ok'),'Directo + retiro retail + pallet en 2 lecturas: pallet OK y línea sin N° con 1 recepción (retail) → '+JSON.stringify(T4));
 check(errs.length===0,'Sin errores JS '+errs.join(' | '));
 await b.close();console.log(fail?'FALLAS: '+fail:'TODO OK');process.exit(fail?1:0)})();
