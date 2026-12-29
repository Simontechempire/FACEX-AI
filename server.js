import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
import Busboy from "busboy";
import yauzl from "yauzl";
import { chatCompletion, getProviderStatus, listModels } from "./04-ai-engine/model-router/router.js";
import { checkRequest, safeText } from "./11-security/input-validation/guard.js";

const root=fileURLToPath(new URL(".",import.meta.url));
const port=Number(process.env.PORT||3000);
const publicUrl=process.env.APP_URL||"https://facex-ai.onrender.com";
const allowed=new Set((process.env.ALLOWED_ORIGINS||publicUrl).split(",").map(x=>x.trim()));
const mime={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"text/javascript; charset=utf-8",".json":"application/json; charset=utf-8",".svg":"image/svg+xml",".png":"image/png",".ico":"image/x-icon"};
const buckets=new Map();
function send(res,status,data,headers={}){res.writeHead(status,{"content-type":"application/json; charset=utf-8","x-content-type-options":"nosniff","referrer-policy":"strict-origin-when-cross-origin",...headers});res.end(JSON.stringify(data));}
function rateLimit(ip){const now=Date.now();let b=buckets.get(ip);if(!b||now-b.start>60_000){b={start:now,count:0};buckets.set(ip,b);}b.count++;if(buckets.size>5000){for(const [k,v] of buckets)if(now-v.start>120_000)buckets.delete(k);}return b.count<=30;}
async function readJson(req){let raw="";for await(const chunk of req){raw+=chunk;if(Buffer.byteLength(raw)>100_000){const e=new Error("Request body too large.");e.status=413;throw e;}}try{return raw?JSON.parse(raw):{};}catch{const e=new Error("Invalid JSON body.");e.status=400;throw e;}}
function parseUploads(req){return new Promise((resolve,reject)=>{let bb;try{bb=Busboy({headers:req.headers,limits:{fileSize:25*1024*1024,files:8,fields:5}});}catch(e){reject(e);return;}const files=[];let failed=false;bb.on("file",(name,stream,info)=>{const chunks=[];let size=0;stream.on("data",chunk=>{size+=chunk.length;chunks.push(chunk);});stream.on("limit",()=>{failed=true;});stream.on("end",()=>files.push({field:name,name:info.filename,mime:info.mimeType,size,buffer:Buffer.concat(chunks)}));});bb.on("error",reject);bb.on("finish",()=>failed?reject(Object.assign(new Error("Each file must be 25 MB or smaller."),{status:413})):resolve(files));req.pipe(bb);});}

function parseChatMultipart(req){return new Promise((resolve,reject)=>{let bb;try{bb=Busboy({headers:req.headers,limits:{fileSize:18*1024*1024,files:6,fields:4}});}catch(e){reject(e);return;}const fields={},files=[];let failed=false;bb.on("field",(name,value)=>{fields[name]=value;});bb.on("file",(name,stream,info)=>{const chunks=[];let size=0;stream.on("data",chunk=>{size+=chunk.length;chunks.push(chunk);});stream.on("limit",()=>{failed=true;});stream.on("end",()=>files.push({name:info.filename,mime:info.mimeType,size,buffer:Buffer.concat(chunks)}));});bb.on("error",reject);bb.on("finish",()=>failed?reject(Object.assign(new Error("Each attachment must be 18 MB or smaller."),{status:413})):resolve({fields,files}));req.pipe(bb);});}
async function prepareMedia(files){const media=[];for(const file of files){const ext=extname(file.name||"").toLowerCase();if(ext===".zip"||file.mime==="application/zip"||file.mime==="application/x-zip-compressed"){try{const scan=await inspectZip(file.buffer);media.push({name:file.name,mimeType:file.mime,text:"ZIP archive entries ("+scan.totalEntries+" inspected):\n"+scan.entries.join("\n")+"\nWhatsApp-related paths: "+(scan.whatsappEvidence.join(", ")||"none detected")});}catch{media.push({name:file.name,mimeType:file.mime,text:"ZIP archive could not be opened (possibly damaged or encrypted)."});}continue;}
if([".txt",".json",".csv",".xml",".md",".log"].includes(ext)){media.push({name:file.name,mimeType:file.mime,text:file.buffer.toString("utf8").replace(/\u0000/g,"").slice(0,25000)});continue;}
if(file.mime.startsWith("image/")||file.mime.startsWith("audio/")||file.mime.startsWith("video/")||file.mime==="application/pdf"){media.push({name:file.name,mimeType:file.mime,data:file.buffer.toString("base64")});continue;}
media.push({name:file.name,mimeType:file.mime,text:"This file format is not supported for content analysis. File metadata only: "+file.size+" bytes."});}
return media;}

