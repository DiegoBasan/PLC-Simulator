// ===== Instrucciones y compilador de segmentos (KOP/FUP) =====
// árbol: serie {k:'S',c:[]}, paralelo {k:'P',c:[S..]}, ramas abiertas {k:'B',c:[S..]}, elemento {k:'E',t,...}
const S=(...c)=>({k:'S',c}),P=(...c)=>({k:'P',c}),B=(...c)=>({k:'B',c});
const newNet=()=>({id:uid(),title:'',cmt:'',body:B(S())});
const NI=['Int','DInt','Real','SInt','USInt','UInt','UDInt','LReal'],NR=['Real','LReal'],NII=['Int','DInt','SInt','USInt','UInt','UDInt'],NB=['Word','Byte','DWord'],NC=['Int','DInt','Real','Byte','Word','DWord','SInt','USInt','UInt','UDInt','LReal','Time','Char','String'],NS=['Word','DWord','Byte','Int','DInt','SInt','USInt','UInt','UDInt'];
const INS={};const def=(id,cat,kind,es,en,x={})=>{INS[id]={id,cat,kind,desc:[es,en],...x}};
const pin=(n,t,opt)=>({n,t,opt});
// bits
def('NO','bit','contact','Contacto normalmente abierto','Normally open contact',{sym:'',ops:['Bool'],ev:(p,v)=>p&&v[0]});
def('NC','bit','contact','Contacto normalmente cerrado','Normally closed contact',{sym:'/',ops:['Bool'],ev:(p,v)=>p&&!v[0]});
def('NOT','bit','contact','Invertir RLO','Invert RLO',{sym:'NOT',ops:[],ev:p=>!p});
def('COIL','bit','coil','Asignación','Assignment',{sym:'',ops:['Bool'],w:(p,s)=>s(p)});
def('NCOIL','bit','coil','Negar asignación','Negate assignment',{sym:'/',ops:['Bool'],w:(p,s)=>s(!p)});
def('R','bit','coil','Desactivar salida','Reset output',{sym:'R',ops:['Bool'],w:(p,s)=>{if(p)s(false)}});
def('S','bit','coil','Activar salida','Set output',{sym:'S',ops:['Bool'],w:(p,s)=>{if(p)s(true)}});
def('SET_BF','bit','coil','Activar mapa de bits','Set bit field',{sym:'SET_BF',ops:['Bool','UInt'],bf:true});
def('RESET_BF','bit','coil','Desactivar mapa de bits','Reset bit field',{sym:'RESET_BF',ops:['Bool','UInt'],bf:false});
def('SR','bit','box','Flipflop de activación/desactivación','Set/reset flip-flop',{pf:['S','Q'],in:[pin('R1','Bool')],out:[],top:'Bool',ff:(q,p,v)=>v.R1?false:p?true:q});
def('RS','bit','box','Flipflop de desactivación/activación','Reset/set flip-flop',{pf:['R','Q'],in:[pin('S1','Bool')],out:[],top:'Bool',ff:(q,p,v)=>v.S1?true:p?false:q});
def('P_CON','bit','contact','Consultar flanco de señal ascendente de un operando','Scan operand for positive signal edge',{sym:'P',ops:['Bool','Bool'],edge:1});
def('N_CON','bit','contact','Consultar flanco de señal descendente de un operando','Scan operand for negative signal edge',{sym:'N',ops:['Bool','Bool'],edge:-1});
def('P_COIL','bit','coil','Activar operando con flanco de señal ascendente','Set operand on positive signal edge',{sym:'P',ops:['Bool','Bool'],edge:1});
def('N_COIL','bit','coil','Activar operando con flanco de señal descendente','Set operand on negative signal edge',{sym:'N',ops:['Bool','Bool'],edge:-1});
def('P_TRIG','bit','box','Consultar flanco ascendente del RLO','Scan RLO for positive signal edge',{pf:['CLK','Q'],in:[],out:[],bot:'Bool',edge:1});
def('N_TRIG','bit','box','Consultar flanco descendente del RLO','Scan RLO for negative signal edge',{pf:['CLK','Q'],in:[],out:[],bot:'Bool',edge:-1});
for(const t of['R_TRIG','F_TRIG'])def(t,'bit','box',t==='R_TRIG'?'Detectar flanco de señal ascendente':'Detectar flanco de señal descendente',t==='R_TRIG'?'Detect positive signal edge':'Detect negative signal edge',{pf:['EN','ENO'],inst:t,in:[pin('CLK','Bool')],out:[pin('Q','Bool',1)],fb:t});
// temporizadores
const TD={TP:['Generar impulso','Generate pulse'],TON:['Generar retardo a la conexión','Generate on-delay'],TOF:['Generar retardo a la desconexión','Generate off-delay'],TONR:['Acumulador de tiempo','Time accumulator']};
for(const t in TD)def(t,'tim','box',...TD[t],{pf:['IN','Q'],inst:t+'_TIME',in:[...(t==='TONR'?[pin('R','Bool')]:[]),pin('PT','Time')],out:[pin('ET','Time',1)],fb:t,sub:'Time'});
for(const t in TD)def('C_'+t,'tim','coil',L(`Arrancar temporizador: ${TD[t][0].toLowerCase()}`),`Start timer: ${TD[t][1].toLowerCase()}`,{sym:t,ops:['TIMER','Time'],tim:t});
def('RT','tim','coil','Reinicializar temporizador','Reset timer',{sym:'RT',ops:['TIMER'],rt:1});def('PT','tim','coil','Cargar tiempo','Load time duration',{sym:'PT',ops:['TIMER','Time'],lpt:1});
// contadores
def('CTU','cnt','box','Contador ascendente','Count up',{pf:['CU','Q'],inst:'CTU_INT',in:[pin('R','Bool'),pin('PV','ty')],out:[pin('CV','ty',1)],fb:'CTU',q:'QU',sub:'Int',cty:1});
def('CTD','cnt','box','Contador descendente','Count down',{pf:['CD','Q'],inst:'CTD_INT',in:[pin('LD','Bool'),pin('PV','ty')],out:[pin('CV','ty',1)],fb:'CTD',q:'QD',sub:'Int',cty:1});
def('CTUD','cnt','box','Contador ascendente-descendente','Count up and down',{pf:['CU','QU'],inst:'CTUD_INT',in:[pin('CD','Bool'),pin('R','Bool'),pin('LD','Bool'),pin('PV','ty')],out:[pin('QD','Bool',1),pin('CV','ty',1)],fb:'CTUD',q:'QU',sub:'Int',cty:1});
// comparación
const CD={EQ:['=','==','Igual','Equal'],NE:['<>','<>','Diferente','Not equal'],GE:['>=','>=','Mayor o igual','Greater or equal'],LE:['<=','<=','Menor o igual','Less or equal'],GT:['>','>','Mayor','Greater than'],LT:['<','<','Menor','Less than']};
for(const k in CD)def('CMP_'+k,'cmp','contact',CD[k][2],CD[k][3],{sym:CD[k][1],ops:['ty','ty'],tys:NC,cmp:CD[k][0]});
def('IN_RANGE','cmp','box','Valor dentro del rango','Value within range',{pf:['',''],in:[pin('MIN','ty'),pin('VAL','ty'),pin('MAX','ty')],out:[],tys:NI,rng:true});
def('OUT_RANGE','cmp','box','Valor fuera del rango','Value outside range',{pf:['',''],in:[pin('MIN','ty'),pin('VAL','ty'),pin('MAX','ty')],out:[],tys:NI,rng:false});
def('OK','cmp','contact','Comprobar validez','Check validity',{sym:'OK',ops:['Real'],ev:(p,v)=>p&&isFinite(v[0])});def('NOT_OK','cmp','contact','Comprobar invalidez','Check invalidity',{sym:'NOT_OK',ops:['Real'],ev:(p,v)=>p&&!isFinite(v[0])});
// cajas EN/ENO
const bx=(id,cat,es,en,ins,outs,ex,x={})=>def(id,cat,'box',es,en,{pf:['EN','ENO'],in:ins,out:outs,ex,...x});
const ty=n=>pin(n,'ty'),OUT=[ty('OUT')],I2=[ty('IN1'),ty('IN2')];
bx('CALCULATE','mat','Calcular','Calculate',I2,OUT,null,{tys:NI,ext:1,calc:1});
bx('ADD','mat','Sumar','Add',I2,OUT,v=>({OUT:vals(v).reduce((a,b)=>a+b)}),{tys:[...NI,'Time'],ext:1});
bx('SUB','mat','Restar','Subtract',I2,OUT,v=>({OUT:v.IN1-v.IN2}),{tys:[...NI,'Time']});
bx('MUL','mat','Multiplicar','Multiply',I2,OUT,v=>({OUT:vals(v).reduce((a,b)=>a*b)}),{tys:NI,ext:1});
bx('DIV','mat','Dividir','Divide',I2,OUT,(v,t)=>REALS.includes(t)?{OUT:v.IN1/v.IN2,$e:v.IN2!==0}:v.IN2===0?{OUT:0,$e:false}:{OUT:Math.trunc(v.IN1/v.IN2)},{tys:NI});
bx('MOD','mat','Obtener resto de división','Return remainder of division',I2,OUT,v=>v.IN2===0?{OUT:0,$e:false}:{OUT:v.IN1%v.IN2},{tys:NII});
bx('NEG','mat','Generar complemento a dos','Create twos complement',[ty('IN')],OUT,v=>({OUT:-v.IN}),{tys:['Int','DInt','SInt','Real','LReal']});
bx('INC','mat','Incrementar','Increment',[{n:'IN/OUT',t:'ty',io:1}],[],v=>({'IN/OUT':v['IN/OUT']+1}),{tys:NII});bx('DEC','mat','Decrementar','Decrement',[{n:'IN/OUT',t:'ty',io:1}],[],v=>({'IN/OUT':v['IN/OUT']-1}),{tys:NII});
bx('ABS','mat','Calcular valor absoluto','Form absolute value',[ty('IN')],OUT,v=>({OUT:Math.abs(v.IN)}),{tys:['Int','DInt','SInt','Real','LReal']});
bx('MIN','mat','Determinar mínimo','Get minimum',I2,OUT,v=>({OUT:Math.min(...vals(v))}),{tys:NI,ext:1});bx('MAX','mat','Determinar máximo','Get maximum',I2,OUT,v=>({OUT:Math.max(...vals(v))}),{tys:NI,ext:1});
bx('LIMIT','mat','Ajustar valor límite','Set limit value',[ty('MN'),ty('IN'),ty('MX')],OUT,v=>({OUT:lim(v.MN,v.IN,v.MX),$e:v.MN<=v.MX}),{tys:NI});
for(const[k,a,b]of[['SQR','Calcular cuadrado','Form square'],['SQRT','Calcular raíz cuadrada','Form square root'],['LN','Calcular logaritmo natural','Form natural logarithm'],['EXP','Calcular valor exponencial','Form exponential value'],['SIN','Calcular valor de seno','Form sine value'],['COS','Calcular valor de coseno','Form cosine value'],['TAN','Calcular valor de tangente','Form tangent value'],['ASIN','Calcular valor de arcoseno','Form arcsine value'],['ACOS','Calcular valor de arcocoseno','Form arccosine value'],['ATAN','Calcular valor de arcotangente','Form arctangent value'],['FRAC','Determinar decimales','Return fraction']])bx(k,'mat',a,b,[ty('IN')],OUT,v=>{const r=FN1[k](v.IN);return{OUT:r,$e:isFinite(r)}},{tys:NR});
bx('EXPT','mat','Elevar a potencia','Exponentiate',I2,OUT,v=>({OUT:v.IN1**v.IN2}),{tys:NR});
bx('MOVE','mov','Copiar valor','Move value',[pin('IN','any')],[pin('OUT1','any')],null,{move:1,exo:1});
bx('MOVE_BLK','mov','Copiar área','Move block',[pin('IN','ref'),pin('COUNT','UInt')],[pin('OUT','ref')],null,{blk:'move'});bx('FILL_BLK','mov','Rellenar área','Fill block',[pin('IN','any'),pin('COUNT','UInt')],[pin('OUT','ref')],null,{blk:'fill'});
bx('SWAP','mov','Cambiar disposición','Swap',[ty('IN')],OUT,(v,t)=>({OUT:swap(v.IN,t)}),{tys:['Word','DWord']});
bx('CONVERT','cnv','Convertir valor','Convert value',[ty('IN')],[pin('OUT','ty2')],(v,t,u)=>({OUT:conv(v.IN,t,u)}),{tys:NC,tys2:NC,lbl:'CONV'});
for(const[k,a,b]of[['ROUND','Redondear número','Round numerical value'],['CEIL','Redondear un número en coma flotante al siguiente entero superior','Generate next higher integer'],['FLOOR','Redondear un número en coma flotante al siguiente entero inferior','Generate next lower integer'],['TRUNC','Truncar a entero','Truncate numerical value']])bx(k,'cnv',a,b,[ty('IN')],[pin('OUT','ty2')],v=>({OUT:RND[k](v.IN)}),{tys:NR,tys2:['DInt','Int','Real','SInt','USInt','UInt','UDInt'],dty:'Real'});
bx('SCALE_X','cnv','Escalar','Scale',[pin('MIN','ty2'),ty('VALUE'),pin('MAX','ty2')],[pin('OUT','ty2')],(v,t,u)=>{const r=v.VALUE*(v.MAX-v.MIN)+v.MIN;return{OUT:REALS.includes(u)?r:rnd(r),$e:v.MIN<v.MAX}},{tys:NR,tys2:NI,dty:'Real'});
bx('NORM_X','cnv','Normalizar','Normalize',[ty('MIN'),ty('VALUE'),ty('MAX')],[pin('OUT','ty2')],v=>v.MIN>=v.MAX?{OUT:0,$e:false}:{OUT:(v.VALUE-v.MIN)/(v.MAX-v.MIN)},{tys:NI,tys2:NR,dty2:'Real'});
def('JMP','ctl','coil','Saltar si RLO = 1','Jump if RLO = 1',{sym:'JMP',ops:['LABEL'],jmp:1});def('JMPN','ctl','coil','Saltar si RLO = 0','Jump if RLO = 0',{sym:'JMPN',ops:['LABEL'],jmp:0});
def('LABEL','ctl','label','Etiqueta','Jump label');def('RET','ctl','coil','Retorno','Return',{sym:'RET',ops:[],ret:1});
bx('RE_TRIGR','ctl','Redisparar vigilancia de tiempo de ciclo','Restart cycle monitoring time',[],[],(v,t,u,c)=>{c.rt.t0=performance.now();return{}});bx('STP','ctl','Finalizar programa','Exit program',[],[],(v,t,u,c)=>{c.rt.stopReq='STP';return{}});
for(const[k,a]of[['AND','Y'],['OR','O'],['XOR','O-exclusiva']])bx('W_'+k,'wrd',`Combinación lógica ${a}`,`${k} logic operation`,I2,OUT,(v,t)=>({OUT:cvt(vals(v).reduce((x,y)=>bitop(k,x,y,t)),t)}),{tys:NB,lbl:k,ext:1});
bx('INVERT','wrd','Generar complemento a uno','Create ones complement',[ty('IN')],OUT,(v,t)=>({OUT:cvt(2**W(t)-1-U(v.IN,t),t)}),{tys:NS,lbl:'INV'});
bx('DECO','wrd','Decodificar','Decode',[pin('IN','UInt')],[pin('OUT','ty2')],(v,t,u)=>({OUT:2**(v.IN%W(u))}),{tys2:NB});bx('ENCO','wrd','Codificar','Encode',[ty('IN')],[pin('OUT','Int')],v=>v.IN===0?{OUT:0,$e:false}:{OUT:Math.log2(v.IN&-v.IN)},{tys:NB});
bx('SEL','wrd','Seleccionar','Select',[pin('G','Bool'),ty('IN0'),ty('IN1')],OUT,v=>({OUT:v.G?v.IN1:v.IN0}),{tys:NC});
bx('MUX','wrd','Multiplexar','Multiplex',[pin('K','UInt'),ty('IN0'),ty('IN1'),ty('ELSE')],OUT,v=>('IN'+v.K)in v?{OUT:v['IN'+v.K]}:{OUT:v.ELSE,$e:false},{tys:NC});
for(const[k,a,b]of[['SHR','Desplazar a la derecha','Shift right'],['SHL','Desplazar a la izquierda','Shift left'],['ROR','Rotar a la derecha','Rotate right'],['ROL','Rotar a la izquierda','Rotate left']])bx(k,'shf',a,b,[ty('IN'),pin('N','UInt')],OUT,(v,t)=>({OUT:shift(k,v.IN,v.N,t)}),{tys:NS});
bx('RD_LOC_T','dt','Leer hora local','Read local time',[],[pin('RET_VAL','Int',1),pin('OUT','DTL')],()=>({RET_VAL:0,OUT:dtl(false)}));bx('RD_SYS_T','dt','Leer hora del sistema','Read system time',[],[pin('RET_VAL','Int',1),pin('OUT','DTL')],()=>({RET_VAL:0,OUT:dtl(true)}));
bx('DEMUX','wrd','Desmultiplexar','Demultiplex',[pin('K','UInt'),ty('IN')],[ty('OUT0'),ty('OUT1'),ty('ELSE')],v=>v.K<2?{['OUT'+v.K]:v.IN}:{ELSE:v.IN,$e:false},{tys:NC});
bx('LEN','str','Determinar la longitud de una cadena','Determine the length of a string',[pin('IN','String')],[pin('OUT','Int')],v=>({OUT:v.IN.length}));
bx('CONCAT','str','Unir cadenas','Combine strings',[pin('IN1','String'),pin('IN2','String')],[pin('OUT','String')],v=>({OUT:(v.IN1+v.IN2).slice(0,254)}));
bx('LEFT','str','Leer los caracteres de la izquierda','Read the left characters',[pin('IN','String'),pin('L','Int')],[pin('OUT','String')],v=>({OUT:v.IN.slice(0,v.L)}));
bx('RIGHT','str','Leer los caracteres de la derecha','Read the right characters',[pin('IN','String'),pin('L','Int')],[pin('OUT','String')],v=>({OUT:v.IN.slice(Math.max(0,v.IN.length-v.L))}));
bx('MID','str','Leer los caracteres centrales','Read the middle characters',[pin('IN','String'),pin('L','Int'),pin('P','Int')],[pin('OUT','String')],v=>({OUT:v.IN.substr(v.P-1,v.L),$e:v.P>0}));
bx('FIND','str','Buscar caracteres en una cadena','Find characters in a string',[pin('IN1','String'),pin('IN2','String')],[pin('OUT','Int')],v=>({OUT:v.IN1.indexOf(v.IN2)+1}));
def('PID_Compact','pid','box','Regulador PID con sintonía integrada','PID controller with integrated tuning',{pf:['EN','ENO'],inst:'PID_Compact',fb:'PID_Compact',in:[pin('Setpoint','Real'),pin('Input','Real',1),pin('Input_PER','Int',1),pin('ManualEnable','Bool',1),pin('ManualValue','Real',1),pin('Reset','Bool',1)],out:[pin('ScaledInput','Real',1),pin('Output','Real',1),pin('Output_PER','Int',1),pin('Output_PWM','Bool',1),pin('State','Int',1),pin('Error','Bool',1)]});
const vals=v=>Object.keys(v).filter(k=>/^IN\d/.test(k)).map(k=>v[k]);
const CATS=[['bas',['Instrucciones básicas','Basic instructions'],[['bit',['Operaciones lógicas con bits','Bit logic operations']],['tim',['Temporizadores','Timer operations']],['cnt',['Contadores','Counter operations']],['cmp',['Comparación','Comparator operations']],['mat',['Funciones matemáticas','Math functions']],['mov',['Transferencia','Move operations']],['cnv',['Conversión','Conversion operations']],['ctl',['Control del programa','Program control operations']],['wrd',['Operaciones lógicas con palabras','Word logic operations']],['shf',['Desplazamiento y rotación','Shift and rotate']]]],['ext',['Instrucciones avanzadas','Extended instructions'],[['dt',['Fecha y hora','Date and time-of-day']],['str',['Cadenas de caracteres','Strings']]]],['tec',['Tecnología','Technology'],[['pid',['Control PID','PID control']]]]];
const insName=i=>i.kind==='contact'||i.kind==='coil'?(i.kind==='coil'?`-(${i.sym||' '})`:i.edge?`-|${i.sym}|-`:i.cmp?`CMP ${i.sym}`:i.id==='NOT'?'-|NOT|-':/OK/.test(i.id)?`-|${i.sym}|-`:`-|${i.sym||' '}|-`):i.lbl&&i.lbl!=='CONV'?i.lbl:i.id;
// pines efectivos de un elemento
function pinsOf(dev,el){if(el.t==='CALL'){const b=blk(dev,el.block);if(!b)return null;return{pf:['EN','ENO'],in:[...(b.iface.Input||[]).map(m=>({n:m.name,t:normType(m.type),opt:b.kind==='FB'})),...(b.iface.InOut||[]).map(m=>({n:m.name,t:normType(m.type),io:1,opt:b.kind==='FB'}))],out:[...(b.iface.Output||[]).map(m=>({n:m.name,t:normType(m.type),opt:b.kind==='FB'})),...((b.iface.Return||[])[0]&&normType(b.iface.Return[0].type)!=='Void'?[{n:'Ret_Val',t:normType(b.iface.Return[0].type),ret:1}]:[])]}}
 const d=INS[el.t];const o={pf:d.pf,in:[...(d.in||[])],out:[...(d.out||[])]};for(let i=3;i<3+(el.nx||0);i++)o.in.push(ty('IN'+i));for(let i=2;i<2+(el.no||0);i++)o.out.push(pin('OUT'+i,'any'));return o}
