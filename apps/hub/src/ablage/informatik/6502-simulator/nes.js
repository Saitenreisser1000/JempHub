// NES-Kern: 2A03 (CPU + Ton), 2C02 (Bild), Modulelektronik. Baut auf der Klasse CPU aus index.html auf.
const NESPAL=(()=>{const t=[84,84,84,0,30,116,8,16,144,48,0,136,68,0,100,92,0,48,84,4,0,60,24,0,32,42,0,8,58,0,0,64,0,0,60,0,0,50,60,0,0,0,0,0,0,0,0,0,152,150,152,8,76,196,48,50,236,92,30,228,136,20,176,160,20,100,152,34,32,120,60,0,84,90,0,40,114,0,8,124,0,0,118,40,0,102,120,0,0,0,0,0,0,0,0,0,236,238,236,76,154,236,120,124,236,176,98,236,228,84,236,236,88,180,236,106,100,212,136,32,160,170,0,116,196,0,76,208,32,56,204,108,56,180,204,60,60,60,0,0,0,0,0,0,236,238,236,168,204,236,188,188,236,212,178,236,236,174,236,236,174,212,236,180,176,228,196,144,204,210,120,180,222,120,168,226,144,152,226,180,160,214,228,160,162,160,0,0,0,0,0,0];
  const o=new Uint32Array(512);for(let e=0;e<8;e++)for(let c=0;c<64;c++){let[r,g,b]=t.slice(c*3,c*3+3);if(e&1){g*=.8;b*=.8}if(e&2){r*=.8;b*=.8}if(e&4){r*=.8;g*=.8}o[e<<6|c]=(255<<24|b<<16|g<<8|r)>>>0}return o})();
