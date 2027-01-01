const cv=document.getElementById('c'),g=cv.getContext('2d');
const D=2.3,FPS=30,CX=540,CY=900,TI=.1,GAP=.25;
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),eo=x=>1-(1-cl(x))**3,mix=(a,b,f)=>a+(b-a)*f;
const rnd=n=>{const s=Math.sin(n*127.1+31.7)*43758.5453;return s-Math.floor(s)};
const fnt=(f,s)=>`${f[2]?'italic ':''}${f[1]} ${s}px "${f[0]}"`;
const keys=(p,K)=>{if(p>=1)return K.at(-1);if(p<=0)return K[0];let i=1;while(K[i][0]<p)i++;const a=K[i-1],b=K[i],k=(p-a[0])/(b[0]-a[0]);return a.map((v,j)=>mix(v,b[j],k))};
function set(o){g.font=fnt(o.f,o.s);g.letterSpacing=(o.tr||0)*o.s+'px';g.textAlign='left';g.textBaseline='alphabetic'}
const lum=h=>{const n=i=>parseInt(h.slice(i,i+2),16);return n(1)*.299+n(3)*.587+n(5)*.114},shade=(h,k)=>'#'+[1,3,5].map(i=>Math.round(parseInt(h.slice(i,i+2),16)*k).toString(16).padStart(2,'0')).join('');
// Lay rows out in their own units, then scale the whole block into the frame.
function layout(st){let n=0;const cols=[[],[]];
  const rows=st.rows.map((o,i)=>{o={...o,i};set(o);const ls=(o.tr||0)*o.s,m=g.measureText(o.t),sp=Math.max(g.measureText(' ').width,o.s*.2);o.asc=Math.max(m.actualBoundingBoxAscent,.3*o.s);o.desc=Math.max(0,m.actualBoundingBoxDescent);
    let x=0;o.words=o.t.split(' ').map(t=>{const w=g.measureText(t).width-ls,q={t,x,w,i:n++};x+=w+sp+ls;return q});o.w=x-sp-ls;if(o.k){o.w-=o.k*o.asc;}
    o.px=o.tag?o.s*(o.tag==='cap'?.39:.15):o.d==='ring'?o.s*.29:o.d==='wings'?o.s*1.55:o.d==='star'?o.s*.32:0;o.py=o.tag?o.s*.2:o.d==='ring'?o.s*.17:o.d==='double'?o.s*.105:0;cols[o.col||0].push(o);return o});
  const dims=cols.map(c=>{let y=0,w=0;c.forEach((o,k)=>{if(k)y+=st.gap;y+=o.py;o.y=y;o.base=y+o.asc;y+=o.asc+o.desc+o.py;w=Math.max(w,o.w+2*o.px)});return{w,h:y}});
  let W=dims[0].w+(st.wide||0),H=dims[0].h;rows.forEach(o=>{o.x=(W-o.w)/2+(o.al||0)*Math.max(0,(W-o.w)/2-o.px)});
  if(cols[1].length){const px=rows.at(-1).s,off=Math.min(dims[0].h*.95,px*3.55);W=dims[0].w+dims[1].w+px*.95;rows.forEach(o=>{if(o.col){o.x=0;o.y+=off;o.base+=off}else o.x=W-dims[0].w});H=off+dims[1].h}
  const side=st.art?(st.art==='frame'?44:38):0,z=st.fill?Math.min(880/(W+2*side+8),520/(H+40),8):Math.min(1,(st.maxW||990)/W/1.06,900/H);
  return{rows,W,H,z,n}}
function glyphs(w,o,base,how){if(!o.arc){g[how](w.t,0,base);return}
  g.save();g.textAlign='center';const half=o.w/2;for(let k=0;k<w.t.length;k++){const x=(g.measureText(w.t.slice(0,k)).width+g.measureText(w.t.slice(0,k+1)).width)/2,t=(w.x+x-half)/half;g.save();g.translate(x,o.s*.22*t*t);g.rotate(.145*t);g[how](w.t[k],0,base);g.restore()}g.restore()}
