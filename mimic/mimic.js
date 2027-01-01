(()=>{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const svg=$('#scene'),fx=(v,d=1)=>{const t=Number(v).toFixed(d);return /^-0(\.0*)?$/.test(t)?t.slice(1):t};
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lin=(x,a,b)=>clamp((x-a)/(b-a));
const hms=t=>{t=Math.floor(t);return Math.floor(t/3600)+':'+String(Math.floor(t/60)%60).padStart(2,'0')+':'+String(t%60).padStart(2,'0')};
const F=c=>c*9/5+32,Cc=f=>(f-32)*5/9,MPH=2.23694;
/* car metres -> drawing: 250 px to a metre, nose on the left, road at y = 462 */
const X=x=>90+(x+2.15)*250,Y=y=>462-y*250;
const pts=a=>a.map(([x,y])=>`${X(x).toFixed(1)},${Y(y).toFixed(1)}`);
function spline(a){const p=a.map(([x,y])=>[X(x),Y(y)]);let d=`M${p[0].map(v=>v.toFixed(1))}`;for(let i=0;i<p.length-1;i++){const q=p[Math.max(0,i-1)],r=p[i],s=p[i+1],t=p[Math.min(p.length-1,i+2)];d+=` C${(r[0]+(s[0]-q[0])/6).toFixed(1)},${(r[1]+(s[1]-q[1])/6).toFixed(1)} ${(s[0]-(t[0]-r[0])/6).toFixed(1)},${(s[1]-(t[1]-r[1])/6).toFixed(1)} ${s[0].toFixed(1)},${s[1].toFixed(1)}`}return d}

/* ---------- drawing helpers ---------- */
const tag=(x,y,t,a)=>`<text class="sc-tag tl" x="${x}" y="${y}"${a?` style="text-anchor:${a}"`:''}>${t}</text>`;
const ltag=(x,y,t,a='middle')=>`<text class="sc-light tl" x="${x}" y="${y}" style="fill:#c9d4dc;text-anchor:${a}">${t}</text>`;
const disp=(id,x,y,w,t)=>`<rect class="sc-disp" x="${x}" y="${y}" width="${w}" height="17" rx="3"/><text class="sc-dtxt" id="${id}" x="${x+w/2}" y="${y+9}">${t}</text>`;
const dev=(id,name,inner)=>`<g class="dev" data-dev="${id}" tabindex="0" role="button" aria-label="${name}">${inner}</g>`;
const unit=(x,y,w,h,f='url(#gSteel)')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="${f}" stroke="#56626c" stroke-width="1.5"/>`;
const fins=(x,y,w,n)=>[...Array(n)].map((_,i)=>`<line x1="${x}" x2="${x+w}" y1="${y+i*5}" y2="${y+i*5}" stroke="#7b8894"/>`).join('');
const led=(id,x,y)=>`<circle id="led-${id}" cx="${x}" cy="${y}" r="3.2" fill="#5a6470"/>`;
const pump=(id,x,y,l)=>dev(id,'Coolant pump '+l,`<rect x="${x+13}" y="${y-10}" width="28" height="20" rx="4" fill="url(#gMotor)" stroke="#2b343c"/><circle cx="${x}" cy="${y}" r="15" fill="url(#gSteel)" stroke="#56626c" stroke-width="1.5"/><g id="imp-${id}" data-c="${x} ${y}">${[0,1,2,3,4].map(i=>`<path d="M${x},${y} q5,-4 10,-1" stroke="#2b343c" stroke-width="2" fill="none" transform="rotate(${i*72} ${x} ${y})"/>`).join('')}</g>${led(id,x+27,y-15)}${ltag(x,y+29,l)}`);
const loop=(x)=>`M${x+14},560 H${x+316} Q${x+330},560 ${x+330},574 V676 Q${x+330},690 ${x+316},690 H${x+14} Q${x},690 ${x},676 V574 Q${x},560 ${x+14},560 Z`;
const wheel=(id,x)=>`<g id="w-${id}"><circle cx="${x}" cy="381" r="72" fill="none" stroke="#1d2024" stroke-width="18" opacity=".93"/><circle cx="${x}" cy="381" r="60" fill="#cfd6db" fill-opacity=".22" stroke="#aab3ba" stroke-width="4"/><g id="sp-${id}">${[0,1,2,3,4].map(i=>[-9,9].map(a=>`<line x1="${x}" y1="381" x2="${x}" y2="322" stroke="#b6bec5" stroke-width="5" stroke-opacity=".5" transform="rotate(${i*72+a} ${x} 381)"/>`).join('')).join('')}</g></g>`;

/* ---------- lines: id, path, class, colour, signed flow ---------- */
const HV='#ef7d1a',GRN='#2fae6b',BLU='#3b8fd6';
const PIPES=[
 ['pk','M468,385 H405 V326','',()=>S.pb<-.2?(S.plug?BLU:GRN):HV,()=>S.pb],
 ['inv','M405,296 V272 H372','',()=>S.pm<-.1?GRN:HV,()=>S.pm],
 ['mot','M330,300 V322 Q330,338 314,352','',()=>S.pm<-.1?GRN:HV,()=>S.pm],
 ['ac','M396,230 H253 V244','thin',()=>BLU,()=>S.plug===1||S.plug===2?S.pin:0],
 ['dc','M412,242 V296','',()=>BLU,()=>S.plug===3?S.pin:0],
 ['obc','M253,300 V311 H385','thin',()=>S.plug?BLU:HV,()=>S.plug===1||S.plug===2?S.pin:0],
 ['apm','M385,317 H210 V271 H200','thin',()=>HV,()=>S.p12],
 ['lv','M165,290 V300','thin',()=>'#c23b3b',()=>S.p12],
 ['cmp','M210,317 V375 H183','thin',()=>HV,()=>S.pac+S.pch],
 ['bh','M405,385 V625 H410','thin',()=>HV,()=>S.pbh],
 ['hh','M405,500 H985 V542','thin',()=>HV,()=>S.pch2],
 ['l1',loop(40),'',()=>heat(S.te),()=>S.p1?3:0],
 ['l2',loop(430),'',()=>heat(S.tb),()=>S.p2?3:0],
 ['l3',loop(820),'',()=>heat(S.th),()=>S.p3?3:0],
];
const mix=(a,b,f)=>{const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),A=p(a),B=p(b);f=clamp(f);return`rgb(${A.map((v,i)=>Math.round(v+(B[i]-v)*f)).join(',')})`};
const heat=t=>t<20?mix('#4a8fd0','#4fa6a0',lin(t,-12,20)):t<40?mix('#4fa6a0','#d9a441',lin(t,20,40)):mix('#d9a441','#cf4a36',lin(t,40,65));
const R={};

function build(){
 const body=[[-2.03,.22],[-2.12,.3],[-2.15,.5],[-2.14,.68],[-2.06,.84],[-1.66,1.0],[-1.17,1.085],[-.72,1.34],[-.24,1.55],[.2,1.6],[.7,1.605],[1.3,1.575],[1.66,1.53],[1.84,1.485]];
 const back=[[1.86,1.44],[1.95,1.27],[2.05,1.1],[2.09,.95],[2.105,.75],[2.14,.58],[2.14,.42],[2.1,.28],[2.03,.22]];
 const aR=.37,ax=[1.345,-1.33];
 const under=ax.map(c=>`L${X(c+aR)},${Y(.22)} V${Y(.325)} A${aR*250},${aR*250} 0 0 0 ${X(c-aR)},${Y(.325)} V${Y(.22)}`).join(' ');
 const shellD=spline(body)+' L'+pts(back)[0]+spline(back).replace(/^M[^ ]+/,'')+' '+under+' Z';
 const cabin=[[-1.0,1.035],[-.68,1.3],[-.22,1.49],[.2,1.54],[.7,1.545],[1.3,1.515],[1.68,1.46]];
 const cabD=spline(cabin)+` L${pts([[1.84,1.27]])} L${pts([[1.98,1.06]])} L${pts([[2.02,.7]])} L${pts([[1.72,.66]])} L${pts([[1.18,.66]])} L918,318 H790 V345 H440 L${pts([[-.93,.95]])} Z`;
 const hoodD=spline([[-2.05,.6],[-2.0,.8],[-1.62,.945],[-1.2,1.02],[-.97,1.02]])+` L${X(-.86)},345 L${X(-.86)},395 H${X(-2.05)} Z`;
 const cells=[...Array(32)].map((_,i)=>{const col=i<26,x=472+(col?i*12.25:0);return col?`<rect class="cell" x="${x.toFixed(1)}" y="371" width="9.6" height="42" rx="1.5"/>`:''}).join('')+[...Array(10)].map((_,i)=>`<rect class="cell" x="${(794+i*12.2).toFixed(1)}" y="371" width="9.6" height="42" rx="1.5"/><rect class="cell" x="${(794+i*12.2).toFixed(1)}" y="325" width="9.6" height="40" rx="1.5"/>`).join('');
 const seat=(x,y)=>`<path d="M${x-44},${y} q-4,-20 14,-20 h50 l16,-84 q4,-14 16,-10 q10,3 7,16 l-19,92 q-2,6 -9,6 z" fill="#59656f" stroke="#3b4650"/><rect x="${x+38}" y="${y-136}" width="17" height="27" rx="7" fill="#59656f" stroke="#3b4650" transform="rotate(12 ${x+46} ${y-122})"/>`;
 svg.innerHTML=`<defs>
  <linearGradient id="gSteel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1f4f6"/><stop offset=".55" stop-color="#c4cdd5"/><stop offset="1" stop-color="#8f9ba7"/></linearGradient>
  <linearGradient id="gMotor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5d7f9e"/><stop offset="1" stop-color="#2f4a63"/></linearGradient>
  <linearGradient id="gBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#f6f8f9"/><stop offset="1" stop-color="#d5dde2"/></linearGradient>
  <linearGradient id="gGlass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c3d9e4"/><stop offset="1" stop-color="#e3edf1"/></linearGradient>
  <pattern id="gGrate" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#56626c"/><path d="M0 4h8" stroke="#8b97a2" stroke-width="2"/></pattern>
  <pattern id="gFin" width="5" height="6" patternUnits="userSpaceOnUse"><rect width="5" height="6" fill="#cfd8df"/><path d="M0 0v6" stroke="#7f8c97" stroke-width="1.6"/></pattern>
  <clipPath id="sky"><rect width="1200" height="462"/></clipPath></defs>
 <rect id="skyR" width="1200" height="462" fill="#c5dbe6"/>
 <g clip-path="url(#sky)"><g id="far"></g><g id="near"></g><g id="snow" opacity="0">${[...Array(50)].map((_,i)=>`<circle cx="${i*97%1200}" cy="${i*61%462}" r="${1.6+i%3*.7}" fill="#fff"/>`).join('')}</g></g>
 <rect y="462" width="1200" height="8" fill="#59636b"/><g id="dash">${[...Array(16)].map((_,i)=>`<rect x="${i*80}" y="464.5" width="40" height="3" fill="#dfe5e8"/>`).join('')}</g>
 <rect y="470" width="1200" height="260" fill="#33404a"/><rect y="470" width="1200" height="12" fill="url(#gGrate)" opacity=".55"/>
 ${[['POWER ELECTRONICS LOOP',205],['BATTERY LOOP',595],['CABIN HEAT LOOP',985]].map(([t,x])=>`<text class="sc-light" x="${x}" y="${x===985?520:526}" style="fill:#9fb0bd;${x===985?'text-anchor:start;':''}" ${x===985?'dx="12"':''}>${t}</text>`).join('')}
 <g id="post">${dev('EVSE','Charging station',`<rect x="14" y="196" width="52" height="266" rx="7" fill="#e9eef1" stroke="#56626c" stroke-width="1.5"/><rect x="14" y="196" width="52" height="40" rx="7" fill="#12586b"/><path d="M43,202 33,217 h7 l-3,12 11,-16 h-7 z" fill="#fff"/>${disp('dPost',17,246,46,'0 kW')}<circle cx="40" cy="290" r="10" fill="#33404a"/>${tag(40,188,'CHARGER')}`)}</g>
 <path d="${shellD}" fill="url(#gBody)" stroke="#7c8993" stroke-width="2"/>
 <path d="${hoodD}" fill="#dbe3e8" stroke="#b3bfc7"/><path d="${cabD}" fill="url(#gGlass)" stroke="#aebbc4"/>
 <path d="M${X(-.42)},${Y(1.40)} L${X(-.5)},345" stroke="#c6d1d8" stroke-width="2" fill="none" opacity=".0"/>
 <rect x="${X(.3)}" y="${Y(1.545)}" width="9" height="${345-Y(1.545)}" fill="#f4f6f7" stroke="#b9c4cb"/>
 <path d="M${X(-2.13)},${Y(.34)} L${X(-2.06)},${Y(.22)} H${X(-1.7)} V${Y(.34)} Z M${X(-.96)},${Y(.34)} V${Y(.22)} H${X(.975)} V${Y(.34)} Z M${X(1.715)},${Y(.55)} V${Y(.22)} H${X(2.03)} L${X(2.095)},${Y(.28)} L${X(2.137)},${Y(.42)} L${X(2.137)},${Y(.55)} Z" fill="#24292e"/>
 <path d="M${pts([[-2.09,.79]])} L${pts([[-1.78,.89]])} L${pts([[-1.82,.84]])} L${pts([[-2.11,.74]])} Z" fill="#15191c"/><path id="lampF" d="M${pts([[-2.07,.785]])} L${pts([[-1.83,.865]])}" stroke="#fff" stroke-width="3"/>
 <path id="lampR" d="M${pts([[2.085,1.06]])} L${pts([[1.9,1.03]])} L${pts([[1.9,.98]])} L${pts([[2.1,.99]])} Z" fill="#8f1a20" stroke="#5a0d12"/>
 ${seat(545,345)}${seat(842,318)}
 <g fill="#8296a3"><circle cx="566" cy="188" r="19"/><path d="M530,318 q-4,-96 32,-108 q30,4 30,40 l-10,70 z"/><path d="M548,232 L462,246 l2,10 L556,256 z"/></g>
 <path d="M${X(-.97)},${Y(1.0)} h48 q14,2 12,16 l-10,34 h-46 z" fill="#4b5762" stroke="#2b343c"/><ellipse cx="462" cy="250" rx="5" ry="25" fill="none" stroke="#24313c" stroke-width="5" transform="rotate(20 462 250)"/>
 ${dev('BATT','High-voltage battery',`<path d="M465,420 V364 H790 V318 H920 V420 Z" fill="#8d99a3" stroke="#46525c" stroke-width="3" stroke-linejoin="round"/>${cells}<rect x="466" y="345" width="322" height="17" fill="#b9c4cb"/>`)}
 <g id="pipes"></g>
 ${dev('RAD','Radiators',`<rect x="106" y="296" width="13" height="104" rx="2" fill="url(#gFin)" stroke="#56626c"/>${tag(96,440,'RADIATORS','start')}`)}
 ${dev('APM','12-volt converter',unit(130,252,70,38)+fins(136,275,58,3)+`<text class="sc-onbody" x="165" y="267">DC-DC</text>`)}
 ${dev('LV','12-volt battery',unit(130,300,70,38,'#333d46')+`<rect x="139" y="296" width="9" height="5" fill="#c23b3b"/><rect x="182" y="296" width="9" height="5" fill="#8f9ba7"/><text id="dLV" class="sc-dtxt" x="165" y="320">12.6 V</text>`)}
 ${dev('CMP','Air-conditioning compressor',`<circle cx="165" cy="375" r="17" fill="url(#gSteel)" stroke="#56626c" stroke-width="1.5"/><g id="imp-CMP" data-c="165 375"><path d="M155,375 h20 M165,365 v20" stroke="#2b343c" stroke-width="2.5"/></g><text class="sc-onbody tl" x="146" y="360" style="font-size:9px;text-anchor:end">A/C</text>`)}
 ${wheel('f',295)}${wheel('r',964)}
 ${dev('MOT','Drive motor and gearbox',`<circle cx="295" cy="381" r="37" fill="url(#gMotor)" stroke="#2b343c" stroke-width="2"/><circle cx="295" cy="381" r="28" fill="#c4cdd5"/><g id="rot" data-c="295 381">${[0,1,2,3,4,5,6,7].map(i=>`<rect x="291" y="356" width="8" height="12" rx="2" fill="${i%2?'#b3423a':'#2c6fb3'}" transform="rotate(${i*45} 295 381)"/>`).join('')}</g><circle cx="295" cy="381" r="8" fill="#56626c"/>${disp('dMot',262,426,66,'0 kW')}`)}
 ${dev('INV','Power inverter',unit(292,244,80,56)+fins(300,286,64,3)+disp('dInv',298,264,68,'0 V')+`<text class="sc-onbody" x="332" y="257">INVERTER</text>`)}
 ${dev('OBC','On-board charger',unit(222,244,62,56)+fins(228,286,50,3)+`<text class="sc-onbody" x="253" y="257" style="font-size:9px">CHARGER</text>`+led('OBC',253,272))}
 ${dev('HVJ','High-voltage junction',unit(385,296,40,30,'#f08a2c')+`<path d="M407,300 l-7,12 h5 l-2,10 8,-13 h-5 z" fill="#3a1d00"/>`)}
 ${dev('PORT','Charge port',`<circle cx="405" cy="231" r="13" fill="#24313c" stroke="#56626c" stroke-width="2"/><circle cx="405" cy="227" r="4.5" fill="#ef7d1a"/><circle cx="400.5" cy="236" r="2.3" fill="#ef7d1a"/><circle cx="409.5" cy="236" r="2.3" fill="#ef7d1a"/>`)}
 <path id="cable" d="M52,290 C60,120 210,110 300,150 S405,170 405,222" fill="none" stroke="#24292e" stroke-width="7" stroke-linecap="round"/><path id="cableF" d="M52,290 C60,120 210,110 300,150 S405,170 405,222" fill="none" stroke="#7cc4ff" stroke-width="2.4" stroke-dasharray="5 11" stroke-linecap="round"/>
 ${dev('DASH','Driver display',disp('dRange',474,226,66,'— mi')+`<text class="sc-truth truthonly" id="dTrue" x="507" y="258" style="text-anchor:middle;stroke:#e3edf1;stroke-width:4px;paint-order:stroke">true —</text>`+tag(507,220,'RANGE'))}
 ${dev('CAB','Cabin',disp('dCab',650,108,64,'70°F')+tag(682,102,'CABIN'))}
 ${dev('BMS','Battery readings',disp('dSoc',600,425,60,'80%')+disp('dTb',666,425,60,'65°F')+disp('dPb',732,425,70,'0 kW'))}
 <text class="sc-name tl" x="540" y="438" style="fill:#2b3d4b;text-anchor:middle;font-weight:600">BATTERY</text>
 <g id="air" opacity="0" fill="none" stroke-width="3" stroke-linecap="round"><path d="M470,205 q20,-22 44,-10 t44,-10"/><path d="M470,218 q24,-14 44,-2"/></g>
 <g id="brk" opacity="0">${[295,964].map(x=>`<circle cx="${x}" cy="381" r="48" fill="none" stroke="#e2482f" stroke-width="7" stroke-dasharray="26 12"/>`).join('')}<text class="sc-truth" x="964" y="290" style="text-anchor:middle">BRAKE HEAT</text></g>

 ${dev('PLT','Electronics cold plates',unit(120,542,170,36)+`<text class="sc-onbody" x="205" y="564">INVERTER · MOTOR · CHARGER</text>`.replace('class="sc-onbody"','class="sc-onbody" style="font-size:8.500px"'))}
 ${dev('RAD','Electronics radiator',`<rect x="20" y="590" width="40" height="70" rx="4" fill="url(#gFin)" stroke="#56626c" stroke-width="1.5"/>${ltag(68,628,'RADIATOR','start')}`)}
 ${dev('TK','Coolant tank',`<rect x="352" y="600" width="36" height="44" rx="7" fill="#e9b27a" fill-opacity=".85" stroke="#56626c"/>${ltag(346,626,'TANK','end')}`)}${disp('dTe',172,616,66,'65°F')}${pump('P1',205,690,'PUMP 1')}
 ${dev('BPL','Battery coolant plates',unit(510,542,170,36)+`<text class="sc-onbody" x="595" y="564">PLATES UNDER THE CELLS</text>`)}
 ${dev('BH','Battery heater',unit(410,600,44,50)+`<path id="coilB" d="M418,640 v-28 l7,28 v-28 l7,28 v-28 l7,28 v-28" fill="none" stroke="#7b8894" stroke-width="2.5"/>${ltag(460,628,'HEATER','start')}`)}
 ${dev('CHL','Battery chiller',unit(738,600,44,50)+`<path id="flake" d="M760,610 v30 M747,617 l26,16 M773,617 l-26,16" stroke="#7b8894" stroke-width="2.5"/>${ltag(732,628,'CHILLER','end')}`)}${disp('dTp',562,616,66,'65°F')}${pump('P2',595,690,'PUMP 2')}
 ${dev('HH','Cabin heater',unit(925,542,120,36)+`<path id="coilC" d="M935,570 l6,-18 6,18 6,-18 6,18 6,-18" fill="none" stroke="#7b8894" stroke-width="2.5"/><text class="sc-onbody" x="1003" y="564">HEATER</text>`)}
 ${dev('TK','Coolant tank',`<rect x="802" y="600" width="36" height="44" rx="7" fill="#e9b27a" fill-opacity=".85" stroke="#56626c"/>${ltag(844,626,'TANK','start')}`)}
 ${dev('HC','Heater core',`<rect x="1130" y="590" width="40" height="70" rx="4" fill="url(#gFin)" stroke="#56626c" stroke-width="1.5"/>${ltag(1122,620,'HEATER CORE','end')}${ltag(1122,634,'(behind the dash)','end')}`)}${disp('dTh',952,650,66,'65°F')}${pump('P3',985,690,'PUMP 3')}`;
 $('#pipes').innerHTML=PIPES.map(([id,d,c])=>`<path class="sc-pipe ${c}" id="p-${id}" d="${d}"/><path class="sc-flow ${c}" id="f-${id}" d="${d}"/>`).join('');
 const tree=(x,h,c)=>`<path d="M${x},462 v-${h*.25} M${x-h*.28},${462-h*.2} L${x},${462-h} L${x+h*.28},${462-h*.2} Z" fill="${c}" stroke="${c}" stroke-width="5"/>`;
 $('#far').innerHTML=[0,1].map(k=>`<path transform="translate(${k*1200})" d="M0,462 V330 L140,250 L260,330 L420,215 L560,320 L700,270 L860,345 L1010,235 L1200,330 V462 Z" fill="#a9c4d1"/>`).join('');
 $('#near').innerHTML=[0,1].map(k=>`<g transform="translate(${k*1200})">${[40,210,330,520,690,800,960,1120].map((x,i)=>tree(x,120+i*37%90,'#86aaa0')).join('')}</g>`).join('');
 svg.querySelectorAll('[id]').forEach(e=>R[e.id]=e);R.cells=$$('.cell');R.off={};
}

/* ---------- model ---------- */
const CAP=65,MASS=1669+80,log=[];
let S,drv=null,speed=1,scen=null,hold={paddle:false,brake:false},selDev=null;
const gear={r:.323};
function addLog(m,c=''){log.unshift({t:S.t,m,c});log.length=Math.min(log.length,60);$('#log').innerHTML=log.map(l=>`<li class="${l.c}"><time>${hms(l.t).slice(0,-3)}</time><span>${l.m}</span></li>`).join('')}
function reset(o={},msg='Car reset. Parked with 80% charge.'){
 S={t:0,v:0,pedal:0,opd:true,grade:0,hvac:true,ta:Cc(65),plug:0,soc:.8,tb:Cc(65),te:Cc(65),tc:Cc(65),th:Cc(65),pm:0,pb:0,pin:0,p12:.3,pac:0,pch:0,pbh:0,pch2:0,pfr:0,mi:0,eff:3.8,pav:0,vav:0,w:0,now:0,
  p1:false,p2:false,p3:false,rl:70,e:{drive:0,regen:0,climate:0,batt:0,aux:0,fric:0,chg:0,loss:0},x:0,rl0:false,lim:'',done:false,...o};
 hold.paddle=hold.brake=false;drv=null;scen=null;log.length=0;addLog(msg);$$('#scen button').forEach(b=>b.setAttribute('aria-pressed',false));
 $('#lesson').textContent='Press the pedal to drive off, then let go and watch the arrows turn round. Or pick a scenario.';sync()}
const resist=()=>.5*1.22*.76*S.v*S.v+(S.v>.05||S.grade?MASS*9.81*.0095:0)*(S.v>.05?1:0)+MASS*9.81*S.grade/100;
function dcLimit(){const T=[[0,50],[.05,55],[.52,55],[.56,40],[.66,38],[.7,25],[.8,23],[.86,16],[.95,9],[1,2]];let i=0;while(i<T.length-2&&S.soc>T[i+1][0])i++;const a=T[i],b=T[i+1];return a[1]+(b[1]-a[1])*lin(S.soc,a[0],b[0])}
// one-pedal: where the pedal neither pushes nor slows. At a stop that is 0%, so any press moves the car; it rises to 20% by 20 mph
const coastAt=()=>S.opd?.2*lin(S.v,0,9):0;
function step(dt){
 S.t+=dt;if(drv)drv(S.t);
 // battery limits: little regen when nearly full or very cold
 S.rl=70*(1-lin(S.soc,.9,.995))*clamp((S.tb+12)/27,.08,1);
 const limited=S.rl<35;if(limited!==S.rl0){S.rl0=limited;addLog(limited?`Regen limited to ${fx(S.rl,0)} kW: battery ${S.soc>.9?'nearly full':'cold'}.`:'Full regen is back.',limited?'warn':'ok')}
 // force asked for, in newtons
 let f=0,fr=0;
 if(!S.plug){const p=S.pedal/100,z=coastAt();
  if(S.opd)f=p>z?(p-z)/(1-z)*7850:S.v>0?-(1-p/z)*3300*lin(S.v,0,1.5):0;else f=p*7850-(p<.02?500*lin(S.v,2,6):0);
  if(hold.paddle)f=Math.min(f,-3900*lin(S.v,.2,1.5));
  if(hold.brake)f=Math.min(f,-7000*lin(S.v,0,.8));
  if(S.want!=null)f=clamp(MASS*(S.want-S.v)*.7+resist(),-7000,7000);
  f=Math.min(f,150000*.93/Math.max(S.v,4));
  const rmax=Math.min(4200,S.rl*1000/Math.max(S.v,1))*lin(S.v,.3,2);
  if(f<-rmax){const want=-f-rmax,asked=hold.brake||S.want!=null;fr=asked?want:0;f=-rmax}
 }
 const v0=S.v,a=(f-fr-resist())/MASS;S.v=Math.max(0,S.v+a*dt);if(S.v<.25&&S.pedal<1&&S.want==null&&S.opd||S.plug)S.v=S.v<.25?0:S.v;if(S.want===0&&S.v<.3)S.v=0;
 if(!S.opd&&S.v<.05&&S.pedal<1)S.v=0;
 const vm=(v0+S.v)/2,pw=f*vm/1000;S.pm=Math.abs(pw)<.02?0:pw>0?pw/.9:pw*.88;S.pfr=fr*vm/1000;
 if(S.want!=null){const z=coastAt();S.pedal=Math.round(100*clamp(f>=0?z+f/7850*(1-z):z*(1+f/3300)))};
 const dmi=vm*dt/1609.34;S.mi+=dmi;S.x+=vm*dt;
 // climate: heat with a 7.5 kW coolant heater, cool with the compressor
 const q=.085*(S.ta-S.tc)+(S.ta>10?.5:.1);let hv=0;S.pch2=S.pac=0;
 if(S.hvac){const need=(21.1-S.tc)*1.2-q;if(need>.15&&S.tc<22){hv=Math.min(6.8,need);S.pch2=hv/.91}else if(need<-.15&&S.tc>20.5){hv=Math.max(-5,need);S.pac=-hv/2.5}}
 S.tc+=(q+hv)*dt/90;S.th+=((S.pch2>0?52+S.pch2*2:S.tc)-S.th)*(1-Math.exp(-dt/90));S.p3=S.pch2>.05;
 // battery temperature
 const on=S.v>0||S.plug>0;S.pbh=on&&(S.tb<4||S.bhOn&&S.tb<10)?2.5:0;S.bhOn=S.pbh>0;S.chOn=on&&(S.tb>33||S.chOn&&S.tb>29);S.pch=S.chOn?1.2:0;
 S.p2=S.pbh>0||S.pch>0||S.plug===3;
 const volt=96*(3.42+.68*S.soc),amps=S.pb*1000/volt,heatB=amps*amps*.09/1000;
 S.tb+=(heatB+S.pbh*.9-S.pch*2.4-.014*(S.tb-S.ta))*dt/420;
 S.p12=(on||S.hvac)?.32:.06;
 const use=S.p12/.92+S.pch2+S.pac+S.pch+S.pbh;
 // charging
 S.pin=0;S.lim='';if(S.plug&&S.v===0&&S.soc<1){
  if(S.plug===3){const c=dcLimit(),t=55*clamp((S.tb+4)/24,.22,1);S.pin=Math.min(c,t);S.lim=t<c-.5?'cold':c<54?'taper':''}
  else S.pin=S.plug===2?11.5:1.4}
 if(S.soc>=1&&S.plug&&!S.done){S.done=true;addLog('Charging finished: 100%.','ok')}
 const pinDC=S.pin*(S.plug===3?1:.91);
 const le=Math.abs(S.pm)*.06+(S.plug<3?S.pin*.09:0);S.te+=(S.ta+le*3.2-S.te)*(1-Math.exp(-dt/150));S.p1=on;
 S.pb=S.pm+use-pinDC;const full=S.soc>=1&&S.pb<0;if(full)S.pb=0;
 S.soc=clamp(S.soc-S.pb*dt/3600/CAP);if(S.soc<=0&&S.v>0){S.pedal=0;S.want=null;drv=null}
 S.volt=volt-amps*.09;S.amp=S.pb*1000/S.volt;
 const h=dt/3600,e=S.e;if(S.pm>0)e.drive+=S.pm*h;else e.regen-=S.pm*h;e.climate+=(S.pch2+S.pac)*h;e.batt+=(S.pbh+S.pch)*h;e.aux+=S.p12*h;e.fric+=S.pfr*h;e.chg+=pinDC*h;
 // the range guess follows recent driving slowly, like the one in a real dash
 if(S.plug)S.w=S.pav=S.vav=0;else if(S.v>1||S.w>0){const k=1-Math.exp(-dt/90);S.w+=(1-S.w)*k;S.pav+=(S.pb-S.pav)*k;S.vav+=(S.v*MPH-S.vav)*k;S.now=S.w>.35?clamp(S.pav>.3?S.vav/S.pav:8,.5,8):0;if(S.now)S.eff+=(S.now-S.eff)*(1-Math.exp(-dmi/12))}
}
const driver=(fn,setup)=>{S.want=0;setup&&setup();drv=fn};
const SC={
 city(){reset({soc:.62},'City blocks: 30 mph between lights.');driver(t=>{const c=t%46;S.want=c<2?0:c<26?Math.min(13.4,(c-2)*1.9):c<38?Math.max(0,13.4-(c-26)*1.55):0});setSpeed(1);
  return'The car pulls away, then slows for each light with the motor alone. Watch the orange line turn green: the motor becomes a generator and the battery gets part of that energy back. The brakes barely warm up.'},
 cold(){reset({soc:.9,ta:Cc(15),tb:Cc(20),tc:Cc(15),te:Cc(15),th:Cc(15)},'Winter highway: 70 mph, 15°F outside, heat on.');driver(t=>{S.want=Math.min(31.3,t*1.6)});$('#truth').checked=true;svg.classList.add('truth');setSpeed(10);
  return'Heat has to come from the battery, because there is no hot engine. The range on the dash starts from your past driving, so it reads high at first. The red number under it is what you would get if you kept going like this.'},
 hill(){reset({soc:.985,grade:-6,v:17},'Downhill, 6% grade, 98% charged.');S.want=17.9;drv=()=>{S.want=17.9};setSpeed(1);
  return'The motor could slow the car, but a nearly full battery can\'t take much energy. So the friction brakes do a growing share of the work, and that part leaves as heat. This is why it helps to stop charging at 80 or 90% if you live at the top of a hill.'},
 dcfc(){reset({soc:.2,ta:Cc(18),tb:Cc(22),tc:Cc(40),te:Cc(25),plug:3},'Plugged into a DC fast charger. Battery 22°F.');setSpeed(120);
  return'The plug can give 55 kW, but cold cells can\'t take it safely. The battery heater and the charging itself warm the pack, and the power climbs as they do. Past about half full it steps down again.'},
};

/* ---------- controls ---------- */
const press=(sel,f)=>$$(sel+' button').forEach(b=>b.setAttribute('aria-pressed',f(b)));
function setSpeed(s){speed=s;press('#speed',b=>+b.dataset.s===s)}
function sync(){$('#opd').textContent=S.opd?'On':'Off';$('#opd').setAttribute('aria-pressed',S.opd);$('#hvac').textContent=S.hvac?'On · 70°F':'Off';$('#hvac').setAttribute('aria-pressed',S.hvac);press('#grade',b=>+b.dataset.v===S.grade);press('#plug',b=>+b.dataset.v===S.plug);$('#amb').value=Math.round(F(S.ta));$('#ambV').textContent=Math.round(F(S.ta))+'°F'}
function manual(){if(S.want!=null||drv){S.want=null;drv=null;addLog('You have the wheel. Scenario driver off.')}}
function unplug(){if(S.plug){S.plug=0;addLog('Unplugged.');sync()}}
/* The accelerator works like a foot: press and it goes down, let go and it springs back. "Keep pressed" leaves it where it is. */
let foot=false,lift=false,drag=false,keep=false;
const letUp=()=>{foot=drag=false;if(!keep)lift=true};
function pedalMove(dt){if(!foot&&!lift)return;S.pedal=clamp(S.pedal+(foot?45:-500)*dt,0,100);if(!S.pedal)lift=false;$('#pedal').value=S.pedal;$('#pedalV').textContent=Math.round(S.pedal)+'%'}
$('#pedal').onpointerdown=()=>{drag=true;foot=lift=false};
for(const t of['pointerup','blur'])addEventListener(t,()=>drag&&letUp());
$('#pedal').addEventListener('change',()=>drag&&letUp());
$('#keep').onclick=()=>{keep=!keep;$('#keep').setAttribute('aria-pressed',keep);if(!keep)letUp()};
$('#pedal').oninput=e=>{lift=false;manual();if(+e.target.value>0)unplug();S.pedal=+e.target.value;if(speed===0||speed===120)setSpeed(1)};
const HOLD={};
for(const id of['paddle','brake']){const b=$('#'+id),on=HOLD[id]=v=>{if(hold[id]===v)return;if(v){manual();S.pedal=0;foot=lift=false}hold[id]=v;b.classList.toggle('on',v)};
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);on(true)};b.onpointerup=b.onpointercancel=b.onblur=()=>on(false);b.oncontextmenu=e=>e.preventDefault();
 b.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();on(true)}};b.onkeyup=()=>on(false)}
$('#opd').onclick=()=>{S.opd=!S.opd;addLog('One-pedal driving '+(S.opd?'on.':'off. The car now coasts when you lift.'));sync()};
$('#hvac').onclick=()=>{S.hvac=!S.hvac;addLog('Climate '+(S.hvac?'on.':'off.'));sync()};
$$('#grade button').forEach(b=>b.onclick=()=>{S.grade=+b.dataset.v;sync()});
$$('#plug button').forEach(b=>b.onclick=()=>{const v=+b.dataset.v;if(v&&S.v>0){addLog('Stop the car before you plug in.','warn');return}if(v===S.plug)return;manual();S.pedal=0;S.plug=v;S.done=false;addLog(v?`Plugged in: ${['','120 V outlet, 1.4 kW','240 V charger, up to 11.5 kW','DC fast charger, up to 55 kW'][v]}.`:'Unplugged.','ok');if(v&&speed<120)setSpeed(120);if(!v)setSpeed(1);sync()});
$('#amb').oninput=e=>{S.ta=Cc(+e.target.value);$('#ambV').textContent=e.target.value+'°F'};
$$('#speed button').forEach(b=>b.onclick=()=>setSpeed(+b.dataset.s));
$$('#scen button').forEach(b=>b.onclick=()=>{const k=b.dataset.k,t=SC[k]();scen=k;press('#scen',x=>x===b);$('#lesson').textContent=t;sync()});
$('#tags').onchange=e=>svg.classList.toggle('nolabels',!e.target.checked);
$('#truth').onchange=e=>svg.classList.toggle('truth',e.target.checked);
$('#reset').onclick=()=>{reset();setSpeed(1)};
const snd=boltAudio($('#sound'),$('#music'),s=>S.plug?s.plug():s.start());
{const b=$('#horn'),on=HOLD.horn=v=>{if(v)snd.on(true);if(snd.s)snd.s.horn(v);b.classList.toggle('on',v)};b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);on(true)};b.onpointerup=b.onpointercancel=b.onblur=()=>on(false);b.oncontextmenu=e=>e.preventDefault();
 b.onkeydown=e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();on(true)}};b.onkeyup=()=>on(false)}

/* ---------- hotkeys: the same controls, by key ---------- */
const slide=(id,v)=>{const e=$(id);e.value=v;e.oninput({target:e})};
HOLD.go=v=>{if(!v)return foot&&letUp();manual();unplug();lift=false;foot=true;if(speed===0||speed===120)setSpeed(1)};
const HOLDKEY={w:'go',s:'brake',b:'brake',r:'paddle',h:'horn'},down=new Set();
const STEP={'[':()=>slide('#amb',+$('#amb').value-5),']':()=>slide('#amb',+$('#amb').value+5)};
const TAP={x:()=>{if(S.pedal>0){manual();foot=false;lift=true}},k:()=>$('#keep').click(),o:()=>$('#opd').click(),c:()=>$('#hvac').click(),g:()=>{S.grade={'-6':0,0:6,6:-6}[S.grade]??0;sync()},v:()=>$('#side').offsetParent&&$('#side').click()};
for(const n of[0,1,2,3])TAP[n]=()=>$(`#plug [data-v="${n}"]`).click();
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;const k=e.key.toLowerCase();
 if(HOLDKEY[k]){if(!e.repeat&&!down.has(k)){down.add(k);HOLD[HOLDKEY[k]](true)}}else if(STEP[k])STEP[k]();else if(TAP[k]){if(!e.repeat)TAP[k]()}else return;e.preventDefault()});
