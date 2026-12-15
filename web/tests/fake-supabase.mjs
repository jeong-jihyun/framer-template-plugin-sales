// 시험용 가짜 Supabase. 번호 123456만 맞고, 토큰의 사용자 줄만 돌려준다.
import http from "node:http"; import { randomUUID } from "node:crypto";
const b=(o)=>Buffer.from(JSON.stringify(o)).toString("base64url"); const users={}; const files=new Map(); const T={bench_assets:[],bench_items:[],bench_profiles:[],bench_sales:[],bench_inquiries:[]}; let down=false,fixed=false;
const tok=(u)=>`${b({alg:"HS256",typ:"JWT"})}.${b({sub:u.id,email:u.email,aud:"authenticated",role:"authenticated",exp:Math.floor(Date.now()/1000)+3600})}.c2ln`;
const who=(r)=>{try{return JSON.parse(Buffer.from(r.headers.authorization.split(".")[1],"base64url"))}catch{return null}};
http.createServer(async(q,s)=>{const ch=[];for await(const c of q)ch.push(c);const raw=Buffer.concat(ch).toString();const u=new URL(q.url,"http://x"),J=(c,o)=>{s.writeHead(c,{"content-type":"application/json","access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"*"});s.end(o===undefined?"":JSON.stringify(o))};
if(q.method==="OPTIONS")return J(200,{}); let body={};try{body=raw?JSON.parse(raw):{}}catch{}
if(u.pathname==="/fix"){fixed=true;return J(200,{})}
if(u.pathname.startsWith("/site/")){const p=u.pathname.slice(5);const H=(c,h)=>{s.writeHead(c,{"content-type":"text/html; charset=utf-8"});s.end(h)};
 if(p==="/")return H(200,fixed?'<h1>데모</h1><a href="./about">소개</a><a>의뢰인 <b>김예시</b></a><p>010-0000-0000</p>':'<h1>데모</h1><a href="./about">소개</a><a href="./gone">없는 쪽</a><a href="#">구매하기</a>');
 if(p==="/about")return H(200,fixed?"<p>hello@example.com</p>":"<p>문의 010-1234-5678</p>");return H(404,"no")}
if(u.pathname==="/files")return J(200,[...files.keys()]);
if(u.pathname.startsWith("/storage/v1/object")){const rest=u.pathname.slice(19),me=who(q)?.sub;
 if(q.method==="GET"){const f=files.get(rest.replace("signed/","").replace("bench-evidence/",""));s.writeHead(f?200:404,{"content-type":"text/plain"});return s.end(f?"FILE":"none")}
 if(rest==="copy"){if(!files.has(body.sourceKey))return J(404,{message:"none"});files.set(body.destinationKey,1);return J(200,{Key:body.destinationKey})}
 if(rest.startsWith("sign/"))return J(200,{signedURL:"/object/signed/"+rest.slice(5)+"?token=t"});
 if(q.method==="DELETE"){body.prefixes.forEach(x=>files.delete(x));return J(200,[])}
 const path=rest.replace("bench-evidence/","");if(!path.startsWith(me+"/"))return J(403,{message:"rls"});files.set(path,1);return J(200,{Key:rest,Id:"1"})}
if(u.pathname==="/down"){down=u.searchParams.get("v")==="1";return J(200,{down})}
if(u.pathname.endsWith("/otp"))return J(200,{});
if(u.pathname.endsWith("/verify")){if(body.token!=="123456")return J(403,{code:403,error_code:"otp_expired",msg:"Token has expired or is invalid"});const x=users[body.email]??={id:randomUUID(),email:body.email,aud:"authenticated"};return J(200,{access_token:tok(x),token_type:"bearer",expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,refresh_token:"r",user:x})}
if(u.pathname.endsWith("/user")){const w=who(q);return w?J(200,{id:w.sub,email:w.email,aud:"authenticated"}):J(401,{})}
if(u.pathname.endsWith("/logout"))return J(204);
const t=u.pathname.split("/").pop(),w=who(q);if(!T[t])return J(404,{message:t});if(down)return J(500,{message:"db down"});if(!w?.sub)return J(401,{message:"no"});
const hit=r=>r.user_id===w.sub&&["id","item_id"].every(k=>{const v=u.searchParams.get(k);return !v||(v.startsWith("in.(")?v.slice(4,-1).split(",").map(x=>x.replace(/"/g,"")).includes(r[k]):v==="eq."+r[k])});
const sel=u.searchParams.get("select")??"",pick=r=>!sel||sel.includes("(")?r:Object.fromEntries(sel.split(",").map(k=>[k,r[k]]));
if(q.method==="GET")return J(200,T[t].filter(hit).map(r=>t==="bench_items"?{...r,bench_assets:T.bench_assets.filter(a=>a.item_id===r.id)}:pick(r)));
if(q.method==="PATCH"){const h=T[t].filter(hit);h.forEach(r=>Object.assign(r,body));return J(200,h)}
if(q.method==="POST"){for(const r of [body].flat()){if(t==="bench_profiles")T[t]=T[t].filter(x=>x.user_id!==w.sub);T[t].push({id:randomUUID(),user_id:w.sub,screens:{desktop:"unchecked",tablet:"unchecked",mobile:"unchecked"},contrast:[],price_text:"",pages:null,compat:"",license_text:"",created_at:new Date().toISOString(),broken_links:null,demo_url:"",scan:null,demo_confirm:{},bench_assets:[],bench_versions:[],...r})}return J(201)}
if(q.method==="DELETE"){const h=T[t].filter(hit);T[t]=T[t].filter(r=>!h.includes(r));if(t==="bench_items")T.bench_assets=T.bench_assets.filter(a=>!h.some(i=>i.id===a.item_id));return J(200,h)}J(405,{})}).listen(54399);
