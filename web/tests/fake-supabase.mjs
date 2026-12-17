// 시험용 가짜 Supabase. 번호 123456만 맞고, 토큰의 사용자 줄만 돌려준다.
import http from "node:http"; import { readFileSync } from "node:fs"; import { createHash } from "node:crypto"; import { randomUUID } from "node:crypto";
const b=(o)=>Buffer.from(JSON.stringify(o)).toString("base64url"); const users={}; const files=new Map(); const clicks={};const T={bench_versions:[],bench_referrals:[],bench_sales_imports:[],bench_assets:[],bench_items:[],bench_profiles:[],bench_sales:[],bench_inquiries:[],bench_store:[],bench_orders:[]}; let down=false,fixed=false;
const seed=JSON.parse(readFileSync(new URL("../supabase/plugins.seed.json",import.meta.url)));if(process.env.FREE!=="0")seed.plugins.push(...JSON.parse(readFileSync(new URL("../supabase/free.seed.json",import.meta.url))));T.bench_shops=[];T.bench_shop_orders=[];
T.bench_plugins=seed.plugins.map((p,i)=>({...p,id:randomUUID(),shown:true,sort:i,user_id:null}));T.bench_packages=seed.packages.map((p,i)=>({...p,sort:i,user_id:null}));
const tpl=JSON.parse(readFileSync(new URL("../supabase/templates.seed.json",import.meta.url)));if(process.env.TPL!=="0")T.bench_items=tpl.map((p,i)=>({id:randomUUID(),user_id:null,screens:{desktop:"unchecked",tablet:"unchecked",mobile:"unchecked"},contrast:[],pages:null,compat:"",license_text:"",created_at:new Date(Date.now()-1e6+i).toISOString(),broken_links:null,scan:null,demo_confirm:{},published:false,buy_url:"",cover_path:null,...p}));
const hex=()=>randomUUID().replace(/-/g,""),DBKEY=createHash("sha256").update("db:"+(process.env.SHOP_KEY??"")).digest("hex");
const shopRpc=(t,b)=>{const S=T.bench_shops,O=T.bench_shop_orders;if(t==="bench_plugin_list")return {plugins:T.bench_plugins.filter(p=>p.shown).map(({id,user_id,basis,shown,sort,...p})=>p),packages:T.bench_packages.map(({field,plugins,price})=>({field,plugins,price})),parts:T.bench_plugins.filter(p=>p.demo?.startsWith("/parts/")).length};if(t==="bench_shop_purge")return 0;
 if(b.p_key!==DBKEY)return null;if(t==="bench_shop_read")return S.find(s=>s.token===b.p_token||s.pub===b.p_pub)??null;
 if(t==="bench_shop_write"){const s=S.find(s=>s.token===b.p_token);if(!s)return false;Object.assign(s.settings,b.p_settings);Object.assign(s.secrets,b.p_secrets);if(b.p_live)s.live=b.p_live;return true}
 if(t==="bench_shop_order_new"){const s=S.find(s=>s.pub===b.p_pub&&s.open);if(!s)return {say:"gone"};const o={code:hex(),shop_id:s.id,no:"1217-"+(O.length+1),paid:false,payment_key:"",receipt:"",carrier:"",invoice:"",log:[],created_at:new Date().toISOString(),...b.p_order};O.push(o);return {say:"ok",code:o.code}}
 const o=O.find(o=>o.code===b.p_code);if(t==="bench_shop_order_read"){const s=o&&S.find(s=>s.id===o.shop_id);return o?{...o,pub:s.pub,token:s.token}:null}
 if(t==="bench_shop_order_list"){const s=S.find(s=>s.token===b.p_token);return O.filter(o=>o.shop_id===s.id&&o.status!=="결제 중").reverse()}
 if(t==="bench_shop_order_set"){if(!o||o.status!==b.p_from)return false;const {log=[],...x}=b.p_set;Object.assign(o,x);o.log=[...o.log,...log];return true}};