function inspectZip(buffer){return new Promise((resolve,reject)=>{yauzl.fromBuffer(buffer,{lazyEntries:true,autoClose:true},(err,zip)=>{if(err)return reject(err);const entries=[];let whatsapp=[];let count=0;zip.on("error",reject);zip.on("entry",entry=>{count++;const name=entry.fileName;entries.push(name);if(/(^|[/\\])msgstore(?:-\d{4}-\d{2}-\d{2})?\.db\.crypt\d*$/i.test(name)||/wa\.db$|chatstorage\.sqlite$|whatsapp.*(backup|database)|(^|[/\\])WhatsApp[/\\](Databases|Media|Backups)([/\\]|$)|whatsapp.*chat.*\.txt/i.test(name))whatsapp.push(name);if(count>=5000){zip.close();resolve({entries:entries.slice(0,500),totalEntries:count,whatsappEvidence:[...new Set(whatsapp)]});return;}zip.readEntry();});zip.on("end",()=>resolve({entries:entries.slice(0,500),totalEntries:count,whatsappEvidence:[...new Set(whatsapp)]}));zip.readEntry();});});}
async function analyzeFile(file){const ext=extname(file.name||"").toLowerCase();const base={name:file.name,mimeType:file.mime,sizeBytes:file.size,sizeLabel:file.size<1024*1024?Math.round(file.size/1024)+" KB":(file.size/1024/1024).toFixed(2)+" MB"};
 if(ext===".zip"||file.mime==="application/zip"||file.mime==="application/x-zip-compressed"){try{const scan=await inspectZip(file.buffer);return {...base,type:"zip-archive",archiveEntries:scan.entries,totalEntries:scan.totalEntries,whatsappFound:scan.whatsappEvidence.length>0,whatsappEvidence:scan.whatsappEvidence,summary:scan.whatsappEvidence.length?"WhatsApp-related backup/export paths were found inside this ZIP. This is evidence of WhatsApp-related files, not proof that the app is installed or that the archive can be decrypted.":"No recognised WhatsApp backup/export paths were found in the inspected ZIP entries."};}catch{return {...base,type:"zip-archive",error:"The ZIP could not be opened. It may be damaged, encrypted, or unsupported."};}}
 if([".txt",".json",".csv",".xml",".md",".log"].includes(ext)){const text=file.buffer.toString("utf8").replace(/\u0000/g,"").slice(0,18000);return {...base,type:"text-document",textPreview:text,summary:"Text content extracted for AI discussion."};}
 if(ext===".pdf")return {...base,type:"pdf-document",summary:"PDF received. This deployment currently records its metadata; PDF text extraction is not enabled."};
 if(file.mime.startsWith("image/"))return {...base,type:"image",summary:"Image uploaded. File type and size were inspected; visual interpretation depends on a configured vision-capable model and is not claimed by this scan."};
 if(file.mime.startsWith("video/"))return {...base,type:"video",summary:"Video uploaded. File type and size were inspected; frame-by-frame video understanding is not enabled in this deployment."};
 if(file.mime.startsWith("audio/"))return {...base,type:"audio",summary:"Audio uploaded. File type and size were inspected; speech transcription is not enabled in this deployment."};
 return {...base,type:"file",summary:"File metadata inspected. Content extraction for this format is not enabled."};
}
const server=http.createServer(async(req,res)=>{
 const origin=req.headers.origin;
 if(origin&&allowed.has(origin))res.setHeader("access-control-allow-origin",origin);
 res.setHeader("vary","Origin");res.setHeader("access-control-allow-methods","GET,POST,OPTIONS");res.setHeader("access-control-allow-headers","content-type,authorization");
 if(req.method==="OPTIONS"){res.writeHead(204);return res.end();}
 const url=new URL(req.url,"http://localhost");
 if(url.pathname.startsWith("/api/")&&!rateLimit(req.socket.remoteAddress||"unknown"))return send(res,429,{error:"Too many requests. Try again shortly."});
 if(req.method==="GET"&&url.pathname==="/api/health")return send(res,200,{ok:true,service:"FACEX AI API",domain:publicUrl,timestamp:new Date().toISOString()});
 if(req.method==="GET"&&url.pathname==="/api/models")return send(res,200,{models:listModels(),providers:getProviderStatus()});
 if(req.method==="POST"&&url.pathname==="/api/chat"){try{let input,files=[];if((req.headers["content-type"]||"").includes("multipart/form-data")){const parsed=await parseChatMultipart(req);input={messages:JSON.parse(parsed.fields.messages||"[]"),provider:parsed.fields.provider};files=parsed.files;}else input=await readJson(req);const messages=Array.isArray(input.messages)?input.messages:[];if(!messages.length||messages.length>40)return send(res,400,{error:"Send between 1 and 40 conversation messages."});const clean=messages.map(m=>({role:m.role==="assistant"?"assistant":"user",content:safeText(m.content)}));const invalid=checkRequest(clean);if(invalid)return send(res,400,{error:invalid});const media=await prepareMedia(files);const result=await chatCompletion({messages:clean,provider:input.provider,media,system:"You are replying in the FACEX AI chat workspace. Use readable Markdown where useful."});return send(res,200,{id:randomUUID(),...result});}catch(error){const status=error.status||500;return send(res,status,{error:status===500?"FACEX AI could not complete that request. Check provider configuration and try again.":error.message});}}
 if(req.method==="POST"&&url.pathname==="/api/analyze"){try{const files=await parseUploads(req);if(!files.length)return send(res,400,{error:"Choose at least one file to analyse."});const results=[];for(const file of files)results.push(await analyzeFile(file));return send(res,200,{files:results,notice:"This scan only reports file content actually inspected. Media files are currently metadata-checked; ZIP entry names and supported text documents are inspected."});}catch(error){return send(res,error.status||400,{error:error.message||"File analysis failed."});}}
 if(req.method==="GET"&&(url.pathname==="/"||url.pathname==="/index.html")){try{const html=await readFile(join(root,"02-frontend/dashboard/html.index"));res.writeHead(200,{"content-type":"text/html; charset=utf-8","x-content-type-options":"nosniff","content-security-policy":"default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; script-src 'self'; connect-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:;"});return res.end(html);}catch{}}
 let requested;try{requested=decodeURIComponent(url.pathname.slice(1));}catch{return send(res,400,{error:"Invalid path"});}
 const safe=normalize(requested||"html.index");const candidates=[resolve(root,"02-frontend/dashboard",safe),resolve(root,"02-frontend",safe)];
 for(const path of candidates){if(!path.startsWith(resolve(root,"02-frontend")+sep))continue;try{const data=await readFile(path);res.writeHead(200,{"content-type":mime[extname(path)]||"application/octet-stream","x-content-type-options":"nosniff"});return res.end(data);}catch{}}
 return send(res,404,{error:"Not found"});
});
server.listen(port,"0.0.0.0",()=>console.log("FACEX AI listening on port "+port));
