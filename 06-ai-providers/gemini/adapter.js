const DEFAULT_MODEL="gemini-3.5-flash-lite";
function outputText(data){
 const steps=Array.isArray(data.steps)?data.steps:[];
 const outputs=steps.filter(s=>s.type==="model_output");
 return outputs.flatMap(s=>s.content||[]).filter(c=>c.type==="text").map(c=>c.text||"").join("\n").trim()
   ||(Array.isArray(data.output)?data.output.flatMap(s=>s.content||[]).filter(c=>c.type==="text").map(c=>c.text||"").join("\n").trim():"")
   ||data.output_text||"";
}
export function createGemini(key){return {defaultModel:process.env.GEMINI_MODEL||DEFAULT_MODEL,configured:()=>Boolean(key()),async complete({messages,model,system,media=[]}){
 const selected=model||process.env.GEMINI_MODEL||DEFAULT_MODEL;
 const transcript=messages.map(m=>(m.role==="assistant"?"Assistant":"User")+": "+(typeof m.content==="string"?m.content:"")).join("\n\n");
 const content=[{type:"text",text:transcript}];
 for(const item of media){
   if(!item?.data||!item?.mimeType)continue;
   const kind=item.mimeType.startsWith("image/")?"image":item.mimeType.startsWith("audio/")?"audio":item.mimeType.startsWith("video/")?"video":item.mimeType==="application/pdf"?"document":null;
   if(kind)content.push({type:kind,mime_type:item.mimeType,data:item.data});
   else if(item.text)content.push({type:"text",text:"\n[File "+item.name+"]\n"+item.text});
 }
 const body={model:selected,input:[{type:"user_input",content}],tools:[{type:"url_context"},{type:"google_search"}],store:false};
 if(system)body.system_instruction=system;
 const response=await fetch("https://generativelanguage.googleapis.com/v1beta/interactions",{method:"POST",headers:{"content-type":"application/json","x-goog-api-key":key()},body:JSON.stringify(body),signal:AbortSignal.timeout(180000)});
 const data=await response.json().catch(()=>({}));
 if(!response.ok){const error=new Error(data.error?.message||data.message||"Gemini Interactions API request failed");error.status=response.status>=500?502:response.status;throw error;}
 const contentText=outputText(data);
 if(!contentText)throw new Error("Gemini returned no text output. Check model access and API quota.");
 return {content:contentText,model:data.model||selected,usage:data.usage||null};
}};}
