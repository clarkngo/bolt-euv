/* Bolt EUV sounds, synthesized live with Web Audio. Nothing here is a recording.
   set(state) shapes the steady sounds every frame; the other methods are one-shots. */
const HUM_HZ=1.00552,HUM=[[571,0.06],[572,0.072],[573,0.075],[574,0.074],[575,0.148],[576,0.155],[577,0.122],[578,0.201],[579,0.22],[581,0.459],[582,0.573],[583,0.12],[584,0.489],[585,0.727],[586,0.3],[587,0.253],[588,0.34],[589,1.0],[590,0.148],[591,0.331],[592,0.551],[593,0.193],[594,0.117],[596,0.145],[597,0.103],[632,0.062],[633,0.062],[640,0.071],[641,0.108],[642,0.342],[643,0.145],[644,0.607],[645,0.125],[646,0.27],[647,0.478],[648,0.182],[649,0.327],[650,0.065],[651,0.407],[652,0.463],[653,0.219],[654,0.195],[657,0.122],[658,0.222],[660,0.109],[661,0.459],[662,0.071],[663,0.07],[664,0.176],[665,0.085],[667,0.262],[668,0.109],[669,0.186],[670,0.136],[961,0.033],[962,0.049],[963,0.063],[964,0.047],[965,0.044],[966,0.037],[967,0.058],[968,0.067],[970,0.054],[971,0.045],[974,0.046],[977,0.067],[978,0.047],[979,0.041],[980,0.059],[981,0.077],[983,0.052],[984,0.035],[986,0.045],[987,0.054],[990,0.036]];
window.BoltSound=class{
 constructor(ctx){
  const c=this.c=ctx||new(window.AudioContext||window.webkitAudioContext)();
  this.on=false;
  const lim=this.lim=c.createDynamicsCompressor();lim.threshold.value=-14;lim.ratio.value=8;lim.connect(c.destination);
  this.out=c.createGain();this.out.gain.value=0;this.out.connect(lim);
  const n=c.sampleRate*3,b=this.noiseBuf=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);let s=7;for(let i=0;i<n;i++){s=(s*16807)%2147483647;d[i]=s/1073741823.5-1}
  // soften the loop point so the noise doesn't tick every three seconds
  const f=2000;for(let i=0;i<f;i++){const t=i/f;d[n-f+i]=d[n-f+i]*(1-t)+d[i]*t}
  const lp=(v,q=.7)=>this.flt('lowpass',v,q),bp=(v,q)=>this.flt('bandpass',v,q);
  const hb=this.humLoop();this.hum=this.loop(hb,lp(4000));
  // the rev: the same wobble an octave down, gliding up as the car gathers speed, over a soft motor whir
  this.rev=this.loop(hb,lp(2200));this.whir=this.voice([['triangle',1,.8],['sine',2,.35],['sine',3.01,.12]],lp(1900));this.whir.f.value=150;
  this.road=this.noise(lp(320));this.wind=this.noise(bp(900,.5));this.rub=this.noise(bp(2100,1.4));this.air=this.noise(bp(620,.6));this.fan=this.noise(bp(1100,1.1));
  this.charge=this.voice([['sine',1,1],['sine',2,.5],['sine',4,.12]],lp(700));this.charge.f.value=120;
  this.hornV=this.voice([['sawtooth',1,.6],['sawtooth',1.26,.6],['square',1.003,.2]],bp(1250,.55));this.hornV.f.value=415;
 }
 flt(t,f,q){const x=this.c.createBiquadFilter();x.type=t;x.frequency.value=f;x.Q.value=q;return x}
 wrap(fl){const g=this.c.createGain();g.gain.value=0;fl.connect(g);g.connect(this.out);return g}
 voice(parts,fl){const c=this.c,f=c.createConstantSource();f.offset.value=100;f.start();
  for(const[type,mul,lv]of parts){const o=c.createOscillator(),m=c.createGain(),g=c.createGain();o.type=type;o.frequency.value=0;m.gain.value=mul;f.connect(m);m.connect(o.frequency);g.gain.value=lv;o.connect(g);g.connect(fl);o.start()}
  return{g:this.wrap(fl).gain,f:f.offset,fl}}
 /* The Bolt's low-speed hum, built from notes measured in a recording of the car: [harmonic, level] on a loop that
   repeats about once a second. They bunch up near 588, 658 and 980 Hz and beat against each other. */
 humLoop(){const c=this.c,n=Math.round(c.sampleRate/HUM_HZ),b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);
  HUM.forEach(([k,a],i)=>{const w=2*Math.PI*k/n,p=i*i*2.399963;for(let j=0;j<n;j++)d[j]+=a*Math.sin(w*j+p)});let m=0;for(const x of d)m=Math.max(m,Math.abs(x));for(let j=0;j<n;j++)d[j]/=m;return b}
 loop(buf,fl){const s=this.c.createBufferSource();s.buffer=buf;s.loop=true;s.start();s.connect(fl);return{g:this.wrap(fl).gain,r:s.playbackRate}}
 noise(fl){const s=this.c.createBufferSource();s.buffer=this.noiseBuf;s.loop=true;s.start(0,Math.random()*2);s.connect(fl);return{g:this.wrap(fl).gain,fl}}
 enable(v){this.on=v;if(v)this.c.resume();this.out.gain.setTargetAtTime(v?.9:0,this.c.currentTime,.04)}
 /* v: m/s, pm: motor kW (negative = regen), ready: in gear, pfr: brake heat kW, pin: charging kW, dc: fast charging, air: climate kW, quiet: mute driving sounds */
 set({v=0,pm=0,ready=v>.15,pfr=0,pin=0,dc=false,air=0,quiet=false}){
  const t=this.c.currentTime,to=(p,x,k=.07)=>p.setTargetAtTime(x,t,k),go=!quiet&&v>.15?1:0,mph=v*2.237;
  // the hum keeps its own pitch, plays even at a standstill in gear, and is gone by 20 mph
  const near=Math.max(0,Math.min(1,(20-mph)/6)),load=Math.min(1,Math.abs(pm)/55);
  to(this.hum.g,!quiet&&ready?.3*near*(.75+.25*Math.min(1,v/2)):0,.2);
  // the rev stays under the hum: quiet, with only a slight climb that levels off
  const up=1-Math.exp(-v/11);
  to(this.rev.r,.5+.1*up,.12);to(this.rev.g,go*Math.min(1,v/1.5)*(.02+.06*load)*(mph<25?1:Math.max(.25,1-(mph-25)/40)),.12);
  to(this.whir.f,140+80*up,.12);to(this.whir.g,go*Math.min(1,v/2)*(.008+.03*load),.12);
  to(this.road.g,go*Math.min(.3,v*.0085));to(this.road.fl.frequency,180+v*14);to(this.wind.g,go*Math.min(.16,v*v*.00016));
  to(this.rub.g,go*Math.min(.22,pfr*.012));
  to(this.charge.g,!quiet&&pin>0?.035+(dc?.03:0):0,.3);to(this.fan.g,!quiet&&pin>0?(dc?.07:pin>5?.03:.012):0,.6);
  to(this.air.g,!quiet?Math.min(.035,air*.012):0,.5)}
 env(peak,a,d,at=0){const g=this.c.createGain(),t=this.c.currentTime+at;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(.0005,t+a+d);g.connect(this.out);return[g,t]}
 tone(f,peak,d,at=0,type='sine',f2=f){const[g,t]=this.env(peak,.006,d,at),o=this.c.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f2,t+d);o.connect(g);o.start(t);o.stop(t+d+.05)}
 burst(f,q,peak,d,at=0){const[g,t]=this.env(peak,.002,d,at),s=this.c.createBufferSource(),b=this.flt('bandpass',f,q);s.buffer=this.noiseBuf;s.connect(b);b.connect(g);s.start(t,Math.random()*2);s.stop(t+d+.05)}
 clunk(at=0){this.tone(150,.5,.09,at,'sine',62);this.burst(1500,1.2,.5,.03,at)}              // contactor closing
 latch(at=0){this.burst(3200,2,.6,.022,at);this.burst(1900,2,.5,.03,at+.07)}                  // plug clicking home
 chirp(at=0){const t=this.c.currentTime+at,g=this.hornV.g;g.setValueAtTime(0,t);g.linearRampToValueAtTime(.3,t+.008);g.setValueAtTime(.3,t+.075);g.linearRampToValueAtTime(0,t+.1)}
 horn(v){const g=this.hornV.g,t=this.c.currentTime;g.cancelScheduledValues(t);g.setTargetAtTime(v?.34:0,t,v?.012:.03)}
 start(){[[523,0],[784,.13],[1047,.26]].forEach(([f,a])=>{this.tone(f,.14,.55,a);this.tone(f*2,.03,.3,a)});this.clunk(.05);this.clunk(.2)}
 plug(){this.latch();this.clunk(.45);this.clunk(.62);this.chirp(.95)}
 unplug(){this.clunk();this.latch(.18)}
 done(){this.clunk();this.tone(784,.12,.4,.1);this.tone(1047,.12,.6,.28)}
};
/* ---------- background music: an original, slow night-drive loop, written out as notes ---------- */
const CHORDS=[[45,[57,60,64,67]],[41,[57,60,64,65]],[48,[55,60,64,67]],[43,[55,59,62,69]],[45,[57,60,64,71]],[50,[57,60,65,69]],[41,[57,60,65,67]],[43,[55,60,62,67]]];
const TUNE={0:76,6:74,10:72,16:72,22:69,32:67,38:72,42:74,48:71,64:76,70:79,74:76,80:77,86:76,90:74,96:72,102:69,112:74};
window.BoltMusic=class{
 constructor(s){const c=this.c=s.c;this.s=s;this.on=false;this.bus=c.createGain();this.bus.gain.value=0;this.bus.connect(s.lim);
  this.echo=c.createDelay(1);this.echo.delayTime.value=.5625;const fb=c.createGain(),wet=c.createGain();fb.gain.value=.36;wet.gain.value=.3;this.echo.connect(fb);fb.connect(this.echo);this.echo.connect(wet);wet.connect(this.bus);this.step=0}
 enable(v){const t=this.c.currentTime;this.on=v;this.bus.gain.cancelScheduledValues(t);this.bus.gain.setTargetAtTime(v?.18:0,t,v?.5:.12);clearInterval(this.timer);if(v){this.c.resume();this.next=t+.1;this.timer=setInterval(()=>this.fill(),90);this.fill()}}
 fill(to=this.c.currentTime+.45){while(this.next<to){this.play(this.step,this.next);this.step=(this.step+1)%128;this.next+=60/80/4}}
 note(m,t,d,peak,type,cut,echo,a=.01){const c=this.c,o=c.createOscillator(),f=c.createBiquadFilter(),g=c.createGain();o.type=type;o.frequency.value=440*2**((m-69)/12);f.type='lowpass';f.frequency.value=cut;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.setTargetAtTime(0,t+Math.max(a,d*.5),d*.22);o.connect(f);f.connect(g);g.connect(this.bus);if(echo)g.connect(this.echo);o.start(t);o.stop(t+d*2)}
 hit(t,f,q,peak,d){const c=this.c,n=c.createBufferSource(),b=c.createBiquadFilter(),g=c.createGain();n.buffer=this.s.noiseBuf;b.type='bandpass';b.frequency.value=f;b.Q.value=q;g.gain.setValueAtTime(peak,t);g.gain.exponentialRampToValueAtTime(.0005,t+d);n.connect(b);b.connect(g);g.connect(this.bus);n.start(t,Math.random()*2);n.stop(t+d)}
 play(i,t){const[b,ch]=CHORDS[i>>4],k=i%16;
  if(k===0)ch.forEach((m,j)=>{this.note(m,t,3.2,.055,'sawtooth',620+j*60,0,.7);this.note(m+.07,t,3.2,.05,'triangle',1200,0,.7)});
  if(k===0||k===7||k===10)this.note(b,t,k?.35:.7,.3,'triangle',420);
  if(k%2===0)this.note(ch[[0,2,1,3,2,1,3,2][k/2]]+12,t,.28,.045,'triangle',2400,1);
  if(TUNE[i])this.note(TUNE[i],t,.9,.1,'sine',3000,1,.03);
  if(k===0||k===8){const o=this.c.createOscillator(),g=this.c.createGain();o.frequency.setValueAtTime(115,t);o.frequency.exponentialRampToValueAtTime(44,t+.12);g.gain.setValueAtTime(.34,t);g.gain.exponentialRampToValueAtTime(.0005,t+.26);o.connect(g);g.connect(this.bus);o.start(t);o.stop(t+.3)}
  if(k===4||k===12)this.hit(t,1700,.8,.12,.14);if(k%4===2)this.hit(t,7500,1.2,.06,.05)}
};
/* The Sound and Music buttons. Sound is on unless you turn it off; music waits to be asked. Your choice
   carries over between the two pages. Most browsers hold audio until a tap or key press, so it starts on the first one,
   or right away where the browser allows it. The buttons show what is really playing. */
