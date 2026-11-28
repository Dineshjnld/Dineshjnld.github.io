import {topics} from "./portfolio-data.js";
const dialog=document.createElement("dialog");
dialog.className="portfolio-chat";
dialog.setAttribute("aria-labelledby","chat-title");
dialog.innerHTML=`<div class="chat-head"><div><small>PORTFOLIO ASSISTANT</small><h2 id="chat-title">Ask about Dinesh<span>.</span></h2></div><button aria-label="Close assistant" data-close>×</button></div>
<p class="chat-intro">Explore projects, find relevant experience or draft an introduction.</p><div class="chat-prompts"><button>Show AI projects</button><button>Engineering experience</button><button>Draft an introduction</button></div>
<div class="chat-history" role="log" aria-live="polite"></div><div class="chat-mode" role="status">Portfolio guide · answers from published project notes</div>
<form><label class="chat-sr" for="chat-query">Your question</label><input id="chat-query" maxlength="650" placeholder="Ask about a project or skill…" required autocomplete="off"><button type="submit">Send ↑</button></form>`;
document.body.append(dialog);
const input=dialog.querySelector("input"),form=dialog.querySelector("form"),history=dialog.querySelector(".chat-history"),mode=dialog.querySelector(".chat-mode");
const turns=[];
let busy=false, endpoint="", lastTopic;
fetch("/agent-config.json",{cache:"no-cache"}).then(r=>r.json()).then(config=>{
  if(config.endpoint && /^https:\/\/dinesh-portfolio-agent\.[a-z0-9-]+\.workers\.dev\/chat$/.test(config.endpoint)){
    endpoint=config.endpoint;mode.textContent="Gemini assistant · questions are sent to Google for inference";
  }
}).catch(()=>{});
function openChat(){if(!dialog.open)dialog.showModal();input.focus();}
document.querySelectorAll("[data-open-assistant]").forEach(b=>b.onclick=openChat);
dialog.querySelector("[data-close]").onclick=()=>dialog.close();
function bubble(text,who,links=[]){
 const el=document.createElement("div");el.className="chat-message "+who;
 const p=document.createElement("p");p.textContent=text;el.append(p);
 for(const [label,href] of links){const a=document.createElement("a");a.textContent=label+" ↗";a.href=href;a.addEventListener("click",()=>dialog.close());el.append(a);}
 history.append(el);el.scrollIntoView({block:"nearest"});
}
function lookup(q){
 const words=q.toLowerCase().match(/[a-z0-9]+/g)||[];
 const hits=topics.map(t=>{
   const vocabulary=(t.name+" "+t.tags.join(" ")).toLowerCase().split(/[^a-z0-9]+/);
   return {t,score:words.filter(w=>w.length>2 && vocabulary.includes(w)).length};
 }).filter(h=>h.score).sort((a,b)=>b.score-a.score);
 if(hits.length){lastTopic=hits[0].t;return {text:lastTopic.text,links:[[lastTopic.name,lastTopic.path]]};}
 if(/project|portfolio|build/i.test(q))return {text:"Three places to start are the banking classifier, DeltaSAN and document forensics.",links:[topics[0],topics[3],topics[7]].map(t=>[t.name,t.path])};
 if(lastTopic && /more|stack|tool|how|detail/i.test(q))return {text:lastTopic.text+" Related topics: "+lastTopic.tags.join(", ")+".",links:[[lastTopic.name,lastTopic.path]]};
 return {text:"I can look up published details about Dinesh. Try a project name, Cognizant, voice interfaces or hackathon wins.",links:[["Explore the project map","/universe/"]]};
}
async function ask(raw){
 const q=raw.trim().slice(0,650);
 if(!q||busy)return;
 input.value="";bubble(q,"visitor");busy=true;form.querySelector("button").disabled=true;
 try{
  if(/introduct|contact|email|reach out/i.test(q)){
   const draft="Hi Dinesh,\n\nI came across your portfolio"+(lastTopic?" and your work on "+lastTopic.name:"")+". I would like to discuss a possible collaboration.\n\n";
   bubble("Here’s an introduction you can edit in your email app.\n\n"+draft,"guide",[["Open email draft","mailto:dineshjnld22@gmail.com?subject=Portfolio%20introduction&body="+encodeURIComponent(draft)]]);
  }else if(endpoint){
   mode.textContent="Asking Gemini…";
   const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({question:q,history:turns.slice(-6)}),signal:AbortSignal.timeout(22000)});
   if(!response.ok)throw new Error();
   const data=await response.json();
   if(typeof data.answer!=="string"||!data.answer.trim())throw new Error();
   const match=topics.find(t=>t.id===data.topic);
   if(match)lastTopic=match;
   bubble(data.answer,"guide",match?[[match.name,match.path]]:[]);
   turns.push({role:"user",text:q},{role:"model",text:data.answer.slice(0,1200)});
   mode.textContent="Gemini assistant · questions are sent to Google for inference";
  }else{const hit=lookup(q);bubble(hit.text,"guide",hit.links);}
 }catch{const hit=lookup(q);mode.textContent="Gemini unavailable · using published project notes";bubble(hit.text,"guide",hit.links);}
 finally{busy=false;form.querySelector("button").disabled=false;input.focus();}
}
form.onsubmit=e=>{e.preventDefault();ask(input.value);};
dialog.querySelectorAll(".chat-prompts button").forEach(b=>b.onclick=()=>ask(b.textContent));
window.addEventListener("portfolio-question",e=>{openChat();ask(e.detail);});
