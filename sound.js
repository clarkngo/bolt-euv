/* Bolt EUV sounds, synthesized live with Web Audio. Nothing here is a recording.
   set(state) shapes the steady sounds every frame; the other methods are one-shots. */
window.BoltSound=class{
 constructor(ctx){
  const c=this.c=ctx||new(window.AudioContext||window.webkitAudioContext)();
  this.on=false;
  const lim=c.createDynamicsCompressor();lim.threshold.value=-14;lim.ratio.value=8;lim.connect(c.destination);
  this.out=c.createGain();this.out.gain.value=0;this.out.connect(lim);
  const n=c.sampleRate*3,b=this.noiseBuf=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);let s=7;for(let i=0;i<n;i++){s=(s*16807)%2147483647;d[i]=s/1073741823.5-1}
  // soften the loop point so the noise doesn't tick every three seconds
  const f=2000;for(let i=0;i<f;i++){const t=i/f;d[n-f+i]=d[n-f+i]*(1-t)+d[i]*t}
  const lp=(v,q=.7)=>this.flt('lowpass',v,q),bp=(v,q)=>this.flt('bandpass',v,q);
  // motor: a low electrical tone, its octave, and the thin whine of the gears
  this.motor=this.voice([['triangle',1,1],['sine',2,.5]],lp(1400));
  this.gear=this.voice([['sine',1,1],['sine',1.5,.35]],lp(5200));
  // pedestrian hum: a soft chord with a slow beat
  this.hum=this.voice([['sine',1,1],['sine',1.503,.7],['triangle',2.01,.35],['sine',3.02,.16]],lp(1500));
  this.road=this.noise(lp(320));this.wind=this.noise(bp(900,.5));this.rub=this.noise(bp(2100,1.4));this.air=this.noise(bp(620,.6));this.fan=this.noise(bp(1100,1.1));
  this.charge=this.voice([['sine',1,1],['sine',2,.5],['sine',4,.12]],lp(700));this.charge.f.value=120;
  this.hornV=this.voice([['sawtooth',1,.6],['sawtooth',1.26,.6],['square',1.003,.2]],bp(1250,.55));this.hornV.f.value=415;
 }
 flt(t,f,q){const x=this.c.createBiquadFilter();x.type=t;x.frequency.value=f;x.Q.value=q;return x}
 wrap(fl){const g=this.c.createGain();g.gain.value=0;fl.connect(g);g.connect(this.out);return g}
 voice(parts,fl){const c=this.c,f=c.createConstantSource();f.offset.value=100;f.start();
  for(const[type,mul,lv]of parts){const o=c.createOscillator(),m=c.createGain(),g=c.createGain();o.type=type;o.frequency.value=0;m.gain.value=mul;f.connect(m);m.connect(o.frequency);g.gain.value=lv;o.connect(g);g.connect(fl);o.start()}
  return{g:this.wrap(fl).gain,f:f.offset,fl}}
 noise(fl){const s=this.c.createBufferSource();s.buffer=this.noiseBuf;s.loop=true;s.start(0,Math.random()*2);s.connect(fl);return{g:this.wrap(fl).gain,fl}}
 enable(v){this.on=v;if(v)this.c.resume();this.out.gain.setTargetAtTime(v?.9:0,this.c.currentTime,.04)}
 /* v: m/s, pm: motor kW (negative = regen), pfr: brake heat kW, pin: charging kW, dc: fast charging, air: climate kW, quiet: mute driving sounds */
 set({v=0,pm=0,pfr=0,pin=0,dc=false,air=0,quiet=false}){
  const t=this.c.currentTime,to=(p,x,k=.07)=>p.setTargetAtTime(x,t,k),go=!quiet&&v>.15?1:0,load=Math.min(1,Math.abs(pm)/70),mph=v*2.237;
  const rev=v/(2*Math.PI*.323)*7.05; // motor turns per second through the 7.05:1 gear
  to(this.motor.f,40+rev*4);to(this.motor.g,go*(.012+.1*load));
  to(this.gear.f,60+rev*(pm<-.3?15.5:17));to(this.gear.g,go*(.003+.022*load)*Math.min(1,v/4));
  to(this.hum.f,172+mph*3.2);to(this.hum.g,go*.07*Math.min(1,v/.8)*Math.max(0,Math.min(1,(16-mph)/3)),.12);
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
/* a tab you can't see should be quiet */
window.boltSoundToggle=(btn,make)=>{let s=null;const api={get s(){return s},on(v){if(!s){s=new window.BoltSound();document.addEventListener('visibilitychange',()=>document.hidden?s.c.suspend():s.on&&s.c.resume())}
  const was=s.on;s.enable(v);btn.textContent=v?'Sound on':'Sound off';btn.setAttribute('aria-pressed',v);if(v&&!was)make(s)}};
 btn.addEventListener('click',()=>api.on(!(s&&s.on)));return api};
