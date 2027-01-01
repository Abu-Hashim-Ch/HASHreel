const cv=document.getElementById('c'),g=cv.getContext('2d'),DUR=2.5,FPS=30;
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),out=x=>1-(1-cl(x))**4,io=x=>{x=cl(x);return x*x*(3-2*x)},mix=(a,b,f)=>a+(b-a)*f;
const back=x=>{x=cl(x);const c=1.5;return 1+(c+1)*(x-1)**3+c*(x-1)**2};
const fnt=(f,z)=>F[f].replace('@',z+'px');
function setf(o){g.font=fnt(o.f,o.z);g.letterSpacing=(o.tr||0)*o.z+'px';g.wordSpacing=(o.k?0:.07)*o.z+'px';g.textAlign='left';g.textBaseline='alphabetic'}
const memo={};
function lay(i){if(memo[i])return memo[i];const st=S[i];let n=0,y=0;const R=st.rows.map(q=>{const o={tr:q.k||st.rows.length>2?(q.tr??-.02):(q.tr??-.015),...q};setf(o);let w=g.measureText(o.t).width-o.tr*o.z;if(w>890){o.z*=890/w;setf(o);w=g.measureText(o.t).width-o.tr*o.z}const m=g.measureText(o.t);o.w=w;o.asc=m.actualBoundingBoxAscent;o.desc=Math.max(0,m.actualBoundingBoxDescent);return o});
  const W=Math.max(...R.map(o=>o.w));R.forEach((o,j)=>{if(j){y+=Math.max(o.k||R[j-1].k?24:30,0);if(o.up)y-=o.up*o.asc;y+=o.gp||0}o.y=y+o.asc;y+=o.asc+(j===R.length-1||!o.lo?Math.min(o.desc,o.z*.16):o.desc*.6);o.x=540-(o.al===-1?W:o.w)/2;setf(o);let p=0;o.ws=o.t.split(' ').map((t,q,A)=>{const a=g.measureText(A.slice(0,q).join(' ')+(q?' ':'')).width,wd=g.measureText(t).width-o.tr*o.z;return{t,x:o.x+a,w:wd,i:n++}})});
  const top=900-y/2;R.forEach(o=>o.y+=top);return memo[i]={R,n,W}}
function grad(o,x,w){const q=g.createLinearGradient(0,-o.asc,0,o.desc*.4);o.g.forEach((c,j)=>q.addColorStop(j/(o.g.length-1),c));return q}
// draw text whose left/baseline is the origin
function ink(t,o,st,c){const line=o.st||st.st;if(o.g&&o.gl){for(const[b,a]of[[o.gl*1.9,.75],[o.gl*.7,.8]]){g.save();g.globalAlpha*=a*(o.gk??1);g.shadowColor=o.gc;g.shadowBlur=b;g.fillStyle=o.gc;g.fillText(t,0,0);g.restore()}}
  g.save();if(line){g.lineJoin='round';g.lineWidth=line;g.strokeStyle='#08070c';g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=14;g.shadowOffsetY=6;g.strokeText(t,0,0);g.shadowColor='transparent'}else if(!o.gl){g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=16;g.shadowOffsetY=4}
  g.fillStyle=c||(o.g?grad(o):o.c||'#fff');g.fillText(t,0,0);g.restore()}
function put(t,x,y,w,o,st,s={}){if((s.a??1)<=.003)return;g.save();g.globalAlpha*=cl(s.a??1);setf(o);const m=o.asc/2;g.translate(x+w/2+(s.x||0),y-m+(s.y||0));g.rotate(s.r||0);g.scale(s.s??1,s.s??1);if(s.k)g.transform(1,0,s.k,1,0,0);if(s.b>.4)g.filter=`blur(${s.b}px)`;g.translate(-w/2,m);ink(t,{...o,gk:s.g},st,s.c);g.restore()}
const glyph=(o,w)=>{setf(o);return[...w.t].map((ch,j)=>{const a=g.measureText(w.t.slice(0,j)).width;return{ch,x:w.x+a,w:g.measureText(ch).width-o.tr*o.z}})};
function move(a,u,z){const d=(u,x)=>cl(u/x);switch(a){
  case'pop':return{s:.6+.4*back(d(u,.2)),a:d(u,.06)};
  case'blurup':{const p=out(u/.4);return{y:z*.34*(1-p),b:14*(1-p),a:d(u,.25)}}
  case'rise':{const p=out(u/.25);return{y:z*.3*(1-p),a:d(u,.1)}}
  case'rush':{const p=out(u/.3);return{x:-420*(1-p),k:-.5*(1-p),b:12*(1-p),a:d(u,.1)}}
  default:return{a:d(u,.22),y:z*.12*(1-out(u/.3))}}}
