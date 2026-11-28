import {topics,groups} from "../portfolio-data.js";
const svg=document.querySelector("svg"), select=document.querySelector("#topic");
const centers=[[183,160],[553,177],[381,354]];
const leaves=[[[85,68],[209,49],[74,251]],[[493,54],[663,92],[672,203],[595,293]],[[223,372],[375,421],[514,389]]];
function shape(tag,attrs,parent=svg){
  const el=document.createElementNS("http://www.w3.org/2000/svg",tag);
  Object.entries(attrs).forEach(([key,value])=>el.setAttribute(key,value));
  parent.append(el); return el;
}
function edge(a,b){shape("line",{x1:a[0],y1:a[1],x2:b[0],y2:b[1],class:"edge"});}
function label(point,text,offset,parent=svg){
  shape("text",{x:point[0],y:point[1]+offset,"text-anchor":"middle"},parent).textContent=text;
}
const core=[366,203];
groups.forEach((group,i)=>{
  const center=centers[i], entries=topics.filter(t=>t.group===group);
  edge(core,center);
  entries.forEach((t,j)=>edge(center,leaves[i][j]));
  shape("circle",{cx:center[0],cy:center[1],r:13,class:"hub hue"+i});
  label(center,group,33);
  const opt=document.createElement("optgroup");opt.label=group;select.add(opt);
  entries.forEach((t,j)=>{
    const [x,y]=leaves[i][j];
    opt.append(new Option(t.name,t.id));
    const g=shape("g",{class:"node hue"+i,tabindex:0,role:"button","aria-label":t.name,"data-id":t.id});
    shape("circle",{cx:x,cy:y,r:22,class:"target"},g);shape("circle",{cx:x,cy:y,r:7,class:"star"},g);label([x,y],t.short,25,g);
    g.addEventListener("click",()=>choose(t));
    g.addEventListener("keydown",e=>{if(["Enter"," "].includes(e.key)){e.preventDefault();choose(t);}});
  });
});
shape("circle",{cx:core[0],cy:core[1],r:23,class:"core"});label(core,"JD",5);label(core,"Dinesh",44);
function choose(t){
  select.value=t.id;
  document.querySelector("#category").textContent=t.group;
  document.querySelector("#name").textContent=t.name;
  document.querySelector("#description").textContent=t.text;
  document.querySelector("#tags").replaceChildren(...t.tags.slice(0,3).map(tag=>{const el=document.createElement("span");el.textContent=tag;return el;}));
  document.querySelector("#read").href=t.path;
  document.querySelectorAll(".node").forEach(el=>el.setAttribute("aria-pressed",String(el.dataset.id===t.id)));
  history.replaceState(null,"","#"+t.id);
}
select.addEventListener("change",()=>choose(topics.find(t=>t.id===select.value)));
document.querySelector("#ask").onclick=()=>window.dispatchEvent(new CustomEvent("portfolio-question",{detail:"Tell me about "+select.selectedOptions[0].text}));
choose(topics.find(t=>"#"+t.id===location.hash)||topics[0]);