function tyOf(el,d,which='ty'){if(d.cty){return el.ty||'Int'}if(which==='ty2')return el.ty2||d.dty2||null;return el.ty||d.dty||null}
// tipo automático a partir de los operandos
function autoTy(el,d){if(d.cty){const m=(el.inst||'').length&&instType(el);return m&&/DINT/.test(m)?'DInt':'Int'}if(el.ty)return el.ty;const src=d.kind==='contact'?(el.op||[]):pinsOf(G.dev,el).in.filter(p=>p.t==='ty').map(p=>el.pins[p.n]);let lit=null,best=null;for(const s of src){if(typeof s!=='string'||!s)continue;try{const x=cEx(parseOperand(s));if(x.t[0]==='#')lit=lit==='Real'?lit:tn(x.t);else{const t=base(x.t);if(!best)best=t;else if(best!==t&&assignable(best,t)&&!assignable(t,best))best=t}}catch(e){}}
 const t=best||lit;return t&&(!d.tys||d.tys.includes(t))?t:t&&d.tys&&!best?d.tys.find(x=>x===t)||d.tys[0]:null}
function instType(el){try{const r=cVar(parseOperand(el.inst));return r.db?r.db.of:r.t}catch(e){return null}}
function cNet(net,errs,ni){const err=(msg,el,slot)=>errs.push({net:ni,msg,el:el&&el.id,slot});
 const get=(txt,t,el,slot,name)=>{if(!txt){err(L(`Falta el operando${name?` del parámetro "${name}"`:''}.`,`Operand${name?` of parameter "${name}"`:''} is missing.`),el,slot);return()=>0}try{return coerce(cEx(parseOperand(txt)),t)}catch(e){if(!(e instanceof CErr))throw e;err(e.message,el,slot);return()=>0}};
 const ref=(txt,t,el,slot,name)=>{if(!txt){err(L(`Falta el operando${name?` del parámetro "${name}"`:''}.`,`Operand${name?` of parameter "${name}"`:''} is missing.`),el,slot);return null}try{const e=parseOperand(txt);if(e.k!=='var')E(L(`"${txt}" no se puede escribir: se requiere una variable.`,`"${txt}" cannot be written: a tag is required.`));const r=cVar(e,true);if(!r.set)E(L('El operando no se puede escribir.','The operand cannot be written.'));if(t&&t!=='any'&&!assignable(t,r.t))nope(t,r.t);return r}catch(e){if(!(e instanceof CErr))throw e;err(e.message,el,slot);return null}};
 const gInst=(el,want,slot='inst',txt=el.inst)=>{if(!txt){err(L('Falta la instancia.','The instance is missing.'),el,slot);return null}try{const r=cVar(parseOperand(txt)),t=r.db?r.db.of:r.t;if(want&&!want(t))E(L(`"${txt.replace(/"/g,'')}" no es una instancia válida para ${el.t}.`,`"${txt.replace(/"/g,'')}" is not a valid instance for ${el.t}.`));return r.get}catch(e){if(!(e instanceof CErr))throw e;err(e.message,el,slot);return null}};
 const cS=(s,top)=>{if(!s.c.length)return(c,p)=>p;const fs=s.c.map(n=>n.k==='E'?cE(n):n.k==='P'?cP(n):cB(n));return(c,p)=>{for(const f of fs)p=f(c,p);return p}};
 const cP=n=>{const fs=n.c.map(x=>cS(x));return(c,p)=>{let r=false;for(const f of fs)if(f(c,p))r=true;return r}};
 const cB=n=>{n.c.forEach(x=>chkEnd(x));const fs=n.c.map(x=>cS(x));return(c,p)=>{for(const f of fs)f(c,p);return false}};
 const chkEnd=s=>{const l=s.c[s.c.length-1];if(!l){err(L('La rama no está terminada.','The branch is not terminated.'),s);return}if(l.k==='P'||l.k==='E'&&INS[l.t]&&INS[l.t].kind==='contact')err(L('El segmento está incompleto: falta una bobina o un cuadro al final.','The network is incomplete: a coil or box is missing at the end.'),l.k==='E'?l:s)};
 const cE=el=>{const id=el.id,f=cEl(el);return(c,p)=>{const q=f(c,p);c.rt.mon[id]=[p,q];return q}};
 const cEl=el=>{const d=INS[el.t]||{};
  if(el.t==='CALL')return cCallEl(el);
  if(el.t==='EMPTY'){err(L('No se ha seleccionado ninguna instrucción.','No instruction has been selected.'),el,'ty');return(c,p)=>p}
  if(d.kind==='contact'){
   if(d.cmp){const t=autoTy(el,d);if(!t){if(el.op[0]&&el.op[1])err(L('No se ha podido determinar el tipo de datos de la comparación.','The data type of the comparison could not be determined.'),el,'ty')}const a=get(el.op[0],t||'any',el,'op0'),b=get(el.op[1],t||'any',el,'op1'),f=CMP[d.cmp];return(c,p)=>p&&f(a(c),b(c))}
   if(d.edge){const a=get(el.op[0],'Bool',el,'op0'),m=ref(el.op[1],'Bool',el,'op1');return m?(c,p)=>{const v=a(c),o=m.get(c);m.set(c,v);return p&&(d.edge>0?v&&!o:!v&&o)}:()=>false}
   const g=d.ops.map((t,i)=>get(el.op[i],t,el,'op'+i));return(c,p)=>!!d.ev(p,g.map(x=>x(c)))}
  if(d.kind==='coil'){
   if(d.jmp!==undefined){const lb=el.op[0];if(!lb)err(L('Falta la etiqueta de destino.','The jump label is missing.'),el,'op0');else if(!G.block.nets.some(n=>n.label===lb))err(L(`La etiqueta "${lb}" no existe en el bloque.`,`Label "${lb}" does not exist in the block.`),el,'op0');return(c,p)=>{if(!!p===!!d.jmp)c.jmp=lb;return p}}
   if(d.ret)return(c,p)=>{if(p)c.jmp='\0ret';return p};
   if(d.ops[0]==='TIMER'){const g=gInst(el,t=>TIMER_T.includes(t),'op0',el.op[0]),pt=d.ops[1]?get(el.op[1],'Time',el,'op1'):null;return g?(c,p)=>{const s=g(c);if(d.rt){if(p)rstT(s)}else if(d.lpt){if(p)s.PT=pt(c)}else STDFB[d.tim](s,{IN:p,PT:pt(c)},c.rt.now);return p}:()=>false}
   if('bf'in d){const n=get(el.op[1],'UInt',el,'op1'),r=ref(el.op[0],'Bool',el,'op0');if(r&&!r.mem&&!r.arr){err(L('El operando debe ser una dirección de E, S, M o un elemento de un Array of Bool.','The operand must be an I, Q, M address or an element of an Array of Bool.'),el,'op0')}return(c,p)=>{if(p&&r){const k=n(c);if(r.mem)for(let i=0,a=r.mem.by*8+r.mem.bi;i<k;i++,a++)wrMem(c.rt[r.mem.area],{size:'X',by:a>>3,bi:a&7},'Bool',d.bf);else if(r.arr){const A=r.arr(c),i0=r.idx(c);for(let i=0;i<k&&i0+i<A.length;i++)A[i0+i]=d.bf}}return p}}
   const r=ref(el.op[0],'Bool',el,'op0');if(d.edge){const m=ref(el.op[1],'Bool',el,'op1');return r&&m?(c,p)=>{const o=m.get(c);m.set(c,p);r.set(c,d.edge>0?p&&!o:!p&&o);return p}:()=>false}
   return r?(c,p)=>{d.w(p,v=>r.set(c,v));return p}:(c,p)=>p}
  // cajas
  const ps=pinsOf(G.dev,el),isTy=ps.in.concat(ps.out).some(p=>p.t==='ty');let t=isTy?autoTy(el,d):null,t2=el.ty2||d.dty2||null;
  if(ps.in.concat(ps.out).some(p=>p.t==='ty2')&&!t2)err(L('No se ha especificado el tipo de datos del resultado (???).','The result data type has not been specified (???).'),el,'ty2');
  if(isTy&&!t){if(ps.in.filter(p=>p.t==='ty').every(p=>el.pins[p.n]))err(L('No se ha especificado el tipo de datos (???) o los operandos no son compatibles.','The data type has not been specified (???) or the operands are not compatible.'),el,'ty')}
  const rt=p=>p.t==='ty'?t||'any':p.t==='ty2'?t2||'any':p.t;const gi=[],go=[];
  if(!d.blk&&!d.move){for(const p of ps.in){const v=el.pins[p.n];if(p.io){const r=ref(v,rt(p),el,'pin:'+p.n,p.n);gi.push([p.n,r?r.get:()=>0]);if(r)go.push([p.n,r]);continue}if(v&&v.k==='S'){const f=cS(v);if(v.c.length&&v.c[v.c.length-1].k==='E'&&INS[v.c[v.c.length-1].t].kind==='coil')err(L('No se permite una bobina en una entrada.','A coil is not allowed at an input.'),v.c[v.c.length-1]);if(!v.c.length)err(L(`El parámetro "${p.n}" no está conectado.`,`Parameter "${p.n}" is not connected.`),el,'pin:'+p.n);gi.push([p.n,c=>f(c,true)]);continue}
    if(!v&&p.opt)continue;
    if(!v&&p.t==='Bool'&&d.fb&&d.cat!=='bit'){gi.push([p.n,()=>false]);if(p.n!=='CD'||el.t!=='CTUD')errs.push({net:ni,warn:1,el:id2(el),slot:'pin:'+p.n,msg:L(`El parámetro "${p.n}" no está conectado.`,`Parameter "${p.n}" is not connected.`)});continue}
    gi.push([p.n,get(v,rt(p),el,'pin:'+p.n,p.n)])}
   for(const p of ps.out){const v=el.pins[p.n];if(!v&&p.opt)continue;const r=ref(v,rt(p),el,'pin:'+p.n,p.n);if(r)go.push([p.n,r])}}
  const rd=c=>{const v={};for(const[n,g]of gi)v[n]=g(c);return v};const wr=(c,o)=>{for(const[n,r]of go)if(o[n]!==undefined)r.set(c,typeof o[n]==='object'?o[n]:cvt(o[n],r.t))};
  if(d.ff){const q=ref(el.op&&el.op[0],'Bool',el,'op0');return(c,p)=>{if(!q)return false;const v=!!d.ff(q.get(c),p,rd(c));q.set(c,v);return v}}
  if(d.bot){const m=ref(el.op&&el.op[0],'Bool',el,'op0');return(c,p)=>{if(!m)return false;const o=m.get(c);m.set(c,p);return d.edge>0?p&&!o:!p&&o}}
  if(d.fb){const g=gInst(el,x=>x===d.inst||/TIME$/.test(d.inst)&&x==='IEC_TIMER'||/^CT/.test(d.fb)&&(x.startsWith(d.fb+'_')||x==='IEC_COUNTER'));const F=STDFB[d.fb],pf=d.pf[0];return(c,p)=>{if(!g)return false;const s=g(c),v=rd(c);if(pf==='EN'){if(!p)return false;F(s,v,c.rt.now);wr(c,s);return !s.Error}v[pf]=p;F(s,v,c.rt.now);wr(c,s);return !!s[d.q||'Q']}}
  if('rng'in d)return(c,p)=>{const v=rd(c),r=v.VAL>=v.MIN&&v.VAL<=v.MAX;return p&&r===d.rng};
  if(d.move){let g=null;const s=el.pins.IN;try{if(!s)err(L('Falta el operando del parámetro "IN".','Operand of parameter "IN" is missing.'),el,'pin:IN');else g=cEx(parseOperand(s))}catch(e){if(!(e instanceof CErr))throw e;err(e.message,el,'pin:IN')}const rs=ps.out.map(p=>ref(el.pins[p.n],null,el,'pin:'+p.n,p.n)).filter(Boolean);const cg=g?rs.map(r=>{try{return[r,coerce(g,r.t)]}catch(e){err(e.message,el,'pin:OUT1');return null}}).filter(Boolean):[];return(c,p)=>{if(p)for(const[r,q]of cg)r.set(c,q(c));return p}}
  if(d.blk){const n=get(el.pins.COUNT,'UInt',el,'pin:COUNT','COUNT'),o=ref(el.pins.OUT,null,el,'pin:OUT','OUT'),i=d.blk==='move'?ref(el.pins.IN,null,el,'pin:IN','IN'):null,g=d.blk==='fill'?get(el.pins.IN,o?o.t:'any',el,'pin:IN','IN'):null;if(o&&!o.arr)err(L('El operando debe ser un elemento de Array.','The operand must be an array element.'),el,'pin:OUT');if(i&&!i.arr)err(L('El operando debe ser un elemento de Array.','The operand must be an array element.'),el,'pin:IN');return(c,p)=>{if(!p)return false;const k=n(c),A=o.arr(c),a=o.idx(c);if(a<0||a+k>A.length)return false;if(i){const Z=i.arr(c),z=i.idx(c);if(z<0||z+k>Z.length)return false;const t=clone(Z.slice(z,z+k));for(let j=0;j<k;j++)A[a+j]=t[j]}else for(let j=0;j<k;j++)A[a+j]=g(c);return true}}
  if(d.calc){let g=null;if(!el.expr)err(L('Falta la expresión de cálculo.','The calculation expression is missing.'),el,'expr');else{const old=G.ins;G.ins=Object.fromEntries(ps.in.map(p=>[p.n,t||'Real']));try{g=coerce(cEx(parseOperand2(el.expr)),t||'Real')}catch(e){if(!(e instanceof CErr))throw e;err(e.message,el,'expr')}G.ins=old}return(c,p)=>{if(!p||!g)return false;c.calc=rd(c);const e0=c.eno;c.eno=true;const v=g(c),ok=c.eno;c.eno=e0;wr(c,{OUT:v});return ok}}
  return(c,p)=>{if(!p)return false;const o=d.ex(rd(c),t,t2,c);wr(c,o);return o.$e!==false}};
 const cCallEl=el=>{const b=blk(G.dev,el.block);if(!b){err(L(`El bloque llamado "${el.block}" no existe.`,`The called block "${el.block}" does not exist.`),el);return()=>false}const args={},ser=[],ps=pinsOf(G.dev,el);let bad=false;
  for(const p of [...ps.in,...ps.out]){const v=el.pins[p.n];if(!v){if(!p.opt&&!p.ret){bad=true;err(L(`Falta el operando del parámetro "${p.n}".`,`Operand of parameter "${p.n}" is missing.`),el,'pin:'+p.n)}continue}if(p.ret)continue;if(v.k==='S'){if(v.c.length)ser.push([p.n,cS(v)]);continue}try{args[p.n]=parseOperand(v);const inn=ps.in.includes(p)&&!p.io;inn?coerce(cEx(args[p.n]),p.t):(()=>{const r=cVar(args[p.n],true);if(!r.set)E(L('El operando no se puede escribir.','The operand cannot be written.'));if(!assignable(p.t,r.t))nope(p.t,r.t)})()}catch(e){if(!(e instanceof CErr))throw e;bad=true;err(e.message,el,'pin:'+p.n)}}
  let g=null;if(b.kind==='FB'){g=gInst(el,t=>t&&t.toLowerCase()===`"${b.name.toLowerCase()}"`);if(!g)bad=true}
  if(bad)return()=>false;for(const[n]of ser)args[n]={k:'lit',v:false,t:'Bool'};
  let f;try{f=cBlockCall(b,g,args).get}catch(e){if(!(e instanceof CErr))throw e;err(e.message,el);return()=>false}
  const rp=ps.out.find(p=>p.ret),rr=rp&&el.pins[rp.n]?ref(el.pins[rp.n],rp.t,el,'pin:'+rp.n,rp.n):null;
  return(c,p)=>{if(!p)return false;c.ser=null;if(ser.length){c.ser={};for(const[n,s]of ser)c.ser[n]=s(c,true)}const v=f(c);if(rr)rr.set(c,cvt(v,rr.t));return c.callEno!==false}};
 const id2=e=>e.id;
 const only=net.body.c.length===1&&!net.body.c[0].c.length;if(only)return()=>{};
 net.body.c.forEach(s=>chkEnd(s));const fs=net.body.c.map(s=>cS(s));return c=>{for(const f of fs){f(c,true);if(c.jmp)return}}}