function key(o,w,u,st){const sl=st.slow?1.7:1,y=o.y,z=o.z,P=s=>put(w.t,w.x,y,w.w,o,st,s);if(u<0)return;const full=fn=>{g.save();g.beginPath();fn();g.clip()};
  switch(o.a){
  case'slam':{const p=cl(u/.16);P({s:1+.3*(1-p*p),a:cl(u/.08),b:10*(1-p),g:1+.0*p,y:u>.16?7*Math.exp(-12*(u-.16))*Math.sin(60*(u-.16)):0});break}
  case'hit':{const p=out(u/.2),f=Math.exp(-6*u);P({s:.5+.5*back(u/.24),a:cl(u/.05)});if(f>.03){put(w.t,w.x,y,w.w,{...o,gl:0},st,{s:.5+.5*back(u/.24),a:f,c:'#fff'})}break}
  case'blur':{const p=out(u/(.5*sl));P({b:34*(1-p),s:1.14-.14*p,a:cl(u/(.3*sl)),g:p});break}
  case'wipe':{const p=io(u/(.42*sl));full(()=>g.rect(w.x-90,0,(w.w+180)*p,1920));P({g:p});g.restore();break}
  case'up':{const p=out(u/(.42*sl));full(()=>g.rect(0,y-o.asc-18,1080,o.asc+Math.max(o.desc,8)+26));P({y:(o.asc+40)*(1-p),g:0});g.restore();if(o.gl&&p>.6)P({a:cl((p-.6)/.4),y:(o.asc+40)*(1-p)});if(o.ul){const q=io((u-.35)/.3);g.fillStyle=o.ul;g.fillRect(o.x,y+o.desc+12,o.w*q,13)}break}
  case'letters':glyph(o,w).forEach((c,j)=>{const v=u-j*.045,p=back(v/.36);if(v>0)put(c.ch,c.x,y,c.w,o,st,{y:z*.55*(1-p),a:cl(v/.12),s:.8+.2*p})});break;
  case'lfade':glyph(o,w).forEach((c,j)=>{const v=u-j*.11;if(v>0)put(c.ch,c.x,y,c.w,o,st,{a:io(v/.5),b:10*(1-cl(v/.5))})});break;
  case'track':{const p=out(u/1.1),G=glyph(o,w);G.forEach((c,j)=>put(c.ch,c.x+(j-(G.length-1)/2)*26*(1-p),y,c.w,o,st,{a:io(u/.6),b:12*(1-cl(u/.6))}));break}
  case'flick':{const on=u>.42?1:[.9,.1,.1,.7,.15,1,.3,.9][Math.floor(u/.053)%8];P({a:.25+.75*on,g:on});break}
  case'tilt':{const p=back(u/.34);P({r:.16*(1-p),y:z*.3*(1-p),s:.86+.14*p,a:cl(u/.1)});break}
  case'rush':P(move('rush',u,z));break;
  case'bounce':{const q=u<.5?Math.exp(-7*u)*Math.cos(20*u):0;P({s:1-.55*q,a:cl(u/.06)});break}
  case'cut':{const p=out(u/.34);for(const s of[-1,1]){full(()=>{const m=y-o.asc*.48;if(s<0){g.moveTo(0,0);g.lineTo(1080,0);g.lineTo(1080,m-22);g.lineTo(0,m+22)}else{g.moveTo(0,m+22);g.lineTo(1080,m-22);g.lineTo(1080,1920);g.lineTo(0,1920)}g.closePath()});P({x:s*360*(1-p),a:cl(u/.1)});g.restore()}break}
  case'shine':{const p=out(u/.5);P({a:cl(u/.4),y:20*(1-p)});break}}
  if(o.a==='shine'){const q=(u-.45)/.8;if(q>0&&q<1){const x=mix(w.x-120,w.x+w.w+120,io(q));g.save();setf(o);g.translate(w.x,y);const h=g.createLinearGradient(x-w.x-90,0,x-w.x+90,40);h.addColorStop(0,'rgba(255,255,255,0)');h.addColorStop(.5,'rgba(255,255,255,.95)');h.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=h;g.fillText(w.t,0,0);g.restore()}}}
