/* Approved holiday frames and interactive bats; no gallery UI. */
window.mountHolidayFrame=function(layer,theme){
const disposers=[];
layer.classList.add('holiday-framed');
const artworkName=theme==='mlk'?'mlk-portrait':theme;
const artwork=new URL(`assets/holiday-art/${artworkName}-corners.png?v=2`,document.baseURI).href;
layer.style.setProperty('--frame-art',`url("${artwork}")`);
const image=new Image();
image.onload=()=>{layer.style.setProperty('--frame-ratio',String(image.naturalWidth/image.naturalHeight));layer.dataset.frameLoaded='true'};
image.src=artwork;
if(theme==='independence')layer.querySelectorAll('.holiday-firework').forEach(firework=>firework.remove());
if(theme==='easter'&&!document.body.classList.contains('holiday-reading')){
  const count=matchMedia('(max-width:640px)').matches?8:16;
  for(let i=0;i<count;i++){
    const petal=document.createElement('span');petal.className='holiday-particle easter-petal';
    petal.style.setProperty('--x',`${i%2?96-i%4:1+i%4}%`);
    petal.style.setProperty('--delay',`${-i*2.3}s`);
    petal.style.setProperty('--duration',`${19+i%7}s`);
    petal.style.setProperty('--petal-size',`${6+i%5}px`);
    petal.style.setProperty('--petal-color',['#e7c0ce','#e7dfc6','#e9d291'][i%3]);
    layer.append(petal);
  }
}
if(theme==='halloween'&&!document.body.classList.contains('holiday-reading')){
  layer.querySelectorAll('.holiday-bat').forEach(bat=>bat.remove());
  // Keep clickable bats outside the decorative layer's aria-hidden subtree.
  const interactions=document.createElement('div');interactions.className='bat-interactions';
  document.body.append(interactions);
  const syncBatState=()=>{
    interactions.classList.toggle('holiday-paused',layer.classList.contains('holiday-paused'));
    interactions.classList.toggle('holiday-inactive',layer.classList.contains('holiday-inactive'));
  };
  const stateObserver=new MutationObserver(syncBatState);stateObserver.observe(layer,{attributes:true,attributeFilter:['class']});syncBatState();
  const lines=["I'm doing the debuggers a favor.",'The bugs are a feature.','Just checking the web.','This flight is working as intended.','I only work the night shift.','Please don’t report me to debugging.'];
  let lineIndex=0,nextReaction=0,speech=null,speaking=null,finishSpeech=0,tracking=0;
disposers.push(()=>{endReaction();stateObserver.disconnect();interactions.remove()});
  function endReaction(){
    clearTimeout(finishSpeech);cancelAnimationFrame(tracking);
    if(speaking){
      const heading=speaking.querySelector('.bat-heading');
      // Retain altitude until the bat exits, rather than snapping downward.
      heading.style.translate=getComputedStyle(heading).translate;
      speaking.classList.remove('bat-speaking');
      speaking.getAnimations()[0]?.updatePlaybackRate(1);
    }
    speech?.remove();speech=null;speaking=null;
  }
  function followBat(){
    if(!speech||!speaking)return;
    const rect=speaking.querySelector('.bat-heading').getBoundingClientRect();
    if(rect.right<0||rect.left>innerWidth||rect.bottom<0){endReaction();return}
    const noseX=rect.left+rect.width*(speaking.classList.contains('bat-to-left')?.36:.64);
    const noseY=rect.top+rect.height*.58;
    const left=Math.max(12,Math.min(innerWidth-272,noseX-130));
    speech.style.left=`${left}px`;
    speech.style.top=`${Math.max(12,Math.min(innerHeight-speech.offsetHeight-12,noseY+22))}px`;
    speech.style.setProperty('--speech-tail-x',`${Math.max(16,Math.min(244,noseX-left))}px`);
    tracking=requestAnimationFrame(followBat);
  }
  function react(flight){
    if(Date.now()<nextReaction)return;
    nextReaction=Date.now()+1800;
    endReaction();
    const heading=flight.querySelector('.bat-heading');
    const startY=parseFloat(getComputedStyle(heading).translate.split(' ')[1])||0;
    heading.style.setProperty('--bat-rise-start',`0 ${startY}px`);
    heading.style.setProperty('--bat-rise-end',`0 ${Math.max(-140,startY-90)}px`);
    speaking=flight;flight.classList.add('bat-speaking');
    speech=document.createElement('div');speech.className='bat-speech';speech.setAttribute('role','status');
    speech.textContent=lines[lineIndex++%lines.length];document.body.append(speech);
    // Speed changes preserve current travel position; the separate wingbeat
    // stays at its normal rate while the bat climbs and its speech follows.
    flight.getAnimations()[0]?.updatePlaybackRate(1.6);
    followBat();finishSpeech=setTimeout(endReaction,3000);
  }
  for(const direction of ['right','left']){
    const flight=document.createElement('button');flight.type='button';flight.className=`bat-flight bat-to-${direction}`;
    flight.setAttribute('aria-label',`Talk to the bat flying ${direction}`);
    flight.addEventListener('click',()=>react(flight));
    flight.addEventListener('animationiteration',event=>{
      if(event.target===flight&&!flight.classList.contains('bat-speaking'))flight.querySelector('.bat-heading').style.translate='';
    });
    const heading=document.createElement('span');heading.className='bat-heading';
    for(const [kind,file]of [['wingbeat','flying-bat-v2.gif'],['still','flying-bat-still-v2.png']]){
      const bat=document.createElement('img');bat.className=`bat-${kind}`;
      bat.alt='';bat.draggable=false;bat.src=new URL(`assets/holiday-art/${file}`,document.baseURI).href;heading.append(bat);
    }
    flight.append(heading);interactions.append(flight);
  }
}
for(const corner of ['top-left','top-right','bottom-left','bottom-right']){
  const decoration=document.createElement('span');
  decoration.className=`holiday-frame-corner frame-${corner}`;layer.append(decoration);
}
return {dispose(){disposers.forEach(dispose=>dispose())}};
};
