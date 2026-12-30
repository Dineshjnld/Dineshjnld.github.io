(() => {
  const nodes = new Map();
  const edges = [];
  const colors = ['#27204d','#254bdc','#c43a08','#007558','#831abc','#cb125d','#006486'];
  function add(id,label,group,detail,type,url) {
    if (!nodes.has(id)) nodes.set(id,{id,label,group,detail,type,url,links:[]});
    return nodes.get(id);
  }
  function connect(a,b,relation) {
    const from = nodes.get(a), to = nodes.get(b);
    edges.push([from,to]);
    from.links.push([to,relation+' →']);
    to.links.push([from,'← '+relation]);
  }
  const root = add('root','Dinesh · 2026',0,'Explore 72 competition records, 12 related activities, projects, credentials and GitHub activity through December 30. Select a category or search by name.','Year in review');
  const hubs = [
    ['events','Hackathons','54 email-backed entries or recognitions, four workplace reports and 14 applications. Twelve adjacent activities are listed separately.'],
    ['projects','Projects','Projects, submitted versions, drafts and teams. The event records document the stage each reached.'],
    ['github','GitHub','580 contributions across 77 active days. GitHub search found 39 authored pull requests, including 14 merged. The graph lists 37 public PRs and two public issues.'],
    ['learning','Credentials','Seven professional certifications and four OpenAI badges, grouped by provider. Individual credential titles and dates were unavailable.'],
    ['wins','Achievements','Competition milestones, recognition and community responsibilities. Volunteer roles overlap existing events.'],
    ['repos','Repositories','64 public repository creation matches, including forks. Upstream repositories appear with their own owners.']
  ];
  hubs.forEach(([id,label,detail],i)=>{
    add(id,label,i+1,detail,'Collection').hub=true;
    connect('root',id,'explores');
  });
  function member(id,label,group,detail,type,url) {
    const node=add(id,label,group,detail,type,url);
    connect(hubs[group-1][0],id,'includes');
    return node;
  }
  const monthNames=year.months.map(row=>row[0]);
  for(const [month,,, ,total,count,days] of year.months) {
    member(month,month+' · '+count+' contributions',3,days+' active GitHub days and '+total+' competition records. Events share this reporting month with the contribution total.','Activity month');
  }
  for(const [month,name,status,detail,key,scope] of year.events) {
    const id=key || name;
    member(id,name,1,month+' 2026 · '+status+'. '+detail,scope,key?'/hackathons/#'+key:null);
    connect(id,month,'recorded in');
  }
  for(const item of connections.nodes) {
    const group=['Recognition','Milestone'].includes(item.type)?5:2;
    member(item.id,item.label,group,item.detail,item.type);
  }
  for(const edge of connections.edges) connect(edge.from,edge.to,edge.rel);
  function repository(name,url) {
    if(!nodes.has(name)) member(name,name,6,url?'Public creation match, including possible forks.':'Repository referenced by a public contribution.','Repository',url || 'https://github.com/'+name);
  }
  for(const [name,url] of year.repos) repository(name,url);
  for(const [date,repo,[title,url],state] of year.prs) {
    repository(repo);
    member(url,title,3,date+' · '+repo+' · '+state,'Pull request',url);
    connect(url,repo,'targets');
    connect(url,monthNames[Number(date.slice(5,7))-1],'opened in');
  }
  for(const [repo,month,label,state] of [['India','Dec','IndiaMonitor collaboration platform','Open'],['Darwinbox-FDE-Dinesh','Sep','Demo video attachment','Closed']]) {
    const name='Dineshjnld/'+repo;
    repository(name);
    member(label,label,3,name+' · '+state,'Issue','https://github.com/'+name+'/issues/1');
    connect(label,name,'filed in');
    connect(label,month,'opened in');
  }
  member('build4real','Build4Real',2,'Opportunity discovery and team matching through personal agents. Draft saved for the January 2027 deadline.','Project');
  member('sarvam','SwarManch',2,'Year-end Sarvam project. Final submission unconfirmed.','Project');
  connect('event-45','build4real','draft project');
  connect('event-54','sarvam','associated project');
  for(const [id,repo] of [['build4real','build4real'],['sarvam','sarvam'],['project-paytm-pulse','PaytmAIhackathon-deltaforce'],['project-batchrelay','build-with-gemini'],['project-et-ai-phase-2-prototype-title-undocumented','ET-Accenture-Hackathon-Deltaforce']]) {
    connect(id,'Dineshjnld/'+repo,'source repository');
  }
  const posts=year.credentials.map(row=>row[1]);
  for(const [label,detail,url] of [
    ['Claude','Three Anthropic certifications.'],['Databricks','Two certifications.',posts[2]],
    ['Gemini Enterprise','One certification.'],['NVIDIA','One certification.',posts[3]],
    ['OpenAI FDE Bootcamp','Participated in the Forward Deployed Engineer Bootcamp and earned one badge.',posts[4]],
    ['OpenAI badges','Three additional badges beyond the FDE Bootcamp badge.']
  ]) {
    member(label,label,4,detail,'Professional learning',url);
  }
  connect('Databricks','Databricks × Cognizant Genie Hackathon','shared provider');
  connect('OpenAI badges','OpenAI FDE Bootcamp','shared provider');
  connect('OpenAI FDE Bootcamp','event-49','shared organization');
  connect('Claude','event-18','shared technology');
  connect('Gemini Enterprise','project-batchrelay','Gemini ecosystem');
  member('winner','NeuroSAN winner',5,'August 2026 · Cognizant. Workplace win from my personal account.','Award',posts[0]);
  connect('winner','NeuroSAN Agentic AI Hackathon','won at');
  member('chapter','AI Tinkerers Vijayawada',5,'Selected as chapter lead. The inaugural meetup was planned for January 2027.','Community');
  for(const [event,label] of [['event-18','Claude Code Build Day'],['event-31','Agents, Everywhere'],['event-44','Paytm Hyderabad']]) {
    member(label,label+' volunteer',5,event==='event-18'?'Designed speaker posters and provided technical support.':'Helped organize the event.','Community');
    connect(label,event,'volunteered at');
    if(event!=='event-44') connect(label,'chapter','shared community');
  }
  for(const [id,label,detail] of [
    ['event-21','HAC’KP regional selection','Kerala Police selected me for the Hyderabad regional stage on August 14.'],
    ['event-46','BatchRelay prototype shortlist','Shortlisted December 4 with a $100 Google Cloud credit offer.'],
    ['event-44','Deltaforce finalist','Selected November 12 for the Hyderabad finale. I led Deltaforce.'],
    ['event-24','August Paytm finalist','Deltaforce submitted two Paytm Pulse versions on August 22.']
  ]) {
    member(label,label,5,detail,'Selection');
    connect(label,id,'selected at');
  }
  connect('BatchRelay prototype shortlist','project-batchrelay','recognizes');
  connect('August Paytm finalist','project-paytm-pulse','submitted project');
  connect('Deltaforce finalist','team-deltaforce','team');
  member('deltasan','DeltaSAN',2,'An agent-network editor with a Telangana public-service assistant that returns official sources. The portfolio records a top 100 selection at BUILDERS.','Project','/#deltasan');
  connect('event-49','deltasan','featured project');
  connect('deltasan','Dineshjnld/Builders-Deltaforce','related repository');
  const canvas=byId('space'), ctx=canvas.getContext('2d');
  const picker=byId('entities'), search=byId('lookup'), panel=byId('inspector');
  const all=[...nodes.values()];
  let yaw=0,pitch=0,zoom=1,selected=root,hover=null,screen=[];
  function layout() {
    root.pos=[0,0,0];
    hubs.forEach(([id],i)=>{
      const angle=i*Math.PI/3-2.7;
      const center=[Math.cos(angle)*.64,Math.sin(angle)*.64,.18*Math.sin(3*angle)];
      nodes.get(id).pos=center;
      const members=all.filter(n=>n.group===i+1&&!n.hub);
      members.forEach((n,j)=>{
        const t=j*2.39996, r=.32*Math.sqrt((j+1)/members.length);
        n.pos=[center[0]+r*Math.cos(t),center[1]+r*Math.sin(t),center[2]+.24*Math.sin(j*1.4)];
      });
    });
  }
  function project([x,y,z]) {
    const a=x*Math.cos(yaw)+z*Math.sin(yaw);
    const b=z*Math.cos(yaw)-x*Math.sin(yaw);
    return [a,y*Math.cos(pitch)-b*Math.sin(pitch),b*Math.cos(pitch)+y*Math.sin(pitch)];
  }
  let center=[0,0,0];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let flight;
  function focusNode(node) {
    cancelAnimationFrame(flight);
    const start = center.slice();
    const initialZoom = zoom;
    const destination = node.pos.slice();
    const targetZoom = node === root ? 1 : node.hub ? 1.65 : 1.25;
    const started = performance.now();
    function step(now) {
      const progress = reducedMotion.matches ? 1 : Math.min(1, Math.max(0, now - started) / 480);
      const eased = progress * progress * (3 - 2 * progress);
      center = start.map((v,i) => v + (destination[i] - v) * eased);
      zoom = initialZoom + (targetZoom - initialZoom) * eased;
      draw();
      if (progress < 1) flight = requestAnimationFrame(step);
    }
    step(started);
  }
  function draw() {
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const [cx,cy,cz]=project(center);
    ctx.clearRect(0,0,w,h);
    const neighbors=new Set(selected.links.map(([n])=>n));
    for(const n of all) {
      const [x,y,z]=project(n.pos);
      n.scale=Math.min(w,h)*.47*zoom*4/Math.max(1,4-z+cz);
      n.x=w/2+(x-cx)*n.scale;
      n.y=h/2+(y-cy)*n.scale;
      n.z=z;
      n.r=(n.hub||n===root?9:3.7)*Math.min(2,Math.sqrt(zoom))*Math.max(.5,Math.min(1.65,1+z*.38));
    }
    for(const [a,b] of edges) {
      const active=[a,b].includes(hover||selected);
      const gradient = ctx.createLinearGradient(a.x,a.y,b.x,b.y);
      const opacity = active ? 'bf' : selected===root ? (a.hub?'49':'24') : '10';
      gradient.addColorStop(0,colors[a.group]+opacity);
      gradient.addColorStop(1,colors[b.group]+opacity);
      ctx.strokeStyle=gradient;
      ctx.lineWidth=active?1.6:0.9;
      ctx.beginPath();
      ctx.moveTo(a.x,a.y);
      ctx.lineTo(b.x,b.y);
      ctx.stroke();
    }
    screen=all.slice().sort((a,b)=>a.z-b.z);
    for(const n of screen) {
      const color=colors[n.group];
      ctx.globalAlpha=selected===root||neighbors.has(n)||n===selected||n===hover?1:.28;
      const light=ctx.createRadialGradient(n.x-n.r*.3,n.y-n.r*.35,0,n.x,n.y,n.r);
      light.addColorStop(0,'#ffffff');
      light.addColorStop(.48,color);
      light.addColorStop(1,color+'a0');
      ctx.fillStyle=light;
      ctx.shadowBlur=n.hub||n===selected?15:0;
      ctx.shadowColor=color;
      ctx.beginPath();
      ctx.arc(n.x,n.y,n.r,0,Math.PI*2);
      ctx.fill();
      ctx.shadowBlur=0;
      if(n===selected||n===hover) {
        ctx.strokeStyle='#372363';
        ctx.beginPath();
        ctx.arc(n.x,n.y,n.r+4,0,Math.PI*2);
        ctx.stroke();
      }
    }
    ctx.globalAlpha=1;
    const boxes=[];
    ctx.font='600 12px system-ui';
    for(const n of new Set([hover,selected,...neighbors,...screen])) {
      if(!n||n.x<0||n.x>w||n.y<0||n.y>h) continue;
      if(n!==hover&&n!==selected&&!n.hub&&zoom<1.5&&!neighbors.has(n)) continue;
      const label=n.label.length>27?n.label.slice(0,25)+'…':n.label;
      const width=ctx.measureText(label).width+12;
      const x=Math.max(0,Math.min(w-width,n.x-width/2)),y=n.y-n.r-26;
      if(y<0||boxes.some(b=>x<b.x+b.width&&x+width>b.x&&Math.abs(y-b.y)<23)) continue;
      boxes.push({x,y,width});
      ctx.fillStyle='#fffffff2';
      ctx.fillRect(x,y,width,21);
      ctx.fillStyle=colors[n.group];
      ctx.fillText(label,x+6,y+15);
    }
  }
  function options() {
    const matches=all.filter(n=>(n.label+' '+n.type+' '+n.detail).toLowerCase().includes(search.value.trim().toLowerCase()));
    const query = search.value.trim().toLowerCase();
    const rank = n => n.label.toLowerCase() === query ? 0 : n.label.toLowerCase().includes(query) ? 1 : 2;
    matches.sort((a,b)=>rank(a)-rank(b));
    picker.replaceChildren(...matches.map(n=>new Option(n.label,n.id)));
    if(!matches.length) picker.add(new Option('No matches',''));
    return matches;
  }
  function choose(n) {
    selected=n;
    hover=null;
    focusNode(n);
    panel.replaceChildren(make('small',n.type),make('h3',n.label),make('p',n.detail));
    if(n.url) panel.append(link([n.url.startsWith('/')?'Open event record ↗':'View source ↗',n.url]));
    panel.append(make('p',n===root?all.length+' nodes · '+edges.length+' links':n.links.length+' connections'));
    for(const [other,relation] of n.links) {
      const button=make('button');
      const tag=make('small',relation);
      tag.style.color=colors[other.group];
      button.append(tag,other.label);
      button.onclick=()=>{search.value='';options();choose(other)};
      panel.append(button);
    }
    if(!reducedMotion.matches) panel.animate([{opacity:.55},{opacity:1}],{duration:240});
    panel.scrollTop=0;
    picker.value=n.id;
    draw();
  }
  search.oninput=()=>{
    const matches=options();
    if(matches.length) choose(matches[0]);
    else panel.replaceChildren(make('p','No matching nodes. Try a project name, month or technology.'));
  };
  picker.onchange=()=>{if(picker.value) choose(nodes.get(picker.value))};
  byId('resetView').onclick=()=>{
    search.value='';
    options();
    yaw=pitch=0;
    layout();
    choose(root);
  };
  function magnify(factor) {
    cancelAnimationFrame(flight);
    zoom=Math.max(.45,Math.min(8,zoom*factor));
    draw();
  }
  document.querySelectorAll('.zoom button').forEach((button,i)=>button.onclick=()=>magnify(i ? .8 : 1.25));
  canvas.onwheel=e=>{e.preventDefault();magnify(Math.exp(-e.deltaY*.0015))};
  const pointers=new Map();
  let drag, distance;
  function hit(e) {
    return screen.filter(n=>Math.hypot(e.offsetX-n.x,e.offsetY-n.y)<n.r+6)
      .sort((a,b)=>Math.hypot(e.offsetX-a.x,e.offsetY-a.y)-Math.hypot(e.offsetX-b.x,e.offsetY-b.y))[0];
  }
  function span() {
    const [a,b]=pointers.values();
    return Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY));
  }
  canvas.onpointerdown=e=>{
    cancelAnimationFrame(flight);
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,e);
    if(pointers.size===1) drag={node:hit(e),x:e.clientX,y:e.clientY,moved:false};
    else {drag=null;distance=span()}
  };
  canvas.onpointermove=e=>{
    if(!pointers.has(e.pointerId)) {
      const next=hit(e);
      if(next!==hover){hover=next;draw()}
      return;
    }
    pointers.set(e.pointerId,e);
    if(pointers.size>1) {
      const next=span();
      magnify(next/distance);
      distance=next;
      return;
    }
    if(!drag) return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved&&Math.hypot(dx,dy)<4) return;
    drag.moved=true;
    drag.x=e.clientX;
    drag.y=e.clientY;
    const n=drag.node;
    if(n) {
      n.pos[0]+=(dx*Math.cos(yaw)+dy*Math.sin(pitch)*Math.sin(yaw))/n.scale;
      n.pos[1]+=dy*Math.cos(pitch)/n.scale;
      n.pos[2]+=(dx*Math.sin(yaw)-dy*Math.sin(pitch)*Math.cos(yaw))/n.scale;
    } else {
      yaw+=dx*.008;
      pitch+=dy*.008;
    }
    draw();
  };
  canvas.onpointerup=e=>{
    pointers.delete(e.pointerId);
    if(drag?.node&&!drag.moved){search.value='';options();choose(drag.node)}
    drag=null;
  };
  canvas.onpointercancel=e=>{pointers.delete(e.pointerId);drag=null};
  canvas.onpointerleave=()=>{hover=null;draw()};
  new ResizeObserver(()=>{
    const ratio=Math.min(devicePixelRatio,2);
    canvas.width=canvas.clientWidth*ratio;
    canvas.height=canvas.clientHeight*ratio;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    draw();
  }).observe(canvas);
  byId('resetView').click();
  for (const button of document.querySelectorAll('[data-node]')) {
    button.onclick = () => {
      search.value='';
      options();
      choose(nodes.get(button.dataset.node));
      byId('network').scrollIntoView();
    };
  }
})();
