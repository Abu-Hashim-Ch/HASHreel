const cv=document.getElementById('c'),g=cv.getContext('2d');
const D=2.6,FPS=30,CX=540,CY=900,TI=.12,TO=2.5,GAP=.32,Y='#FFE000',W='#fff';
const A=['Geist',600],AB=['Geist',800],AR=['Arial',700],AM=['Inter',500],MO=['Montserrat',800],PO=['Poppins',700];
// name, motion note, lines [text, font, size, colour, tracking/1000], anim
const S=[
['One Word','Hard cut, one word at a time',[['bolo kam karo zyada',AR,230,W,-60]],'one'],
['Word Stack','Words cut in as spoken',[['kahaniyan hi',['Gloock',400],150,'#F3E84A',-10],['yaad rehti hain',['Gloock',400],150,'#F3E84A',-10]],'appear',.86],
['Wiggle Write','Every letter wobbles',[['make something',['Gochi Hand',400],165,'#F4B930'],['with your hands',['Gochi Hand',400],165,'#F4B930']],'boil',.95],
['Chalk Lines','Both lines cut in whole',[['WELCOME TO',['Fredericka the Great',400],93,'#F2EEE3',20],['CLASS TEN',['Cabin Sketch',700],175,'#F2EEE3',20]],'cut',.95],
['Blur Rise','Words rise out of a blur',[['thodi si shaanti',AM,125,W,-10],['bahut zaroori hai',AM,125,W,-10]],'rise',1.1],
['Word Appear','Words pop in instantly',[['bina ruke chalo',A,125,W]],'appear'],
['Slide Up','Each word slides up',[['one step higher',A,125,W]],'up'],
['Word Fade','Each word fades in',[['softly and slowly',A,125,W]],'wfade'],
['Karaoke','Spoken word lights up',[['sing along with me',A,120,W]],'karaoke'],
['Creator Caps','Punch in, accent on each word',[['STOP SCROLLING NOW',AB,120,W]],'caps'],
['Gaming','Heavy punch with a small shake',[['BOSS FIGHT TIME',AB,98,W]],'gaming'],
['With Background','Text and box fade together',[['read this anywhere',A,112,W]],'boxed'],
['Emphasis','Small lead-in, then big payoff',[['one small change',A,72,W],['DOUBLED OUR SALES',AB,118,W]],'two',1.1],
['Font Pair','Serif lead-in, bold payoff',[['it was never about',['Georgia',400,1],78,W],['the product',A,142,W]],'two',1.05],
['Minimal','Small wide caps, no motion',[['NOTHING EXTRA HERE',AM,62,W,120]],'cut'],
['Typewriter','Letters type on steadily',[['dear diary, aaj...',A,120,W]],'type'],
['Bounce','Springs in and settles',[['uchhal ke aao',A,118,W]],'bounce'],
['Static','No animation',[['simple subtitles',A,125,W]],'cut'],
['Fade In','Whole line fades in',[['good evening',PO,130,W]],'fade'],
['Block Wipe','A block uncovers the line',[['Grand opening',PO,125,W]],'block'],
['Block Lines','Two blocks cross the text',[['Limited edition',PO,122,W]],'blocks'],
['Drop Down','Words drop from above',[['It falls into place',PO,104,W]],'down'],
['Letter Scale','Letters grow in random order',[['Pop, pop, pop!',MO,120,W]],'lscale'],
['Side Reveal','Letters fade in left to right',[['Introducing',PO,150,W]],'side'],
['Side Slide','Words lean in from the right',[['Coming through',MO,112,W]],'sidein'],
['Slide + Colour','Accent word slides in tilted',[['*Fresh* arrivals',MO,118,W]],'colour'],
];
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),sm=x=>{x=cl(x);return x*x*(3-2*x)},eo=x=>1-Math.pow(1-cl(x),3);
const kf=(t,k)=>{if(t<=k[0][0])return k[0][1];for(let i=1;i<k.length;i++)if(t<=k[i][0])return k[i-1][1]+(k[i][1]-k[i-1][1])*sm((t-k[i-1][0])/(k[i][0]-k[i-1][0]));return k.at(-1)[1]};
const rnd=n=>{const s=Math.sin(n*127.1+31.7)*43758.5453;return s-Math.floor(s)};
const fnt=(f,s)=>`${f[2]?'italic ':''}${f[1]} ${s}px "${f[0]}"`;
const set=w=>{g.font=fnt(w.f,w.s);g.letterSpacing=w.ls+'px';g.textAlign='left'};
const cache={};
function layout(st){const [,,L,an,lh=1.15]=st;let n=0,ys=[],y=0;
  const rows=L.map(([txt,f,s,c,tr=0],li)=>{let o={f,s,ls:s*tr/1000};set(o);const plain=txt.replace(/\*/g,'');let w=g.measureText(plain).width-o.ls;
    if(an!=='one'&&w>930){o.s*=930/w;o.ls=o.s*tr/1000;set(o);w=g.measureText(plain).width-o.ls}
    let at=0;const words=txt.split(' ').map(t=>{const hl=t[0]==='*';t=t.replace(/\*/g,'');const x=at?g.measureText(plain.slice(0,at)).width:0;const r={...o,t,x:CX-w/2+x,c,hl,i:n++,li,w:g.measureText(t).width-o.ls};
      r.ch=[...t].map((ch,k)=>({ch,x:k?g.measureText(t.slice(0,k)).width:0,w:g.measureText(ch).width-o.ls,n:at+k}));at+=t.length+1;return r});
    y+=li?(o.s*.74+(ys.ps||0)*.26)*lh:o.s*.74;ys.ps=o.s;ys.push(y);return{words,w,s:o.s,len:plain.length}});
  const H=y+rows.at(-1).s*.04;rows.forEach((r,i)=>{r.y=CY-H/2+ys[i];r.words.forEach(w=>w.y=r.y)});return{rows,words:rows.flatMap(r=>r.words),H}}
