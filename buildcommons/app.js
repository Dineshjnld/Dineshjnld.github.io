const repo = 'Dineshjnld/Dineshjnld.github.io';
const github = 'https://github.com/' + repo;
const prefix = '[Build Commons] ';
const $ = id => document.getElementById(id);
const template = (area = '', skills = '', goal = '', task = '') => [
  'Region: ' + area, 'Skills: ' + skills, 'Audience (students, developers, startups, government, or others):',
  'Problem and who experiences it:', goal, 'First contribution:', task,
  'Acceptance criteria:', 'Public sources or project repository:'
].join('\n\n');
function newIssue(title, body) {
  return github + '/issues/new?' + new URLSearchParams({title: prefix + title, body});
}
$('post').href = newIssue('', template());
$('source').href = github + '/tree/feature/buildcommons-india/buildcommons';
const briefs = [
  ['Build a Telugu internship finder','Andhra Pradesh','Accessibility, Telugu, Web','Students need a clear way to find verified internships in their district. Design a bilingual directory with source links and closing dates.','Document three public opportunities, review the Telugu labels with a speaker, and sketch a mobile search screen.'],
  ['Map step-free campus routes','Andhra Pradesh','Mapping, UX, Open data','Help campus visitors find step-free routes using voluntarily submitted observations.','Survey one public entrance and propose a data format that records slope, surface, and verification date.'],
  ['Track public dataset freshness','India-wide','Python, Data engineering','Help civic developers judge whether a public dataset is current enough for their application.','Select one openly licensed dataset and write a check that compares its publication date with its stated update cycle.']
].map(([title,region,skills,goal,task]) => ({title,region,skills,goal,task}));
let projects = [...briefs];
function el(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}
function render() {
  const query = $('search').value.trim().toLowerCase();
  const region = $('region').value;
  const visible = projects.filter(p => (region === 'All regions' || p.region === region) &&
    [p.title,p.skills,p.region,p.goal].join(' ').toLowerCase().includes(query));
  const board = $('board');
  board.replaceChildren();
  for (const p of visible) {
    const card = el('details','');
    const summary = el('summary','');
    const meta = el('span',[p.url ? 'Community issue' : 'Starter brief',p.region,p.skills].filter(Boolean).join(' · '));
    meta.className = 'meta';
    summary.append(el('strong',p.title),meta);
    const action = el('a',p.url ? 'Join the discussion on GitHub ↗' : 'Propose this project on GitHub ↗');
    action.href = p.url || newIssue(p.title,template(p.region,p.skills,p.goal,p.task));
    card.append(summary,el('p',p.goal));
    if (p.task) card.append(el('b','First contribution'),el('p',p.task));
    card.append(action);
    board.append(card);
  }
  if (!visible.length) board.append(el('p','No projects match these filters.'));
}
$('search').oninput = render;
$('region').onchange = render;
render();
async function get(url) {
  const response = await fetch(url,{signal:AbortSignal.timeout(9000)});
  if (!response.ok) throw Error(response.status);
  return response.json();
}
async function loadProjects() {
  try {
    const q = 'repo:' + repo + ' is:issue is:open in:title "Build Commons"';
    const result = await get('https://api.github.com/search/issues?' + new URLSearchParams({q,sort:'updated',per_page:100}));
    const live = result.items.filter(i=>i.title.startsWith(prefix)).map(i=>{
      const body = i.body || '';
      return {title:i.title.slice(prefix.length),region:body.match(/^Region:[ \t]*(.+)$/im)?.[1]?.trim() || 'Unspecified',
        skills:body.match(/^Skills:[ \t]*(.+)$/im)?.[1]?.trim(),goal:body.slice(0,800) || 'See the issue for details.',url:i.html_url};
    });
    projects = [...live,...briefs.filter(b=>!live.some(p=>p.title===b.title))];
    render();
    $('status').textContent = 'GitHub synced · ' + live.length + ' community issues in the latest results.';
  } catch {
    $('status').textContent = 'GitHub feed unavailable. Showing starter briefs.';
  }
}
async function loadNews() {
  const target = $('headlines');
  try {
    const base = 'https://hacker-news.firebaseio.com/v0/';
    const ids = await get(base+'topstories.json');
    const items = await Promise.allSettled(ids.slice(0,4).map(id=>get(base+'item/'+id+'.json')));
    const stories = items.filter(r=>r.status==='fulfilled' && r.value?.title).map(r=>r.value);
    if (!stories.length) throw Error();
    target.replaceChildren();
    for (const story of stories) {
      const link = el('a','');
      link.className = 'row';
      link.href = 'https://news.ycombinator.com/item?id='+story.id;
      link.append(el('em','Hacker News · '+story.score+' points'),el('strong',story.title));
      target.append(link);
    }
  } catch {
    const link = el('a','Feed unavailable. Browse Hacker News ↗');
    link.href='https://news.ycombinator.com/';
    target.replaceChildren(link);
  }
}
async function drawMap() {
  const canvas = document.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const rings = await get('basemap.json');
  function paint() {
    const {width:w,height:h} = canvas.getBoundingClientRect();
    const dpr = devicePixelRatio || 1;
    canvas.width=w*dpr; canvas.height=h*dpr; ctx.scale(dpr,dpr);
    const s = h/31;
    const xy = (x,y)=>[w*.52+(x-80)*s*.95,h*.55-(y-21)*s];
    ctx.lineWidth=.7; ctx.strokeStyle='#537762';ctx.fillStyle='#2b5543';
    for(const ring of rings) {
      ctx.beginPath();ring.forEach(([x,y],i)=>ctx[i?'lineTo':'moveTo'](...xy(x,y)));ctx.closePath();ctx.fill();ctx.stroke();
    }
    ctx.fillStyle='#83a48a';
    for(let x=4;x<w;x+=12) for(let y=4;y<h;y+=12) ctx.fillRect(x,y,1,1);
    const [x,y]=xy(80.52,16.54);
    ctx.strokeStyle='#b2dc7c';ctx.fillStyle='#d8fb98';
    for(const r of [14,28,42]){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke();}
    ctx.beginPath();ctx.arc(x,y,4,0,Math.PI*2);ctx.fill();ctx.font='12px monospace';ctx.fillText('AMARAVATI',x+12,y-7);
  }
  new ResizeObserver(paint).observe(canvas);paint();
}
loadProjects();loadNews();drawMap().catch(()=>{});