function ink(w,o,st,c,z){ // draws at the word's own left/baseline
  set(o);const st1=st.st?o.s*st.st*.02:0;
  if(o.line){g.lineWidth=o.s*.021;g.strokeStyle=c;g.strokeText(w.t,0,0);return}
  const gc=o.gc||c;if(!o.tag){g.shadowColor=o.glow?gc+Math.round(o.glow*255).toString(16).padStart(2,'0'):`rgba(0,0,0,${st.sh})`;g.shadowBlur=o.s*z*(o.glow?.3:.1);g.shadowOffsetY=o.glow?0:o.s*z*.045}
  if(st1){g.lineJoin='round';g.lineWidth=st1;g.strokeStyle='#0b0810';glyphs(w,o,0,'strokeText');g.shadowColor='transparent'}
  g.fillStyle=c;if(o.grad){const q=g.createLinearGradient(0,-o.s*.7,0,o.s*.08);q.addColorStop(0,c);q.addColorStop(.45,c);q.addColorStop(1,shade(c,.54));g.fillStyle=q}
  if(o.d==='dot'&&w.t.endsWith('.')){const b=w.t.slice(0,-1);g.fillText(b,0,0);g.fillStyle=st.ac;g.fillText('.',g.measureText(b).width,0)}
  else{glyphs(w,o,0,'fillText');if(o.glow)glyphs(w,o,0,'fillText')}
  g.shadowColor='transparent';g.shadowBlur=0;g.shadowOffsetY=0}
const MS={dissolve:304,write:297,type:216,focus:243,slide:230,step:169,stamp:196,hush:331,drift:324,breathe:286};
function fxState(fx,u,o,ac){const l=eo(u),v=1-l,s=o.s,i=o.i,q={x:0,y:0,s:1,a:l,r:0,l};
  switch(fx){
  case'lift':q.y=s*v*(ac?.66:.31);q.m='row';break;
  case'dissolve':q.y=s*(1-u)**2*.14;q.a=u*u*(3-2*u);break;
  case'pencil':q.x=-s*v*.23;q.y=s*v*.1;break;
  case'stamp':q.s=.86+.14*l+Math.sin(Math.PI*u)*.036;q.y=s*v*.13;break;
  case'rail':q.x=-s*.65*v;q.m='left';break;
  case'breathe':q.s=.9+.1*l;q.y=s*v*.1;break;
  case'focus':q.s=1+.12*v;q.b=v*.125*s;break;
  case'write':q.m='word';q.p=mix(u,l,.45);q.a=1;break;
  case'push':q.x=s*v*.74;q.m='right';break;
  case'slide':q.x=(i===1?.49:-.48)*v*s;break;
  case'wipe':q.y=o.tag?0:s*v*.38;q.m='row';break;
  case'sweep':q.x=-s*v*.33;q.y=s*v*.15;break;
  case'hush':q.a=.21+.79*l;q.y=i*.048*s*v;break;
  case'cross':q.x=[-1,0,1][i]*s*.8*v;if(i===1)q.s=.84+.16*l;break;
  case'step':q.y=-v*s*.43;q.x=-v*s*.14;q.m='row';break;
  case'circle':q.y=.17*s*v;if(o.d==='ring')q.s=.79+.21*l;break;
  case'type':q.m='word';q.p=u;q.step=1;q.a=1;break;
  case'drift':q.y=v*s*.12;q.x=v*s*(i===0?-.25:.25);break;
  case'end':q.y=s*.24*v;q.s=1-.14*v;q.r=i===1?-.14*v:0;break}
  return q}
const line=(x,y,X,Y,c,w)=>{g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()};
function art(st,l,t){const a=eo(t/.25),c=st.ac,{W,H}=l;g.save();g.globalAlpha=a;
  if(st.art==='rail')line(-16,1,-16,H*a,c,4.5);
  if(st.art==='frame')for(const x of[-1,1])for(const y of[-1,1]){const X=x<0?-33:W+33,Y=y<0?-20:H+20;line(X,Y,X-x*20*a,Y,c,3);line(X,Y,X,Y-y*20*a,c,3)}
  if(st.art==='quote'){g.fillStyle=c;g.font='700 62px Georgia';g.letterSpacing='0px';g.textAlign='center';g.fillText('\u201C',-16,36);g.fillText('\u201D',W+16,H+22)}g.restore()}
