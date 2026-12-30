(() => {
  const palettes = [
    ['#d6d2ff','#4427e9','#fd78c3'], ['#b8f3df','#006f66','#19cc94'],
    ['#ffd3e6','#ba0d5c','#ff6640'], ['#ffdba6','#ee4814','#ffad17'],
    ['#c5e4ff','#1347db','#04a7df'], ['#ebd2ff','#6820cd','#e547e0']
  ];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  document.querySelectorAll('.poster').forEach((canvas,index) => {
    const ctx = canvas.getContext('2d');
    const card = canvas.closest('article');
    const [paper,ink,accent] = palettes[index];
    let phase = 0, target = 0, frame;
    function paint() {
      const unit = canvas.width/800;
      ctx.setTransform(unit,0,0,unit,0,0);
      ctx.fillStyle = paper;
      ctx.fillRect(0,0,800,400);
      ctx.translate(400,200);
      const gradient = ctx.createLinearGradient(-220,-140,200,140);
      gradient.addColorStop(0,ink);
      gradient.addColorStop(1,accent);
      ctx.strokeStyle=gradient;
      ctx.fillStyle=gradient;
      ctx.lineWidth=3;
      const tau = 2*Math.PI;
      for(let i=0;i<52;i++) {
        const t=i/51;
        ctx.beginPath();
        if (index===0) {
          const a=t*tau+phase;
          ctx.ellipse(110*Math.cos(a*3),80*Math.sin(a*3),142,52,a,0,tau);
        } else if(index===1 || index===4) {
          const x=(t-.5)*680;
          const envelope=Math.sin(Math.PI*t);
          const size=15+envelope*(85+62*Math.cos(phase*3+t*tau*(index===1?3:5)));
          ctx.lineWidth=index===1?8:4;
          ctx.lineCap='round';
          if(index===1) { ctx.moveTo(x,-size); ctx.lineTo(x,size); }
          else ctx.ellipse(x,0,55,size,t-.5,0,tau);
        } else if(index===2) {
          for(let j=0;j<=200;j++) {
            const u=j/200;
            const pulse=Math.exp(-Math.pow((u-.5)*8,2));
            ctx.lineTo((u-.5)*750,(t-.5)*160+120*pulse*Math.sin(34*u+phase*4+t*4));
          }
        } else if(index===3) {
          ctx.save();
          ctx.rotate(t*1.45+phase);
          const size=35+165*t;
          ctx.roundRect(-size,-size*.72,size*2,size*1.44,16);
          ctx.restore();
        } else {
          ctx.ellipse(0,0,208,Math.max(1,160*Math.abs(Math.cos(t*Math.PI))),phase-.36,0,tau);
        }
        ctx.stroke();
      }
    }
    function transition() {
      phase += (target-phase)*.085;
      paint();
      if(Math.abs(phase-target)>.001) frame=requestAnimationFrame(transition);
    }
    function move(value) {
      if(reduced.matches) return;
      target=value;
      cancelAnimationFrame(frame);
      transition();
    }
    card.onpointerenter=card.onfocusin=()=>move(.8);
    card.onpointerleave=card.onfocusout=()=>move(0);
    new ResizeObserver(()=>{
      const width=Math.round(canvas.clientWidth*Math.min(2,devicePixelRatio));
      if(width===canvas.width) return;
      canvas.width=width;
      canvas.height=Math.round(width/2);
      paint();
    }).observe(canvas);
    paint();
  });
})();
