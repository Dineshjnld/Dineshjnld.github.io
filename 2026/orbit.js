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
  const scale = h*.247;
  ctx.clearRect(0,0,w,h);
  ctx.globalCompositeOperation = 'lighter';
  const glow = ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,h*.54);
  glow.addColorStop(0,'#26346688');
  glow.addColorStop(1,'#13152b00');
  ctx.fillStyle = glow;
  ctx.fillRect(0,0,w,h);
  for (const [index,orbit] of orbits.entries()) {
    const points = orbit.points.map(([x,y,z]) => {
      const a = x*Math.cos(angle)-y*Math.sin(angle);
      const b = x*Math.sin(angle)+y*Math.cos(angle);
      const depth = b*Math.sin(pitch)+z*Math.cos(pitch);
      const perspective = scale*6/(6-depth);
      return [w/2+a*perspective,h/2+(b*Math.cos(pitch)-z*Math.sin(pitch))*perspective,depth];
    });
    const color = index%4===0 ? '113,167,255' : '255,167,70';
    for (let start=0; start<720; start+=12) {
      ctx.beginPath();
      for (const [x,y] of points.slice(start,start+13)) ctx.lineTo(x,y);
      const light = Math.max(.1,.44+points[start][2]*.23);
      ctx.strokeStyle = 'rgba('+color+','+light+')';
      ctx.lineWidth = Math.max(1,h*.0015);
      ctx.stroke();
    }
    for (let i=0;i<orbit.count;i++) {
      const [x,y,z] = points[Math.floor((i/orbit.count*720+elapsed*40+index*53)%720)];
      const r = Math.max(1,(1.65+z*.65)*h/600);
      ctx.fillStyle = 'rgba('+color+',.13)';
      ctx.beginPath();
      ctx.arc(x,y,r*3,0,tau);
      ctx.fill();
      ctx.fillStyle = 'rgba('+color+',.9)';
      ctx.beginPath();
      ctx.arc(x,y,r,0,tau);
      ctx.fill();
    }
  }
  if (visible && !paused) frame = requestAnimationFrame(render);
}
function update() {
  motion.textContent = paused ? 'Play' : 'Pause';
  render(performance.now());
}
motion.onclick = () => { paused = !paused; update(); };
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