function deco(o,st,l,t,t0,tl){const q=eo((t-t0)/.2),{x,w,s}=o,h=o.asc+o.desc,y=o.y,mid=y+h/2,c=st.ac;if(t<t0)return;g.save();
  if(o.tag){g.fillStyle=c;g.beginPath();g.roundRect(x-o.px,y-o.py,(w+2*o.px)*eo((t-t0)/.17),h+2*o.py,o.tag==='cap'?(h+2*o.py)/2:4);g.fill()}
  if(o.d==='pencil'||o.d==='double'){const a=eo((t-tl-.08)/.3);if(a>0){g.beginPath();g.rect(x-s*.1,y+h-s*.2,(w+.2*s)*a,s*.6);g.clip();g.strokeStyle=c;g.lineCap='round';const Y=y+h;const crv=(a,b,d,e,f,k,W)=>{g.lineWidth=W;g.beginPath();g.moveTo(x+a,Y+b);g.quadraticCurveTo(x+d,Y+e,x+f,Y+k);g.stroke()};crv(0,.08*s,w*.49,0,w,.05*s,s*.045);if(o.d==='double')crv(.28*w,.14*s,.59*w,.06*s,.82*w,.12*s,s*.023)}}
  if(o.d==='ring'){const a=eo((t-tl-.1)/.34);if(a>0){g.translate(x+w/2,mid);g.rotate(-.105);g.strokeStyle=c;g.lineWidth=3.9;g.lineCap='round';g.beginPath();g.ellipse(0,0,w/2+.21*s,h/2+.15*s,0,-.8,-.8+Math.min(6.28,6.5*a));g.stroke()}}
  if(o.d==='wings'){g.globalAlpha=q;const d=Math.min(s*1.05,(l.W-w)*.4)*q;line(x-.35*s,mid,x-.35*s-d,mid,c,2.5);line(x+w+.35*s,mid,x+w+.35*s+d,mid,c,2.5)}
  if(o.d==='trail'){const a=x+w+.4*s;if(a<l.W-12)line(a,mid,mix(a,l.W,q),mid,c,3.1)}
  if(o.d==='star'){const a=eo((t-t0-.1)/.26),R=.16*s*a;if(a>0){g.translate(x+w+.2*s,y+.12*s);g.rotate(a*Math.PI/2);g.fillStyle=c;g.beginPath();g.moveTo(0,-R);for(const[p,q]of[[R,0],[0,R],[-R,0],[0,-R]])g.quadraticCurveTo(0,0,p,q);g.fill()}}
  g.restore()}
