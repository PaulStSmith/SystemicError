/* Preview controller: broad flutter, changing descent, flips, and shared gusts. */
window.startHolidayLeaves = function (container, isPaused, kind = 'leaf') {
  const confetti = kind === 'confetti';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let leaves = [], frame = 0, previous = null, elapsed = 0, disposed = false;
  function drawLeaf(leaf) {
    const phase = elapsed * leaf.flutter + leaf.phase;
    const gust = 18 * Math.sin(elapsed * .45);
    const x = leaf.anchor * innerWidth + gust + leaf.sway * Math.sin(phase);
    const flip = Math.cos(phase * .8);
    const rotation = leaf.rotation + elapsed * leaf.spin + 30 * Math.sin(phase);
    const edgeOn = (flip < 0 ? -1 : 1) * Math.max(.08, Math.abs(flip));
    const pitch = confetti ? .7 + .3*Math.sin(phase*1.3) : 1;
    leaf.element.style.transform = `translate3d(${x}px,${leaf.y}px,0) rotate(${rotation}deg) scale(${edgeOn},${pitch})`;
    leaf.element.style.opacity = x > innerWidth*.12 && x < innerWidth*.88 ? (confetti ? '.7' : '.38') : '.95';
  }
  function populate() {
    leaves.forEach(leaf => leaf.element.remove()); leaves = [];
    if (reduced.matches) return;
    const count=confetti ? (innerWidth<=640?18:36) : (innerWidth<=640?12:24);
    for (let i=0; i < count; i++) {
      const element = document.createElement(confetti?'span':'img');
      element.className=confetti?'holiday-tumbling-confetti':'holiday-leaf-image';
      if(!confetti){element.alt='';element.draggable=false;element.src=`assets/holiday-leaves/leaf-${1+i%6}.png`}
      const size=confetti?5+Math.random()*5:28+Math.random()*20;
      element.style.width=`${size}px`;element.style.height=`${confetti?size*(1.2+Math.random()*.7):size}px`;
      const leaf={element,anchor:Math.random(),y:Math.random()*innerHeight,size,
        speed:confetti?40+Math.random()*35:30+Math.random()*25,sway:18+Math.random()*30,
        flutter:confetti?1+Math.random()*1.5:.7+Math.random()*.7,
        phase:Math.random()*Math.PI*2,spin:confetti?50+Math.random()*70:15+Math.random()*30,rotation:Math.random()*360};
      drawLeaf(leaf);container.append(element);leaves.push(leaf);
    }
  }
  function tick(time) {
    const dt=previous===null?0:Math.min((time-previous)/1000,.05);previous=time;elapsed+=dt;
    for(const leaf of leaves) {
      leaf.y += leaf.speed*dt*(1+.55*Math.sin(elapsed*leaf.flutter*2+leaf.phase));
      if(leaf.y>innerHeight+leaf.size)leaf.y=-leaf.size;
      drawLeaf(leaf);
    }
    frame=requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);previous=null;
    if(!disposed&&!isPaused()&&!document.hidden&&!reduced.matches)frame=requestAnimationFrame(tick);
  }
  function rebuild(){populate();sync()}
  reduced.addEventListener('change',rebuild);addEventListener('resize',rebuild);rebuild();
  return {sync,dispose(){disposed=true;cancelAnimationFrame(frame);reduced.removeEventListener('change',rebuild);removeEventListener('resize',rebuild);leaves.forEach(leaf=>leaf.element.remove())}};
};

