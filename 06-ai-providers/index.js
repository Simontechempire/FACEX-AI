import { createOpenAICompatible } from "./openai-compatible.js";
import { createGemini } from "./gemini/adapter.js";
export const providers={
 groq:createOpenAICompatible({key:()=>process.env.GROQ_API_KEY,baseURL:"https://api.groq.com/openai/v1",defaultModel:"llama-3.3-70b-versatile"}),
 openai:createOpenAICompatible({key:()=>process.env.OPENAI_API_KEY,baseURL:"https://api.openai.com/v1",defaultModel:"gpt-4o-mini"}),
 openrouter:createOpenAICompatible({key:()=>process.env.OPENROUTER_API_KEY,baseURL:"https://openrouter.ai/api/v1",defaultModel:"openai/gpt-4o-mini"}),
 claude:{configured:()=>Boolean(process.env.ANTHROPIC_API_KEY),defaultModel:"claude-3-5-haiku-latest",complete:async({messages,model,system})=>{const r=await fetch("https://api.anthropic.com/v1/messages",{method:"POST",headers:{"content-type":"application/json","x-api-key":process.env.ANTHROPIC_API_KEY,"anthropic-version":"2023-06-01"},body:JSON.stringify({model,max_tokens:2048,system,messages})});const d=await r.json();if(!r.ok){const e=new Error(d.error?.message||"Claude request failed");e.status=r.status;throw e;}return {content:(d.content||[]).filter(x=>x.type==="text").map(x=>x.text).join("\n"),model:d.model,usage:d.usage};}},
 gemini:createGemini(()=>process.env.GEMINI_API_KEY)
};
