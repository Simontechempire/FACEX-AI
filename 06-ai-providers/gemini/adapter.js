const DEFAULT_MODEL = "gemini-3.5-flash-lite";
function extractText(data){
  if(typeof data.output_text==="string" && data.output_text) return data.output_text;
  const out=Array.isArray(data.output)?data.output:[];
  return out.flatMap(step=>step.content||[]).filter(part=>part.type==="text"||part.type==="output_text").map(part=>part.text||"").join("\n").trim();
}
export function createGemini(key){return {defaultModel:process.env.GEMINI_MODEL||DEFAULT_MODEL,configured:()=>Boolean(key()),async complete({messages,model,system}){
 const selected=model||process.env.GEMINI_MODEL||DEFAULT_MODEL;
 const input=messages.map(m=>({type:"message",role:m.role==="assistant"?"assistant":"user",content:[{type:"text",text:m.content}]}));
 const response=await fetch("https://generativelanguage.googleapis.com/v1beta/interactions",{method:"POST",headers:{"content-type":"application/json","x-goog-api-key":key()},body:JSON.stringify({model:selected,input,system_instruction:system,store:false,background:false,generation_config:{max_output_tokens:4096}}),signal:AbortSignal.timeout(120000)});
 const data=await response.json().catch(()=>({}));
 if(!response.ok){const error=new Error(data.error?.message||data.message||"Gemini Interactions API request failed");error.status=response.status>=500?502:response.status;throw error;}
 const content=extractText(data);
 if(!content) throw new Error("Gemini returned no text output. Check the Interactions API response and model access.");
 return {content,model:data.model||selected,usage:data.usage||null};
}};}