const LENT=[10,254,20,2,40,4,80,6,160,8,60,10,14,12,26,14,12,16,24,18,48,20,96,22,192,24,72,26,16,28,32,30];
const DUTY=[[0,1,0,0,0,0,0,0],[0,1,1,0,0,0,0,0],[0,1,1,1,1,0,0,0],[1,0,0,1,1,1,1,1]];
const NOISEP=[[4,8,16,32,64,96,128,160,202,254,380,508,762,1016,2034,4068],[4,8,14,30,60,88,118,148,188,236,354,472,708,944,1890,3778]];
const DMCP=[[428,380,340,320,286,254,226,214,190,160,142,128,106,84,72,54],[398,354,316,298,276,236,210,198,176,148,132,118,98,78,66,50]];
class APU{
  constructor(n){this.n=n;this.rate=48000;this.buf=new Float32Array(16384);this.w=this.r=0;this.on=[1,1,1,1,1];this.pt=Float32Array.from({length:31},(_,i)=>i?95.52/(8128/i+100):0);this.tt=Float32Array.from({length:203},(_,i)=>i?163.67/(24329/i+100):0);this.reset()}
  reset(){const p=()=>({d:0,ph:0,loop:0,cv:0,vol:0,es:0,ed:0,ec:0,len:0,t:0,c:0,sw:0,swp:1,swn:0,sws:0,swr:0,swc:0,en:0});this.p=[p(),p()];this.no={loop:0,cv:0,vol:0,es:0,ed:0,ec:0,len:0,t:4,c:0,m:0,s:1,en:0};
    this.tr={ctl:0,rl:0,lc:0,rf:0,len:0,t:0,c:0,ph:0,en:0};this.dm={irq:0,loop:0,t:428,c:428,out:0,a:0xC000,l:1,ca:0,cl:0,buf:-1,sh:0,bits:8,sil:1,flag:0};
    this.fc=0;this.mode=0;this.inh=0;this.fi=0;this.rst=-1;this.odd=0;this.acc=0;this.sum=0;this.cnt=0;this.hp=0;this.hx=0;this.lp=0}
  quarter(){for(const p of this.p)this.env(p);this.env(this.no);const t=this.tr;if(t.rf)t.lc=t.rl;else if(t.lc)t.lc--;if(!t.ctl)t.rf=0}
  env(p){if(p.es){p.es=0;p.ed=15;p.ec=p.vol}else if(p.ec)p.ec--;else{p.ec=p.vol;if(p.ed)p.ed--;else if(p.loop)p.ed=15}}
  target(p,i){const d=p.t>>p.sws;return p.swn?p.t-d-(i?0:1):p.t+d}
  half(){for(let i=0;i<2;i++){const p=this.p[i];if(p.len&&!p.loop)p.len--;const t=this.target(p,i);if(!p.swc&&p.sw&&p.sws&&p.t>=8&&t<2048)p.t=Math.max(0,t);if(!p.swc||p.swr){p.swc=p.swp;p.swr=0}else p.swc--}
    if(this.no.len&&!this.no.loop)this.no.len--;if(this.tr.len&&!this.tr.ctl)this.tr.len--}
  clock(){const pal=this.n.pal,d=this.dm;this.odd^=1;
    if(this.rst>=0&&--this.rst<0){this.fc=0;if(this.mode){this.quarter();this.half()}}else this.fc++;
    const f=this.fc;
    if(!pal){if(f===7457||f===22371)this.quarter();else if(f===14913){this.quarter();this.half()}else if(f>=29828){if(!this.mode){if(f===29829){this.quarter();this.half()}if(!this.inh)this.fi=1;if(f===29830)this.fc=0}else if(f===37281){this.quarter();this.half()}else if(f===37282)this.fc=0}}
    else{if(f===8313||f===24939)this.quarter();else if(f===16627){this.quarter();this.half()}else if(f>=33252){if(!this.mode){if(f===33253){this.quarter();this.half()}if(!this.inh)this.fi=1;if(f===33254)this.fc=0}else if(f===41565){this.quarter();this.half()}else if(f===41566)this.fc=0}}
    const t=this.tr;if(t.c)t.c--;else{t.c=t.t;if(t.len&&t.lc&&t.t>1)t.ph=t.ph+1&31}
    if(this.odd){for(const p of this.p)if(p.c)p.c--;else{p.c=p.t;p.ph=p.ph+1&7}}
    const n=this.no;if(--n.c<=0){n.c=n.t;const b=(n.s^n.s>>(n.m?6:1))&1;n.s=n.s>>1|b<<14}
    if(--d.c<=0){d.c=d.t;if(!d.sil){if(d.sh&1){if(d.out<126)d.out+=2}else if(d.out>1)d.out-=2}d.sh>>=1;if(--d.bits===0){d.bits=8;if(d.buf<0)d.sil=1;else{d.sil=0;d.sh=d.buf;d.buf=-1}}}
    if(d.buf<0&&d.cl&&!this.n.cpu.dmc)this.n.cpu.dmc=1;
    if((this.cnt&3)===0)this.sum+=this.mix();this.cnt++;this.acc+=this.rate;
    if(this.acc>=this.n.hz){this.acc-=this.n.hz;const x=this.sum/((this.cnt+3)>>2);this.sum=0;this.cnt=0;this.hp=x-this.hx+.996*this.hp;this.hx=x;this.lp+=(this.hp-this.lp)*.7;const nw=this.w+1&16383;if(nw!==this.r){this.buf[this.w]=this.lp;this.w=nw}}}
  fetch(v){const d=this.dm;d.buf=v;d.ca=d.ca===0xFFFF?0x8000:d.ca+1;if(--d.cl===0){if(d.loop){d.ca=d.a;d.cl=d.l}else if(d.irq)d.flag=1}}
  pv(i){const p=this.p[i];if(!p.len||p.t<8||!p.swn&&this.target(p,i)>2047||!DUTY[p.d][p.ph])return 0;return p.cv?p.vol:p.ed}
  mix(){const o=this.on,t=this.tr,n=this.no,a=(o[0]?this.pv(0):0)+(o[1]?this.pv(1):0),tv=o[2]?t.ph<16?15-t.ph:t.ph-16:0,nv=o[3]&&n.len&&!(n.s&1)?n.cv?n.vol:n.ed:0;return this.pt[a]+this.tt[3*tv+2*nv+(o[4]?this.dm.out:0)]}
  read(){const d=this.dm,v=(this.p[0].len?1:0)|(this.p[1].len?2:0)|(this.tr.len?4:0)|(this.no.len?8:0)|(d.cl?16:0)|(this.fi?64:0)|(d.flag?128:0);this.fi=0;return v}
  write(a,v){const r=a&0x1F;if(r<8){const p=this.p[r>>2];switch(r&3){case 0:p.d=v>>6;p.loop=v>>5&1;p.cv=v>>4&1;p.vol=v&15;break;case 1:p.sw=v>>7;p.swp=v>>4&7;p.swn=v>>3&1;p.sws=v&7;p.swr=1;break;case 2:p.t=p.t&0x700|v;break;default:p.t=p.t&255|(v&7)<<8;if(p.en)p.len=LENT[v>>3];p.es=1;p.ph=0}}
    else switch(r){case 8:this.tr.ctl=v>>7;this.tr.rl=v&127;break;case 10:this.tr.t=this.tr.t&0x700|v;break;case 11:this.tr.t=this.tr.t&255|(v&7)<<8;if(this.tr.en)this.tr.len=LENT[v>>3];this.tr.rf=1;break;
      case 12:{const n=this.no;n.loop=v>>5&1;n.cv=v>>4&1;n.vol=v&15;break}case 14:this.no.m=v>>7;this.no.t=NOISEP[this.n.pal][v&15];break;case 15:if(this.no.en)this.no.len=LENT[v>>3];this.no.es=1;break;
      case 16:this.dm.irq=v>>7;this.dm.loop=v>>6&1;this.dm.t=DMCP[this.n.pal][v&15];if(!this.dm.irq)this.dm.flag=0;break;case 17:this.dm.out=v&127;break;case 18:this.dm.a=0xC000|v<<6;break;case 19:this.dm.l=v<<4|1;break;
      case 21:{[this.p[0],this.p[1],this.tr,this.no].forEach((c,i)=>{c.en=v>>i&1;if(!c.en)c.len=0});const d=this.dm;d.flag=0;if(v&16){if(!d.cl){d.ca=d.a;d.cl=d.l}}else d.cl=0;break}
      case 23:this.mode=v>>7;this.inh=v>>6&1;if(this.inh)this.fi=0;this.rst=this.odd?2:3}}
}
class PPU{
  constructor(n){this.n=n;this.vram=new Uint8Array(4096);this.pal=new Uint8Array(32);this.oam=new Uint8Array(256);this.fb=new Uint16Array(61440);this.sl0=new Uint8Array(257);this.showB=this.showS=1;this.reset()}
  reset(){this.ctrl=this.mask=0;this.st=0;this.v=this.t=0;this.x=0;this.wt=0;this.oa=0;this.rb=0;this.bus=0;this.line=0;this.dot=0;this.odd=0;this.frame=0;this.lo=this.hi=this.al=this.ah=0;this.sup=0;this.a12=0;this.sl0.fill(0)}
  nt(a){return this.n.ntm[a>>10&3]<<10|a&1023}
  rd(a){a&=0x3FFF;return a<0x2000?this.n.chr[this.n.cb[a>>10]+(a&1023)]:this.vram[this.nt(a)]}
  incX(){if((this.v&31)===31)this.v=this.v&~31^0x400;else this.v++}
  incY(){let v=this.v;if((v&0x7000)!==0x7000)v+=0x1000;else{v&=~0x7000;let y=v>>5&31;if(y===29){y=0;v^=0x800}else y=y+1&31;v=v&~0x3E0|y<<5}this.v=v}
  tile(){const v=this.v,n=this.n,t=this.vram[this.nt(v)],a=this.vram[this.nt(0x23C0|v&0xC00|v>>4&0x38|v>>2&7)]>>((v>>4&4)|v&2)&3,p=(this.ctrl&16)<<8|t<<4|v>>12&7,o=n.cb[p>>10]+(p&1023);
    this.lo=this.lo&0xFF00|n.chr[o];this.hi=this.hi&0xFF00|n.chr[o+8];this.al=this.al&0xFF00|(a&1?255:0);this.ah=this.ah&0xFF00|(a&2?255:0);this.incX()}
  sprites(l){const s=this.sl0,h=this.ctrl&32?16:8,o=this.oam,n=this.n;s.fill(0);let c=0;for(let i=0;i<256;i+=4){const y=l-o[i];if(y<0||y>=h)continue;if(++c>8){this.st|=32;break}
      const at=o[i+2],x=o[i+3];let r=at&128?h-1-y:y,t=o[i+1],p;p=h===16?(t&1)<<12|(t&254|r>>3)<<4|r&7:(this.ctrl&8)<<9|t<<4|r;const q=n.cb[p>>10]+(p&1023),a=n.chr[q],b=n.chr[q+8],hb=16|(at&3)<<2|(at&32)|(i?0:64);
      for(let k=0;k<8&&x+k<256;k++){if(s[x+k])continue;const bit=at&64?k:7-k,c2=a>>bit&1|(b>>bit&1)<<1;if(c2)s[x+k]=hb|c2}}}
  step(){const L=this.line,D=this.dot,m=this.mask,pre=this.n.lines-1;
    if(L<240||L===pre){
      if(m&0x18){
        if(L<240&&D>0&&D<257){const x=D-1;let b=0,s=0;if(m&8&&(x>7||m&2)){const k=15-this.x;b=this.lo>>k&1|(this.hi>>k&1)<<1;if(b)b|=(this.al>>k&1)<<2|(this.ah>>k&1)<<3}
          if(m&16&&(x>7||m&4))s=this.sl0[x];let c=b;if(s){if(b&&s&64&&x<255)this.st|=64;if(this.showB?!b||!(s&32):1){if(this.showS)c=s&31}}
          if(!this.showB&&c===b)c=0;this.fb[L<<8|x]=this.pal[c]&(m&1?0x30:0x3F)|(m&0xE0)<<1}
        if(D>0&&D<257){this.lo<<=1;this.hi<<=1;this.al<<=1;this.ah<<=1;if(!(D&7)){this.tile();if(D===256)this.incY()}}
        else if(D===257){this.v=this.v&~0x41F|this.t&0x41F;if(L<240)this.sprites(L);else this.sl0.fill(0);this.oa=0}
        else if(D===328||D===336){this.lo<<=8;this.hi<<=8;this.al<<=8;this.ah<<=8;this.tile()}
        else if(L===pre&&D>=280&&D<=304)this.v=this.v&0x41F|this.t&~0x41F;
        if(D===260&&!(this.ctrl&16)&&this.ctrl&0x28||D===324&&this.ctrl&16&&!(this.ctrl&0x28))if(this.n.irqc)this.n.irqc()
      }else if(L<240&&D>0&&D<257)this.fb[L<<8|D-1]=this.pal[(this.v&0x3F00)===0x3F00?this.v&31:0]&(m&1?0x30:0x3F)|(m&0xE0)<<1;
      if(L===pre){if(D===1){this.st=0}else if(D===338)this.sk=m&0x18;else if(D===339&&this.odd&&this.sk&&!this.n.pal){this.line=0;this.dot=0;this.odd^=1;this.frame++;return}}
    }else if(L===241&&D===1){if(!this.sup)this.st|=128;this.sup=0}
    if(++this.dot===341){this.dot=0;if(++this.line>pre){this.line=0;this.odd^=1;this.frame++}}}
  busy(){return this.mask&0x18&&(this.line<240||this.line===this.n.lines-1)}
  after(){if(this.busy()){this.incX();this.incY()}else{this.v=this.v+(this.ctrl&4?32:1)&0x7FFF;this.edge()}}
  edge(){const a=this.v>>12&1;if(a&&!this.a12&&this.n.irqc)this.n.irqc();this.a12=a}
  read(r){switch(r){case 2:{if(this.line===241&&this.dot===1)this.sup=1;const v=this.st&0xE0|this.bus&31;this.st&=127;this.wt=0;return this.bus=v}
      case 4:{let v=this.oam[this.oa];if((this.oa&3)===2)v&=0xE3;return this.bus=v}
      case 7:{const a=this.v&0x3FFF;let v;if(a>=0x3F00){v=this.pal[a&31]&(this.mask&1?0x30:63)|this.bus&0xC0;this.rb=this.rd(a)}else{v=this.rb;this.rb=this.rd(a)}this.after();return this.bus=v}}return this.bus}
  write(r,v){this.bus=v;switch(r){case 0:this.ctrl=v;this.t=this.t&~0xC00|(v&3)<<10;break;case 1:this.mask=v;break;case 3:this.oa=v;break;case 4:if(!this.busy())this.oam[this.oa]=v;this.oa=this.oa+1&255;break;
      case 5:if(!this.wt){this.t=this.t&~31|v>>3;this.x=v&7}else this.t=this.t&~0x73E0|(v&7)<<12|(v&0xF8)<<2;this.wt^=1;break;
      case 6:if(!this.wt)this.t=this.t&255|(v&63)<<8;else{this.t=this.t&0x7F00|v;this.v=this.t;if(!this.busy())this.edge()}this.wt^=1;break;
      case 7:{const a=this.v&0x3FFF;if(a>=0x3F00){this.pal[a&31]=v&63;if(!(a&3))this.pal[a&31^16]=v&63}else if(a>=0x2000)this.vram[this.nt(a)]=v;else if(this.n.chrram)this.n.chr[this.n.cb[a>>10]+(a&1023)]=v;this.after()}}}
}
class CPU2A03 extends CPU{
  constructor(n){super();this.N=n;this.und=true;this.nmi=this.nl=this.pa=this.pb=this.dmc=0}
  cyc1(){const p=this.N.ppu;if(this.N.pal){this.f5=(this.f5||0)+1;if(this.f5===5){this.f5=0;p.step()}}p.step();p.step();p.step();this.N.apu.clock();this.cyc++}
  samp(){const N=this.N,P=N.ppu,l=P.ctrl&128&&(P.st&128&&!(P.dot===1&&P.line===N.lines-1)||P.line===241&&P.dot===1&&!P.sup)?1:0;if(l&&!this.nl)this.nmi=1;this.nl=l;this.pa=this.pb;this.pb=this.nmi||!(this.p&4)&&(N.apu.fi||N.apu.dm.flag||N.irq)?1:0}
  steal(a){const N=this.N;for(let i=0;i<3;i++){this.cyc1();if(a>=0x2000&&a<0x4000)N.read(a);this.samp()}this.cyc1();N.apu.fetch(N.read(N.apu.dm.ca));this.dmc=0;this.samp()}
  rd(a,t){a&=65535;if(this.dmc)this.steal(a);this.n++;this.cyc1();const v=this.N.read(a);this.samp();if(this.trace)this.log.push({a,v,w:0,t});return v}
  wr(a,v,t){a&=65535;v&=255;this.n++;this.cyc1();this.N.write(a,v);this.samp();if(this.trace)this.log.push({a,v,w:1,t});if(a===0x4014)this.dma=v}
  oamdma(){const N=this.N;this.dma=-1;this.cyc1();this.samp();if(this.cyc&1){this.cyc1();this.samp()}for(let i=0;i<256;i++){if(this.dmc)this.steal(0);this.cyc1();const v=N.read(this.dmaPage<<8|i);this.samp();this.cyc1();N.ppu.write(4,v);this.samp()}}
  adc(v){const d=this.p&8;this.p&=~8;super.adc(v);this.p|=d}
  sbc(v){const d=this.p&8;this.p&=~8;super.sbc(v);this.p|=d}
  vec(v,b){this.push(this.pc>>8,'Rücksprung, oberes Byte ablegen');this.push(this.pc,'Rücksprung, unteres Byte ablegen');const n=this.nmi;if(n)this.nmi=0;this.push(this.p&~16|32|b,'Flaggen ablegen');this.p|=4;this.np=1;if(n)v=0xFFFA;this.last=v;const l=this.rd(v,'Vektor, unteres Byte');this.pc=this.rd(v+1,'Vektor, oberes Byte')<<8|l}
  // Ein Befehl oder eine angenommene Unterbrechung. Liefert 'NMI'/'IRQ', 'halt' oder ''.
  run1(){if(this.pa){this.begin();this.rd(this.pc,'Unterbrechung erkannt');this.rd(this.pc,'Leerzugriff');this.vec(0xFFFE,0);this.pa=this.np=0;return this.last===0xFFFA?'NMI':'IRQ'}
    const c=this.cyc,k=super.step();this.cyc-=k;if(this.np)this.pa=this.np=0;if(this.dma>=0){this.dmaPage=this.dma;this.oamdma()}if(!k){this.cyc=c;return'halt'}return''}
  reset(){this.a=this.x=this.y=0;this.s=0xFD;this.p=36;this.nmi=this.nl=this.pa=this.pb=this.dmc=0;this.dma=-1;this.cyc=0;this.trace=false;for(let i=0;i<5;i++){this.cyc1()}const N=this.N;this.pc=N.read(0xFFFC)|N.read(0xFFFD)<<8;this.cyc1();this.cyc1()}
}
const MAPN={0:'NROM',1:'MMC1',2:'UxROM',3:'CNROM',4:'MMC3',7:'AxROM',11:'Color Dreams',30:'UNROM 512',34:'BNROM',66:'GxROM',71:'Camerica',206:'DxROM'};
class NES{
  constructor(){this.ram=new Uint8Array(2048);this.sram=new Uint8Array(8192);this.pal=0;this.pad=[0,0];this.sh=[0,0];this.pb=new Int32Array(4);this.cb=new Int32Array(8);this.ntm=[0,0,1,1];this.irq=0;this.cpu=new CPU2A03(this);this.ppu=new PPU(this);this.apu=new APU(this);this.region(0)}
  region(p){this.pal=p;this.lines=p?312:262;this.hz=p?1662607:1789773;this.fps=p?50.007:60.0988}
  load(u){if(u[0]!==78||u[1]!==69||u[2]!==83||u[3]!==26)throw'Das ist keine NES-Datei im iNES-Format.';
    const junk=u[12]|u[13]|u[14]|u[15],n2=(u[7]&12)===8,m=u[6]>>4|(!n2&&junk?0:u[7]&0xF0)|(n2?(u[8]&15)<<8:0);if(!(m in MAPN))throw`Dieses Modul nutzt den Mapper ${m}. Den kann der Simulator noch nicht.`;
    const o=16+(u[6]&4?512:0),pl=u[4]*16384,cl=u[5]*8192;if(!pl||u.length<o+pl)throw'Die Datei ist unvollständig.';
    this.map=m;this.prg=u.slice(o,o+pl);this.chrram=!cl;this.chr=cl?u.slice(o+pl,o+pl+cl):new Uint8Array(m===30?32768:8192);if(cl&&this.chr.length<cl){const c=new Uint8Array(cl);c.set(this.chr);this.chr=c}
    this.bat=!!(u[6]&2);this.mir=u[6]&8?4:u[6]&1;this.name4=u[6]&8;this.sram.fill(0);this.region(n2?+((u[12]&3)===1):0);this.power()}
  power(){this.ram.fill(0);this.ppu.vram.fill(0);this.ppu.pal.fill(15);this.ppu.oam.fill(0);this.reset()}
  reset(){this.irq=0;this.irqc=null;this.sram7=0;this.prgBank(0,0,2);this.prgBank(2,-1,2);this.chrBank(0,0,8);this.mirror(this.mir);
    const m=this.map;if(m===1){this.m1={s:0,n:0,c:0x0C,c0:0,c1:0,p:0,w:-9};this.mmc1()}
    if(m===4||m===206){this.m3={r:[0,2,4,5,6,7,0,1],s:0,l:0,c:0,re:0,en:0};this.mmc3();if(m===4)this.irqc=()=>{const q=this.m3;if(!q.c||q.re){q.c=q.l;q.re=0}else q.c--;if(!q.c&&q.en)this.irq=1}}
    if([7,11,34,66].includes(m))this.prgBank(0,0,4);if(m===7)this.mirror(2);
    this.ppu.reset();this.apu.reset();this.cpu.reset()}
  mirror(k){this.ntm=[[0,0,1,1],[0,1,0,1],[0,0,0,0],[1,1,1,1],[0,1,2,3]][k]}
  prgBank(s,b,n){const c=this.prg.length>>13;for(let i=0;i<n;i++){let k=(b*n+i)%c;if(k<0)k+=c;this.pb[s+i]=k<<13}}
  chrBank(s,b,n){const c=this.chr.length>>10;for(let i=0;i<n;i++)this.cb[s+i]=((b*n+i)%c)<<10}
  mmc1(){const q=this.m1;this.mirror([2,3,1,0][q.c&3]);if(q.c&16){this.chrBank(0,q.c0,4);this.chrBank(4,q.c1,4)}else this.chrBank(0,q.c0>>1,8);const hi=this.prg.length>262144?(q.c0&16):0,b=q.p&15|hi;
    if(!(q.c&8))this.prgBank(0,b>>1,4);else if(q.c&4){this.prgBank(0,b,2);this.prgBank(2,(15|hi)%(this.prg.length>>14),2)}else{this.prgBank(0,hi,2);this.prgBank(2,b,2)}}
  mmc3(){const q=this.m3,r=q.r,x=q.s&128?4:0;this.chrBank(x,r[0]>>1,2);this.chrBank(x+2,r[1]>>1,2);for(let i=0;i<4;i++)this.chrBank(x^4|i,r[2+i],1);const z=q.s&64;this.prgBank(z?2:0,r[6],1);this.prgBank(1,r[7],1);this.prgBank(z?0:2,-2,1);this.prgBank(3,-1,1)}
  peek(a){a&=65535;return a<0x2000?this.ram[a&2047]:a>=0x8000?this.prg[this.pb[a>>13&3]+(a&8191)]:a>=0x6000?this.sram[a&8191]:0}
  read(a){let v;if(a<0x2000)v=this.ram[a&2047];else if(a>=0x8000)v=this.prg[this.pb[a>>13&3]+(a&8191)];else if(a<0x4000)v=this.ppu.read(a&7);else if(a>=0x6000)v=this.sram[a&8191];
    else if(a===0x4015)return this.apu.read()|this.db&32;else if(a===0x4016||a===0x4017){const i=a&1;if(this.stb)v=this.pad[i]&1|64;else{v=this.sh[i]&1|64;this.sh[i]=this.sh[i]>>1|128}}else v=this.db;return this.db=v}
  write(a,v){this.db=v;if(a<0x2000)this.ram[a&2047]=v;else if(a<0x4000)this.ppu.write(a&7,v);else if(a<0x4020){if(a===0x4016){if(this.stb&&!(v&1)||v&1){this.sh[0]=this.pad[0];this.sh[1]=this.pad[1]}this.stb=v&1}else if(a!==0x4014)this.apu.write(a,v)}
    else if(a>=0x8000)this.mapw(a,v);else if(a>=0x6000){this.sram[a&8191]=v;this.dirty=1}}
  mapw(a,v){switch(this.map){
    case 1:{const q=this.m1,c=this.cpu.cyc;if(c-q.w<2){q.w=c;return}q.w=c;if(v&128){q.s=q.n=0;q.c|=12;this.mmc1();return}q.s|=(v&1)<<q.n;if(++q.n===5){const k=a>>13&3;if(k===0)q.c=q.s;else if(k===1)q.c0=q.s;else if(k===2)q.c1=q.s;else q.p=q.s;q.s=q.n=0;this.mmc1()}break}
    case 2:this.prgBank(0,v,2);break;case 71:if(a>=0xC000)this.prgBank(0,v,2);else if(a<0xA000&&a>=0x9000)this.mirror(v&16?3:2);break;
    case 30:if(a>=0xC000||this.mir!==undefined&&a>=0x8000){this.prgBank(0,v&31,2);this.chrBank(0,v>>5&3,8)}break;
    case 3:this.chrBank(0,v,8);break;case 7:this.prgBank(0,v&7,4);this.mirror(v&16?3:2);break;case 34:this.prgBank(0,v,4);break;
    case 11:this.prgBank(0,v&3,4);this.chrBank(0,v>>4,8);break;case 66:this.prgBank(0,v>>4&3,4);this.chrBank(0,v&3,8);break;
    case 4:case 206:{const q=this.m3;switch(a>>12&6|a&1){case 0:q.s=this.map===4?v:v&7;break;case 1:q.r[q.s&7]=v;break;case 2:if(this.map===4&&this.mir!==4)this.mirror(v&1?0:1);return;case 3:return;case 4:q.l=v;return;case 5:q.c=0;q.re=1;return;case 6:q.en=0;this.irq=0;return;case 7:q.en=1;return}this.mmc3()}}}
  frame(bp){const f=this.ppu.frame;let r;while(this.ppu.frame===f){r=this.cpu.run1();if(r==='halt')return r}return''}
}