function style(i,t){const st=S[i],l=lay(i),sp=Math.min(.2,(st.slow?.75:1.1)/Math.max(1,l.n-1));const ks=st.rows.some(o=>o.k),act=Math.min(l.n-1,Math.floor(t/ (ks?sp:sp*1.35))),g2=ks?sp:sp*1.35;
  if(st.box){const ws=l.R.flatMap(o=>o.ws.map(w=>({...w,o}))),w=ws[act],v=ws[Math.max(0,act-1)],p=w.o===v.o?out((t-act*g2)/.16):1,x=mix(v.x,w.x,p),W=mix(v.w,w.w,p);g.fillStyle=st.box;g.beginPath();g.roundRect(x-20,w.o.y-w.o.z*.9,W+40,w.o.z*1.24,20);g.fill()}
  for(const o of l.R)for(const w of o.ws){const u=t-w.i*g2;if(o.k){key(o,w,u,st);continue}let s={};const c=st.hl&&w.i===act?st.hl:undefined;
    if(st.dim){const p=cl(u/.16);s={a:(st.dim+(1-st.dim)*p)*cl(t/.15)}}else if(st.keep){const q=cl(u/.18);put(w.t,w.x,o.y,w.w,o,st,{a:cl(t/.15)});if(u>0)put(w.t,w.x,o.y,w.w,{...o,g:st.keep,gl:0},st,{a:q});continue}
    else if(st.box)s={a:cl(t/.15)};else{if(u<0)continue;if(st.a==='up'){key({...o,a:'up'},w,u,st);continue}s=move(st.a||'fade',u,o.z)}
    if(st.grow&&w.i===act)s.s=(s.s??1)+st.grow*out(u/.15);put(w.t,w.x,o.y,w.w,o,st,{...s,c})}}
function bg(i){const q=g.createLinearGradient(0,0,0,1920);q.addColorStop(0,'#17171d');q.addColorStop(1,'#0a0a0e');g.fillStyle=q;g.fillRect(0,0,1080,1920);const o=S[i].rows.find(o=>o.k);if(o&&o.gl>20){g.save();g.globalAlpha=.13;const c=g.createRadialGradient(540,900,20,540,900,760);c.addColorStop(0,o.gc);c.addColorStop(1,o.gc+'00');g.fillStyle=c;g.fillRect(0,0,1080,1920);g.restore()}}
function frame(n){const T=n/FPS,i=Math.min(S.length-1,Math.floor(T/DUR+1e-6)),t=T-i*DUR;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.filter='none';bg(i);if(t>=.1){g.save();style(i,t-.1);g.restore()}
  g.letterSpacing=g.wordSpacing='0px';g.textAlign='center';g.fillStyle='#fff';g.font='600 46px Inter';g.fillText(String(i+1).padStart(2,'0')+'   '+S[i].n,540,1580);g.globalAlpha=.65;g.font='500 32px Inter';g.fillText(S[i].note,540,1634);g.globalAlpha=.18;g.fillRect(140,1690,800,6);g.globalAlpha=1;g.fillRect(140,1690,800*T/(S.length*DUR),6)}
async function go(){const q=new URLSearchParams(location.search),post=(p,b)=>fetch(p,{method:'POST',body:b});try{const bad=[];for(const f in F)if(!(await document.fonts.load(fnt(f,50))).length)bad.push(f);for(const f of['600 46px Inter','500 32px Inter'])await document.fonts.load(f);await post('/log','styles '+S.length+' missing fonts: '+(bad.join()||'none'));
  if(q.get('sheet')){const ts=q.get('sheet').split(',').map(Number),cw=300,ch=190,per=10;for(let p=0;p*per<S.length;p++){const c=new OffscreenCanvas(ts.length*cw,per*(ch+4)),h=c.getContext('2d');for(let j=0;j<per&&p*per+j<S.length;j++)ts.forEach((a,m)=>{frame(Math.round(((p*per+j)*DUR+a)*FPS));h.drawImage(cv,0,558,1080,684,m*cw,j*(ch+4),cw-3,ch);if(!m){h.fillStyle='#fff';h.font='14px Arial';h.fillText(p*per+j+1+' '+S[p*per+j].n,5,j*(ch+4)+15)}});await post('/sheet?n='+p,await c.convertToBlob({type:'image/jpeg',quality:.9}))}}
  else{const N=Math.round(S.length*DUR*FPS),k=+q.get('part'),K=+q.get('of');for(let n=Math.floor(N*k/K);n<Math.floor(N*(k+1)/K);n++){frame(n);await post('/frame',await new Promise(r=>cv.toBlob(r,'image/jpeg',.93)))}}
  await post('/done','ok')}catch(e){await post('/log','ERR '+e.stack);await post('/done','err')}}
go();
