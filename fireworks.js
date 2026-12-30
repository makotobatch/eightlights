(() => {
  "use strict";
  const canvas=document.querySelector('#night'), ctx=canvas.getContext('2d',{alpha:true});
  const stage = document.querySelector('#scene');
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  let w=0,h=0,mobile=false,dpr=1, rays=[], ambient=[], sprites=[], stars=[], last=0, active=true, raf=0;
  let audio=null,soundOn=false, master=null,noise=null, muteFilm=false;
  const tau=Math.PI*2, rnd=(a,b)=>a+(b-a)*Math.random(), choose=t=>t[Math.floor(rnd(0,t.length))];
  const palettes=[
    ['#ffb359','#ffd675','#fff1b4','#fa833a'],
    ['#ff7687','#ffc1a2','#ffd790','#f95e4b'],
    ['#f7dc95','#fff6d3','#ffc778','#dcafff'],
    ['#ffe28c','#9ae7f8','#d9f6ff','#56a6ff'],
    ['#fa9e51','#fdce87','#fff6d3','#ff774f']
  ];
  function updateAudio(){
    if(!master)return;
    master.gain.setTargetAtTime(soundOn && !muteFilm && !document.hidden ? .46 : .0001,audio.currentTime,.055);
  }
  function sound(enable) {
    if (enable && !audio) {
      try {
        audio=new (window.AudioContext||window.webkitAudioContext)();
        master=audio.createGain();master.gain.value=.0001;master.connect(audio.destination);
        noise=audio.createBuffer(1,audio.sampleRate,audio.sampleRate);
        const d=noise.getChannelData(0);for(let n=0;n<d.length;n++)d[n]=2*Math.random()-1;
      } catch(_) {return false;}
    }
    if(enable)audio.resume().catch(()=>{});
    soundOn=enable;updateAudio();
    if (enable) chime([0,2,4]);
    return enable;
  }
  function chime(seq=[0,1,3,5]) {
    if(!soundOn||!audio||muteFilm)return;
    const notes=[523.25,587.33,659.25,783.99,880,1046.5,1174.66,1318.51];
    seq.forEach((n,i)=>{
      const t=audio.currentTime+i*.145;
      [1,2.002,3.008].forEach((v,j)=>{
        const osc=audio.createOscillator(),env=audio.createGain();
        osc.frequency.value=notes[n%8]*v;
        env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime([.15,.041,.012][j],t+.014);
        env.gain.exponentialRampToValueAtTime(.0001,t+[2.25,1.18,.57][j]);
        osc.connect(env);env.connect(master);osc.start(t);osc.stop(t+2.4);
      });
    });
  }
  function crack(intensity=1){
    if(!soundOn||muteFilm||!audio)return;
    const now=audio.currentTime;
    for(let j=0;j<14;j++){
      const snap=j>0;
      const t=now+(snap?rnd(.09,.68):0);
      const osc=audio.createBufferSource();osc.buffer=noise;
      const f=audio.createBiquadFilter();f.type=snap?'bandpass':'lowpass';
      f.frequency.setValueAtTime(snap?rnd(1800,5800):480,t);
      if(!snap)f.frequency.exponentialRampToValueAtTime(58,t+.5);
      const e=audio.createGain();
      e.gain.setValueAtTime(.0001,t);
      e.gain.exponentialRampToValueAtTime(intensity*(snap?rnd(.012,.05):.67),t+.008);
      e.gain.exponentialRampToValueAtTime(.0001,t+(snap?rnd(.02,.11):.94));
      osc.connect(f);f.connect(e);e.connect(master);
      osc.start(t,rnd(0,.1));osc.stop(t+(snap?.12:.89));
    }
  }
  function glow(c,x,y,r,col,alpha) {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,col);g.addColorStop(.18,col+'76');g.addColorStop(.48,col+'24');g.addColorStop(1,col+'00');
    c.globalAlpha=alpha;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }
  function star(c,x,y,s,color,a){
    c.globalAlpha=a;c.fillStyle=color;
    c.beginPath();c.moveTo(x,y-s*1.65);c.quadraticCurveTo(x+s*.09,y-s*.18,x+s,y);
    c.quadraticCurveTo(x+s*.09,y+s*.18,x,y+s*1.65);c.quadraticCurveTo(x-s*.09,y+s*.18,x-s,y);
    c.quadraticCurveTo(x-s*.09,y-s*.18,x,y-s*1.65);c.fill();
  }
  /* Fine trails are painted once at high resolution, then animated optically over the lake. */
  function bloom(palette,variant) {
    const b=document.createElement('canvas'),c=b.getContext('2d');
    const L=mobile?500:840;
    b.width=b.height=L;c.translate(L/2,L/2);c.scale(L/560,L/560);
    c.globalCompositeOperation='lighter'; c.lineCap='round';
    glow(c,0,0,232,palette[3],.29);
    const N=variant===1?122:149;
    for(let i=0;i<N;i++){
      const u=i/N*tau+rnd(-.035,.035);
      const radius=(i%3?rnd(147,207):rnd(77,152))*rnd(.93,1.035);
      const vx=Math.cos(u)*radius,vy=Math.sin(u)*radius;
      const fall=(variant===1?21:37)*radius/174;
      const color=choose([palette[0],palette[1],palette[0],palette[3],palette[2]]);
      const t0=rnd(.06,.51),opacity=rnd(.46,1),width=rnd(.65,2.15);
      const y=t=>vy*t+fall*t*t*t;
      const g=c.createLinearGradient(vx*t0,y(t0),vx,y(1));
      g.addColorStop(0,color+'00');g.addColorStop(.42,color+'8c');g.addColorStop(.89,color);g.addColorStop(1,palette[2]);
      c.beginPath();c.moveTo(vx*t0,y(t0));
      for(let t=t0+.075;t<1;t+=.075)c.lineTo(vx*t,y(t));
      c.lineTo(vx,y(1));c.strokeStyle=g;
      c.globalAlpha=opacity*.18;c.lineWidth=width*3.1;c.stroke();
      c.globalAlpha=opacity*.83;c.lineWidth=width;c.stroke();
      const trail=i%3===0?16:7;
      for(let j=0;j<trail;j++){
        const t=rnd(t0,1.06); const px=vx*t+rnd(-2.7,2.7),py=y(t)+rnd(-3,3),s=rnd(.45,1.67);
        c.globalAlpha=rnd(.2,.92);c.fillStyle=choose(palette);c.fillRect(px,py,s,s);
      }
      if(Math.random()<.86){
        glow(c,vx,y(1),rnd(4,11),color,opacity*.81);
        c.globalAlpha=opacity;c.fillStyle=palette[2];
        c.beginPath();c.arc(vx,y(1),rnd(.8,2.1),0,tau);c.fill();
        if(i%13===0)star(c,vx,y(1),3,palette[2],opacity);
      }
    }
    for(let i=0;i<62;i++){
      const u=i/62*tau+rnd(-.05,.05),d=rnd(29,75);
      const x=d*Math.cos(u),y=d*Math.sin(u);
      c.beginPath();c.moveTo(x*.12,y*.12);c.lineTo(x,y);
      c.lineWidth=rnd(.5,1.45);c.strokeStyle=choose(palette);c.globalAlpha=rnd(.48,.99);c.stroke();
      glow(c,x,y,5,palette[1],.62);
    }
    glow(c,0,0,66,palette[1],.95);glow(c,0,0,24,'#ffefaf',.99);
    return b;
  }
  function size(){
    const rect=stage.getBoundingClientRect();
    w=rect.width;h=rect.height;mobile=w<=h;
    dpr=Math.min(window.devicePixelRatio||1,2,Math.sqrt(3550000/(w*h)));
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
    const R=Math.min(w,h*1.83);
    ambient=(mobile && w/h>.60?[
      [.109,.225,.088,0,1.8,8.2],[.894,.22,.087,1,4.2,9.2],[.70,.129,.045,2,.7,6.6],[.091,.457,.058,2,3,7.1],[.923,.471,.054,4,1,7.4]
    ]:mobile?[
      [.19,.181,.14,0,1.8,8.2],[.836,.189,.127,1,4.2,9.2],[.682,.128,.058,2,.7,6.6],[.055,.463,.047,2,3,7.1],[.944,.461,.047,4,1,7.4]
    ]:[
      [.147,.237,.103,0,1.4,8.75],[.855,.258,.104,1,4.5,9.28],[.73,.135,.046,2,.74,6.28],[.935,.416,.055,0,2.91,7.27],[.062,.382,.046,1,4.2,7.85]
    ]).map(([x,y,rad,k,offset,period],i)=>({x:x*w,y:y*h,r:rad*R,k,offset,period,i}));
    sprites=palettes.map((colors,i)=>bloom(colors,i));
    stars=Array.from({length:mobile?58:122},(_,i)=>({x:Math.random()*w,y:rnd(.07,.79)*h,s:rnd(.45,2.48),a:rnd(0,tau),v:rnd(.3,1.35),i}));
    rays=[];paint(performance.now());
  }
  function display(t) {
    for(const a of ambient){
      const phase=still.matches?.32:((t+a.offset)%a.period)/a.period;
      const opening=phase<.1?Math.sin(phase*5*Math.PI):1;
      const f=phase<.46?1:Math.pow((1-phase)/.54,.81);
      const fade=.40+.60*opening*f;
      const R=a.r*(1.16+.19*Math.min(1,phase*3))*(.7+.3*opening);
      ctx.globalAlpha=fade*(a.i>1?.845:.956);
      ctx.drawImage(sprites[a.k],a.x-R,a.y-R+phase*a.r*.11,R*2,R*2);
      if(fade>.5){
        for(let i=0;i<17;i++){
          let theta=i*2.395,scale=(.64+(i*113%60)/199)*a.r;
          const bright=.5+.5*Math.cos(i*1.39+t*3.5);
          if(bright>.62) star(ctx,a.x+scale*Math.cos(theta),a.y+scale*Math.sin(theta)+a.r*.11,bright*2.18,palettes[a.k][2],fade*bright*.94);
        }
      }
    }
    for(const p of stars){
      const alpha=.55+.45*Math.sin(p.a+t*p.v);
      const y=p.y+Math.sin(p.a+t*.23)*7;
      const x=p.x+Math.sin(p.a+t*.187)*3;
      if(p.i%4===0)star(ctx,x,y,p.s*1.49,'#ffdf97',alpha*.94);
      else {
        ctx.globalAlpha=alpha*.92;ctx.fillStyle='#ffdd8d';
        ctx.beginPath();ctx.arc(x,y,p.s*.51,0,tau);ctx.fill();
      }
      if(p.s>1.53)glow(ctx,x,y,p.s*4,'#ffb445',alpha*.39);
    }
  }
  const clamp=x=>Math.min(1,Math.max(0,x));
  function launch(x,y,k=-1,heart=false,delay=0,radius=0,rocket=true){
    const col=palettes[k<0?Math.floor(rnd(0,5)):k];
    const r=radius||Math.min(w*(mobile?.18:.13),h*.195)*rnd(.72,1.15);
    const particles=[],count=heart?174:mobile?93:134;
    const sx=x+rnd(-.08,.08)*w,sy=Math.max(.83*h,y+110);
    for(let n=0;n<count;n++){
      let a=tau*n/count+rnd(-.01,.01);
      const d=(heart?rnd(.95,1.04):Math.sqrt(rnd(.04,1)))*r;
      const vx=heart?d*Math.pow(Math.sin(a),3):d*Math.cos(a);
      const vy=heart?-d/16*(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a)):d*Math.sin(a);
      particles.push({vx,vy,life:rnd(1.32,2.23)+(heart?.52:0),color:choose(col),s:rnd(.63,1.75),phase:rnd(0,tau),i:n});
    }
    if(rays.length>12)rays.shift();
    const time=performance.now()+delay+(still.matches?0:rocket?460:16);
    rays.push({x,y,sx,sy,t:time,rocket,r,heart,col,particles,pop:false});
    request();
  }
  function paintSparks(b,ms) {
    const a=(ms-b.t)/1000;
    if(a<0){
      if(!b.rocket||a<-.46||still.matches)return;
      const v=clamp(1+a/.46),u=Math.sin(v*Math.PI*.5);
      const x=b.sx+(b.x-b.sx)*u, y=b.sy+(b.y-b.sy)*u;
      const vx=x-(b.x-b.sx)*.11,vy=y+(b.sy-b.y)*.23;
      const g=ctx.createLinearGradient(vx,vy,x,y);g.addColorStop(0,'#ff984200');g.addColorStop(1,'#ffe48c');
      ctx.lineWidth=1.7;ctx.globalAlpha=.94;ctx.strokeStyle=g;
      ctx.beginPath();ctx.moveTo(x-(b.x-b.sx)*.23,vy);ctx.lineTo(x,y);ctx.stroke();
      glow(ctx,x,y,15,'#ffd560',.9);star(ctx,x,y,5,'#fffacc',1);return;
    }
    if(!b.pop){b.pop=true;crack(b.heart?.95:.71);}
    if(still.matches){
      ctx.globalAlpha=clamp((1.85-a)*2);
      ctx.drawImage(sprites[b.heart?1:0],b.x-b.r,b.y-b.r,b.r*2,b.r*2);return;
    }
    if(a<.44)glow(ctx,b.x,b.y,b.r*.65,b.col[1],.76*(1-a/.44));
    const distance=t=>1-Math.exp(-3.65*t);
    const f=distance(a),tail=distance(Math.max(0,a-.144)),accel=b.r*(b.heart?.034:.12);
    for(const p of b.particles){
      if(p.life<a)continue;
      const x=b.x+f*p.vx,y=b.y+f*p.vy+accel*a*a;
      const q=clamp(1-(a-.25)/(p.life-.25));
      const fade=(.8+.2*Math.sin(a*17+p.phase))*q;
      const length=b.heart?.48:.99;
      ctx.beginPath();ctx.moveTo(x-p.vx*(f-tail)*length,y-(p.vy*(f-tail)+accel*.22*a)*length);ctx.lineTo(x,y);ctx.lineWidth=p.s;
      ctx.strokeStyle=p.color;ctx.globalAlpha=fade*.92;ctx.stroke();
      if(p.i%3===0)glow(ctx,x,y,p.s*5.4,p.color,fade*.85);
      if(p.i%6===0)star(ctx,x,y,p.s*2,b.col[2],fade);
      ctx.globalAlpha=fade;ctx.fillStyle=b.col[2];ctx.fillRect(x-1,y-1,1.65*p.s,1.65*p.s);
    }
  }
  function paint(ms){
    ctx.clearRect(0,0,w,h);ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
    display(still.matches?0:ms/1000);
    rays=rays.filter(b=>ms-b.t<2900);
    for(const b of rays)paintSparks(b,ms);
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  }
  function frame(ms){
    raf=0;if(!active||document.hidden)return;
    if(ms-last>=(rays.length?16:32)) {paint(ms);last=ms;}
    if(!still.matches||rays.length)request();
  }
  function request(){if(!raf&&active&&!document.hidden)raf=requestAnimationFrame(frame);}
  function finale(){
    rays=[];
    if(still.matches){launch(w*.5,h*.21,1,true,0,Math.min(w*.18,h*.13),false);return;}
    const positions=[[.16,.38],[.84,.34],[.31,.22],[.72,.17],[.09,.2],[.91,.44],[.45,.14],[.57,.27]];
    positions.forEach(([x,y],i)=>launch(x*w,y*h,[0,4,2,1,3,0,1,2][i],false,i*209));
    launch(w*.5,h*.197,1,true,1810,Math.min(w*.185,h*.146));
    chime([0,1,2,3,2,4,5,7]);
  }
  function pause(p){active=!p; muteFilm=p;updateAudio();request();}
  let timer=0;
  window.addEventListener('resize',()=>{clearTimeout(timer);timer=setTimeout(size,160);});
  document.addEventListener('visibilitychange',()=>{updateAudio();request();});
  still.addEventListener?.('change',()=>{paint(performance.now());request()});
  size();request();
  window.sky={launch,finale,sound,chime,pause,still};
})();