const cache={};
function style(i,T){const st=S[i],t=T-TI;if(t<0)return;g.save();
  if(st.flash){const o=st.rows[0],W=o.t.split(' '),k=Math.min(W.length-1,Math.floor(t/.525)),p=cl((t-k*.525)/.118),[,s,dx,dy,a]=keys(p,[[0,.91,k%2?0:.82,k%2?.57:0,.22],[.46,1.055,0,0,1],[1,1,0,0,1]]);set(o);const w=g.measureText(W[k]).width,q={...o,glow:.6};
    for(let e=p<.55?5:0;e>=0;e--){g.save();g.globalAlpha=e?a*(.55-p)*.31:a;g.translate(CX+dx*o.s*(1+e*.18),CY+dy*o.s*(1+e*.18));g.scale(s,s);g.translate(-w/2,o.s*.35);ink({t:W[k]},q,st,st.cols[k%4],1);g.restore()}g.restore();return}
  const l=cache[i]??=layout(st),GP=Math.min(GAP,1.45/Math.max(1,l.n-1));let ps=1,py=0,pa=1;const e=cl(t/(st.mo==='glide'||st.mo==='bounce'?.31:.22));
  if(st.mo==='pop')ps=e<.62?.79+.27*e/.62:1.06-.06*(e-.62)/.38;if(st.mo==='rise')py=.058*(1-e)**2;if(st.mo==='rise'||st.mo==='fade')pa=.15+.85*e;
  if(st.mo==='glide')[,ps,py,pa]=keys(e,[[0,.94,.028,.18],[.35,.979,.01,.69],[.7,.996,.002,.96],[1,1,0,1]]);if(st.mo==='bounce')[,ps,py,pa]=keys(e,[[0,.87,.018,.5],[.5,1.045,-.004,1],[.78,.992,.001,1],[1,1,0,1]]);
  const z=l.z*ps,act=Math.min(l.n-1,Math.floor(t/GP));g.globalAlpha=pa;g.translate(CX,CY+py*1080);g.scale(z,z);g.translate(-l.W/2,-l.H/2);
  if(st.art)art(st,l,t);const at=w=>st.rev?w.i*GP:0;
  // outlines go under every word so they never cover a neighbour
  for(const o of l.rows){const t0=at(o.words[0]),tl=at(o.words.at(-1));if(st.mo==='fx')deco(o,st,l,t,t0,tl);
    if(o.bar){let E=0;for(const w of o.words){const p=(t-at(w))/(st.ms/1000);if(p>0)E=Math.max(E,w.x+w.w*eo(p))}if(E){g.fillStyle=o.bar;g.fillRect(o.x-.04*o.s,o.base-.82*o.s,E+.08*o.s,.96*o.s)}}
    for(const w of o.words){const p0=t-at(w);if(p0<0&&st.fx!=='hush')continue;let c=o.c||st.W,q={x:0,y:0,s:1,a:1,r:0};
      if(st.hl&&w.i===act)c=st.hl;if(o.tag)c=lum(st.ac)>145?'#18181c':st.W;
      if(st.mo==='word'){const p=cl(p0/(st.ms/1000)),f=keys(p,o.fr);q={s:f[1],x:f[2]*o.s,y:f[3]*o.s,a:f[4],r:0,p0:p};if(st.blur&&p<1)q.b=(1-p)**2*o.s*.11;if(o.wipe&&p<.8){q.m='word';q.p=Math.min(1,p*1.25+.08)}}
      if(st.mo==='fx'){if(st.fx==='pulse'){const on=w.i===act;q.a=(w.i>act?.38:1)*cl(t/.1);c=on?st.ac:st.W;q.s=on?1+.04*Math.sin(Math.PI*cl((t-w.i*GP)/.21)):1}
        else q=fxState(st.fx,cl(p0/((MS[st.fx]||209)/1000)+(p0>=0?.1:0)),o,o.ac||o.tag);if(st.fx==='hush')q.a*=cl(t/.2)}
      if(q.a<=0)continue;g.save();g.globalAlpha*=q.a;const X=o.x+w.x,h=o.asc+o.desc;
      if(q.m&&(q.l??0)<1||q.m==='word'&&q.p<1){g.beginPath();if(q.m==='row')g.rect(-l.W,o.y-4,l.W*3,h+8);if(q.m==='left')g.rect(-8,-l.H,l.W*2,l.H*3);if(q.m==='right')g.rect(-l.W,-l.H,l.W*2+6,l.H*3);if(q.m==='word'){const P=q.step?Math.ceil(q.p*w.t.length)/w.t.length:q.p;g.rect(X-.12*o.s,-l.H,(w.w+.3*o.s)*P,l.H*3)}g.clip()}
      if(o.tag){g.beginPath();g.rect(o.x-o.px,o.y-o.py,(o.w+2*o.px)*eo(p0/.17),h+2*o.py);g.clip()}
      if(q.b>.3)g.filter=`blur(${Math.min(22,q.b*z)}px)`;
      const mx=w.x+w.w/2,tl=o.tilt||0;g.translate(X+w.w/2+q.x,o.base-o.s*.35+q.y+(mx-o.w/2)*tl);g.rotate(tl+q.r);g.scale(q.s,q.s);g.translate(-w.w/2,o.s*.35);if(o.k)g.transform(1,0,o.k,1,0,0);
      ink(w,o,st,c,z);g.restore()}
    if(o.streak&&t>t0){const p=cl((t-t0)/.3);if(p<1){g.save();g.globalAlpha=Math.sin(Math.PI*p)*.86;g.translate(o.x+o.w*p,o.base-.45*o.s);g.rotate(-.31);const q=g.createLinearGradient(-2*o.s,0,.6*o.s,0);q.addColorStop(0,o.c+'00');q.addColorStop(.8,o.c);q.addColorStop(1,'#fffbe7');g.fillStyle=q;g.fillRect(-2*o.s,0,2.6*o.s,.03*o.s);g.restore()}}}
  g.restore()}