const letGo=k=>{if(down.delete(k)&&![...down].some(x=>HOLDKEY[x]===HOLDKEY[k]))HOLD[HOLDKEY[k]](false)};
addEventListener('keyup',e=>letGo(e.key.toLowerCase()));addEventListener('blur',()=>[...down].forEach(letGo));document.addEventListener('visibilitychange',()=>document.hidden&&[...down].forEach(letGo));

/* ---------- view: driver's seat under the diagram or beside it ---------- */
function setSide(v){const seat=$('#seat');$('main').classList.toggle('side',v);$('#side').setAttribute('aria-pressed',v);v?$('#stage').append(seat):$('#ops').prepend(seat);try{localStorage.setItem('bolt-side',v?1:0)}catch{}}
$('#side').onclick=()=>setSide(!$('main').classList.contains('side'));
try{if(localStorage.getItem('bolt-side')==='1')setSide(true)}catch{}

/* ---------- inspector ---------- */
const kw=v=>fx(v)+' kW',tf=c=>fx(F(c),0)+'°F';
const INFO={
 BATT:['High-voltage battery','It makes up most of the floor. 288 cells are wired in 96 groups of three, which gives about 350 volts.',()=>[['charge',fx(S.soc*100)+'%'],['energy left',fx(S.soc*CAP)+' kWh'],['voltage',fx(S.volt||0,0)+' V'],['current',fx(S.amp||0,0)+' A'],['temperature',tf(S.tb)]]],
 MOT:['Drive motor and gearbox','Up to 200 hp and 266 lb-ft through one fixed gear. When the car slows, the wheels turn the motor and it makes electricity.',()=>[['power',kw(S.pm)],['motor speed',fx(S.v/gear.r*7.05*9.549,0)+' rpm'],['doing',S.pm>.1?'driving':S.pm<-.1?'generating':'resting']]],
 INV:['Power inverter','Chops battery DC into three-phase AC for the motor. It runs backwards during regen.',()=>[['DC side',fx(S.volt||0,0)+' V'],['power',kw(S.pm)],['regen limit',kw(S.rl)]]],
 OBC:['On-board charger','Turns AC from the wall into DC. DC fast charging goes around it.',()=>[['from the wall',kw(S.plug&&S.plug<3?S.pin:0)],['into the car',kw(S.plug&&S.plug<3?S.pin*.91:0)]]],
 PORT:['Charge port','On the driver\'s side front fender. The top holes take AC; the two big pins below add DC.',()=>[['plugged into',['nothing','120 V','240 V','DC fast'][S.plug]],['power',kw(S.pin)]]],
 EVSE:['Charger','The car decides how much power to take. The station only says how much it can give.',()=>[['giving',kw(S.pin)],['held back by',{cold:'a cold battery',taper:'a filling battery','':'nothing'}[S.lim]]]],
 HVJ:['High-voltage junction','Splits battery power between the motor, heaters, compressor and 12-volt converter. Orange always means high voltage.',()=>[['battery power',kw(S.pb)]]],
 APM:['12-volt converter','Does the alternator\'s job: it steps the big battery down to keep the 12-volt one charged.',()=>[['power',fx(S.p12*1000,0)+' W']]],
 LV:['12-volt battery','Runs the locks, lights and computers. If it goes flat the car won\'t wake up, even with a full main battery.',()=>[['voltage',lvV()+' V']]],
 CMP:['A/C compressor','Electric, so it works with the car stopped. It cools the cabin and, through the chiller, the battery.',()=>[['cabin',kw(S.pac)],['battery',kw(S.pch)]]],
 RAD:['Radiators','At the nose, behind the lower opening.',()=>[['outside air',tf(S.ta)],['electronics coolant',tf(S.te)]]],
 PLT:['Electronics cold plates','Coolant passes the inverter, motor and charger and carries their heat to the radiator.',()=>[['coolant',tf(S.te)]]],
 BPL:['Battery plates','Coolant warms or cools the cells from below. This loop never mixes with the other two.',()=>[['battery',tf(S.tb)]]],
 BH:['Battery heater','2.5 kW. Runs in the cold, mostly while the car is plugged in or driving.',()=>[['power',kw(S.pbh)]]],
 CHL:['Battery chiller','Uses the air conditioner to cool battery coolant on hot days and after fast charging.',()=>[['compressor power',kw(S.pch)]]],
 HH:['Cabin heater','Up to 7.5 kW, straight from the battery. It is the main reason range drops in winter.',()=>[['power',kw(S.pch2)],['coolant',tf(S.th)]]],
 HC:['Heater core','A small radiator behind the dash. Air blows through it into the cabin.',()=>[['coolant',tf(S.th)],['cabin',tf(S.tc)]]],
 CAB:['Cabin','Heated seats use far less power than heating all this air.',()=>[['now',tf(S.tc)],['set to',S.hvac?'70°F':'off'],['outside',tf(S.ta)]]],
 DASH:['Range on the dash','A guess from recent driving. It is slow to notice a change in weather or speed.',()=>[['shown',fx(dashR(),0)+' mi'],['true right now',trueR()]]],
 BMS:['Battery readings','Charge, temperature and power. Negative power means energy is going in.',()=>[['power',kw(S.pb)],['regen limit',kw(S.rl)]]],
 TK:['Coolant tank','Each loop has its own. Their caps are sealed: coolant service on an EV is a job for a technician.',()=>[]],
 P1:['Pump 1','Moves coolant through the inverter, motor and charger.',()=>[['running',S.p1?'yes':'no']]],P2:['Pump 2','Moves coolant under the battery cells.',()=>[['running',S.p2?'yes':'no']]],P3:['Pump 3','Moves hot coolant to the heater core.',()=>[['running',S.p3?'yes':'no']]],
};
const lvV=()=>S.v>0||S.plug||S.hvac?'14.1':'12.6';
const dashR=()=>S.soc*CAP*S.eff,trueR=()=>!S.plug&&S.v>1&&S.now?(S.pav<.3?'—':fx(S.soc*CAP*S.now,0)+' mi'):'—';
function pick(id,el){selDev=id;$$('.dev.sel').forEach(d=>d.classList.remove('sel'));el.classList.add('sel');inspect()}
function inspect(){if(!selDev)return;const[n,p,f]=INFO[selDev];$('#insp').innerHTML=`<h3>Inspector</h3><span class="tagname">${n}</span><dl>${f().map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl><p>${p}</p>`}

