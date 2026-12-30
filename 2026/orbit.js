const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const motion = document.querySelector('#motion');
const tau = Math.PI*2;
const orbits = year.months.map((month,index) => {
  const phase = index*tau/12;
  const points = [];
  for (let step=0; step<=720; step++) {
    const t = tau*step/720;
    const twist = 3*t + phase;
    const radius = 1.13 + .47*Math.cos(3*t) + .29*Math.cos(twist);
    points.push([radius*Math.cos(2*t),radius*Math.sin(2*t),.62*Math.sin(3*t)+.29*Math.sin(twist)]);
  }
  return {points,count:Number(month[5])};
});
// Cache glossy particles so frames only project, depth-sort and composite them.
const hues = [238,254,276,298,321,337,354,16,34,174,194,216];
const pearls = hues.map(hue => {
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 96;
  const paint = sprite.getContext('2d');
  const finish = paint.createRadialGradient(29,23,2,48,48,47);
  for (const [at,light] of [[0,99],[.15,88],[.4,66],[.76,48],[.92,33],[1,72]]) {
    finish.addColorStop(at,'hsl('+hue+' 96% '+light+'%)');
  }
  paint.fillStyle = finish;
  paint.beginPath();
  paint.arc(48,48,47,0,tau);
  paint.fill();
  return sprite;
});
let paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
let visible = true;
let elapsed = 0;
let last = 0;
let tilt = 0;
let frame;
function render(time) {
  cancelAnimationFrame(frame);
  if (!paused && last) elapsed += Math.min(60,time-last)*.00018;
  last = time;
  const w = canvas.width, h = canvas.height;
  const angle = elapsed+.32;
  const pitch = .62+tilt+.25*Math.sin(elapsed);
  const scale = h*.238;
  ctx.clearRect(0,0,w,h);
  const particles = [];
  const sinA = Math.sin(angle), cosA = Math.cos(angle);
  const sinP = Math.sin(pitch), cosP = Math.cos(pitch);
  for (const [index,orbit] of orbits.entries()) {
    const path = new Path2D();
    // Draw fine threads even for months with very few contributions.
    function project(step) {
      const [x,y,z] = orbit.points[step];
      const a = x*cosA-y*sinA;
      const b = x*sinA+y*cosA;
      const depth = b*sinP+z*cosP;
      const perspective = scale*6/(6-depth);
      return {x:w/2+a*perspective,y:h/2+(b*cosP-z*sinP)*perspective,depth,perspective};
    }
    for (let step=0;step<=720;step+=3) {
      const point=project(step);
      path.lineTo(point.x,point.y);
    }
    ctx.strokeStyle='hsl('+hues[index]+' 90% 48% / .43)';
    ctx.lineWidth=Math.max(1,h*.0023);
    ctx.stroke(path);
    for (let i=0;i<orbit.count;i++) {
      const step=Math.floor((i/orbit.count*720+index*53)%720);
      const point=project(step);
      const radius=point.perspective*(.056+.049*(.5+.5*Math.cos(i*2.4+index)));
      particles.push({...point,radius,index});
    }
  }
  particles.sort((a,b)=>a.depth-b.depth);
  for(const {x,y,radius,index} of particles) {
    ctx.drawImage(pearls[index],x-radius,y-radius,radius*2,radius*2);
  }
  if (visible && !paused) frame = requestAnimationFrame(render);
}
function update() {
  motion.textContent = paused ? 'Play' : 'Pause';
  render(performance.now());
}
motion.onclick = () => { paused = !paused; update(); };
canvas.onpointerleave = () => { tilt = 0; };
canvas.onpointermove = event => {
  if (!paused) tilt = (event.offsetY/canvas.clientHeight-.5)*1.25;
};
new ResizeObserver(() => {
  canvas.width = canvas.clientWidth*Math.min(devicePixelRatio,2);
  canvas.height = canvas.clientHeight*Math.min(devicePixelRatio,2);
  update();
}).observe(canvas);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  update();
}).observe(canvas);
