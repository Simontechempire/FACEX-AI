const $=id=>document.getElementById(id);
const prompt=$("prompt"),messages=$("messages"),welcome=$("welcome"),send=$("sendButton");
let history=[];
function toast(message){const el=$("toast");el.textContent=message;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2800);}
function addMessage(role,text){const wrap=document.createElement("div");wrap.className="message "+role;const inner=document.createElement("div");if(role==="assistant"){const label=document.createElement("div");label.className="message-label";label.textContent="FACEX AI";inner.append(label);}const bubble=document.createElement("div");bubble.className="bubble";bubble.textContent=text;inner.append(bubble);wrap.append(inner);messages.append(wrap);wrap.scrollIntoView({behavior:"smooth",block:"end"});return bubble;}
async function sendMessage(){const text=prompt.value.trim();if(!text||send.disabled)return;prompt.value="";prompt.style.height="auto";welcome.classList.add("hidden");history.push({role:"user",content:text});addMessage("user",text);const pending=addMessage("assistant","Thinking…");pending.classList.add("typing");send.disabled=true;
try{const response=await fetch("/api/chat",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({messages:history,provider:$("provider").value})});const data=await response.json();if(!response.ok)throw new Error(data.error||"Request failed");pending.classList.remove("typing");pending.textContent=data.content||"The provider returned an empty response.";history.push({role:"assistant",content:data.content||""});}
catch(error){pending.classList.remove("typing");pending.textContent=error.message;toast(error.message);}
finally{send.disabled=false;prompt.focus();}}
send.addEventListener("click",sendMessage);
prompt.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();sendMessage();}});
prompt.addEventListener("input",()=>{prompt.style.height="auto";prompt.style.height=Math.min(prompt.scrollHeight,180)+"px";});
$("newChat").addEventListener("click",()=>{history=[];messages.replaceChildren();welcome.classList.remove("hidden");prompt.focus();});
document.querySelectorAll("[data-prompt]").forEach(button=>button.addEventListener("click",()=>{prompt.value=button.dataset.prompt;sendMessage();}));
$("menuButton").addEventListener("click",()=>$("sidebar").classList.toggle("open"));
$("settingsButton").addEventListener("click",()=>toast("Provider keys are managed securely in your hosting environment."));
$("modelsLink").addEventListener("click",async()=>{try{const r=await fetch("/api/models");const d=await r.json();toast("Available model routes: "+d.models.map(m=>m.name).join(", "));}catch{toast("Model service is unavailable.");}});
