const cv=document.getElementById('c'),g=cv.getContext('2d');
const D=2.4,FPS=30,T0=.12,GAP=.24,CX=540,CY=900;
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),eo=x=>1-Math.pow(1-cl(x),3);
const back=(x,k=1.9)=>{x=cl(x)-1;return 1+(k+1)*x*x*x+k*x*x};
const rnd=n=>{const s=Math.sin(n*127.1+31.7)*43758.5453;return s-Math.floor(s)};
const font=w=>`${w.f[2]?'italic ':''}${w.f[1]} ${w.s}px "${w.f[0]}"`;
function setFont(w){g.font=font(w);g.letterSpacing=(w.ls||0)+'px';g.textBaseline='alphabetic';g.textAlign='left'}
function layout(st){
  const [,,src,cls,an,o={}]=st;let lines=src;
  if(o.wrap){const w=src[0].split(' ');lines=[];while(w.length)lines.push(w.splice(0,o.wrap).join(' '))}
  let n=0,mk=null;
  const L=lines.map(l=>l.split(' ').map(t=>{ // marks may span words
    const m=t[0]; if(!mk&&(m==='*'||(m==='_'&&t.length>1))){mk=m;t=t.slice(1)}
    const k=mk==='*'?'b':mk==='_'?'c':'a'; if(mk&&t.endsWith(mk)){t=t.slice(0,-1);mk=null}
    const q={t,i:n++,...cls[k]};if(q.f[0]==='Inter'&&q.f[1]>=800&&!q.ls)q.ls=-q.s*.04;return q}));
  const meas=()=>L.map(l=>{let x=0;l.forEach((w,j)=>{setFont(w);w.w=g.measureText(w.t).width-(w.ls||0);if(j)x+=Math.max(w.s,l[j-1].s)*(w.f[0]==='Shadows Into Light'?.34:.25)+(w.ls||0);w.x=x;x+=w.w});return x});
  let ws=meas();const mx=940-(o.box?o.box.px*2:0),k=Math.min(1,mx/Math.max(...ws));
  if(an!=='one'&&k<1){L.flat().forEach(w=>{w.s*=k;if(w.ls)w.ls*=k});ws=meas()}
  // baselines: gap from the size of both lines
  const sz=L.map(l=>Math.max(...l.map(w=>w.s*(w.f[0]==='Anton'?1.2:1)))),lh=o.lh||1.15;let y=0;const ys=sz.map((s,i)=>y+=i?(s*.72+sz[i-1]*.28)*lh:s*.74);
  const H=ys.at(-1)+(sz.at(-1)*.06),maxW=Math.max(...ws);
  L.forEach((l,i)=>l.forEach(w=>{w.px=w.x+(o.al==='left'?CX-maxW/2:CX-ws[i]/2);w.py=CY-H/2+ys[i];w.line=i}));
  return {words:L.flat(),L,H,maxW,an,o,top:CY-H/2,sz}
}
function paint(w,x,y,c,txt=w.t){
  setFont(w);const sh=w.sh===0?null:(w.sh||soft);
  if(w.sk){g.transform(1,0,w.sk,1,0,0)}
  if(w.x3){g.fillStyle=w.x3[0];for(let i=w.x3[1];i>0;i--)g.fillText(txt,x+i*.55,y+i)}
  let fill=c||w.c||W;
  if(w.g&&!c){const q=g.createLinearGradient(0,y-w.s*.75,0,y+w.s*.2);q.addColorStop(0,w.g[0]);q.addColorStop(1,w.g[1]);fill=q}
  if(sh){g.shadowColor=sh.c;g.shadowBlur=sh.b*(w.glow??1);g.shadowOffsetY=sh.y||0}
  if(w.st){g.lineJoin='round';g.lineWidth=w.st[1];g.strokeStyle=w.st[0];g.strokeText(txt,x,y);g.shadowColor='transparent'}
  g.fillStyle=fill;g.fillText(txt,x,y);if(sh&&!sh.y&&!w.st)g.fillText(txt,x,y);
  g.shadowColor='transparent';g.shadowBlur=0;g.shadowOffsetY=0;
}
function rr(x,y,w,h,r){g.beginPath();g.roundRect(x,y,w,h,r)}
function bg(i,t){
  const h=[255,232,268,218][i%4],q=g.createLinearGradient(0,0,300,1920);q.addColorStop(0,`hsl(${h} 45% 20%)`);q.addColorStop(1,`hsl(${(h+50)%360} 45% 11%)`);g.fillStyle=q;g.fillRect(0,0,1080,1920);
  for(let k=0;k<12;k++){const r=90+rnd(k*3+i)*170,x=rnd(k*7+i*5)*1080+Math.sin(t*.5+k)*26,y=rnd(k*11+i*3)*1920-t*18*(.5+rnd(k));
    const c=g.createRadialGradient(x,y,0,x,y,r),hh=(h+rnd(k+i)*80-40)%360;c.addColorStop(0,`hsl(${hh} 60% 60% / .3)`);c.addColorStop(.75,`hsl(${hh} 60% 55% / .2)`);c.addColorStop(1,`hsl(${hh} 60% 50% / 0)`);g.fillStyle=c;g.fillRect(x-r,y-r,2*r,2*r)}
}
const cache={};
function styleAt(i,t){
  const st=S[i],l=cache[i]??=layout(st),{an,o,words:ws}=l,jump=Math.floor(t*9);
  g.save();g.globalAlpha=cl((D-t)/.14);const A=g.globalAlpha;
  // whole-caption transforms and box
  let bw=l.maxW+(o.box?o.box.px*2:0),bh=l.H+(o.box?o.box.py*2:0);
  if(an==='peel'){const p=back(t/.4,1.6),e=cl(t/.4);g.translate(CX,CY);g.rotate((1-e)*-.16);g.scale(.5+.5*p,.5+.5*p);g.translate(-CX,-CY);g.globalAlpha=A*cl(t/.12)}
  if(an==='linefade'){const e=eo(t/.8);g.globalAlpha=A*e;const s=.96+.04*eo(t/1.6);g.translate(CX,CY);g.scale(s,s);g.translate(-CX,-CY)}
  if(an==='shake'&&t<1.5){const la=ws.filter(w=>t>T0+w.i*GAP).at(-1);if(la){const q=t-T0-la.i*GAP,a=Math.max(0,1-q/.25)*16;g.translate((rnd(t*90)-.5)*a,(rnd(t*70+9)-.5)*a)}}
  if(o.box){const e=an==='boxopen'?eo(t/.4):an==='peel'?1:eo(t/.25),x=CX-bw/2,y=CY-bh/2;g.save();
    if(o.box.sh){g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=26;g.shadowOffsetY=10}
    if(an!=='boxopen')g.globalAlpha*=e;g.fillStyle=o.box.c;const w=an==='boxopen'?bw*e:bw;rr(x,y,w,bh,o.box.r);g.fill();g.restore();
    if(o.box.lines){g.fillStyle='rgba(70,110,220,.25)';g.fillRect(x,y+bh*.74,bw,3);g.fillStyle='rgba(224,60,60,.35)';g.fillRect(x+18,y,3,bh)}
    if(an==='boxopen'){rr(x,y,w,bh,0);g.clip()}}
  if(an==='one'){const k=cl(Math.floor((t-.05)/.44),0,ws.length-1),w=ws[k],q=t-.05-k*.44;if(t>.05){setFont(w);const ww=g.measureText(w.t).width,s=.72+.28*back(q/.18,2.4);g.translate(CX,CY);g.scale(s,s);g.globalAlpha*=cl(q/.06);paint(w,-ww/2,w.s*.27)}g.restore();return}
  const act=cl(Math.floor((t-T0)/.3),-1,ws.length-1);
  if(an==='wordbox'&&act>=0){const a=ws[act],b=ws[Math.max(0,act-1)],e=eo((t-T0-act*.3)/.14),m=(p,q)=>p+(q-p)*e;g.fillStyle=o.wb.c;rr(m(b.px,a.px)-18,m(b.py,a.py)-a.s*.86,m(b.w,a.w)+36,a.s*1.18,18);g.fill()}
  for(const w0 of ws){const w={...w0};let q=t-T0-w.i*GAP,al=1,s=1,dx=0,dy=0,bl=0,ro=0,c=null,txt=w.t,clip=null;
    if(['karaoke','wordbox','peel','boxopen','linefade','spread','type','write'].includes(an))q=9;
    switch(an){
    case'rise':al=cl(q/.22);dy=(1-eo(q/.32))*46;break;
    case'blur':al=cl(q/.3);bl=(1-eo(q/.42))*22;break;
    case'blurrise':al=cl(q/.35);bl=(1-eo(q/.5))*20;dy=(1-eo(q/.55))*70;break;
    case'zoom':al=cl(q/.25);s=1.35-.35*eo(q/.45);bl=(1-eo(q/.35))*14;break;
    case'pop':al=cl(q/.08);s=.6+.4*back(q/.24,2.4);break;
    case'bounce':al=cl(q/.06);s=q<0?0:1-Math.exp(-q*9)*Math.cos(q*22);ro=Math.exp(-q*7)*Math.sin(q*20)*.08;break;
    case'slam':al=cl(q/.1);s=1+1.1*Math.pow(1-cl(q/.18),2);if(q>.18)s=1-.05*Math.max(0,1-(q-.18)/.12);break;
    case'slide':al=cl(q/.2);dx=-(1-eo(q/.36))*130;break;
    case'tilt':al=cl(q/.16);ro=-(1-back(q/.36,2))*.3;dy=(1-eo(q/.3))*50;break;
    case'shake':al=cl(q/.05);s=1+.5*(1-eo(q/.16));break;
    case'karaoke':{const on=cl((t-T0-w.i*.24)/.14);al=.38+.62*on;s=1+.07*Math.sin(Math.PI*cl((t-T0-w.i*.24)/.32));break}
    case'wordbox':if(w.i===act){c=o.wb.t;w.sh=0}break;
    case'boxopen':case'linefade':case'peel':break;
    case'spread':{al=eo(t/.9);const k=eo(t/2);w.ls=-4+14*k;setFont(w);break}
    case'wiggle':al=cl(q/.1);ro=(rnd(jump*3+w.i)-.5)*.05;dx=(rnd(jump*5+w.i)-.5)*8;dy=(rnd(jump*7+w.i)-.5)*8;clip=cl(q/.24);break;
    case'chalk':al=cl(q/.08)*(.82+.18*rnd(jump+w.i*9));dx=(rnd(jump*5+w.i)-.5)*4;dy=(rnd(jump*3+w.i)-.5)*4;break;
    case'ember':al=cl(q/.15);w.glow=.65+.7*rnd(Math.floor(t*14)+w.i);s=.9+.1*eo(q/.3);break;
    case'pulse':al=cl(q/.3);w.glow=.5+.8*(.5+.5*Math.sin(t*6));bl=(1-eo(q/.35))*12;break;
    case'scriptlast':if(w.f[0]==='Pacifico')clip=eo(q/.55)*(q>0);else{al=cl(q/.2);dy=(1-eo(q/.28))*36}break;
    case'write':case'type':break}
    if(an==='spread'){ // the line is laid out again as it opens
      const line=l.L[0].map(v=>v.t).join(' ');if(w.i)continue;setFont(w);const tw=g.measureText(line).width-w.ls;g.save();g.globalAlpha*=al;paint(w,CX-tw/2,w.py,null,line);g.restore();continue}
    if(an==='write'||an==='type'){const line=l.L[0].map(v=>v.t).join(' ');
      if(an==='type'){const n=ws.slice(0,w.i).reduce((a,v)=>a+v.t.length+1,0),k=Math.floor((t-.1)*13)-n;if(k<=0)continue;txt=w.t.slice(0,k);if(w.i===ws.length-1&&txt.endsWith('_')&&Math.floor(t*3)%2)txt=txt.slice(0,-1)}
      else clip=cl((t-.2-w.i*.34)/.34)}
    if(al<=0||clip===0||s<=0)continue;
    const mx=w.px+w.w/2,my=w.py-w.s*.33;g.save();g.globalAlpha*=al;if(bl>.3)g.filter=`blur(${bl}px)`;
    g.translate(mx+dx,my+dy);g.rotate(ro);g.scale(s,s);
    if(clip!==null&&clip<1){g.beginPath();g.rect(-w.w/2-40,-w.s*1.4,(w.w+80)*clip,w.s*3);g.clip()}
    paint(w,-w.w/2,w.s*.33,c,txt);g.restore()}
  g.restore();
}
function frame(n){const T=n/FPS,i=Math.min(S.length-1,Math.floor(T/D+1e-6)),t=T-i*D;
  g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.filter='none';bg(i,t);styleAt(i,t);
  g.textAlign='center';g.letterSpacing='0px';g.fillStyle='rgba(255,255,255,.95)';g.font='600 44px Poppins,Inter';g.font='600 46px Inter';g.fillText(`${String(i+1).padStart(2,'0')}   ${S[i][0]}`,540,1580);
  g.fillStyle='rgba(255,255,255,.6)';g.font='600 32px Inter';g.fillText(S[i][1],540,1632);
  g.fillStyle='rgba(255,255,255,.18)';g.fillRect(140,1690,800,6);g.fillStyle='#fff';g.fillRect(140,1690,800*(T/(S.length*D)),6)}