function txt(w,s,x,y,c){set(w);if(w.st){g.lineJoin='round';g.lineWidth=w.st*2;g.strokeStyle='#000';g.strokeText(s,x,y)}else{g.shadowColor='rgba(0,0,0,.45)';g.shadowBlur=16;g.shadowOffsetY=4}
  g.fillStyle=c||w.c;g.fillText(s,x,y);g.shadowColor='transparent';g.shadowBlur=0;g.shadowOffsetY=0}
function bg(i,t){const h=[255,232,268,218][i%4],q=g.createLinearGradient(0,0,300,1920);q.addColorStop(0,`hsl(${h} 45% 20%)`);q.addColorStop(1,`hsl(${h+30} 45% 10%)`);g.fillStyle=q;g.fillRect(0,0,1080,1920);
  for(let k=0;k<12;k++){const r=90+rnd(k*3+i)*170,x=rnd(k*7+i*5)*1080+Math.sin(t*.5+k)*26,y=rnd(k*11+i*3)*1920-t*18*(.5+rnd(k)),c=g.createRadialGradient(x,y,0,x,y,r),hh=h+rnd(k+i)*80-40;
    c.addColorStop(0,`hsl(${hh} 60% 60% / .28)`);c.addColorStop(.75,`hsl(${hh} 60% 55% / .18)`);c.addColorStop(1,`hsl(${hh} 60% 50% / 0)`);g.fillStyle=c;g.fillRect(x-r,y-r,2*r,2*r)}}
