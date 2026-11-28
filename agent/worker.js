import {topics} from "../portfolio-data.js";
const origin="https://dineshjnld.github.io";
const headers={"Content-Type":"application/json","Access-Control-Allow-Origin":origin,"Vary":"Origin","Cache-Control":"no-store"};
const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
export default {
 async fetch(request,env){
  if(new URL(request.url).pathname!=="/chat")return reply({error:"Unknown route"},404);
  if(request.headers.get("Origin")!==origin)return reply({error:"Origin unavailable"},403);
  if(request.method==="OPTIONS")return new Response(null,{headers:{...headers,"Access-Control-Allow-Methods":"POST","Access-Control-Allow-Headers":"Content-Type"}});
  if(request.method!=="POST")return reply({error:"Use POST"},405);
  if(!env.GEMINI_API_KEY)return reply({error:"Inference unavailable"},503);
  if(!request.headers.get("Content-Type")?.startsWith("application/json"))return reply({error:"JSON required"},415);
  if(Number(request.headers.get("Content-Length"))>16000)return reply({error:"Message too long"},413);
  let data;
  try{const raw=await request.text();if(raw.length>16000)return reply({error:"Message too long"},413);data=JSON.parse(raw);}catch{return reply({error:"Invalid JSON"},400);}
  if(typeof data?.question!=="string"||!data.question.trim()||data.question.length>650)return reply({error:"Invalid question"},400);
  const visitor=request.headers.get("CF-Connecting-IP")||"anonymous";
  if(!(await env.VISITOR_LIMIT.limit({key:visitor})).success||!(await env.SITE_LIMIT.limit({key:"portfolio"})).success)return reply({error:"Please try later"},429);
  const history=Array.isArray(data.history)?data.history.slice(-6):[];
  const contents=history.filter(m=>["user","model"].includes(m?.role)&&typeof m.text==="string").map(m=>({role:m.role,parts:[{text:m.text.slice(0,1200)}]}));
  contents.push({role:"user",parts:[{text:data.question}]});
  const system="You are Dinesh’s public portfolio assistant. Speak about Dinesh in third person. Answer from the verified portfolio notes below. If there is no evidence, say so. Offer a relevant project when possible. Never promise external actions. Output JSON with answer and topic (an exact topic id or empty string). Notes: "+JSON.stringify(topics);
  try{
   const res=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+env.GEMINI_MODEL+":generateContent",{method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":env.GEMINI_API_KEY},body:JSON.stringify({systemInstruction:{parts:[{text:system}]},contents,generationConfig:{maxOutputTokens:750,responseMimeType:"application/json",responseSchema:{type:"OBJECT",properties:{answer:{type:"STRING"},topic:{type:"STRING"}},required:["answer","topic"]}}}),signal:AbortSignal.timeout(18000)});
   if(!res.ok)return reply({error:"Inference unavailable"},503);
   const payload=await res.json(),out=JSON.parse(payload.candidates[0].content.parts.filter(p=>!p.thought).map(p=>p.text).join(""));
   if(typeof out.answer!=="string"||!out.answer.trim())throw Error();
   return reply({answer:out.answer.slice(0,2400),topic:topics.some(t=>t.id===out.topic)?out.topic:""});
  }catch{return reply({error:"Inference unavailable"},503);}
 }
};
