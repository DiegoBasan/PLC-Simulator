// ===== CPU virtual =====
class CPU{
 constructor(){this.power=false;this.state='STOP';this.dev=null;this.code={};this.db={};this.mon={};this.frames={};this.diag=[];this.force={};this.ip='';this.err=false;this.maint=false;this.ops=0;this.t0=0;this.cycMax=150;this.cyc={min:0,cur:0,max:0,n:0};this.off=0;this.zero();this.onDiag=()=>{}}
 zero(){for(const k of['I','Q','M','IP','QP'])this[k]=new DataView(new ArrayBuffer(k==='M'?8192:1024))}
 log(es,en,kind='info',det=['','']){this.diag.unshift({t:Date.now()+this.off,es,en,kind,det,n:(this._n=(this._n||0)+1)});if(this.diag.length>50)this.diag.pop();this.onDiag()}
 get is1500(){return !!this.dev&&/^CPU 15/.test(this.dev.cpu.type)}
 powerOn(){if(this.power)return;this.power=true;this.state='STOP';this.log('Alimentación conectada','Power on');this.tm=setInterval(()=>this.scan(),10);if(this.dev&&this.dev.startup!=='stop')this.start()}
 powerOff(){clearInterval(this.tm);this.power=false;this.state='OFF'}
 load(dev,keep){const old=this.dev,odb=this.db;dev=clone(dev);this.dev=dev;const c=compileDev(dev);this.code={};this.db={};for(const x of c){if(x.b.kind==='DB'){const o=old&&old.blocks.find(b=>b.name===x.b.name);const same=keep&&o&&JSON.stringify([dbMembers(old,o),o.of,o.pid])===JSON.stringify([dbMembers(dev,x.b),x.b.of,x.b.pid]);this.db[x.b.name]=same&&odb[x.b.name]?odb[x.b.name]:this.mkDb(x.b)}
   else{const tp=(x.b.iface&&x.b.iface.Temp)||[];const mk=()=>{const o={};for(const m of tp)o[m.name]=initVal(dev,m);return o};this.code[x.b.name]={run:x.run,b:x.b,mk}}}
  this.cycMax=dev.cycleMax||150;this.ip=dev.ip;this.ob={};for(const b of dev.blocks)if(b.kind==='OB')(this.ob[b.ob]=this.ob[b.ob]||[]).push(b);for(const k in this.ob)this.ob[k].sort((a,z)=>a.num-z.num);this._fresh=!keep||!old;this.mon={};this.frames={};this.log('Programa cargado en la CPU','Program loaded to the CPU')}
 mkDb(b){const o={};for(const m of dbMembers(this.dev,b))o[m.name]=initVal(this.dev,m);if(b.pid&&o.Config)pidApply(o,b.pid);return o}
 frame(n){const b=this.code[n].b,o={};for(const s of['Input','Output','InOut','Return'])for(const m of b.iface[s]||[])if(normType(m.type)!=='Void')o[m.name]=initVal(this.dev,m);return o}
 exec(n,I,par){const k=this.code[n];if(!k){this.fault('NOBLK',par||{name:n},n);return false}const d=(par?par.depth:0)+1;if(d>24)throw{plc:'DEPTH',blk:n};if(par&&par.ser){Object.assign(I,par.ser);par.ser=null}const c={rt:this,I,F:k.mk(),name:n,eno:true,depth:d,jmp:null,lines:k.lines||(k.lines={})};this.frames[n]=c;k.run(c);return c.eno}
 fault(kind,c,det){const key=kind+c.name;this._f=this._f||{};const now=Date.now();if(!this._f[key]||now-this._f[key]>5000){this._f[key]=now;if(kind==='AREA')this.log(`Error de programación: error de longitud de área en ${c.name}`,`Programming error: area length error in ${c.name}`,'err',[`Acceso ${det} fuera de los límites del Array.`,`Access ${det} is outside the array limits.`]);else this.log(`Error de programación: bloque ${det} no cargado`,`Programming error: block ${det} not loaded`,'err')}
  this.err=true;this._errT=now;if(this.is1500&&!(this.ob['prog']||[]).length)throw{plc:'PROG',blk:c.name}}
 start(){if(!this.power||this.state==='RUN')return;if(!this.dev){this.log('Arranque bloqueado: no hay configuración cargada','Startup blocked: no configuration loaded','err');return}
  this.err=false;this._f={};this.log('Cambio de estado operativo: STOP → ARRANQUE','Operating state change: STOP → STARTUP');this.state='STARTUP';const rm=this.dev.retainM||0;for(let i=rm;i<8192;i++)this.M.setUint8(i,0);for(let i=0;i<1024;i++){this.Q.setUint8(i,0);this.I.setUint8(i,0)}
  for(const b of this.dev.blocks)if(b.kind==='DB'){const nw=this.mkDb(b),cur=this.db[b.name],ms=dbMembers(this.dev,b);const fb=b.of&&/^"/.test(b.of)?blk(this.dev,b.of.slice(1,-1)):null;for(const m of ms){const keep=b.retain||m.retain||(b.of==='PID_Compact'&&m.name==='Retain'&&!this._fresh);if(keep&&cur&&cur[m.name]!==undefined)nw[m.name]=cur[m.name]}if(cur){for(const k in cur)if(k[0]==='$'||!(k in nw))delete cur[k];Object.assign(cur,nw)}else this.db[b.name]=nw}
  this._fresh=false;this._late=0;this.first=true;this.t0=performance.now();this.now=this.t0;this.cyc={min:Infinity,cur:0,max:0,n:0};this.due={};
  try{this.inputs();for(const b of this.ob.startup||[])this.exec(b.name,{},null)}catch(e){return this.crash(e)}
  this.state='RUN';this.log('Cambio de estado operativo: ARRANQUE → RUN','Operating state change: STARTUP → RUN')}
 stop(es='Comando STOP desde la programadora',en='STOP command from the programming device',kind='info'){if(this.state==='STOP'||!this.power)return;this.state='STOP';for(let i=0;i<1024;i++)this.QP.setUint8(i,0);this.log(`Cambio de estado operativo: RUN → STOP`,`Operating state change: RUN → STOP`,kind,[es,en])}
 mres(){if(!this.power)return;this.stop();for(let i=0;i<8192;i++)this.M.setUint8(i,0);if(this.dev)for(const b of this.dev.blocks)if(b.kind==='DB')this.db[b.name]=this.mkDb(b);this.err=false;this.log('Borrado total ejecutado','Memory reset executed')}
 factory(){this.mres();this.dev=null;this.code={};this.db={};this.force={};this.log('Reset a configuración de fábrica','Reset to factory settings')}
 inputs(){for(let i=0;i<1024;i++)this.I.setUint8(i,this.IP.getUint8(i));for(const k in this.force){const f=this.force[k];if(f.a.area==='I'){wrMem(this.I,f.a,f.t,f.v)}}
  const d=this.dev;if(d.sysMem&&d.sysMem.on){this.M.setUint8(d.sysMem.by,(this.first?1:0)|4)}if(d.clkMem&&d.clkMem.on){let v=0;[10,5,2.5,2,1.25,1,.625,.5].forEach((f,i)=>{if((this.now*f/1000)%1<.5)v|=1<<i});this.M.setUint8(d.clkMem.by,v)}}
 scan(){if(this.state!=='RUN')return;const t=performance.now();if(this._last)this._gap=t-this._last;this._last=t;this.t0=t;this.now=t;this.ops=0;
  try{this.inputs();if(this.first&&this.dev.sysMem&&this.dev.sysMem.on){}for(const b of this.ob.cycle||[]){this.exec(b.name,{},null)}
   for(const b of this.ob.cyclic||[]){const p=Math.max(1,b.period||100);if(this.due[b.name]===undefined)this.due[b.name]=t+p;let n=0;while(t>=this.due[b.name]&&n++<20){this.exec(b.name,{},null);this.due[b.name]+=p}if(n>=20)this.due[b.name]=t+p}
   for(const b of this.ob.hw||[]){const a=parseAddr(b.hwIn||'');if(!a)continue;const v=rdMem(this.I,a,'Bool');if(v&&!b._o)this.exec(b.name,{},null);b._o=v}
   this.first=false;if(this.stopReq){const s=this.stopReq;this.stopReq=null;this.stop('Instrucción STP ejecutada en el programa','STP instruction executed in the program')}
   else{for(let i=0;i<1024;i++)this.QP.setUint8(i,this.Q.getUint8(i));for(const k in this.force){const f=this.force[k];if(f.a.area==='Q')wrMem(this.QP,f.a,f.t,f.v)}}}
  catch(e){return this.crash(e)}
  if(this.onScan)this.onScan(t);this._late=0;const c=Math.max(1,performance.now()-t);this.cyc.cur=c;this.cyc.min=Math.min(this.cyc.min,c);this.cyc.max=Math.max(this.cyc.max,c);this.cyc.n++;if(this.err&&Date.now()-this._errT>6000)this.err=false}
 crash(e){if(!e||!e.plc){console.error(e);this.log('Error interno de ejecución: '+(e&&e.message),'Internal execution error: '+(e&&e.message),'err')}
  this.state='RUN';if(e&&e.plc==='CYC'&&(this.ob.time||[]).length&&!this._late){this._late=1;this.log(`Tiempo de ciclo excedido en ${e.blk}: se ejecuta OB80`,`Cycle time exceeded in ${e.blk}: OB80 is executed`,'err');this.err=true;this._errT=Date.now();this.t0=performance.now();this.ops=0;try{for(const b of this.ob.time)this.exec(b.name,{},null);return}catch(x){}}
  if(e&&e.plc==='CYC'){this.log(`Tiempo de ciclo excedido (${this.cycMax} ms) en ${e.blk}`,`Cycle time exceeded (${this.cycMax} ms) in ${e.blk}`,'err',['Revise bucles sin condición de salida.','Check loops without an exit condition.']);this.stop('Error de tiempo: vigilancia de ciclo','Time error: cycle monitoring','err')}
  else if(e&&e.plc==='DEPTH')this.stop('Profundidad de anidamiento excedida','Nesting depth exceeded','err');else this.stop('Error de programación sin OB de error cargado','Programming error with no error OB loaded','err');this.err=true;this._errT=Date.now()+1e12}
 // lectura/escritura desde la interfaz: devuelve referencia ligada
 ref(txt,blockName){if(!this.dev)return null;try{G.dev=this.dev;G.ins=null;G.block=(blockName&&blk(this.dev,blockName))||{iface:{},name:'',kind:''};const e=parseOperand(txt);const r=e.k==='var'?cVar(e,true):cEx(e);if(r.t==='@DB')return null;const me=this;const cx=()=>{const f=blockName&&me.frames[blockName];return f||{rt:me,I:{},F:{},name:blockName||''}};const rt={fault(){}};
   return{t:r.t,get:()=>{const c=cx();try{return r.get({...c,rt:r.mem||e.k!=='var'?me:Object.assign(Object.create(me),rt)})}catch(x){return undefined}},set:r.set?v=>{const c=cx();try{r.set({...c,rt:me},cvt(v,r.t));if(r.mem&&r.mem.area==='Q'&&me.state!=='RUN')wrMem(me.QP,r.mem,r.t,cvt(v,r.t))}catch(x){}}:null,mem:r.mem}}catch(x){return null}}
}

const PIDK=['InputPerOn','InvertControl','InputUpperLimit','InputLowerLimit','InputUpperWarning','InputLowerWarning','OutputUpperLimit','OutputLowerLimit','SetpointUpperLimit','SetpointLowerLimit'];
function pidApply(o,p){for(const k of PIDK)if(p[k]!==undefined)o.Config[k]=p[k];for(const k in p.sc||{})o.Config.InputScaling[k]=p.sc[k];for(const k in p.par||{})o.Retain.CtrlParams[k]=p.par[k]}