const parseOperand2=s=>{const er=[],p=new Parser(lex(s,er),er);if(er.length)throw new CErr(er[0].msg);const e=p.expr();if(p.c.k!=='eof')throw new CErr(L(`Expresión no válida: ${s}`,`Invalid expression: ${s}`));return e};
// ---------- compilación de bloque
function checkIface(dev,b,errs){for(const s in b.iface||{}){const seen=new Set();const walk=(ms,pre)=>ms.forEach(m=>{const k=(pre+m.name).toLowerCase();if(seen.has(k))errs.push({iface:1,msg:L(`Nombre duplicado en la interfaz: ${m.name}`,`Duplicate name in the interface: ${m.name}`)});seen.add(k);if(!typeExists(dev,m.type))errs.push({iface:1,msg:L(`Tipo de datos no válido "${m.type}" en ${m.name}.`,`Invalid data type "${m.type}" at ${m.name}.`)});if(m.def&&s!=='Temp'){const l=parseLit(m.def);const t=normType(m.type);if(t&&!isArr(t)&&!membersOf(dev,t,m)&&(!l||!assignable(l.t,t,l.v))&&!findConst(dev,m.def.replace(/"/g,'')))errs.push({iface:1,msg:L(`Valor predeterminado no válido "${m.def}" en ${m.name}.`,`Invalid default value "${m.def}" at ${m.name}.`)})}if(m.kids)walk(m.kids,pre+m.name+'.')});walk(b.iface[s],'')}}
function compileBlock(dev,b){const errs=[];G.dev=dev;G.block=b;G.ins=null;let run=()=>{};
 if(b.kind==='DB'){const fake={iface:{Static:b.members||[]}};if(!b.of)checkIface(dev,fake,errs);else if(!membersOf(dev,b.of))errs.push({msg:L(`El tipo ${b.of} no existe.`,`Type ${b.of} does not exist.`)});return{errs,run}}
 checkIface(dev,b,errs);
 if(b.lang==='SCL'){const tk=lex(b.scl||'',errs),p=new Parser(tk,errs);let ast=[];while(p.c.k!=='eof'){ast.push(...p.block());if(p.c.k!=='eof'){errs.push({line:p.c.line,msg:L(`Elemento no esperado "${p.c.x}".`,`Unexpected element "${p.c.x}".`)});p.i++}}run=cBlockSt(ast,errs);errs.sort((a,z)=>(a.line||0)-(z.line||0))}
 else{const fs=b.nets.map((n,i)=>cNet(n,errs,i)),lb={};b.nets.forEach((n,i)=>{if(n.label){if(n.label in lb)errs.push({net:i,msg:L(`La etiqueta "${n.label}" está duplicada.`,`Label "${n.label}" is duplicated.`)});lb[n.label]=i}});run=c=>{for(let i=0;i<fs.length;i++){c.jmp=null;fs[i](c);if(c.jmp){if(c.jmp==='\0ret')return;tick(c);c.rt.ops+=63;i=lb[c.jmp]-1}}}}
 return{errs,run}}
function compileDev(dev){const out=[];const nums={};for(const b of dev.blocks){const r=compileBlock(dev,b);const k=b.kind+b.num;if(nums[k])r.errs.push({msg:L(`El número ${k} ya está asignado a "${nums[k]}".`,`Number ${k} is already assigned to "${nums[k]}".`)});nums[k]=b.name;out.push({b,...r})}return out}
function checkTags(dev){const errs=[],seen={};for(const t of dev.tagTables)for(const x of t.tags){const k=x.name.toLowerCase();if(seen[k])errs.push({msg:L(`La variable "${x.name}" está definida varias veces.`,`Tag "${x.name}" is defined more than once.`),table:t});seen[k]=1;if(!x.addr)errs.push({table:t,warn:1,msg:L(`La variable "${x.name}" no tiene dirección.`,`Tag "${x.name}" has no address.`)});const a=parseAddr(x.addr||''),ty=normType(x.type);if(x.addr&&(!a||sizeOfT(ty)!==a.size))errs.push({table:t,msg:L(`La dirección ${x.addr} no corresponde al tipo ${x.type} ("${x.name}").`,`Address ${x.addr} does not match type ${x.type} ("${x.name}").`)})}return errs}
