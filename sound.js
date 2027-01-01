/* Bolt EUV sounds, synthesized live with Web Audio. Nothing here is a recording.
   set(state) shapes the steady sounds every frame; the other methods are one-shots. */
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
  this.ship=this.spaceship();
  this.road=this.noise(lp(320));this.wind=this.noise(bp(900,.5));this.rub=this.noise(bp(2100,1.4));this.air=this.noise(bp(620,.6));this.fan=this.noise(bp(1100,1.1));
  this.charge=this.voice([['sine',1,1],['sine',2,.5],['sine',4,.12]],lp(700));this.charge.f.value=120;
  this.hornV=this.voice([['sawtooth',1,.6],['sawtooth',1.26,.6],['square',1.003,.2]],bp(1250,.55));this.hornV.f.value=415;
 }
 flt(t,f,q){const x=this.c.createBiquadFilter();x.type=t;x.frequency.value=f;x.Q.value=q;return x}
 wrap(fl){const g=this.c.createGain();g.gain.value=0;fl.connect(g);g.connect(this.out);return g}
 voice(parts,fl){const c=this.c,f=c.createConstantSource();f.offset.value=100;f.start();
  for(const[type,mul,lv]of parts){const o=c.createOscillator(),m=c.createGain(),g=c.createGain();o.type=type;o.frequency.value=0;m.gain.value=mul;f.connect(m);m.connect(o.frequency);g.gain.value=lv;o.connect(g);g.connect(fl);o.start()}
  return{g:this.wrap(fl).gain,f:f.offset,fl}}
 /* A hovering sci-fi chord: detuned pairs that drift against each other, a slow sweep, breathy air and a long echo. */
 spaceship(){const c=this.c,mix=c.createGain(),lfo=(hz,depth,p)=>{const o=c.createOscillator(),g=c.createGain();o.frequency.value=hz;g.gain.value=depth;o.connect(g);g.connect(p);o.start()};
  [[220,.5,.11],[221.1,.5,.17],[329.6,.42,.13],[331,.36,.23],[440,.3,.19],[554.4,.24,.29],[556.5,.2,.16],[659.3,.16,.37],[880,.1,.31],[1108.7,.06,.43]].forEach(([f,l,r],i)=>{const o=c.createOscillator(),g=c.createGain();o.type=i<2?'triangle':'sine';o.frequency.value=f;g.gain.value=l*.7;lfo(r,l*.3,g.gain);lfo(.55,f*.0018,o.frequency);o.connect(g);g.connect(mix);o.start()});
  const a=c.createBufferSource(),ab=this.flt('bandpass',990,7),ag=c.createGain();a.buffer=this.noiseBuf;a.loop=true;ag.gain.value=.3;a.connect(ab);ab.connect(ag);ag.connect(mix);a.start();lfo(.21,260,ab.frequency);
  const n1=this.flt('notch',520,1.1),n2=this.flt('notch',300,1.3);lfo(.16,230,n1.frequency);lfo(.11,90,n2.frequency);mix.connect(n1);n1.connect(n2);
  const len=c.sampleRate*2.2,ir=c.createBuffer(2,len,c.sampleRate);for(let k=0;k<2;k++){const d=ir.getChannelData(k);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.6)}
  const cv=this.verb=c.createConvolver(),wet=c.createGain(),g=c.createGain();cv.buffer=ir;wet.gain.value=.55;g.gain.value=0;n2.connect(g);n2.connect(cv);cv.connect(wet);wet.connect(g);g.connect(this.out);return g.gain}
 noise(fl){const s=this.c.createBufferSource();s.buffer=this.noiseBuf;s.loop=true;s.start(0,Math.random()*2);s.connect(fl);return{g:this.wrap(fl).gain,fl}}
 enable(v){this.on=v;if(v)this.c.resume();this.out.gain.setTargetAtTime(v?.9:0,this.c.currentTime,.04)}
 /* v: m/s, pfr: brake heat kW, pin: charging kW, dc: fast charging, air: climate kW, quiet: mute driving sounds */
 set({v=0,pfr=0,pin=0,dc=false,air=0,quiet=false}){
  const t=this.c.currentTime,to=(p,x,k=.07)=>p.setTargetAtTime(x,t,k),go=!quiet&&v>.15?1:0,mph=v*2.237;
  // the spaceship hum: always the same pitch. Only its loudness changes, and it is gone by 20 mph
  to(this.ship,go*Math.min(1,.45+v/5)*.3*Math.max(0,Math.min(1,(20-mph)/5)),.25);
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
 enable(v){const t=this.c.currentTime;this.on=v;this.bus.gain.cancelScheduledValues(t);this.bus.gain.setTargetAtTime(v?.5:0,t,v?.5:.12);clearInterval(this.timer);if(v){this.c.resume();this.next=t+.1;this.timer=setInterval(()=>this.fill(),90);this.fill()}}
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
/* The Sound and Music buttons. Your choice carries over between the two pages; browsers only allow
   audio after a tap or key press, so a remembered choice starts on the first one. */
window.boltAudio=(sb,mb,make)=>{let s=null,m=null;const keep=(k,v)=>{try{localStorage.setItem('bolt-'+k,v?1:0)}catch{}},kept=k=>{try{return localStorage.getItem('bolt-'+k)==='1'}catch{return false}};
 const mark=(b,n,v)=>{b.setAttribute('aria-pressed',v);b.title=n+(v?' is on':' is off')};
 const get=()=>{if(!s){s=new window.BoltSound();m=new window.BoltMusic(s);document.addEventListener('visibilitychange',()=>document.hidden?s.c.suspend():(s.on||m.on)&&s.c.resume())}return s};
 const api={get s(){return s},get m(){return m},on(v){get();const was=s.on;s.enable(v);mark(sb,'Sound',v);keep('sound',v);if(v&&!was)make(s)},music(v){get();m.enable(v);mark(mb,'Music',v);keep('music',v)}};
 sb.addEventListener('click',()=>api.on(!s?.on));mb.addEventListener('click',()=>api.music(!m?.on));mark(sb,'Sound',false);mark(mb,'Music',false);
 if(kept('sound')||kept('music')){const ev=['click','keydown'],go=e=>{ev.forEach(x=>removeEventListener(x,go,true));if(e.target.closest?.('#sound,#music'))return;if(kept('sound'))api.on(true);if(kept('music'))api.music(true)};ev.forEach(x=>addEventListener(x,go,true))}
 return api};