/* ---------- render ---------- */
const ang={};const spin=(id,d)=>{const e=R[id];if(!e)return;ang[id]=((ang[id]||0)+d)%360;const c=e.dataset.c;e.setAttribute('transform',`rotate(${ang[id].toFixed(1)} ${c})`)};
const set=(id,t,bad)=>{const e=R[id];if(e.textContent!==t)e.textContent=t;e.classList.toggle('bad',!!bad)};
function render(dt){
 const go=speed?1:0;
 for(const[id,,,col,flow]of PIPES){const p=R['p-'+id],f=R['f-'+id],v=flow()||0,on=Math.abs(v)>.03;p.style.stroke=on||id[0]==='l'&&id!=='lv'?col():'#8a969f';f.style.opacity=on?.9:0;if(on){R.off[id]=((R.off[id]||0)-Math.sign(v)*dt*go*(22+Math.min(90,Math.abs(v)*2.2)))%1600;f.style.strokeDashoffset=R.off[id]}}
 const wd=-S.v/gear.r*57.3*dt*Math.min(speed,1);for(const[w,x]of[['sp-f',295],['sp-r',964]]){ang[w]=((ang[w]||0)+clamp(wd,-31,31))%360;R[w].setAttribute('transform',`rotate(${ang[w].toFixed(1)} ${x} 381)`)}
 spin('rot',clamp(wd*2.2,-20,20));for(const i of[1,2,3])if(S['p'+i])spin('imp-P'+i,dt*go*420);if(S.pac+S.pch>0)spin('imp-CMP',dt*go*500);
 for(const i of[1,2,3])R['led-P'+i].setAttribute('fill',S['p'+i]?'#3ddc84':'#5a6470');R['led-OBC'].setAttribute('fill',S.pin&&S.plug<3?'#3ddc84':'#5a6470');
 const sx=S.x*250*.35;R.far.setAttribute('transform',`translate(${-1200+(sx*.06)%1200})`);R.near.setAttribute('transform',`translate(${-1200+(sx*.45)%1200})`);R.dash.setAttribute('transform',`translate(${-80+(sx)%80})`);
 const cold=lin(S.ta,2,-4);R.snow.setAttribute('opacity',cold);if(cold){R.snowY=((R.snowY||0)+dt*go*60)%462;[...R.snow.children].forEach((c,i)=>{c.setAttribute('cy',(i*61+R.snowY)%462);c.setAttribute('cx',(i*97+(sx*.5))%1200)})}
 R.skyR.setAttribute('fill',S.ta<12?mix('#cfd8de','#c5dbe6',lin(S.ta,-8,12)):mix('#c5dbe6','#f0dcb8',lin(S.ta,24,40)));
 R.post.setAttribute('opacity',S.plug?1:0);R.post.style.pointerEvents=S.plug?'':'none';R.cable.setAttribute('opacity',S.plug?1:0);R.cableF.setAttribute('opacity',S.pin>0?1:0);R.cOff=((R.cOff||0)-dt*go*(20+S.pin))%1600;R.cableF.style.strokeDashoffset=R.cOff;
 const n=S.soc*R.cells.length,cc=heat(S.tb);R.cells.forEach((c,i)=>{const k=clamp(n-i);c.setAttribute('fill',k>0?cc:'#4b5762');c.setAttribute('fill-opacity',k>0?.45+.55*k:.8)});
 const slow=S.pm<-12||S.pfr>.5;R.lampR.setAttribute('fill',slow?'#ff2d2d':'#8f1a20');R.brk.setAttribute('opacity',clamp(S.pfr/8));
 R.air.setAttribute('opacity',S.pch2>.1||S.pac>.1?.8:0);R.air.setAttribute('stroke',S.pch2>.1?'#d9683a':'#3b8fd6');
 R.coilB.setAttribute('stroke',S.pbh?'#e2482f':'#7b8894');R.coilC.setAttribute('stroke',S.pch2>.1?'#e2482f':'#7b8894');R.flake.setAttribute('stroke',S.pch?'#2c8fe0':'#7b8894');
 set('dMot',fx(S.pm,0)+' kW');set('dInv',fx(S.volt||0,0)+' V');set('dSoc',fx(S.soc*100,0)+'%',S.soc<.1);set('dTb',tf(S.tb),S.tb<0||S.tb>45);set('dPb',fx(S.pb,S.pb<10&&S.pb>-10?1:0)+' kW');set('dCab',tf(S.tc));set('dRange',fx(dashR(),0)+' mi');const tr=trueR();set('dTrue','true '+tr);set('dTe',tf(S.te));set('dTp',tf(S.tb));set('dTh',tf(S.th));set('dPost',fx(S.pin,S.pin<10?1:0)+' kW');set('dLV',lvV()+' V');
 const a=snd.s;if(a&&a.on){if(S.plug!==R.plug0&&R.plug0!=null)S.plug?a.plug():a.unplug();if(S.done&&!R.done0)a.done();
  a.set({v:S.v,pm:S.pm,ready:!S.plug&&(S.v>.1||S.pedal>0||S.want!=null),pfr:S.pfr,pin:S.pin,dc:S.plug===3,air:S.pch2+S.pac,quiet:!speed||speed>10&&S.v>0})}R.plug0=S.plug;R.done0=S.done;
}
let lastS='';
function panels(){
 $('#clock').textContent=hms(S.t);if(!drag||S.want!=null)$('#pedal').value=S.pedal;$('#pedalV').textContent=Math.round(S.pedal)+'%';
 const T=[['Speed',fx(S.v*MPH,0)+' mph'],['Motor',kw(S.pm),S.pm<-.1?'ok':''],['Battery power',kw(S.pb),S.pb<-.1?'ok':''],['Efficiency now',S.now&&S.pav>.3?fx(S.now)+' mi/kWh':'—',S.now&&S.now<2.6?'warn':''],['Regen limit',fx(S.rl,0)+' kW',S.rl<35?'warn':''],['Battery temp',tf(S.tb),S.tb<2?'warn':''],['Climate',kw(S.pch2+S.pac),S.pch2+S.pac>3?'warn':''],['Distance',fx(S.mi)+' mi']];
 $('#tiles').innerHTML=T.map(([a,b,c=''])=>`<div class="ro ${c}"><small>${a}</small><b>${b}</b></div>`).join('');
 const e=S.e,rows=[['Driving',e.drive,HV],['Recovered',e.regen,GRN],['Cabin climate',e.climate,'#c23b3b'],['Battery temp',e.batt,'#8a5bb5'],['12-volt',e.aux,'#6b8193'],['Brake heat',e.fric,'#7a3b2a'],['Charged',e.chg,BLU]],mx=Math.max(.02,...rows.map(r=>r[1]));
 const net=e.drive+e.climate+e.batt+e.aux-e.regen;let chk='',bad='';
 if(e.chg>.05){const mins=S.pin>1&&S.soc<.8?(.8-S.soc)*CAP/Math.max(1,-S.pb)*60:0;chk=`Added ${fx(e.chg)} kWh so far.`+(mins?` About ${fx(mins,0)} min to 80% at this power.`:'')}
 else if(e.fric>.02&&e.fric>e.regen){chk='More energy is leaving as brake heat than is going back into the battery.';bad='bad'}
 else if(S.mi>.05&&net>.01){chk=`${fx(S.mi/net)} miles per kWh this trip. The EPA figures work out to 3.8 (247 miles from 65 kWh).`;if(S.mi/net<3)bad='bad'}
 $('#book').innerHTML=`<div class="orb"><div class="bars">${rows.map(([n,v,c])=>`<div><span>${n}</span><i style="--c:${c};width:${(v/mx*100).toFixed(1)}%"></i><span>${fx(v,2)} kWh</span></div>`).join('')}</div></div>${chk?`<div class="check ${bad}">${chk}</div>`:''}`;
 let m,c='';
 if(S.plug){m=S.soc>=1?'Fully charged.':S.lim==='cold'?`Charging at ${fx(S.pin,0)} kW. The battery is at ${tf(S.tb)}, too cold for the full 55.`:S.lim==='taper'?`Charging at ${fx(S.pin,0)} kW. Power is stepping down as the battery fills.`:`Charging at ${fx(S.pin,S.pin<10?1:0)} kW.`;if(S.lim==='cold')c='warn'}
 else if(S.soc<=0){m='Battery empty. Plug in to carry on.';c='trip'}
 else if(S.pfr>1){m=`Friction brakes are working: ${fx(S.pfr,0)} kW is turning into heat.`;c='warn'}
 else if(S.pm<-.3)m=`Slowing down. ${fx(-S.pm,0)} kW is going back to the battery.`;
 else if(S.v>.2)m=S.pm>.2?`Driving at ${fx(S.v*MPH,0)} mph. ${fx(S.pm,0)} kW is going to the motor.`:'Coasting.';
 else m=S.want!=null?'Waiting at the light. The motor uses nothing when it stops.':'Parked. Press the pedal to drive off.';
 const st=$('#status');st.className='status '+c;if(m!==lastS){st.textContent=m;lastS=m}
 inspect();
}
build();reset();
svg.addEventListener('click',e=>{const d=e.target.closest('.dev');if(d)pick(d.dataset.dev,d)});
svg.addEventListener('keydown',e=>{const d=e.target.closest('.dev');if(d&&(e.key==='Enter'||e.key===' ')){e.preventDefault();pick(d.dataset.dev,d)}});
let last=performance.now(),acc=1;
function tick(now){const r=Math.min(.05,(now-last)/1000);last=now;pedalMove(r);let left=r*speed;const h=S.v>0||S.want!=null||S.pedal>0?.05:.5;while(left>1e-6){const d=Math.min(h,left);step(d);left-=d}
 render(r);acc+=r;if(acc>.2){acc=0;panels()}requestAnimationFrame(tick)}
requestAnimationFrame(tick);
window.MIMIC={get S(){return S},step,setSpeed,SC,panels};
})();
