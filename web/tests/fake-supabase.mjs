// 시험용 가짜 Supabase. 번호 123456만 맞고, 토큰의 사용자 줄만 돌려준다.
import http from "node:http"; import { randomUUID } from "node:crypto";
const b=(o)=>Buffer.from(JSON.stringify(o)).toString("base64url"); const users={}; const T={bench_items:[],bench_profiles:[],bench_sales:[],bench_inquiries:[]}; let down=false;
const tok=(u)=>`${b({alg:"HS256",typ:"JWT"})}.${b({sub:u.id,email:u.email,aud:"authenticated",role:"authenticated",exp:Math.floor(Date.now()/1000)+3600})}.c2ln`;
const who=(r)=>{try{return JSON.parse(Buffer.from(r.headers.authorization.split(".")[1],"base64url"))}catch{return null}};
http.createServer(async(q,s)=>{let raw="";for await(const c of q)raw+=c;const u=new URL(q.url,"http://x"),J=(c,o)=>{s.writeHead(c,{"content-type":"application/json","access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"*"});s.end(o===undefined?"":JSON.stringify(o))};
if(q.method==="OPTIONS")return J(200,{}); const body=raw?JSON.parse(raw):{};
if(u.pathname==="/down"){down=u.searchParams.get("v")==="1";return J(200,{down})}
if(u.pathname.endsWith("/otp"))return J(200,{});
if(u.pathname.endsWith("/verify")){if(body.token!=="123456")return J(403,{code:403,error_code:"otp_expired",msg:"Token has expired or is invalid"});const x=users[body.email]??={id:randomUUID(),email:body.email,aud:"authenticated"};return J(200,{access_token:tok(x),token_type:"bearer",expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,refresh_token:"r",user:x})}
if(u.pathname.endsWith("/user")){const w=who(q);return w?J(200,{id:w.sub,email:w.email,aud:"authenticated"}):J(401,{})}
if(u.pathname.endsWith("/logout"))return J(204);
const t=u.pathname.split("/").pop(),w=who(q);if(!T[t])return J(404,{message:t});if(down)return J(500,{message:"db down"});if(!w?.sub)return J(401,{message:"no"});
if(q.method==="GET")return J(200,T[t].filter(r=>r.user_id===w.sub));
if(q.method==="POST"){for(const r of [body].flat()){if(t==="bench_profiles")T[t]=T[t].filter(x=>x.user_id!==w.sub);T[t].push({id:randomUUID(),user_id:w.sub,screens:{desktop:"unchecked",tablet:"unchecked",mobile:"unchecked"},contrast:[],broken_links:null,demo_state:"unchecked",bench_assets:[],bench_versions:[],...r})}return J(201)}
if(q.method==="DELETE"){const id=u.searchParams.get("id")?.slice(3);T[t]=T[t].filter(r=>!(r.id===id&&r.user_id===w.sub));return J(204)}J(405,{})}).listen(54399);