window.boltAudio=(sb,mb,make)=>{let s=null,m=null;const keep=(k,v)=>{try{localStorage.setItem('bolt-'+k,v?1:0)}catch{}},kept=k=>{let v=null;try{v=localStorage.getItem('bolt-'+k)}catch{}return v===null?k==='sound':v==='1'};
 const mark=(b,n,v)=>{b.setAttribute('aria-pressed',v);b.title=n+(v?' is on':' is off')};
 const get=()=>{if(!s){s=new window.BoltSound();m=new window.BoltMusic(s);document.addEventListener('visibilitychange',()=>document.hidden?s.c.suspend():(s.on||m.on)&&s.c.resume())}return s};
 const api={get s(){return s},get m(){return m},on(v){get();const was=s.on;s.enable(v);mark(sb,'Sound',v);keep('sound',v);if(v&&!was)make(s)},music(v){get();m.enable(v);mark(mb,'Music',v);keep('music',v)}};
 sb.addEventListener('click',()=>api.on(!s?.on));mb.addEventListener('click',()=>api.music(!m?.on));mark(sb,'Sound',false);mark(mb,'Music',false);
 if(kept('sound')||kept('music')){const ev=['pointerup','click','keydown'];let waiting=true;
  const go=e=>{if(!waiting)return;waiting=false;ev.forEach(x=>removeEventListener(x,go,true));const hit=q=>e?.target.closest?.(q);if(kept('sound')&&!hit('#sound'))api.on(true);if(kept('music')&&!hit('#music'))api.music(true)};
  ev.forEach(x=>addEventListener(x,go,true));const c=get().c,ok=()=>c.state==='running'&&go();c.addEventListener('statechange',ok);setTimeout(ok)}
 return api};