/** Launch and burst fireworks inside the actual left/right page gutters only. */
window.startHolidayFireworks=function(container,isPaused){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const colors=['#ef8277','#f4ecd7','#8eb9ef','#e8c77f'];
  const patterns=['starburst','ring','double-ring','willow','crackle'];
  let frame=0,previous=null,elapsed=0,disposed=false;
  const sides=['left','right'].map((side,index)=>{
    const canvas=document.createElement('canvas');canvas.className=`holiday-side-fireworks fireworks-${side}`;
    canvas.setAttribute('aria-hidden','true');container.append(canvas);
    return {canvas,context:canvas.getContext('2d'),index,cycle:-1,sparks:[],width:0,height:0};
  });
  function measure(){
    const page=document.querySelector('.container').getBoundingClientRect();
    const toolbar=(document.querySelector('.gallery-toolbar')?.getBoundingClientRect().height||0);
    const ratio=Math.min(devicePixelRatio||1,2);
    for(const side of sides){
      const gutter=side.index===0?page.left:innerWidth-page.right;
      side.width=Math.max(8,Math.min(150,gutter-8));side.height=Math.max(1,innerHeight-toolbar);
      side.canvas.style.width=`${side.width}px`;side.canvas.style.height=`${side.height}px`;side.canvas.style.top=`${toolbar}px`;
      side.canvas.width=Math.ceil(side.width*ratio);side.canvas.height=Math.ceil(side.height*ratio);
      side.context.setTransform(ratio,0,0,ratio,0,0);side.cycle=-1;
    }
    sync();
  }
  function paint(side){
    const ctx=side.context,w=side.width,h=side.height;
    ctx.clearRect(0,0,w,h);
    const clock=elapsed+side.index*1.9+1.05,cycle=Math.floor(clock/4.2),phase=clock%4.2;
    if(cycle!==side.cycle){
      side.cycle=cycle;side.y=h*(.23+Math.random()*.48);
      side.color=colors[(cycle+side.index)%colors.length];
      side.pattern=patterns[(cycle+side.index*2)%patterns.length];side.canvas.dataset.pattern=side.pattern;
      if(side.pattern==='willow')side.color='#e8c77f';
      const count=w<30?12:36;
      side.sparks=Array.from({length:count},(_,i)=>{
        const ring=side.pattern==='ring'||side.pattern==='double-ring';
        return {angle:i/count*Math.PI*2+(ring?0:Math.random()*.12),
          speed:w*(ring?(side.pattern==='double-ring'&&i%2?.31:.57):(.28+Math.random()*.4)),
          life:side.pattern==='willow'?2.4:1.5+Math.random()*.55,
          color:side.pattern==='double-ring'&&i%2?'#f4ecd7':side.color,index:i};
      });
    }
    ctx.lineCap='round';ctx.shadowColor=side.color;ctx.shadowBlur=w<30?2:6;
    if(phase<.95){
      const y=side.y+(1-phase/.95)*Math.min(h*.3,150);
      ctx.globalAlpha=.85;ctx.strokeStyle=side.color;ctx.lineWidth=1.3;
      ctx.beginPath();ctx.moveTo(w/2,y+9);ctx.lineTo(w/2,y);ctx.stroke();
      ctx.fillStyle='#fff5db';ctx.beginPath();ctx.arc(w/2,y,1.5,0,Math.PI*2);ctx.fill();
      side.canvas.dataset.phase='launch';
    }else{
      const age=phase-.95;
      for(const spark of side.sparks){
        if(age>spark.life)continue;
        const travel=t=>(1-Math.exp(-1.4*t))/1.4;
        const gravity=side.pattern==='willow'?w*.25:side.pattern.includes('ring')?3:19;
        const point=t=>({x:w/2+Math.cos(spark.angle)*spark.speed*travel(t),y:side.y+Math.sin(spark.angle)*spark.speed*travel(t)+gravity*t*t});
        const head=point(age),tail=point(Math.max(0,age-(side.pattern==='willow'?.36:side.pattern.includes('ring')?.025:.12)));
        ctx.globalAlpha=Math.pow(1-age/spark.life,1.1);ctx.strokeStyle=spark.color;ctx.shadowColor=spark.color;ctx.lineWidth=w<30?.8:1.3;
        ctx.beginPath();ctx.moveTo(tail.x,tail.y);ctx.lineTo(head.x,head.y);ctx.stroke();
        // Small square spark heads nod to the old home-computer effects.
        ctx.fillStyle=spark.color;const size=w<30?1:1.8;
        ctx.fillRect(head.x-size/2,head.y-size/2,size,size);
        if(side.pattern==='crackle'&&age>.6){
          const childAge=age-.6,center=point(.6);
          ctx.strokeStyle='#f4ecd7';ctx.shadowBlur=2;
          for(let j=0;j<3;j++){
            const angle=spark.angle+j*Math.PI*2/3+spark.index;
            const radius=Math.min(w*.11,childAge*w*.17);
            ctx.beginPath();ctx.moveTo(center.x+Math.cos(angle)*radius*.55,center.y+Math.sin(angle)*radius*.55+12*childAge*childAge);
            ctx.lineTo(center.x+Math.cos(angle)*radius,center.y+Math.sin(angle)*radius+12*childAge*childAge);ctx.stroke();
          }
        }
      }
      side.canvas.dataset.phase=age<(side.pattern==='willow'?2.4:2.05)?'burst':'rest';
    }
    ctx.globalAlpha=1;ctx.shadowBlur=0;
  }
  function tick(time){
    if(previous===null)previous=time;
    if(time-previous>=1000/30){elapsed+=Math.min((time-previous)/1000,.05);previous=time;sides.forEach(paint)}
    frame=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(frame);previous=null;
    if(reduced.matches){sides.forEach(side=>side.context.clearRect(0,0,side.width,side.height));return}
    if(!disposed&&!isPaused()&&!document.hidden)frame=requestAnimationFrame(tick);
  }
  reduced.addEventListener('change',sync);addEventListener('resize',measure);measure();
  return {sync,dispose(){disposed=true;cancelAnimationFrame(frame);reduced.removeEventListener('change',sync);removeEventListener('resize',measure);sides.forEach(side=>side.canvas.remove())}};
};