const B2=new OffscreenCanvas(270,480),b=B2.getContext('2d');
function bg(i,t){const st=S[i],w=270,h=480,hue=[255,232,268,218][i%4];const q=b.createLinearGradient(0,0,80,h);
  if(st.light){q.addColorStop(0,'#fbe3cb');q.addColorStop(1,'#e9b48c')}else if(st.bg){q.addColorStop(0,st.bg);q.addColorStop(1,shade(st.bg,.45))}else{q.addColorStop(0,`hsl(${hue} 45% 20%)`);q.addColorStop(1,`hsl(${hue+30} 45% 10%)`)}
  b.fillStyle=q;b.fillRect(0,0,w,h);for(let k=0;k<11;k++){const r=24+rnd(k*3+i)*42,x=rnd(k*7+i*5)*w+Math.sin(t*.5+k)*6,y=rnd(k*11+i*3)*h-t*4.5*(.5+rnd(k)),c=b.createRadialGradient(x,y,0,x,y,r),H=hue+rnd(k+i)*80-40,f=(a)=>st.light?`rgba(255,246,232,${a*1.5})`:st.bg?`rgba(255,235,215,${a*.28})`:`hsl(${H} 60% 58% / ${a})`;c.addColorStop(0,f(.28));c.addColorStop(.75,f(.18));c.addColorStop(1,f(0));b.fillStyle=c;b.fillRect(x-r,y-r,2*r,2*r)}
  g.imageSmoothingQuality='high';g.drawImage(B2,0,0,1080,1920)}
function frame(n){const T=n/FPS,i=Math.min(S.length-1,Math.floor(T/D+1e-6)),t=T-i*D,c=S[i].light?'40,24,14':'255,255,255';g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.filter='none';bg(i,t);style(i,t);
  g.textAlign='center';g.letterSpacing='0px';g.fillStyle=`rgba(${c},.95)`;g.font='600 46px Inter';g.fillText(`${String(i+1).padStart(2,'0')}   ${S[i].n}`,540,1580);g.fillStyle=`rgba(${c},.65)`;g.font='500 32px Inter';g.fillText(S[i].note,540,1632);g.fillStyle=`rgba(${c},.18)`;g.fillRect(140,1690,800,6);g.fillStyle=`rgb(${c})`;g.fillRect(140,1690,800*T/(S.length*D),6)}
async function go(){const q=new URLSearchParams(location.search),post=(p,b)=>fetch(p,{method:'POST',body:b});try{
  const bad=[];for(const f of new Set(S.flatMap(s=>s.rows.map(o=>fnt(o.f,50))).concat('600 46px "Inter"','500 32px "Inter"')))if(!(await document.fonts.load(f)).length)bad.push(f);
  await post('/log','styles '+S.length+' missing fonts: '+(bad.join()||'none'));
  if(q.get('sheet')){const ts=q.get('sheet').split(',').map(Number),per=ts.length>1?10:25,C=ts.length>1?ts.length*2:5,cw=ts.length>1?225:400,ch=cw*.62;
    for(let p=0;p*per<S.length;p++){const o=new OffscreenCanvas(C*cw,(ts.length>1?5:5)*(ch+18)),h=o.getContext('2d');h.font='13px Arial';
      for(let k=0;k<per&&p*per+k<S.length;k++){const id=p*per+k;ts.forEach((a,j)=>{frame(Math.round((id*D+a)*FPS));const x=ts.length>1?((k%2)*ts.length+j)*cw:(k%5)*cw,y=Math.floor(k/(ts.length>1?2:5))*(ch+18);h.drawImage(cv,0,565,1080,670,x,y,cw-3,ch);if(!j){h.fillStyle='#fff';h.fillText((id+1)+' '+S[id].n,x+4,y+ch+13)}})}
      await post('/sheet?n='+ts.length+'_'+p,await o.convertToBlob({type:'image/jpeg',quality:.9}))}}
  else{const N=Math.round(S.length*D*FPS),k=+q.get('part'),K=+q.get('of');for(let n=Math.floor(N*k/K);n<Math.floor(N*(k+1)/K);n++){frame(n);await post('/frame',await new Promise(r=>cv.toBlob(r,'image/jpeg',.93)))}}
  await post('/done','ok')}catch(e){await post('/log','ERR '+e.stack);await post('/done','err')}}
go();
