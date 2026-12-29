import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
import { chatCompletion, getProviderStatus, listModels } from "./04-ai-engine/model-router/router.js";
import { checkRequest, safeText } from "./11-security/input-validation/guard.js";

const root = fileURLToPath(new URL(".", import.meta.url));
const port = Number(process.env.PORT || 3000);
const allowed = new Set((process.env.ALLOWED_ORIGINS || "http://localhost:3000,https://facexai.com,https://www.facexai.com").split(",").map(x => x.trim()));
const mime = { ".html":"text/html; charset=utf-8", ".css":"text/css; charset=utf-8", ".js":"text/javascript; charset=utf-8", ".json":"application/json; charset=utf-8", ".svg":"image/svg+xml", ".png":"image/png", ".ico":"image/x-icon" };
const buckets = new Map();
function send(res,status,data,headers={}) { res.writeHead(status,{"content-type":"application/json; charset=utf-8","x-content-type-options":"nosniff","referrer-policy":"strict-origin-when-cross-origin",...headers}); res.end(JSON.stringify(data)); }
function rateLimit(ip) { const now=Date.now(); const b=buckets.get(ip)||{start:now,count:0}; if(now-b.start>60_000){b.start=now;b.count=0;} b.count++; buckets.set(ip,b); return b.count<=30; }
async function body(req) { let raw=""; for await (const chunk of req) { raw+=chunk; if(raw.length>100_000) throw new Error("Request body too large"); } return raw ? JSON.parse(raw) : {}; }
const server=http.createServer(async(req,res)=>{
  const origin=req.headers.origin;
  if(origin && (allowed.has(origin) || /^https:\/\/[a-z0-9-]+--[a-z0-9-]+\.vercel\.app$/.test(origin))) res.setHeader("access-control-allow-origin",origin);
  res.setHeader("vary","Origin"); res.setHeader("access-control-allow-methods","GET,POST,OPTIONS"); res.setHeader("access-control-allow-headers","content-type,authorization");
  if(req.method==="OPTIONS"){res.writeHead(204);return res.end();}
  const url=new URL(req.url,"http://localhost");
  if(url.pathname.startsWith("/api/") && !rateLimit(req.socket.remoteAddress||"unknown")) return send(res,429,{error:"Too many requests. Try again shortly."});
  if(req.method==="GET" && url.pathname==="/api/health") return send(res,200,{ok:true,service:"FACEX AI API",domain:"https://facexai.com",timestamp:new Date().toISOString()});
  if(req.method==="GET" && url.pathname==="/api/models") return send(res,200,{models:listModels(),providers:getProviderStatus()});
  if(req.method==="POST" && url.pathname==="/api/chat"){
    try {
      const input=await body(req); const messages=Array.isArray(input.messages)?input.messages:[];
      if(!messages.length || messages.length>40) return send(res,400,{error:"Send between 1 and 40 conversation messages."});
      const clean=messages.map(m=>({role:m.role==="assistant"?"assistant":"user",content:safeText(m.content)}));
      const invalid=checkRequest(clean); if(invalid) return send(res,400,{error:invalid});
      const result=await chatCompletion({messages:clean,provider:input.provider,model:input.model,system:"You are FACEX AI, an intelligent assistant created by FACELESS TECH. Be accurate, helpful, and transparent about uncertainty."});
      return send(res,200,{id:randomUUID(),...result});
    } catch(error) { const status=error.status||500; return send(res,status,{error:status===500?"FACEX AI could not complete that request. Check provider configuration and try again.":error.message}); }
  }
  if(req.method==="GET" && (url.pathname==="/" || url.pathname==="/index.html")) {
    try { const html=await readFile(join(root,"02-frontend/dashboard/html.index")); res.writeHead(200,{"content-type":"text/html; charset=utf-8","x-content-type-options":"nosniff","content-security-policy":"default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self' https:; img-src 'self' data: https:;"}); return res.end(html); } catch {}
  }
  const requested=url.pathname==="/"?"html.index":decodeURIComponent(url.pathname.slice(1));
  const safe=normalize(requested).replace(/^([.][.][/\\])+/, "");
  const candidates=[join(root,"02-frontend/dashboard",safe),join(root,"02-frontend",safe)];
  for(const path of candidates){try{const data=await readFile(path);res.writeHead(200,{"content-type":mime[extname(path)]||"application/octet-stream","x-content-type-options":"nosniff"});return res.end(data);}catch{}}
  return send(res,404,{error:"Not found"});
});
server.listen(port,"0.0.0.0",()=>console.log(`FACEX AI listening on port ${port}`));