const tok=(u)=>`${b({alg:"HS256",typ:"JWT"})}.${b({sub:u.id,email:u.email,aud:"authenticated",role:"authenticated",exp:Math.floor(Date.now()/1000)+3600})}.c2ln`;
const who=(r)=>{try{return JSON.parse(Buffer.from(r.headers.authorization.split(".")[1],"base64url"))}catch{return null}};
http.createServer(async(q,s)=>{const ch=[];for await(const c of q)ch.push(c);const raw=Buffer.concat(ch).toString();const u=new URL(q.url,"http://x"),J=(c,o)=>{s.writeHead(c,{"content-type":"application/json","access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"*"});s.end(o===undefined?"":JSON.stringify(o))};
if(q.method==="OPTIONS")return J(200,{}); let body={};try{body=raw?JSON.parse(raw):{}}catch{}
if(u.pathname.endsWith("bench_server_claim"))return J(200,body.p_key===DBKEY?"ok":"changed");
if(/rpc\/bench_(plugin_list|shop_)/.test(u.pathname))return J(200,shopRpc(u.pathname.split("/").pop(),body)??null);
if(u.pathname==="/shops")return J(200,T.bench_shops);
if(u.pathname==="/fix"){fixed=true;return J(200,{})}
if(u.pathname.startsWith("/site/")){const p=u.pathname.slice(5);const H=(c,h)=>{s.writeHead(c,{"content-type":"text/html; charset=utf-8"});s.end(h)};
 if(p==="/")return H(200,fixed?'<h1>데모</h1><a href="./about">소개</a><a>의뢰인 <b>김예시</b></a><p>010-0000-0000</p>':'<h1>데모</h1><a href="./about">소개</a><a href="./gone">없는 쪽</a><a href="#">구매하기</a>');
 if(p==="/about")return H(200,fixed?"<p>hello@example.com</p>":"<p>문의 010-1234-5678</p>");return H(404,"no")}
if(u.pathname==="/files")return J(200,[...files.keys()]);
if(u.pathname.startsWith("/storage/v1/object")){const rest=u.pathname.slice(19).replace("public/","").replace("bench-covers/","bench-evidence/"),me=who(q)?.sub;
 if(rest.startsWith("list/")){const pre=body.prefix+"/";return J(200,rest.endsWith("bench-covers")?[]:[...files.keys()].filter(k=>k.startsWith(pre)).map(k=>({name:k.slice(pre.length),id:k})))}
 if(q.method==="GET"){const f=files.get(rest.replace("signed/","").replace("bench-evidence/",""));s.writeHead(f?200:404,{"content-type":"text/plain"});return s.end(f?"FILE":"none")}
 if(rest==="copy"){if(!files.has(body.sourceKey))return J(404,{message:"none"});files.set(body.destinationKey,1);return J(200,{Key:body.destinationKey})}
 if(rest.startsWith("sign/"))return J(200,{signedURL:"/object/signed/"+rest.slice(5)+"?token=t"});
 if(q.method==="DELETE"){body.prefixes.forEach(x=>files.delete(x));return J(200,body.prefixes.map(name=>({name})))}
 const path=rest.replace("bench-evidence/","");if(!path.startsWith(me+"/"))return J(403,{message:"rls"});files.set(path,1);return J(200,{Key:rest,Id:"1"})}
if(u.pathname==="/down"){down=u.searchParams.get("v")==="1";return J(200,{down})}
if(u.pathname.endsWith("/otp"))return J(200,{});
if(u.pathname.endsWith("/verify")){if(body.token!=="123456")return J(403,{code:403,error_code:"otp_expired",msg:"Token has expired or is invalid"});const x=users[body.email]??={id:randomUUID(),email:body.email,aud:"authenticated"};[...T.bench_plugins,...T.bench_packages,...T.bench_items].forEach(r=>r.user_id??=x.id);return J(200,{access_token:tok(x),token_type:"bearer",expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,refresh_token:"r",user:x})}
if(u.pathname.endsWith("/user")){const w=who(q);return w?J(200,{id:w.sub,email:w.email,aud:"authenticated"}):J(401,{})}
if(u.pathname.endsWith("/logout"))return J(204);
const t=u.pathname.split("/").pop(),w=who(q);
const live=()=>T.bench_items.filter(i=>{const a=T.bench_assets.filter(x=>x.item_id===i.id);return i.published&&a.length&&a.every(x=>x.commercial&&x.redistribute&&(x.evidence||x.file_path))&&!i.scan?.personal?.length});
if(t==="bench_store_items")return down?J(500,{message:"db down"}):J(200,live().map(i=>({...i,version:null})));
if(t==="bench_sample_list")return down?J(500,{message:"db down"}):J(200,T.bench_items.filter(i=>i.sample&&!i.published&&!i.scan?.personal?.length).map(({user_id,...i})=>i));
if(t==="bench_store_retention")return J(200,T.bench_profiles[0]?.retention_days??180);
if(t==="bench_purge")return J(200,0);
if(t==="bench_inquire"){const o=T.bench_items[0]?.user_id??"x";if(body.p_item&&!live().some(i=>i.id===body.p_item))return J(200,"gone");if(T.bench_inquiries.filter(x=>x.email===body.p_email).length>=3)return J(200,"busy");T.bench_inquiries.push({id:randomUUID(),user_id:o,item_id:body.p_item,about:body.p_item?T.bench_items.find(i=>i.id===body.p_item).name:body.p_about,topic:body.p_topic,email:body.p_email,summary:body.p_body,refund:body.p_topic==="환불",status:"대기",received_at:new Date().toISOString(),delete_on:"2027-06-14"});return J(200,"ok")}
const ord=T.bench_orders.find(x=>x.token===body.p_token);
if(t==="bench_order_new"){const o={id:randomUUID(),user_id:T.bench_items[0]?.user_id,token:randomUUID().replace(/-/g,""),status:"의뢰",email:body.p_email,title:body.p_title,needs:body.p_needs,amount:null,deposit:null,due_on:null,revisions:2,pay_note:"",checks:[],quote_no:0,round:0,brief:"",ai_state:"",demo_url:"",deliver_url:"",created_at:new Date().toISOString(),accepted_at:null};T.bench_orders.push(o);return J(200,{say:"ok",token:o.token})}
if(t==="bench_order_get")return J(200,ord?{...ord,pay_note:["입금대기","인수"].includes(ord.status)?ord.pay_note:"",deliver_url:ord.status==="완료"?ord.deliver_url:""}:null);
if(t==="bench_order_agree"){if(ord.status!=="견적"||ord.quote_no!==body.p_quote)return J(200,"changed");ord.status="입금대기";ord.agreed_at=new Date().toISOString();return J(200,"ok")}
if(t==="bench_order_test"){if(ord.status!=="시험"||ord.round!==body.p_round)return J(200,"changed");ord.checks=ord.checks.map((c,i)=>({text:c.text,...body.p_marks[i]}));if(ord.checks.some(c=>c.state==="fix")){ord.ai_state=ord.round<ord.revisions?"요청":"";ord.status="제작";ord.round++;return J(200,"fix")}ord.status="인수";ord.accepted_at=new Date().toISOString();return J(200,"accepted")}
if(t==="bench_click"){const r=T.bench_referrals.find(x=>x.code===body.p_code);if(r&&body.p_count)clicks[r.id]=(clicks[r.id]??0)+1;return J(200,r?r.url:null)}
if(t==="bench_sales_count"){const o={};T.bench_sales.filter(x=>x.user_id===w.sub&&!x.refunded&&x.sold_on>=body.p_from&&x.sold_on<body.p_to).forEach(x=>o[x.item_id]=(o[x.item_id]??0)+1);return J(200,Object.entries(o).map(([item_id,n])=>({item_id,n})))}
if(t==="bench_import_sales"){const id=randomUUID();let added=0,changed=0;for(const x of body.p_rows){const h=T.bench_sales.find(r=>r.user_id===w.sub&&r.market===body.p_market&&r.order_no===x.o);if(!h){added++;T.bench_sales.push({user_id:w.sub,market:body.p_market,order_no:x.o,item_id:x.i,sold_on:x.d,refunded:x.r,import_id:id})}else if(body.p_has_refund&&h.refunded!==x.r){h.refunded=x.r;changed++}}
 const d=body.p_rows.map(x=>x.d).sort();if(added)T.bench_sales_imports.push({id,user_id:w.sub,market:body.p_market,file_name:body.p_file,added,changed,first_on:d[0],last_on:d.at(-1),created_at:new Date().toISOString()});return J(200,{added,changed,same:body.p_rows.length-added-changed})}if(!T[t])return J(404,{message:t});if(down)return J(500,{message:"db down"});if(!w?.sub)return J(401,{message:"no"});
const hit=r=>r.user_id===w.sub&&["id","item_id","status","round","field"].every(k=>{const v=u.searchParams.get(k);return !v||(v.startsWith("in.(")?v.slice(4,-1).split(",").map(x=>x.replace(/"/g,"")).includes(r[k]):v==="eq."+r[k]||r[k]===undefined)});
const sel=u.searchParams.get("select")??"",pick=r=>!sel||sel==="*"||sel.includes("(")?r:Object.fromEntries(sel.split(",").map(k=>[k,r[k]]));
if(t==="bench_store")return J(200,[{user_id:w.sub}]);
if(q.method==="HEAD"){s.writeHead(200,{"content-range":`*/${T[t].filter(hit).length}`});return s.end()}
if(q.method==="GET")return J(200,T[t].filter(hit).map(r=>t==="bench_items"?{...r,bench_assets:T.bench_assets.filter(a=>a.item_id===r.id),bench_versions:T.bench_versions.filter(a=>a.item_id===r.id)}:t==="bench_referrals"?{...r,bench_clicks:clicks[r.id]?[{day:new Date(Date.now()+324e5).toISOString().slice(0,10),n:clicks[r.id]}]:[]}:pick(r)));
if(q.method==="PATCH"){const h=T[t].filter(hit);h.forEach(r=>Object.assign(r,body));return J(200,h)}
if(q.method==="POST"){for(const r of [body].flat()){if(t==="bench_packages"){const h=T[t].find(x=>x.field===r.field);if(h){Object.assign(h,r);continue}}if(t==="bench_shops"){T[t].push({id:randomUUID(),token:hex(),pub:hex().slice(0,10),user_id:w.sub,live:[],settings:{},secrets:{},open:true,created_at:new Date().toISOString(),...r});continue}if(t==="bench_profiles"){const h=T[t].find(x=>x.user_id===w.sub);if(h){Object.assign(h,r);continue}}T[t].push({id:randomUUID(),code:randomUUID().replace(/-/g,"").slice(0,10),user_id:w.sub,shown:true,sort:99,screens:{desktop:"unchecked",tablet:"unchecked",mobile:"unchecked"},contrast:[],price_text:"",pages:null,compat:"",license_text:"",created_at:new Date().toISOString(),broken_links:null,demo_url:"",scan:null,demo_confirm:{},published:false,sample:false,slug:null,field:"",has:[],note:"",summary:"",detail:"",buy_url:"",cover_path:null,bench_assets:[],bench_versions:[],...r})}return J(201)}
if(q.method==="DELETE"){const h=T[t].filter(hit);T[t]=T[t].filter(r=>!h.includes(r));if(t==="bench_sales_imports")T.bench_sales=T.bench_sales.filter(x=>!h.some(i=>i.id===x.import_id));if(t==="bench_items")T.bench_assets=T.bench_assets.filter(a=>!h.some(i=>i.id===a.item_id));return J(200,h)}J(405,{})}).listen(54399);
