export function safeText(value){if(typeof value!=="string")return "";return value.replace(/\u0000/g,"").slice(0,24000);}
export function checkRequest(messages){for(const m of messages){if(!["user","assistant"].includes(m.role))return "Invalid message role.";if(!m.content.trim())return "Message content cannot be empty.";if(m.content.length>24000)return "A message is too long."; }return null;}