function about(x,y,f){g.translate(x,y);f();g.translate(-x,-y)}
function style(i,t){const st=S[i],an=st[3],l=cache[i]??=layout(st),q=t-TI,at=w=>TI+w.i*GAP,out=sm((TO-t)/.16);
  if(t<TI||t>TO)return;g.save();
  const all=(f)=>l.words.forEach(w=>{const p=t-at(w);if(p<0)return;g.save();f(w,p);g.restore()});
  const plain=c=>l.words.forEach(w=>txt(w,w.t,w.x,w.y,c&&c(w)));
  const act=Math.min(l.words.length-1,Math.floor(q/GAP));
  switch(an){
  case'one':{const w=l.words[Math.min(l.words.length-1,Math.floor(q/.55))];txt(w,w.t,CX-w.w/2,CY+w.s*.27);break}
  case'cut':plain();break;
  case'appear':g.globalAlpha=out;all(w=>txt(w,w.t,w.x,w.y));break;
  case'boil':g.globalAlpha=out;all(w=>{const j=Math.floor(t*8);w.ch.forEach((c,k)=>{const r=n=>rnd(j*13.7+w.i*5.1+k*3.3+n)*2-1,a=w.s*.028;g.save();about(w.x+c.x+c.w/2+r(1)*a,w.y-w.s*.3+r(2)*a,()=>g.rotate(r(3)*4*Math.PI/180));txt(w,c.ch,w.x+c.x+r(1)*a,w.y+r(2)*a);g.restore()})});break;
  case'rise':g.globalAlpha=out;all((w,p)=>{const e=cl(p/.30);g.globalAlpha*=e;if(e<1)g.filter=`blur(${(1-e)*w.s*.11}px)`;txt(w,w.t,w.x,w.y+(1-e)*w.s*.42)});break;
  case'up':g.globalAlpha=out;all((w,p)=>{const e=cl(p/.16);g.globalAlpha*=e;txt(w,w.t,w.x,w.y+(1-e)*w.s*.55)});break;
  case'wfade':g.globalAlpha=out;all((w,p)=>{g.globalAlpha*=cl(p/.20);txt(w,w.t,w.x,w.y)});break;
  case'karaoke':g.globalAlpha=Math.min(out,sm(q/.2));plain(w=>w.i===act?Y:W);break;
  case'caps':{const s=kf(q,[[0,.6],[.117,1.1],[.18,1]]);g.globalAlpha=Math.min(out,sm(q/.09));about(CX,CY,()=>g.scale(s,s));all(w=>txt(w,w.t,w.x,w.y,w.i===act?Y:W));break}
  case'gaming':{const P=.085,s=kf(q,[[0,.45],[P,1.18],[P*1.7,.96],[P*2.4,1]]),r=kf(q,[[0,-2.6],[P,1.8],[P*1.8,-.7],[P*2.6,0]]);g.globalAlpha=Math.min(out,sm(q/.05));about(CX,CY,()=>{g.scale(s,s);g.rotate(r*Math.PI/180)});all(w=>{w={...w,st:w.s*.105};txt(w,w.t,w.x,w.y)});break}
  case'boxed':{g.globalAlpha=Math.min(out,sm(q/.2));const r=l.rows[0];g.fillStyle='rgba(8,8,10,.88)';g.beginPath();g.roundRect(CX-r.w/2-34,CY-r.s*.72,r.w+68,r.s*1.4,24);g.fill();plain();break}
  case'two':l.rows.forEach((r,k)=>{const p=q-k*.55;if(p<0)return;g.globalAlpha=Math.min(out,sm(p/.25));r.words.forEach(w=>txt(w,w.t,w.x,w.y))});break;
  case'type':{g.globalAlpha=out;const r=l.rows[0],n=Math.floor(cl(q/.9)*r.len+1e-6),s=S[i][2][0][0].slice(0,n),w=l.words[0];txt(w,s,w.x,w.y);break}
  case'bounce':{const b=.34,s=kf(q,[[0,.3],[b*.4,1.2],[b*.65,.92],[b*.85,1.05],[b,1]]);g.globalAlpha=Math.min(out,sm(q/.2));about(CX,CY,()=>g.scale(s,s));plain();break}
  case'fade':g.globalAlpha=Math.min(out,sm(q/.7));plain();break;
  case'block':{const r=l.rows[0],x0=CX-r.w/2,bw=r.s*.42,e=q<1.3?sm(q/.6):1-sm((q-1.7)/.55),x=x0+(r.w+bw)*e;g.save();g.beginPath();g.rect(x0-20,0,x-x0-bw+20+bw*.5,1920);g.clip();plain();g.restore();if(e>.002&&e<.998){g.fillStyle='#4fa30c';g.fillRect(x-bw,r.y-r.s*.84,bw,r.s*1.06)}break}
  case'blocks':{const r=l.rows[0],x0=CX-r.w/2-12,ww=r.w+24,top=r.y-r.s*.86,h=r.s*1.12,half=h/2;
    for(let k=0;k<2;k++){const p=q-k*.1,y=top+k*half,a=sm(p/.3),b=sm((p-.3)/.3),c=sm((p-1.55)/.25),d=sm((p-1.8)/.25);
      const show=b*(1-c);if(show>0){g.save();g.beginPath();g.rect(x0-10,y,(c>0?ww*(1-c):ww*b)+10,half);g.clip();plain();g.restore()}
      g.fillStyle='#d4141c';if(p<.6&&a>b)g.fillRect(x0+ww*b,y,ww*(a-b),half);if(c>d)g.fillRect(x0+ww*(1-c),y,ww*(c-d),half)}break}
  case'down':g.globalAlpha=out;l.words.forEach(w=>{const p=q-w.i*.14;if(p<0)return;const e=eo(p/.3);g.save();g.globalAlpha*=cl(p/.22);txt(w,w.t,w.x,w.y-(1-e)*w.s*.6);g.restore()});break;
  case'lscale':l.words.forEach(w=>w.ch.forEach((c,k)=>{const o=rnd(w.i*9+k*2.3),e=q<1.4?eo((q-o*.35)/.22):1-eo((q-1.9-o*.25)/.18);if(e<=0)return;g.save();about(w.x+c.x+c.w/2,w.y-w.s*.3,()=>g.scale(e,e));txt(w,c.ch,w.x+c.x,w.y);g.restore()}));break;
  case'side':g.globalAlpha=out;l.words.forEach(w=>w.ch.forEach(c=>{const e=eo((q-c.n*.05)/.4);if(e<=0)return;g.save();g.globalAlpha*=e;txt(w,c.ch,w.x+c.x-(1-e)*26,w.y);g.restore()}));break;
  case'sidein':case'colour':l.words.forEach(w=>{const p=q-w.i*.22;if(p<0)return;const e=eo(p/.34),x=sm((q-2.02-w.i*.08)/.24);g.save();g.globalAlpha=cl(p/.2)*(1-x);const lean=w.hl?-.2:-.2*(1-e)-.2*x;
      g.translate(w.x+(1-e)*170-x*120,w.y);g.transform(1,0,lean,1,0,0);txt(w,w.t,0,0,w.hl?'#ff9f1a':W);g.restore()});break;
  }g.restore()}
