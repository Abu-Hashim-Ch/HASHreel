import http from 'http';import fs from 'fs';import path from 'path';import {spawn} from 'child_process';
const dir=import.meta.dirname,part=process.argv[2]==='part'?process.argv.slice(3):null,sheet=part?null:process.argv[2];let ff;
if(!sheet)ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','h264_nvenc','-preset','p6','-cq','19','-b:v','0','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart',path.join(dir,`part${part[0]}.mp4`)],{stdio:['pipe','inherit','inherit']});
let n=0,ch;const srv=http.createServer((q,r)=>{const u=new URL(q.url,'http://x');
 if(q.method==='POST'){const b=[];q.on('data',d=>b.push(d));q.on('end',async()=>{const d=Buffer.concat(b);
  if(u.pathname==='/log')console.log(d.toString());
  if(u.pathname==='/sheet')fs.writeFileSync(path.join(dir,`sheet_${u.searchParams.get('n')}.jpg`),d);
  if(u.pathname==='/frame'){n++;if(!ff.stdin.write(d))await new Promise(k=>ff.stdin.once('drain',k))}
  r.end('ok');if(u.pathname==='/done'){console.log(d.toString(),n,'frames');const end=()=>{ch.kill();process.exit()};if(ff){ff.on('close',c=>{console.log('ffmpeg',c);end()});ff.stdin.end()}else end()}});return}
 const f=u.pathname==='/'?'index.html':u.pathname.slice(1);if(!['index.html','styles.js','draw.js'].includes(f)){r.statusCode=404;return r.end()}
 r.setHeader('content-type',f.endsWith('js')?'text/javascript':'text/html');r.end(fs.readFileSync(path.join(dir,f)))});
srv.listen(0,'127.0.0.1',()=>{ch=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--no-first-run',`--user-data-dir=${process.env.TEMP}\\cap-prev-${process.pid}`,`http://127.0.0.1:${srv.address().port}/${sheet?'?sheet='+sheet:'?part='+part[0]+'&of='+part[1]}`],{stdio:'ignore'})});
