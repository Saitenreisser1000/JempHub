// Oberfläche des NES-Teils
{
const $=i=>document.getElementById(i),{dis,esc}=window.SIM,N=new NES(),C=N.cpu,P=N.ppu,SEEN=[];
let on=false,run=false,own=[],pick='d0',tab='play',info=null,msg='',dirty=true,last=0,due=0,lastP=0,tile=0x88,pal=5,col=1,rom=null,edits={},files=[],ctx=null,node=null,snd=true,first=false,lay=[1,1],ready=false,sid='';
const REG={0x2000:'Grafik-Steuerung',0x2001:'Bild ein/aus',0x2002:'Grafik-Status',0x2003:'Sprite-Adresse',0x2004:'Sprite-Daten',0x2005:'Scrolling',0x2006:'Grafik-Adresse',0x2007:'Grafik-Daten',0x4014:'Sprites kopieren',0x4015:'Ton-Kanäle',0x4016:'Controller 1',0x4017:'Controller 2'};
const regn=a=>a>=0x2000&&a<0x4000?REG[0x2000|a&7]:REG[a]||(a>=0x4000&&a<0x4014?'Ton: '+['Puls 1','Puls 2','Dreieck','Rauschen','Samples'][a-0x4000>>2]:'');
// Speichern im Browser
const LS='simnes',state=()=>({own,pick,lay:null,pal:N.pal});
const save=()=>{try{localStorage.setItem(LS,JSON.stringify(state()))}catch{}};
const db=(mode,f)=>new Promise(r=>{try{const q=indexedDB.open('simnes',1);q.onupgradeneeded=()=>q.result.createObjectStore('rom',{keyPath:'n'});q.onerror=()=>r(null);q.onsuccess=()=>{try{const t=q.result.transaction('rom',mode),x=f(t.objectStore('rom'));t.oncomplete=()=>r(x.result);t.onerror=t.onabort=()=>r(null)}catch{r(null)}}}catch{r(null)}});
const b64=u=>btoa(String.fromCharCode(...u)),ub=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
function sramSave(){if(!N.dirty||!N.bat||!sid)return;N.dirty=0;try{localStorage.setItem('nessave-'+sid,b64(N.sram))}catch{}}
function opts(){$('nprog').innerHTML=`<optgroup label="Beispiele">${NESDEMO.map((d,i)=>`<option value="d${i}">${esc(d.n)}</option>`).join('')}</optgroup>`+(own.length?`<optgroup label="Eigene">${own.map((d,i)=>`<option value="o${i}">${esc(d.n)}</option>`).join('')}</optgroup>`:'')+(files.length?`<optgroup label="Geladene Dateien">${files.map((d,i)=>`<option value="f${i}">${esc(d.n)}</option>`).join('')}</optgroup>`:'');$('nprog').value=pick;$('ndel').hidden=pick[0]==='d'}
const cur=()=>{const i=+pick.slice(1);return pick[0]==='d'?NESDEMO[i]:pick[0]==='o'?own[i]:files[i]};
function boot(go){const c=cur();sramSave();info=null;msg='';try{if(pick[0]==='f'){rom=c.u;sid=c.n;N.load(rom);if(N.bat)try{const s=localStorage.getItem('nessave-'+sid);if(s)N.sram.set(ub(s))}catch{}}
    else{edits=c.t||{};const r=baueNes($('nsrc').value,edits);if(r.err){run=false;msg=`Zeile ${r.line+1}: ${r.err}.`;show('edit');const t=$('nsrc'),l=t.value.split('\n'),a=l.slice(0,r.line).join('\n').length+(r.line?1:0);t.focus();t.setSelectionRange(a,a+(l[r.line]||'').length);dirty=true;$('nmsg').textContent=msg;$('nmsg').scrollIntoView({block:'center'});return false}
      rom=r.rom;sid='';const pl=N.pal;N.load(rom);if(pl)N.region(1)}}
  catch(e){run=false;msg=typeof e==='string'?e:'Die Datei konnte nicht gelesen werden.';dirty=true;ready=false;return false}
  ready=first=true;P.showB=lay[0];P.showS=lay[1];SEEN.length=0;run=!!go;dirty=true;reg();return true}
function reg(){$('nreg').textContent=N.pal?'PAL, 50 Hz':'NTSC, 60 Hz'}
function choose(v,go){pick=v;const f=v[0]==='f';if(!f)$('nsrc').value=cur().s;$('nedbox').hidden=f;opts();if(f)show('play');boot(go);if(!f&&!msg)show(tab);save()}
function show(t){tab=t;$('ndis').hidden=t==='edit';$('ned').hidden=t!=='edit';$('nt1').setAttribute('aria-pressed',t!=='edit');$('nt2').setAttribute('aria-pressed',t==='edit');dirty=true}
// Dateien
async function unzip(u){const d=new DataView(u.buffer,u.byteOffset,u.byteLength);let e=u.length-22;while(e>=0&&d.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw'Das ZIP-Archiv ist beschädigt.';let o=d.getUint32(e+16,true);
  for(let i=d.getUint16(e+10,true);i--;){const n=new TextDecoder().decode(u.subarray(o+46,o+46+d.getUint16(o+28,true)));if(/\.nes$/i.test(n)){const l=d.getUint32(o+42,true),s=l+30+d.getUint16(l+26,true)+d.getUint16(l+28,true),c=u.subarray(s,s+d.getUint32(o+20,true)),m=d.getUint16(o+10,true);if(!m)return[n,c.slice()];return[n,new Uint8Array(await new Response(new Blob([c]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())]}o+=46+d.getUint16(o+28,true)+d.getUint16(o+30,true)+d.getUint16(o+32,true)}
  throw'Im ZIP-Archiv ist keine .nes-Datei.'}
async function open(f){try{let u=new Uint8Array(await f.arrayBuffer()),n=f.name;if(u[0]===80&&u[1]===75)[n,u]=await unzip(u);n=n.split('/').pop().replace(/\.nes$/i,'');new NES().load(u);files=files.filter(x=>x.n!==n);files.push({n,u});db('readwrite',s=>s.put({n,u}));audio();choose('f'+(files.length-1),true);$('nb').scrollIntoView()}
  catch(e){run=false;msg=typeof e==='string'?e:'Die Datei konnte nicht gelesen werden.';dirty=true}}
// Ton
function audio(){if(!snd)return;try{if(!ctx){ctx=new(window.AudioContext||window.webkitAudioContext)();node=ctx.createScriptProcessor(1024,0,1);let v=0;node.onaudioprocess=e=>{const o=e.outputBuffer.getChannelData(0),a=N.apu;let n=a.w-a.r&16383;if(!on||!run){for(let i=0;i<o.length;i++)o[i]=v*=.99;a.r=a.w;return}for(let i=0;i<o.length;i++){if(n>0){v=a.buf[a.r];a.r=a.r+1&16383;n--}else v*=.995;o[i]=v}a.rate=ctx.sampleRate*(1+Math.max(-.01,Math.min(.01,(3000-n)/3000*.01)))};node.connect(ctx.destination);N.apu.rate=ctx.sampleRate}ctx.resume()}catch{snd=false}}
// Ablauf
function halted(){run=false;msg=`Der Prozessor ist abgestürzt: ungültiger Befehl $${h2(N.peek(C.pc-1))} bei $${h4(C.pc-1)}.`;dirty=true}
function one(){const pre=C.regs(),pc=C.pc,d=C.pa?null:dis(pc,pre,a=>N.peek(a),1);C.trace=true;const r=C.run1();C.trace=false;if(r==='halt'){halted();return false}
  info={t:r||d.t,d:r?(r==='NMI'?'Bildpause beginnt: springe zur NMI-Behandlung':'Unterbrechung: springe zur IRQ-Behandlung'):d.d,log:C.log,pre};return true}
const step=()=>{if(ready){first=false;run=false;one();dirty=true}};
const line=()=>{if(!ready)return;first=false;run=false;const l=P.line;let g=0;while(P.line===l&&g++<200)if(C.run1()==='halt'){halted();break}info=null;dirty=true};
const pic=()=>{if(!ready)return;first=false;run=false;if(N.frame()==='halt')halted();info=null;dirty=true};
function toggle(){if(!ready)return;run=!run;first=false;msg='';info=null;due=0;if(run)audio();else sramSave();dirty=true}
function loop(t){requestAnimationFrame(loop);const dt=Math.min(60,t-last);last=t;if(!on)return;pads();if(run){due+=dt*N.fps/1000;let k=0;while(due>=1&&k<4){due--;k++;if(N.frame()==='halt'){halted();break}}if(k)screen();if(t-lastP>160){lastP=t;panels()}}else if(dirty)screen();if(dirty){dirty=false;ui();panels(true)}}
// Bild
const sc=$('nscr').getContext('2d'),si=sc.createImageData(256,240),s32=new Uint32Array(si.data.buffer);
function screen(){const f=P.fb;for(let i=0;i<61440;i++)s32[i]=NESPAL[f[i]];sc.putImageData(si,0,0)}
const vis=e=>{const r=e.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight};
const rgb=c=>{const v=NESPAL[c&63];return`rgb(${v&255},${v>>8&255},${v>>16&255})`};
function ui(){const L=P.line,vb=L<240?'Bildaufbau':L===N.lines-1?'Vorbereitung':'Bildpause';
  $('nrun').textContent=run?'Pause':'Start';$('nmsg').textContent=msg;$('beam').hidden=run||L>239||!ready;$('beam').style.top=L/2.4+'%';$('beam').firstElementChild.style.left=Math.min(100,P.dot/2.56)+'%';
  $('nsnd').setAttribute('aria-pressed',snd);$('nsnd').textContent=snd?'Ton an':'Ton aus';$('lb').setAttribute('aria-pressed',!!lay[0]);$('ls').setAttribute('aria-pressed',!!lay[1]);
  if(!ready){$('nnow').innerHTML='';return}
  const r=C.regs(),nx=dis(r.pc,r,a=>N.peek(a),1),o=info?info.pre:r;
  $('nnow').innerHTML=run?`<p>Läuft</p><h2>${esc(cur().n)}</h2><p>${esc(MAPN[N.map])}-Modul, ${N.prg.length>>10} KB Programm, ${N.chr.length>>10} KB Grafik. Mit Pause kannst du hineinschauen.</p>`:
   `<p>${info?'Ausgeführt':'Als Nächstes'}</p><h2>${esc(info?info.t:nx.t)}</h2><p>${esc(info?info.d:nx.d)}.</p><div class="regs">${[['PC',h4(r.pc),r.pc!==o.pc],['A',h2(r.a),r.a!==o.a],['X',h2(r.x),r.x!==o.x],['Y',h2(r.y),r.y!==o.y],['S',h2(r.s),r.s!==o.s],['NV-BDIZC',r.p.toString(2).padStart(8,'0'),r.p!==o.p]].map(([a,b,c])=>`<div class="${c?'ch':''}"><span>${a}</span><b>${b}</b></div>`).join('')}</div>`+
   (info?`<ol class="cy">${info.log.slice(0,8).map((c,i)=>`<li><b>${i+1}</b><span>${c.w?'schreibt':'liest'}</span><span class="mono">$${h4(c.a)}</span><span class="mono">${h2(c.v)}</span><span>${regn(c.a)?`<strong>${regn(c.a)}</strong>`:c.t}</span></li>`).join('')}</ol>`:'');
  $('tlt').innerHTML=run?'':`Zeile ${L} von ${N.lines}, Punkt ${P.dot}: <strong>${vb}</strong>`;$('tlm').style.left=(L+P.dot/341)/N.lines*100+'%';$('tlm').hidden=run;$('tlv').style.width=240/N.lines*100+'%'}
function listing(){let a=C.pc,h='';const r=C.regs(),g=x=>N.peek(x);for(let i=0;i<14;i++){const oc=g(a),o=DEC[oc]||UND[oc],l=o?LEN[o.m]:1,d=dis(a,r,g,1),w=l===3?g(a+1)|g(a+2)<<8:-1;h+=`<div class="${i?'':'pc'}"><span>${h4(a)}</span><span>${Array.from({length:l},(_,k)=>h2(g(a+k))).join(' ')}</span><b>${esc(d.t)}</b><span>${w>0&&regn(w)||''}</span></div>`;a=a+l&65535}$('ndis').innerHTML=h}
// Innenansichten
const mk=(id,w,h)=>{const c=$(id).getContext('2d'),i=c.createImageData(w,h);return{c,i,p:new Uint32Array(i.data.buffer)}},ct=mk('ctile',256,128),cn=mk('cnt',512,480),cs=mk('cspr',128,64),cr=mk('cram',64,32),ro=new Uint8Array(2048),heat=new Uint8Array(2048);
const pc=(p,c)=>NESPAL[P.pal[c?p*4+c:0]&63];
function tdraw(d,w,x0,y0,a,p,fx,fy,tr){const o=N.cb[a>>10&7]+(a&1023);for(let y=0;y<8;y++){const l=N.chr[o+y],h=N.chr[o+y+8],yy=(y0+(fy?7-y:y))*w+x0;for(let x=0;x<8;x++){const b=7-x,c=l>>b&1|(h>>b&1)<<1;if(c||!tr)d[yy+(fx?7-x:x)]=pc(p,c)}}}
function panels(all){if(!ready)return;
  if(all||vis($('ndis')))listing();
  if(all||vis($('ctile'))){for(let i=0;i<512;i++)tdraw(ct.p,256,(i&15)*8+(i>>8)*128,(i>>4&15)*8,i*16,pal);ct.c.putImageData(ct.i,0,0);ct.c.strokeStyle='#ff5a3c';ct.c.lineWidth=1;ct.c.strokeRect((tile&15)*8+(tile>>8)*128-.5,(tile>>4&15)*8-.5,9,9);editor()}
  if(all||vis($('cnt'))){const b=(P.ctrl&16)<<8;for(let n=0;n<4;n++){const q=N.ntm[n]<<10;for(let i=0;i<960;i++){const x=i&31,y=i>>5,at=P.vram[q|0x3C0|(y>>2)<<3|x>>2]>>((y&2)<<1|x&2)&3;tdraw(cn.p,512,x*8+(n&1)*256,y*8+(n>>1)*240,b|P.vram[q|i]<<4,at)}}cn.c.putImageData(cn.i,0,0);
    const t=P.t,x=(t&31)*8+P.x+(t&0x400?256:0),y=((t>>5&31)*8+(t>>12&7)+(t&0x800?240:0))%480;cn.c.strokeStyle='#ff5a3c';cn.c.lineWidth=5;for(const X of[x,x-512])for(const Y of[y,y-480])cn.c.strokeRect(X+2,Y+2,252,236)}
  if(all||vis($('pals')))[...$('pals').querySelectorAll('i')].forEach((e,i)=>{const v=P.pal[i&3?i:0]&63;if(e.v!==v){e.v=v;e.style.background=rgb(v);e.title='$'+h2(v)}});
  [...$('pals').children].forEach((e,i)=>e.setAttribute('aria-pressed',i===pal));
  if(all||vis($('cspr'))){const g=NESPAL[P.pal[0]&63];cs.p.fill(g);const big=P.ctrl&32;let n=0;for(let i=0;i<64;i++){const o=P.oam,a=o[i*4+2],t=o[i*4+1];if(o[i*4]<239)n++;else continue;tdraw(cs.p,128,(i&15)*8,(i>>4)*16,big?(t&1)<<12|(t&254)<<4:(P.ctrl&8)<<9|t<<4,4+(a&3),a&64,big?a&128:a&128,1);if(big)tdraw(cs.p,128,(i&15)*8,(i>>4)*16+8,(t&1)<<12|(t|1)<<4,4+(a&3),a&64,a&128,1)}cs.c.putImageData(cs.i,0,0);$('nsn').textContent=`${n} von 64 sichtbar`}
  if(all||vis($('cram'))){let ch=0;for(let i=0;i<2048;i++){const v=N.ram[i];if(v!==ro[i]){ro[i]=v;heat[i]=255;ch++}else heat[i]=heat[i]>40?heat[i]-40:0;const h=heat[i]/255,b=v?70+v*.6:24;cr.p[i]=(255<<24|b*(1-h)+60*h<<16|b*(1-h)+90*h<<8|b*(1-h)+255*h)>>>0}cr.c.putImageData(cr.i,0,0)}}
function editor(){const o=N.cb[tile>>6]+(tile*16&1023),c=N.chr;const g=$('tgrid').getContext('2d');for(let y=0;y<8;y++)for(let x=0;x<8;x++){const b=7-x,v=c[o+y]>>b&1|(c[o+y+8]>>b&1)<<1;g.fillStyle=rgb(P.pal[v?pal*4+v:0]);g.fillRect(x*30,y*30,29,29)}
  [...$('tcol').children].forEach((e,i)=>{e.style.background=rgb(P.pal[i?pal*4+i:0]);e.setAttribute('aria-pressed',i===col)});$('tn').textContent='Kachel $'+h2(tile)+(tile>255?', zweite Tafel':'')}
function paint(e){const r=$('tgrid').getBoundingClientRect(),x=(e.clientX-r.left)/r.width*8|0,y=(e.clientY-r.top)/r.height*8|0;if(x<0||y<0||x>7||y>7||!ready)return;const o=N.cb[tile>>6]+(tile*16&1023)+y,b=128>>x;N.chr[o]=col&1?N.chr[o]|b:N.chr[o]&~b;N.chr[o+8]=col&2?N.chr[o+8]|b:N.chr[o+8]&~b;
  if(pick[0]!=='f'){mine();const k=tile*16;edits[k]=Array.from({length:16},(_,i)=>h2(N.chr[N.cb[tile>>6]+(k&1023)+i])).join('');cur().t=edits;save()}dirty=true}
function mine(){if(pick[0]==='o')return;own.push({n:'Mein NES-Programm '+(own.reduce((m,o)=>Math.max(m,+(/\d+$/.exec(o.n)||[0])[0]),0)+1),s:$('nsrc').value,t:{...edits}});edits=own[own.length-1].t;pick='o'+(own.length-1);opts()}
// Eingabe
const hold=new Map(),keys=new Set();let gp=0;const pads=()=>{let g=0;try{for(const p of navigator.getGamepads?.()||[])if(p){const b=i=>p.buttons[i]?.pressed;g|=(b(0)||b(1)?1:0)|(b(2)||b(3)?2:0)|(b(8)?4:0)|(b(9)?8:0)|(b(12)||p.axes[1]<-.5?16:0)|(b(13)||p.axes[1]>.5?32:0)|(b(14)||p.axes[0]<-.5?64:0)|(b(15)||p.axes[0]>.5?128:0)}}catch{}if(g!==gp){gp=g;inp()}};
function inp(){let v=gp;for(const b of hold.values())v|=b;for(const b of keys)v|=b;if((v&48)===48)v&=~48;if((v&192)===192)v&=~192;N.pad[0]=v;for(const e of document.querySelectorAll('#con [data-b]'))e.classList.toggle('dn',!!(v&e.dataset.b))}
function bits(e){const t=document.elementFromPoint(e.clientX,e.clientY),r=$('dp').getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;if(Math.abs(x)<.62&&Math.abs(y)<.62){const d=Math.hypot(x,y);if(d<.1)return 0;return(x>d*.4?128:x<-d*.4?64:0)|(y>d*.4?32:y<-d*.4?16:0)}const b=t&&t.closest('#con [data-b]');return b?+b.dataset.b:0}
const con=$('con');con.addEventListener('pointerdown',e=>{e.preventDefault();if(first&&!run)toggle();audio();try{con.setPointerCapture(e.pointerId)}catch{}hold.set(e.pointerId,bits(e));inp()});con.addEventListener('pointermove',e=>{if(hold.has(e.pointerId)){hold.set(e.pointerId,bits(e));inp()}});for(const t of['pointerup','pointercancel','lostpointercapture'])con.addEventListener(t,e=>{hold.delete(e.pointerId);inp()});con.addEventListener('contextmenu',e=>e.preventDefault());con.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
const KEY={ArrowUp:16,ArrowDown:32,ArrowLeft:64,ArrowRight:128,KeyX:1,KeyY:2,KeyZ:2,Enter:8,ShiftRight:4,Space:4};
addEventListener('keydown',e=>{if(!on||e.ctrlKey||e.metaKey||e.altKey||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)||e.target.tagName==='BUTTON'&&/^(Space|Enter)$/.test(e.code))return;const b=KEY[e.code];if(b){keys.add(b);inp();e.preventDefault()}});
addEventListener('keyup',e=>{const b=KEY[e.code];if(b&&keys.delete(b))inp()});addEventListener('blur',()=>{keys.clear();hold.clear();inp()});document.addEventListener('visibilitychange',()=>{if(document.hidden){sramSave();if(run)toggle()}});
// Verknüpfen
$('nrun').onclick=toggle;$('n1').onclick=step;$('n2').onclick=line;$('n3').onclick=pic;$('nprog').onchange=e=>{audio();choose(e.target.value,true)};
$('nopen').onclick=()=>$('nfile').click();$('nfile').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)open(f)};
$('nb').addEventListener('dragover',e=>e.preventDefault());$('nb').addEventListener('drop',e=>{e.preventDefault();if(e.dataTransfer.files[0])open(e.dataTransfer.files[0])});
let arm=0;$('ndel').onclick=()=>{if(!arm){arm=1;$('ndel').textContent='Sicher?';setTimeout(()=>{arm=0;$('ndel').textContent='Löschen'},3000);return}arm=0;$('ndel').textContent='Löschen';const i=+pick.slice(1);if(pick[0]==='o')own.splice(i,1);else{const n=files[i].n;files.splice(i,1);db('readwrite',s=>s.delete(n))}choose('d0')};
$('nrst').onclick=()=>{if(ready){N.reset();info=null;msg='';dirty=true}};$('nreg').onclick=()=>{N.region(N.pal?0:1);if(ready)N.reset();reg();dirty=true};$('nsnd').onclick=()=>{snd=!snd;if(snd)audio();else ctx?.suspend();dirty=true};
$('lb').onclick=()=>{lay[0]^=1;P.showB=lay[0];dirty=true};$('ls').onclick=()=>{lay[1]^=1;P.showS=lay[1];dirty=true};
$('chs').onclick=e=>{const b=e.target.closest('button');if(b){const i=+b.dataset.i;N.apu.on[i]^=1;b.setAttribute('aria-pressed',!!N.apu.on[i])}};
$('nt1').onclick=()=>show('play');$('nt2').onclick=()=>show('edit');$('nasm').onclick=()=>{audio();if(boot(true)){show('play');$('nb').scrollIntoView()}};$('nsrc').oninput=()=>{const v=$('nsrc').value;mine();cur().s=v;save()};
$('ctile').onclick=e=>{const r=$('ctile').getBoundingClientRect(),x=(e.clientX-r.left)/r.width*32|0,y=(e.clientY-r.top)/r.height*16|0;tile=(x>>4)<<8|y<<4|x&15;dirty=true};
$('pals').innerHTML=Array.from({length:8},(_,i)=>`<button aria-label="${i<4?'Hintergrund':'Sprite'}-Palette ${i&3}"><i></i><i></i><i></i><i></i></button>`).join('');$('pals').onclick=e=>{const b=e.target.closest('button');if(b){pal=[...$('pals').children].indexOf(b);dirty=true}};
$('tcol').innerHTML=[0,1,2,3].map(i=>`<button aria-label="Farbe ${i}">${i}</button>`).join('');$('tcol').onclick=e=>{const b=e.target.closest('button');if(b){col=+b.textContent;dirty=true}};
let pt=false;$('tgrid').onpointerdown=e=>{pt=true;$('tgrid').setPointerCapture(e.pointerId);paint(e)};$('tgrid').onpointermove=e=>{if(pt)paint(e)};$('tgrid').onpointerup=$('tgrid').onpointercancel=()=>pt=false;
window.claude?.use?.('downloads').then(d=>{if(!d)return;$('nexp').hidden=false;$('nexp').onclick=async()=>{const r=baueNes($('nsrc').value,edits);if(r.err){boot();return}try{await d.save({filename:(pick[0]==='o'?cur().n:cur().n.replace(/ \(.*/,'')).replace(/[^\wäöüßÄÖÜ -]/g,'')+'.nes',data:new Blob([r.rom],{type:'application/octet-stream'})})}catch{msg='Die Datei wurde nicht gespeichert.';dirty=true}}}).catch(()=>{});
window.SIM.nes={state,show(v){on=v;if(!v&&run)toggle();dirty=true;if(v)last=performance.now()}};
window.SIM.nesStart=async d=>{try{if(!d||!d.own)d=JSON.parse(localStorage.getItem(LS))||{}}catch{d={}}own=Array.isArray(d.own)?d.own:[];if(d.pal)N.region(1);
  const p=d.pick||'d0';pick=p[0]==='o'&&own[+p.slice(1)]||p[0]==='d'&&NESDEMO[+p.slice(1)]?p:'d0';$('nsrc').value=cur().s;opts();if(boot(false)){for(let i=0;i<12;i++)N.frame();show('play')}requestAnimationFrame(loop);
  const r=await db('readonly',s=>s.getAll());if(Array.isArray(r)){files=r;if(p[0]==='f'&&files[+p.slice(1)]&&pick==='d0'&&!run)choose(p);else opts()}};
}
