import { providers } from "../../06-ai-providers/index.js";
const catalog=[
 {id:"facex-1",name:"FACEX 1",description:"General-purpose assistant routing profile",provider:"configured",model:"default"},
 {id:"facex-reason",name:"FACEX Reason",description:"Reasoning-focused assistant routing profile",provider:"configured",model:"reasoning"},
 {id:"facex-code",name:"FACEX Code",description:"Software engineering routing profile",provider:"configured",model:"coding"},
 {id:"facex-mini",name:"FACEX Mini",description:"Fast, lightweight assistant routing profile",provider:"configured",model:"fast"}
];
export function listModels(){return catalog;}
export function getProviderStatus(){return Object.entries(providers).map(([id,p])=>({id,configured:Boolean(p.configured())}));}
export async function chatCompletion({messages,provider,model,system}){
 const chosen=provider||process.env.DEFAULT_PROVIDER||"groq";
 const adapter=providers[chosen];
 if(!adapter){const e=new Error("That AI provider is not supported.");e.status=400;throw e;}
 if(!adapter.configured()){const e=new Error(`${chosen} is not configured. Add its API key in your hosting environment.`);e.status=503;throw e;}
 const configuredDefault=chosen===(process.env.DEFAULT_PROVIDER||"groq")?process.env.DEFAULT_MODEL:undefined;
 const selected=model||configuredDefault||adapter.defaultModel;
 const output=await adapter.complete({messages,model:selected,system});
 return {content:output.content,provider:chosen,model:output.model||selected,usage:output.usage||null};
}