async function go(){
  const q=new URLSearchParams(location.search),post=(p,b)=>fetch(p,{method:'POST',body:b});
  try{
  const fs=[...new Set(Object.values(F).map(f=>font({f,s:50})))];const bad=[];
  for(const f of fs){const r=await document.fonts.load(f,'Aa₹');if(!r.length)bad.push(f)}
  await post('/log',`styles ${S.length}, fonts missing: ${bad.join('; ')||'none'}`);
  const blob=()=>new Promise(r=>cv.toBlob(r,'image/jpeg',.95));
  if(q.get('sheet')){ // contact sheets: each style at a given moment
    const ts=q.get('sheet').split(',').map(Number),N=12;
    for(const at of ts)for(let p=0;p*N<S.length;p++){const o=new OffscreenCanvas(1800,1290),h=o.getContext('2d');
      for(let k=0;k<N&&p*N+k<S.length;k++){frame(Math.round(((p*N+k)*D+at)*FPS));h.drawImage(cv,0,500,1080,1160,(k%4)*450,Math.floor(k/4)*430,446,426)}
      await post(`/sheet?n=${at}_${p}`,await o.convertToBlob({type:'image/jpeg',quality:.9}))}
  }else{const N=Math.round(S.length*D*FPS);for(let n=0;n<N;n++){frame(n);await post('/frame',await blob())}}
  await post('/done','ok')}catch(e){await post('/log','ERR '+e.stack);await post('/done','err')}
}
go();