function frame(n){const T=n/FPS,i=Math.min(S.length-1,Math.floor(T/D+1e-6)),t=T-i*D;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.filter='none';bg(i,t);style(i,t);
  g.textAlign='center';g.letterSpacing='0px';g.fillStyle='rgba(255,255,255,.95)';g.font='600 46px Inter';g.fillText(`${String(i+1).padStart(2,'0')}   ${S[i][0]}`,540,1580);
  g.fillStyle='rgba(255,255,255,.6)';g.font='500 32px Inter';g.fillText(S[i][1],540,1632);g.fillStyle='rgba(255,255,255,.18)';g.fillRect(140,1690,800,6);g.fillStyle='#fff';g.fillRect(140,1690,800*T/(S.length*D),6)}
async function go(){const q=new URLSearchParams(location.search),post=(p,b)=>fetch(p,{method:'POST',body:b});try{
  const bad=[];for(const f of new Set(S.flatMap(s=>s[2].map(l=>fnt(l[1],50))).concat('600 46px "Inter"'))){const r=await document.fonts.load(f);if(!r.length&&!/Arial|Georgia/.test(f))bad.push(f)}
  await post('/log','styles '+S.length+' missing fonts: '+(bad.join()||'none'));
  if(q.get('sheet')){const ts=q.get('sheet').split(',').map(Number);for(let p=0;p*9<S.length;p++){const o=new OffscreenCanvas(ts.length*300,9*170),h=o.getContext('2d');
      for(let r=0;r<9&&p*9+r<S.length;r++)ts.forEach((a,k)=>{frame(Math.round(((p*9+r)*D+a)*FPS));h.drawImage(cv,0,640,1080,540,k*300,r*170,297,148);if(!k){h.fillStyle='#fff';h.font='14px Arial';h.fillText(S[p*9+r][0],4,r*170+163)}});await post('/sheet?n='+p,await o.convertToBlob({type:'image/jpeg',quality:.9}))}}
  else{const N=Math.round(S.length*D*FPS),k=+q.get('part'),K=+q.get('of');for(let n=Math.floor(N*k/K);n<Math.floor(N*(k+1)/K);n++){frame(n);await post('/frame',await new Promise(r=>cv.toBlob(r,'image/jpeg',.95)))}}
  await post('/done','ok')}catch(e){await post('/log','ERR '+e.stack);await post('/done','err')}}
go();
