const byId = id => document.getElementById(id);
function make(tag, value) {
  const item = document.createElement(tag);
  if (value instanceof Node) item.append(value);
  else if (value !== undefined) item.textContent = value;
  return item;
}
function link([label, url]) {
  const anchor = make('a', label);
  anchor.href = url;
  return anchor;
}
function table(parent, title, headers, rows) {
  const details = make('details');
  const scroll = make('div');
  scroll.className = 'scroll';
  const grid = make('table');
  const head = grid.createTHead().insertRow();
  for (const label of headers.split('|')) head.append(make('th', label));
  const body = grid.createTBody();
  for (const row of rows) {
    const tr = body.insertRow();
    for (const value of row) tr.append(make('td', value));
  }
  scroll.append(grid);
  details.append(make('summary',title),scroll);
  byId(parent).append(details);
}
const months = year.months.map(row => row[0]);
year.events.sort((a,b) => months.indexOf(a[0])-months.indexOf(b[0]));
function filterEvents() {
  const query = byId('search').value.toLowerCase().trim();
  const scope = byId('scope').value;
  const rows = year.events.filter(row => (!scope || row[5]===scope) && row.join(' ').toLowerCase().includes(query));
  const list = byId('list');
  list.replaceChildren(make('p',rows.length+' records'));
  for (const [month,name,status,detail,id,group] of rows) {
    const entry = make('details');
    entry.append(make('summary',month+' · '+name),make('strong',group+' / '+status),make('p',detail));
    if (id) entry.append(link(['View connections ↗','/hackathons/#'+id]));
    list.append(entry);
  }
}
byId('search').oninput = byId('scope').onchange = filterEvents;
filterEvents();
const labels = 'Month|Email entries|Workplace|Applications|All records|GitHub contributions|Active days|Impressions|Engagements|New followers'.split('|');
const select = byId('metric');
for (const index of [5,4,7,8,9,6,1,2,3]) select.add(new Option(labels[index],index));
function draw() {
  const values = year.months.map(row => Number(row[select.value]));
  const max = Math.max(...values);
  const chart = byId('chart');
  chart.replaceChildren();
  values.forEach((value,i) => {
    const bar = make('button');
    const fill = make('i');
    fill.style.height = 85*value/max+'%';
    bar.append(fill,months[i]);
    bar.title = months[i]+' · '+value.toLocaleString('en-US')+' '+labels[select.value];
    bar.setAttribute('aria-label',bar.title);
    bar.onclick = () => {
      for (const other of chart.children) other.setAttribute('aria-pressed',String(other===bar));
      byId('reading').textContent = bar.title;
    };
    chart.append(bar);
  });
  chart.children[values.indexOf(max)].click();
}
select.onchange = draw;
draw();
table('tables','Monthly activity',labels.join('|'),year.months);
table('tables','Quarterly milestones by entry month','Quarter|Email entries|Workplace|Applications|All records|Advanced|Submitted or reviewed|Recognition|Drafts|GitHub|Impressions|Engagements|New followers',year.quarters);
table('github','GitHub by quarter','Quarter|Contributions|Active days|Created|Public|Private|PRs|Merged|Open|Closed|Issues',year.code);
table('github','37 public pull requests','Date|Repository|Change|Status',year.prs.map(([date,repo,title,state])=>[date,repo,link(title),state]));
table('github','64 public repositories created, including forks','Repository',year.repos.map(repo=>[link(repo)]));
table('social','Daily LinkedIn activity','Date (US)|Impressions|Engagements|New followers',year.daily);
table('social','Top posts by engagement and impressions','Post date|Engagements|Post date|Impressions',year.posts.map(row=>[link([row[2],row[1]]),row[3],link([row[6],row[5]]),row[7]]));
table('social','Audience breakdown','Category|Audience|Share',year.audience);
byId('paytm').href = year.posts[0][5];
for (const post of year.credentials) byId('posts').append(link(post));
table('benefits','Itemized subscriptions and credits','Provider|Benefit|Value (USD)',year.rewards);
