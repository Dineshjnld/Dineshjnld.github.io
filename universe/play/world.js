import {chapters} from './data.js';
const $ = id => document.getElementById(id);
const keys = new Set();
const visited = new Set();
const touchKeys = new Map();
let steering = 0, steeringPointer = null, viewYaw = 0, viewPitch = 0, cameraGesture = null;
function resetInput(){
  keys.clear();
  touchKeys.clear();
  steering = 0;
  steeringPointer = null;
  cameraGesture = null;
  $('stick').style.transform = '';
  document.querySelectorAll('[data-key]').forEach(button=>button.classList.remove('held'));
}
function resetView(){
  viewYaw = 0;
  viewPitch = 0;
  $('camera-reset').classList.remove('offset');
}
$('camera-reset').onclick = resetView;
function driving(){
  return playing && !dialog.open && !graph;
}
const dialog = $('chapter');
let current = null, playing = false, drive, warp, graph, sound;
function enter(){
  playing = true;
  $('intro').hidden = true;
  $('game').hidden = false;
  document.querySelector('main').classList.add('playing');
}
function show(chapter){
  enter();
  visited.add(chapter.name);
  $('chapterTag').textContent = chapter.tag;
  $('chapterTitle').textContent = chapter.title;
  $('chapterBody').textContent = chapter.body;
  $('items').replaceChildren(...chapter.items.map(([title, body])=>{
    const detail = document.createElement('details');
    const summary = document.createElement('summary');
    const p = document.createElement('p');
    summary.textContent = title;
    p.textContent = body;
    detail.append(summary,p);
    return detail;
  }));
  if(chapter.name==='Phoenix') addTrainingExercise();
  if(chapter.name==='Family') addFamilyJournal();
  resetInput();
  if(!dialog.open) dialog.showModal();
}
function addTrainingExercise(){
  const section=document.createElement('details');
  const title=document.createElement('summary');
  title.textContent='Play a triage exercise';
  const scenario=document.createElement('p');
  scenario.textContent='Fictional job log · Daily settlement stopped before processing. Expected inbound file missing. Database connection succeeded.';
  const feedback=document.createElement('p');
  feedback.setAttribute('role','status');
  section.append(title,scenario);
  for(const [label,result] of [
    ['Check upstream delivery','Correct. Check whether the producer delivered the expected file and whether the path matches the job configuration.'],
    ['Restart the database','The database connected successfully. Start with the missing input.'],
    ['Mark the job complete','The job stopped before processing. Verify input delivery before marking it complete.']
  ]){
    const button=document.createElement('button');
    button.textContent=label;
    button.onclick=()=>{feedback.textContent=result;};
    section.append(button);
  }
  section.append(feedback);
  $('items').append(section);
}
function addFamilyJournal(){
  const label=document.createElement('label');
  label.textContent='Family stories stored in this browser';
  const field=document.createElement('textarea');
  field.rows=5;
  field.placeholder='Add names, relationships or a memory you want to keep.';
  try { field.value=localStorage.getItem('dinesh-family-journal')||''; } catch {}
  const button=document.createElement('button');
  button.textContent='Save family stories';
  const feedback=document.createElement('p');
  feedback.setAttribute('role','status');
  button.onclick=()=>{
    try {
      localStorage.setItem('dinesh-family-journal',field.value);
      feedback.textContent='Saved in this browser.';
    } catch {
      feedback.textContent='Browser storage is unavailable.';
    }
  };
  label.append(field);
  $('items').append(label,button,feedback);
}
function travel(chapter){
  warp?.(chapter);
  show(chapter);
}
chapters.forEach(chapter=>{
  const button = document.createElement('button');
  button.textContent = chapter.name;
  button.onclick = ()=>travel(chapter);
  $('places').append(button);
});
$('close').onclick = ()=>dialog.close();
$('play').onclick = enter;
$('near').onclick = ()=>{ if(current) show(current); };
function setKey(key, active){
  if(active) keys.add(key); else keys.delete(key);
}
addEventListener('keydown', e=>{
  if(!driving() || e.target.closest?.('button, a') && (e.key==='Enter' || e.key===' ')) return;
  const key = e.key.toLowerCase();
  if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(key)){
    e.preventDefault();
    setKey(key,true);
  }
  if(key==='e' && current) show(current);
});
addEventListener('keyup', e=>setKey(e.key.toLowerCase(),false));
addEventListener('blur', resetInput);
document.addEventListener('visibilitychange',()=>{ if(document.hidden) resetInput(); });
const steer = $('steer');
function sampleSteering(e){
  const bounds = steer.getBoundingClientRect();
  const dx = e.clientX - (bounds.left + bounds.width / 2);
  const dy = e.clientY - (bounds.top + bounds.height / 2);
  const limit = bounds.width * .31;
  const scale = Math.min(1, limit / (Math.hypot(dx,dy) || 1));
  steering = Math.max(-1,Math.min(1,dx / limit));
  if(Math.abs(steering)<.09) steering=0;
  $('stick').style.transform = 'translate('+dx*scale+'px,'+dy*scale+'px)';
}
steer.onpointerdown = e=>{
  if(!driving() || steeringPointer!==null) return;
  steeringPointer=e.pointerId;
  steer.setPointerCapture(e.pointerId);
  sampleSteering(e);
};
steer.onpointermove = e=>{ if(e.pointerId===steeringPointer) sampleSteering(e); };
function releaseSteering(e){
  if(e.pointerId!==steeringPointer) return;
  steeringPointer=null;
  steering=0;
  $('stick').style.transform='';
}
steer.onpointerup = steer.onpointercancel = steer.onlostpointercapture = releaseSteering;
document.querySelectorAll('[data-key]').forEach(button=>{
  button.onpointerdown = e=>{
    if(!driving()) return;
    e.preventDefault();
    button.setPointerCapture(e.pointerId);
    touchKeys.set(e.pointerId,button.dataset.key);
    button.classList.add('held');
  };
  function releasePedal(e){
    touchKeys.delete(e.pointerId);
    if(![...touchKeys.values()].includes(button.dataset.key)) button.classList.remove('held');
  }
  button.onpointerup = button.onpointercancel = button.onlostpointercapture = releasePedal;
});
$('sound').onclick = async ()=>{
  if(!drive) return;
  if(!sound){
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = 39;
    gain.gain.value = 0;
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    sound = {ctx,osc,gain,enabled:false};
  }
  await sound.ctx.resume();
  sound.enabled = !sound.enabled;
  $('sound').textContent = sound.enabled ? 'Sound on' : 'Sound off';
  $('sound').setAttribute('aria-pressed',sound.enabled);
};
$('network').onclick = ()=>{
  resetInput();
  if(graph){
    graph.remove();
    graph = null;
    $('network').setAttribute('aria-pressed','false');
    return;
  }
  graph = document.createElement('section');
  graph.id = 'graphPanel';
  graph.setAttribute('aria-label','Life graph');
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 1000 1000');
  svg.setAttribute('preserveAspectRatio','none');
  svg.setAttribute('aria-hidden','true');
  graph.append(svg);
  const center = document.createElement('button');
  center.className = 'center';
  center.disabled = true;
  center.textContent = 'Dinesh';
  center.style.cssText = 'left:50%;top:50%';
  graph.append(center);
  chapters.forEach((chapter,i)=>{
    const angle = Math.PI * (i/3 - 0.5);
    const x = 50 + 32 * Math.cos(angle), y = 50 + 34 * Math.sin(angle);
    const line = document.createElementNS(svg.namespaceURI,'line');
    Object.entries({x1:500,y1:500,x2:x*10,y2:y*10}).forEach(([k,v])=>line.setAttribute(k,v));
    svg.append(line);
    const button = document.createElement('button');
    button.textContent = chapter.name;
    button.style.cssText = 'left:'+x+'%;top:'+y+'%';
    button.onclick = ()=>{ $('network').click(); travel(chapter); };
    graph.append(button);
  });
  document.querySelector('main').append(graph);
  $('network').setAttribute('aria-pressed','true');
};
async function startWorld(){
  const T = await import('./vendor/three.module.min.js');
  const renderer = new T.WebGLRenderer({antialias:true});
  const scene = new T.Scene();
  scene.fog = new T.FogExp2(0xb58071,.0045);
  const compact = matchMedia('(pointer: coarse)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio,compact ? 1.3 : 1.65));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.4;
  const canvas = renderer.domElement;
  $('world').append(canvas);
  const waypoints = [];
  const ray = new T.Raycaster();
  const pointer = new T.Vector2();
  canvas.onpointerdown = e=>{
    if(!driving() || cameraGesture || e.button!==0) return;
    cameraGesture={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,dragged:false};
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = e=>{
    const gesture=cameraGesture;
    if(gesture?.id!==e.pointerId) return;
    const dx=e.clientX-gesture.x, dy=e.clientY-gesture.y;
    if(!gesture.dragged && Math.hypot(e.clientX-gesture.startX,e.clientY-gesture.startY)<7) return;
    gesture.dragged=true;
    gesture.x=e.clientX;
    gesture.y=e.clientY;
    viewYaw-=dx*.008;
    viewPitch=Math.min(.65,Math.max(-.33,viewPitch+dy*.006));
    $('camera-reset').classList.add('offset');
  };
  canvas.onpointerup=e=>{
    const gesture=cameraGesture;
    if(gesture?.id!==e.pointerId) return;
    cameraGesture=null;
    if(gesture.dragged) return;
    const bounds=canvas.getBoundingClientRect();
    pointer.set((e.clientX-bounds.left)/bounds.width*2-1,-(e.clientY-bounds.top)/bounds.height*2+1);
    ray.setFromCamera(pointer,camera);
    const hit=ray.intersectObjects(waypoints,false)[0];
    if(hit) travel(hit.object.userData.chapter);
  };
  canvas.onpointercancel=canvas.onlostpointercapture=e=>{
    if(cameraGesture?.id===e.pointerId) cameraGesture=null;
  };
  const camera = new T.PerspectiveCamera(50,1,.2,480);
  function size(){
    renderer.setSize(innerWidth,innerHeight);
    camera.aspect = innerWidth/innerHeight;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize',size);
  size();
  const sky = new T.Mesh(new T.SphereGeometry(330,32,16),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 p; void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec3 p; void main(){vec3 d=normalize(p);vec3 col=mix(vec3(.93,.51,.34),vec3(.10,.22,.34),smoothstep(-.04,.67,d.y));float sun=max(0.,dot(d,normalize(vec3(-.65,.14,-.75))));col+=vec3(1.,.52,.19)*pow(sun,38.)*.42;col+=vec3(1.,.77,.45)*pow(sun,2300.)*1.5;gl_FragColor=vec4(col,1.);}'
  }));
  scene.add(sky,new T.HemisphereLight(0xd9e8ff,0x735352,2.15));
  const sun = new T.DirectionalLight(0xffca88,3);
  sun.position.set(-58,61,-63);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera,{left:-105,right:105,top:105,bottom:-105,near:1,far:200});
  sun.shadow.mapSize.setScalar(compact ? 1024 : 2048);
  sun.shadow.bias = -.00035;
  scene.add(sun);
  const mat = (color,opts={})=>new T.MeshStandardMaterial({color,...opts});
  const cube = new T.BoxGeometry(1,1,1);
  function box(x,y,z,w,h,d,m,parent=scene,shadow=true){
    const o = new T.Mesh(cube,m);
    o.position.set(x,y,z);
    o.scale.set(w,h,d);
    o.castShadow = shadow;
    o.receiveShadow = true;
    parent.add(o);
    return o;
  }
  let seed=53;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  function grain(base){
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=128;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle=base;ctx.fillRect(0,0,128,128);
    for(let i=0;i<19000;i++){
      ctx.fillStyle=random()>.5?'#ffffff19':'#00000024';
      ctx.fillRect(random()*128,random()*128,1,1);
    }
    const tx=new T.CanvasTexture(canvas);
    tx.colorSpace=T.SRGBColorSpace;
    tx.wrapS=tx.wrapT=T.RepeatWrapping;
    tx.repeat.set(12,12);
    tx.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    return tx;
  }
  const road=mat(0xffffff,{map:grain('#343741'),roughness:.87});
  const soil=mat(0xffffff,{map:grain('#776959')});
  const curb=mat(0xcbb29c), stripe=mat(0xf1c886), concrete=mat(0x9b8f84);
  const trim=mat(0x2e3842), glass=mat(0x486d89,{metalness:.55,roughness:.26});
  const lit=mat(0xdc9a4f,{emissive:0xb25a20,emissiveIntensity:.42});
  const steel=mat(0x74828b,{metalness:.55}), foliage=[0x465d42,0x566b41,0x334f47].map(c=>mat(c));
  box(0,-.34,-21,310,.5,310,soil,scene,false);
  box(0,-.056,-32,18,.11,230,road,scene,false);
  for(const z of [24,-33,-83]){
    box(0,-.044,z,170,.105,16,road,scene,false);
    for(let x=-82;x<83;x+=6) if(Math.abs(x)>10) box(x,.02,z,2.8,.02,.15,stripe,scene,false);
    for(const off of [-8.8,8.8]) box(0,.15,z+off,171,.32,1.55,curb,scene,false);
  }
  for(let z=-129;z<68;z+=6) if([24,-33,-83].every(c=>Math.abs(z-c)>10)) box(0,.026,z,.15,.018,2.7,stripe,scene,false);
  for(const x of [-9.8,9.8])box(x,.14,-32,1.3,.32,230,curb,scene,false);
  function tower(x,z,w,h,d,color,detailed=true){
    const cladding=mat(color,{roughness:.72});
    box(x,h/2,z,w,h,d,cladding);
    box(x,h+.13,z,w+.35,.26,d+.35,trim);
    if(!detailed)return;
    for(let y=2.3;y<h-1;y+=2.28){
      box(x,y,z-d/2-.03,w*.94,1.34,.14,glass,scene,false);
      box(x,y,z+d/2+.03,w*.94,1.34,.14,glass,scene,false);
      box(x-w/2-.04,y,z,.14,1.34,d*.94,glass,scene,false);
      box(x+w/2+.04,y,z,.14,1.34,d*.94,glass,scene,false);
      for(let off=-w*.43;off<w*.44;off+=2.4) {
        const m=random()<.14?lit:steel;
        box(x+off,y,z-d/2-.13,m===lit?1.44:.10,1.35,.12,m,scene,false);
        box(x+off,y,z+d/2+.13,m===lit?1.44:.10,1.35,.12,m,scene,false);
      }
    }
  }
  function makeSign(chapter,x,y,z){
    const canvas=document.createElement('canvas');
    canvas.width=512;canvas.height=128;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#0c1d29';ctx.fillRect(0,0,512,128);
    ctx.strokeStyle='#e6ae77';ctx.lineWidth=6;ctx.strokeRect(3,3,506,122);
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#ffebcb';ctx.font='700 63px system-ui';
    ctx.fillText(chapter.name.toUpperCase(),256,66,468);
    const tx=new T.CanvasTexture(canvas);tx.colorSpace=T.SRGBColorSpace;
    const marker=new T.Sprite(new T.SpriteMaterial({map:tx}));
    marker.position.set(x,y,z);marker.scale.set(7.4,1.85,1);
    marker.userData.chapter=chapter;
    waypoints.push(marker);
    scene.add(marker);
  }
  const rings=[];
  const ringShape=new T.TorusGeometry(2.4,.045,8,64);
  for(const [i,c] of chapters.entries()){
    const bx=c.x, bz=c.z-18;
    box(bx,.15,bz,38,.34,17,concrete,scene,false);
    const h=[8,20,31,12,9,6][i];
    tower(bx,bz,23,h,13,c.color);
    tower(bx+13,bz-3,7,h*.74,9,c.color);
    if(i===0 || i===5) {
      for(const dx of [-8,-5,5,8])box(bx+dx,2.1,bz+7,.45,4.2,1,concrete);
      box(bx,4.1,bz+7,19,.42,3.1,curb);
    } else {
      box(bx,1.65,bz+6.6,7,3.2,.24,glass);
      box(bx,3.35,bz+7.2,10,.25,2.7,steel);
    }
    makeSign(c,c.x,4.1,c.z);
    const ring=new T.Mesh(ringShape,new T.MeshBasicMaterial({color:c.color,transparent:true,opacity:.85}));
    ring.rotation.x=-Math.PI/2;ring.position.set(c.x,.14,c.z);scene.add(ring);rings.push(ring);
  }
  for(let i=0;i<44;i++){
    const x=(random()-.5)*280,z=-94-random()*115;
    tower(x,z,7+random()*14,6+random()*49,7+random()*13,new T.Color().setHSL(.58+random()*.11,.13,.25+random()*.25), i<19);
  }
  const trunk=mat(0x53423c), crown=new T.IcosahedronGeometry(1,2);
  function tree(x,z){
    const h=2.3+random()*2.5;
    box(x,h*.42,z,.22,h*.84,.22,trunk);
    for(let i=0;i<4;i++){
      const mesh=new T.Mesh(crown,foliage[i%3]);
      mesh.position.set(x+(random()-.5)*1.55,h+(random()-.5)*1.4,z+(random()-.5)*1.55);
      mesh.scale.set(1.05+random()*.8,1.4+random()*.75,1.05+random()*.8);
      mesh.castShadow=true;scene.add(mesh);
    }
  }
  for(const z of [24,-33,-83]) for(let x=-79;x<80;x+=9) if(Math.abs(x)>12) tree(x,z+10.6);
  for(let z=-111;z<57;z+=8) if([24,-33,-83].every(c=>Math.abs(z-c)>12))tree(z%3>0?-11.8:11.8,z);
  for(let z=-118;z<63;z+=15){
    const x= z%2 ? -10 : 10;
    box(x,2.9,z,.11,5.8,.11,steel);
    box(x-Math.sign(x)*.57,5.72,z,1.25,.09,.12,steel);
    box(x-Math.sign(x)*1.12,5.65,z,.38,.13,.25,lit);
  }
  const car=new T.Group();scene.add(car);car.position.set(3,0,51);
  const paint=mat(0xc27c3c,{metalness:.48,roughness:.26});
  const rubber=mat(0x151920), light=mat(0xffdf8e,{emissive:0xffad51,emissiveIntensity:1.1});
  const brake=mat(0xa82824,{emissive:0xf6381e,emissiveIntensity:.76});
  box(0,.59,0,1.9,.56,4.1,paint,car);
  box(0,.99,.04,1.57,.59,1.97,glass,car);
  box(0,1.33,.04,1.39,.08,1.63,paint,car);
  box(0,.38,2.08,1.83,.14,.12,trim,car);
  for(const x of [-.66,.66]){
    box(x,.62,-2.06,.44,.15,.09,light,car);
    box(x,.63,2.06,.42,.13,.09,brake,car);
  }
  const tire=new T.CylinderGeometry(.36,.36,.24,18);
  for(const x of [-.93,.93])for(const z of [-1.31,1.31]){
    const wheel=new T.Mesh(tire,rubber);
    wheel.rotation.z=Math.PI/2;wheel.position.set(x,.37,z);
    wheel.castShadow=true;car.add(wheel);
  }
  const target=new T.Vector3(), chase=new T.Vector3();
  const speedLabel=$('speed'), progressLabel=$('progress');
  camera.position.set(3,5,60);
  let speed=0, yaw=0, prev=performance.now();
  function allowed(x,z){
    return (Math.abs(x)<8.7 && z>-141 && z<79) ||
      (Math.abs(x)<82 && [24,-33,-83].some(roadZ=>Math.abs(z-roadZ)<7.4));
  }
  warp=c=>{
    car.position.set(c.x+(c.x<0?4:-4),0,c.z);
    yaw=c.x<0 ? Math.PI/2 : -Math.PI/2;
    speed=0;
    resetView();
  };
  drive=()=>{
    const now=performance.now(), dt=Math.min(.05,(now-prev)/1000);
    prev=now;
    if(playing){
      if(driving()){
        const pressed=[...touchKeys.values()];
        const forward=keys.has('w')||keys.has('arrowup')||pressed.includes('w');
        const back=keys.has('s')||keys.has('arrowdown')||pressed.includes('s');
        const turn=T.MathUtils.clamp(Number(keys.has('a')||keys.has('arrowleft'))-Number(keys.has('d')||keys.has('arrowright'))-steering,-1,1);
        speed=T.MathUtils.clamp(speed+(Number(forward)-Number(back))*15*dt,-7,24);
        speed*=Math.exp(-dt*((forward || back) ? .55 : 2.8));
        yaw+=turn*dt*1.75*Math.min(1,Math.abs(speed)/3)*Math.sign(speed);
        const nx=car.position.x-Math.sin(yaw)*speed*dt,nz=car.position.z-Math.cos(yaw)*speed*dt;
        if(allowed(nx,nz)) car.position.set(nx,0,nz);
        else if(allowed(nx,car.position.z) && Math.abs(nx-car.position.x)>.001) car.position.x=nx;
        else if(allowed(car.position.x,nz) && Math.abs(nz-car.position.z)>.001) car.position.z=nz;
        else speed=0;
      }
      car.rotation.y=yaw;
      const orbit=yaw+viewYaw;
      const distance=compact ? 11 : 9;
      chase.set(car.position.x+Math.sin(orbit)*distance,4.9+viewPitch*8,car.position.z+Math.cos(orbit)*distance);
      camera.position.lerp(chase,1-Math.exp(-dt*7));
      target.set(car.position.x-Math.sin(yaw)*3,1.4,car.position.z-Math.cos(yaw)*3);
      camera.lookAt(target);
      current=chapters.find(c=>Math.hypot(c.x-car.position.x,c.z-car.position.z)<6);
      $('near').hidden=!current;
      if(current)$('near').textContent='Explore '+current.name;
      const kph=String(Math.round(Math.abs(speed)*3.6));
      if(speedLabel.textContent!==kph) speedLabel.textContent=kph;
      const progress=visited.size+'/'+chapters.length+' chapters';
      if(progressLabel.textContent!==progress) progressLabel.textContent=progress;
      [...$('places').children].forEach((b,i)=>b.classList.toggle('active',visited.has(chapters[i].name)));
    }else{
      camera.position.set(-35,21,58);
      camera.lookAt(15,7,-32);
    }
    if(sound){
      sound.osc.frequency.setTargetAtTime(41+Math.abs(speed)*3,sound.ctx.currentTime,.12);
      sound.gain.gain.setTargetAtTime(sound.enabled ? .028+Math.abs(speed)*.001 : 0,sound.ctx.currentTime,.18);
    }
    rings.forEach((r,i)=>r.material.opacity=.65+Math.sin(now/500+i)*.22);
    renderer.render(scene,camera);
    requestAnimationFrame(drive);
  };
  requestAnimationFrame(drive);
}
startWorld().catch(()=>{
  $('game').textContent='3D driving is unavailable in this browser. Select a chapter below to explore.';
  $('sound').hidden=true;
});
