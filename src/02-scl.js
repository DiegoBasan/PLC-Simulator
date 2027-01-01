// ===== Compilador SCL (y de operandos) a cierres =====
class CErr extends Error{constructor(m,line){super(m);this.line=line}}
const KW=new Set('IF THEN ELSIF ELSE END_IF CASE OF END_CASE FOR TO BY DO END_FOR WHILE END_WHILE REPEAT UNTIL END_REPEAT EXIT CONTINUE RETURN GOTO REGION END_REGION AND OR XOR NOT MOD DIV TRUE FALSE'.split(' '));
const LEX=[['ws',/[ \t\r]+/y],['nl',/\n/y],['com',/\/\/[^\n]*/y],['com',/\(\*[\s\S]*?\*\)/y],['com',/\/\*[\s\S]*?\*\//y],
 ['lit',/(?:LTIME|LT|TIME|T|S5T|S5TIME)#[-\w.]+/iy],['lit',/(?:TIME_OF_DAY|TOD)#[\d:.]+/iy],['lit',/(?:DATE|D)#\d+-\d+-\d+/iy],['lit',/(?:[A-Z]+#)?(?:16|8|2)#[0-9A-F_]+/iy],['lit',/BOOL#(?:TRUE|FALSE|0|1)/iy],['lit',/[A-Z]+#[+-]?\d[\d_]*(?:\.\d+)?(?:E[+-]?\d+)?/iy],
 ['num',/\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?/y],['str',/'(?:\$.|[^'\n])*'/y],
 ['abs',/%DB\d+\.DB[XBWD]\d+(?:\.\d)?/iy],['abs',/%[IQMEA][XBWD]?\d+(?:\.\d)?(?::P)?/iy],['slice',/%[XBWD]\d+/iy],
 ['loc',/#"[^"\n]+"|#[A-Za-z_\u00C0-\u024F][\w\u00C0-\u024F]*/y],['glo',/"[^"\n]+"/y],['id',/[A-Za-z_\u00C0-\u024F][\w\u00C0-\u024F]*/y],
 ['op',/:=|\+=|-=|\*=|\/=|=>|<>|<=|>=|\*\*|\.\.|[-+*\/=<>()\[\],;:.&]/y]];
function lex(src,errs){const o=[];let p=0,line=1;while(p<src.length){let hit=null;for(const[k,re]of LEX){re.lastIndex=p;const m=re.exec(src);if(m){hit=[k,m[0]];break}}
  if(!hit){errs.push({line,msg:L(`Carácter no válido: ${src[p]}`,`Invalid character: ${src[p]}`)});p++;continue}
  let[k,x]=hit;if(k==='nl')line++;else if(k==='com')line+=x.split('\n').length-1;else if(k!=='ws'){let up=x.toUpperCase();
   if(k==='id'&&up==='REGION'){const e=src.indexOf('\n',p);p=e<0?src.length:e;continue}if(k==='id'&&up==='END_REGION'){p+=x.length;if(src[p]===';')p++;continue}
   if(k==='id'&&KW.has(up)){k='kw';x=up}o.push({k,x,line,p})}p+=hit[1].length}
 o.push({k:'eof',x:'',line,p});return o}
class Parser{constructor(tk,errs){this.t=tk;this.i=0;this.errs=errs}
 get c(){return this.t[this.i]}is(x){return this.c.x===x&&(this.c.k==='op'||this.c.k==='kw')}eat(x){if(this.is(x)){this.i++;return true}return false}
 need(x){if(!this.eat(x))throw new CErr(L(`Se esperaba "${x}" antes de "${this.c.x||L('fin','end')}".`,`"${x}" expected before "${this.c.x||'end'}".`),this.i&&(x===';')?this.t[this.i-1].line:this.c.line)}
 block(...end){const r=[];while(this.c.k!=='eof'&&!end.some(e=>this.is(e))){if(this.eat(';'))continue;if(end.includes('#label')&&this.isLabel())break;const s=this.i;try{r.push(this.stmt())}catch(e){if(!(e instanceof CErr))throw e;this.errs.push({line:e.line,msg:e.message});
   while(this.c.k!=='eof'&&!this.is(';')&&!end.some(x=>this.is(x)))this.i++;if(this.i===s)this.i++}}return r}
 isLabel(){let j=this.i,n=0;for(;;j++){const t=this.t[j];if(t.x===':'&&t.k==='op')return n>0;if(!(['num','lit','loc','glo','id'].includes(t.k)||[',','..','-'].includes(t.x)))return false;n++}}
 stmt(){const T=this.c,line=T.line;if(T.k==='kw')switch(T.x){
   case'IF':{this.i++;const br=[];let c=this.expr();this.need('THEN');br.push([c,this.block('ELSIF','ELSE','END_IF')]);let el=null;while(this.eat('ELSIF')){c=this.expr();this.need('THEN');br.push([c,this.block('ELSIF','ELSE','END_IF')])}if(this.eat('ELSE'))el=this.block('END_IF');this.need('END_IF');this.need(';');return{k:'if',br,el,line}}
   case'CASE':{this.i++;const e=this.expr();this.need('OF');const cs=[];let el=null;while(this.c.k!=='eof'&&!this.is('END_CASE')&&!this.is('ELSE')){if(!this.isLabel())throw new CErr(L('Se esperaba una etiqueta de CASE.','CASE label expected.'),this.c.line);const ls=[];do{const a=this.expr();ls.push(this.eat('..')?[a,this.expr()]:[a,a])}while(this.eat(','));this.need(':');cs.push([ls,this.block('ELSE','END_CASE','#label')])}if(this.eat('ELSE')){this.eat(':');el=this.block('END_CASE')}this.need('END_CASE');this.need(';');return{k:'case',e,cs,el,line}}
   case'FOR':{this.i++;const v=this.prim();this.need(':=');const a=this.expr();this.need('TO');const b=this.expr();const s=this.eat('BY')?this.expr():null;this.need('DO');const d=this.block('END_FOR');this.need('END_FOR');this.need(';');return{k:'for',v,a,b,s,d,line}}
   case'WHILE':{this.i++;const e=this.expr();this.need('DO');const d=this.block('END_WHILE');this.need('END_WHILE');this.need(';');return{k:'while',e,d,line}}
   case'REPEAT':{this.i++;const d=this.block('UNTIL');this.need('UNTIL');const e=this.expr();this.eat(';');this.need('END_REPEAT');this.need(';');return{k:'repeat',e,d,line}}
   case'EXIT':case'CONTINUE':case'RETURN':this.i++;this.need(';');return{k:T.x.toLowerCase(),line}}
  const v=this.prim();if(v.k==='call'){this.need(';');return{k:'callst',e:v,line}}
  if(v.k!=='var')throw new CErr(L(`Instrucción no válida cerca de "${T.x}".`,`Invalid statement near "${T.x}".`),line);
  for(const o of['+=','-=','*=','/='])if(this.eat(o)){const b=this.expr();this.need(';');return{k:'asg',v,e:{k:'bin',op:o[0],a:v,b,line},line}}
  this.need(':=');const e=this.expr();this.need(';');return{k:'asg',v,e,line}}
 expr(p=0){const P=[['OR'],['XOR'],['AND','&'],['=','<>'],['<','>','<=','>='],['+','-'],['*','/','MOD','DIV'],['**']];if(p===P.length)return this.unary();let a=this.expr(p+1);
  for(;;){const o=P[p].find(x=>this.is(x));if(!o)return a;const line=this.c.line;this.i++;a={k:'bin',op:o==='&'?'AND':o,a,b:this.expr(p+1),line}}}
 unary(){const line=this.c.line;if(this.eat('NOT'))return{k:'un',op:'NOT',a:this.unary(),line};if(this.eat('-')){const a=this.unary();if(a.k==='lit'&&typeof a.v==='number')return{...a,v:-a.v};return{k:'un',op:'-',a,line}}if(this.eat('+'))return this.unary();return this.prim()}
 prim(){const T=this.c,line=T.line;if(this.eat('(')){const e=this.expr();this.need(')');return{k:'par',a:e,line}}
  if(T.k==='kw'&&(T.x==='TRUE'||T.x==='FALSE')){this.i++;return{k:'lit',v:T.x==='TRUE',t:'Bool',line}}
  if(['num','lit','str'].includes(T.k)){this.i++;const l=parseLit(T.x);if(!l)throw new CErr(L(`Constante no válida: ${T.x}`,`Invalid constant: ${T.x}`),line);return{k:'lit',...l,line}}
  if(!['loc','glo','id','abs'].includes(T.k))throw new CErr(L(`Expresión no válida cerca de "${T.x||'fin'}".`,`Invalid expression near "${T.x||'end'}".`),line);
  this.i++;const v={k:'var',kind:T.k,name:T.x.replace(/^#/,'').replace(/^"|"$/g,''),path:[],line};let last=v.name;
  for(;;){if(this.eat('.')){const t=this.c;if(t.k==='slice')v.path.push({s:t.x});else if(['id','glo','kw'].includes(t.k)||t.k==='num')v.path.push({f:t.x.replace(/"/g,'')});else if(t.k==='lit')v.path.push({f:t.x});else throw new CErr(L('Acceso a componente no válido.','Invalid component access.'),line);this.i++}
   else if(this.eat('[')){do{v.path.push({i:this.expr()})}while(this.eat(','));this.need(']')}else break}
  if(this.is('(')){this.i++;const args=[];while(!this.is(')')){let n=null,out=false;if(['id','glo'].includes(this.c.k)&&[':=','=>'].includes(this.t[this.i+1].x)){n=this.c.x.replace(/"/g,'');out=this.t[this.i+1].x==='=>';this.i+=2}args.push({n,out,e:this.expr()});if(!this.eat(','))break}this.need(')');return{k:'call',f:v,args,line}}
  return v}}
// ---------- semántica
const RANK=['SInt','USInt','Int','UInt','DInt','UDInt','LInt','ULInt','Real','LReal'];
const E=(m,l)=>{throw new CErr(m,l)};
const nope=(a,b,l)=>E(L(`El tipo de datos ${tn(a)} no se puede convertir implícitamente a ${tn(b)}.`,`Data type ${tn(a)} cannot be converted implicitly to ${tn(b)}.`),l);
const tn=t=>({'#int':'Int','#real':'Real','#hex':'Word','#char':'Char'})[t]||t;
function common(a,b,l){if(a===b)return a;if(a==='#int'&&(isNum(b)||b==='Time'))return b;if(b==='#int'&&(isNum(a)||a==='Time'))return a;if(a==='#real')return REALS.includes(b)?b:b==='#int'||INTS.includes(b)?'Real':nope(b,'Real',l);if(b==='#real')return common(b,a,l);
 if(a==='#hex'&&NUM[b])return b;if(b==='#hex'&&NUM[a])return a;if(a[0]==='#'&&b[0]==='#')return a==='#hex'?b:a;if(isNum(a)&&isNum(b)){const x=RANK[Math.max(RANK.indexOf(a),RANK.indexOf(b))];const n=NUM[x];if(n&&n[1]===0&&(NUM[a][1]<0||NUM[b][1]<0))return RANK[Math.min(RANK.indexOf(x)+1,6)];return x}
 if(isStr(a)&&(isStr(b)||b==='#char'||b==='Char')||isStr(b))return'String';if((a==='Char'&&b==='#char')||(b==='Char'&&a==='#char'))return'Char';if(BITS.includes(a)&&BITS.includes(b))return NUM[a][0]>NUM[b][0]?a:b;if(assignable(a,b))return b;if(assignable(b,a))return a;nope(a,b,l)}
const FN1={ABS:Math.abs,SQR:x=>x*x,SQRT:Math.sqrt,LN:Math.log,EXP:Math.exp,SIN:Math.sin,COS:Math.cos,TAN:Math.tan,ASIN:Math.asin,ACOS:Math.acos,ATAN:Math.atan,FRAC:x=>x-Math.trunc(x)};
const rnd=x=>{const r=Math.round(x);return Math.abs(x%1)===.5&&r%2?r-1:r};
const RND={ROUND:rnd,TRUNC:Math.trunc,CEIL:Math.ceil,FLOOR:Math.floor};
const W=t=>8*NUM[t][0],U=(v,t)=>v<0?v+2**W(t):v;
const bitop=(op,a,b,t)=>{a=BigInt(U(a,t));b=BigInt(U(b,t));return Number(op==='AND'?a&b:op==='OR'?a|b:a^b)};
const shift=(op,v,n,t)=>{const w=BigInt(W(t)),m=(1n<<w)-1n;let x=BigInt(U(v,t)),k=BigInt(Math.max(0,Math.trunc(n)));if(op==='SHL')x=k>=w?0n:x<<k&m;else if(op==='SHR'){if(v<0&&NUM[t][1]<0)return cvt(Math.floor(v/2**Number(k)),t);x=x>>k}else{k%=w;if(op==='ROR')k=(w-k)%w;x=(x<<k|x>>(w-k))&m}return cvt(Number(x),t)};
const G={dev:null,block:null,ins:null}; // contexto de compilación
function mkRef(t,get,set,x={}){return{t,get,set,...x}}
function cVar(v,forWrite){const{dev,block}=G;let r,m=null;const l=v.line;let nm=v.name;
 if(v.kind==='abs'){const u=nm.toUpperCase();const d=u.match(/^%DB(\d+)\.DB([XBWD])(\d+)(?:\.(\d))?$/);
  if(d){const db=dev.blocks.find(b=>b.kind==='DB'&&b.num===+d[1])||E(L(`El bloque DB${d[1]} no existe.`,`Block DB${d[1]} does not exist.`),l);if(db.optimized)E(L(`DB${d[1]} tiene acceso optimizado: no se permite el direccionamiento absoluto.`,`DB${d[1]} has optimized access: absolute addressing is not allowed.`),l);
   const out=[];layout(dev,dbMembers(dev,db),0,out);const h=out.find(o=>o.size===d[2]&&o.by===+d[3]&&(d[2]!=='X'||o.bi===+d[4]));if(!h)E(L(`No hay ningún elemento en ${nm}.`,`There is no element at ${nm}.`),l);
   const pv=new Parser(lex(`"${db.name}".`+h.path,[]),[]).prim();pv.line=l;return cVar(pv,forWrite)}
  const a=parseAddr(u)||E(L(`Dirección no válida: ${nm}`,`Invalid address: ${nm}`),l);const tg=tagByAddr(dev,addrStr(a));r=memRef(a,tg?tg.type:typeOfSize[a.size])}
 else if(v.kind==='loc'||(v.kind==='id'&&G.ins&&nm.toUpperCase()in G.ins)){
  if(G.ins&&v.kind==='id'){const k=nm.toUpperCase();return mkRef(G.ins[k],c=>c.calc[k])}
  let sec=null;for(const s in block.iface||{}){m=(block.iface[s]||[]).find(x=>x.name.toLowerCase()===nm.toLowerCase());if(m){sec=s;break}}
  if(!m&&sec===null&&block.kind==='FC'&&nm.toLowerCase()===block.name.toLowerCase()&&(block.iface.Return||[])[0]){m=block.iface.Return[0];sec='Return'}
  if(!m)E(L(`La variable #${nm} no está definida.`,`Tag #${nm} is not defined.`),l);
  if(sec==='Constant'){const lt=parseLit(m.def||'')||E(L(`La constante #${nm} no tiene valor.`,`Constant #${nm} has no value.`),l);const t=normType(m.type);r=mkRef(t,()=>lt.v,null)}
  else{const k=m.name,t=normType(m.type)||E(L(`Tipo de datos no válido en #${nm}.`,`Invalid data type in #${nm}.`),l);r=sec==='Temp'?mkRef(t,c=>c.F[k],(c,x)=>{c.F[k]=x}):mkRef(t,c=>c.I[k],(c,x)=>{c.I[k]=x});if(sec==='Input'&&forWrite)r.set=r.set}}
 else{ if(v.kind==='id'){const loc=block&&Object.values(block.iface||{}).some(s=>(s||[]).some(x=>x.name.toLowerCase()===nm.toLowerCase()));if(loc)return cVar({...v,kind:'loc'},forWrite);
   if(!findTag(dev,nm)&&!blk(dev,nm)&&!findConst(dev,nm))E(L(`La variable "${nm}" no está definida.`,`Tag "${nm}" is not defined.`),l)}
  const tg=findTag(dev,nm),db=blk(dev,nm),k=findConst(dev,nm);
  if(tg){const a=parseAddr(tg.addr||'')||E(L(`La variable "${nm}" no tiene una dirección válida.`,`Tag "${nm}" has no valid address.`),l);r=memRef(a,normType(tg.type))}
  else if(k){const lt=parseLit(k.val)||E(L(`Valor de constante no válido: "${nm}".`,`Invalid constant value: "${nm}".`),l);r=mkRef(normType(k.type)||lt.t,()=>lt.v,null)}
  else if(db&&db.kind==='DB'){const n=db.name;r=mkRef('@DB',c=>c.rt.db[n]);r.db=db;m={kids:null}}
  else E(db?L(`"${nm}" no se puede usar aquí como operando.`,`"${nm}" cannot be used here as an operand.`):L(`La variable "${nm}" no está definida.`,`Tag "${nm}" is not defined.`),l)}
 for(const p of v.path){const par=r;
  if(p.f!==undefined){const ms=par.db?dbMembers(dev,par.db):membersOf(dev,par.t,m);const x=ms&&ms.find(y=>y.name.toLowerCase()===p.f.toLowerCase());if(!x)E(L(`El componente "${p.f}" no existe en "${nm}".`,`Component "${p.f}" does not exist in "${nm}".`),l);const n=x.name;m=x;r=mkRef(normType(x.type),c=>par.get(c)[n],(c,y)=>{par.get(c)[n]=y})}
  else if(p.s){const z=p.s[1].toUpperCase(),n=+p.s.slice(2),bw={X:1,B:8,W:16,D:32}[z];if(!NUM[par.t]||(n+1)*bw>W(par.t))E(L(`Acceso de segmento no válido: ${p.s}`,`Invalid slice access: ${p.s}`),l);const s=2**(n*bw),mk=2**bw;
   r=mkRef(typeOfSize[z],c=>{const x=Math.floor(U(par.get(c),par.t)/s)%mk;return z==='X'?!!x:x},(c,y)=>{const u=U(par.get(c),par.t),o=Math.floor(u/s)%mk;par.set(c,cvt(u+((+y)-o)*s,par.t))})}
  else{if(!isArr(par.t))E(L(`"${nm}" no es de tipo Array.`,`"${nm}" is not an array.`),l);const a=arrInfo(par.t),ix=cEx(p.i);if(!assignable(ix.t,'DInt'))nope(ix.t,'DInt',l);
   if(p.i.k==='lit'&&(p.i.v<a.lo||p.i.v>a.hi))E(L(`El índice ${p.i.v} está fuera de los límites [${a.lo}..${a.hi}].`,`Index ${p.i.v} is outside the limits [${a.lo}..${a.hi}].`),l);
   const chk=c=>{const i=ix.get(c);if(i<a.lo||i>a.hi){c.rt.fault('AREA',c,`${nm}[${i}]`);return -1}return i-a.lo};
   r=mkRef(a.of,c=>{const i=chk(c);return i<0?(a.of==='Bool'?false:NUM[a.of]||REALS.includes(a.of)?0:par.get(c)[0]):par.get(c)[i]},(c,y)=>{const i=chk(c);if(i>=0)par.get(c)[i]=y},{arr:par.get,idx:chk});m=m?{kids:m.kids}:null}}
 if(r.t==='@DB'&&r.db.of)r=mkRef(/^"/.test(r.db.of)?r.db.of:r.db.of,r.get,null,{db:r.db});return r}
function memRef(a,t){const pa=a.p;return a.area==='I'?mkRef(t,c=>rdMem(pa?c.rt.IP:c.rt.I,a,t),(c,v)=>wrMem(c.rt.I,a,t,v),{mem:a}):a.area==='Q'?mkRef(t,c=>rdMem(c.rt.Q,a,t),(c,v)=>{wrMem(c.rt.Q,a,t,v);if(pa)wrMem(c.rt.QP,a,t,v)},{mem:a}):mkRef(t,c=>rdMem(c.rt.M,a,t),(c,v)=>wrMem(c.rt.M,a,t,v),{mem:a})}
function cEx(e){switch(e.k){
 case'lit':{const v=e.v;return{t:e.t,get:()=>v,lit:v}}case'par':return cEx(e.a);case'var':{const r=cVar(e);if(r.t==='@DB')E(L(`"${e.name}" es un bloque de datos, no un valor.`,`"${e.name}" is a data block, not a value.`),e.line);return r}
 case'un':{const a=cEx(e.a);if(e.op==='NOT'){if(a.t==='Bool')return{t:'Bool',get:c=>!a.get(c)};if(BITS.includes(a.t)){const t=a.t,mx=2**W(t)-1;return{t,get:c=>mx-a.get(c)}}nope(a.t,'Bool',e.line)}if(!isNum(a.t)&&a.t!=='Time'&&a.t[0]!=='#')nope(a.t,'Int',e.line);const t=a.t;return{t,get:c=>t[0]==='#'?-a.get(c):cvt(-a.get(c),t)}}
 case'bin':return cBin(e);case'call':return cCall(e,true)}}
function cBin(e){const a=cEx(e.a),b=cEx(e.b),o=e.op,l=e.line,A=a.get,B=b.get;
 if(['AND','OR','XOR'].includes(o)){if(a.t==='Bool'&&b.t==='Bool')return{t:'Bool',get:o==='AND'?c=>{const x=A(c),y=B(c);return x&&y}:o==='OR'?c=>{const x=A(c),y=B(c);return x||y}:c=>A(c)!==B(c)};
  const t=common(a.t,b.t,l);if(!BITS.includes(t)&&!INTS.includes(t))nope(a.t==='Bool'?b.t:a.t,'Bool',l);return{t,get:c=>cvt(bitop(o,A(c),B(c),t),t)}}
 if(['=','<>','<','>','<=','>='].includes(o)){if(a.t==='Bool'!==(b.t==='Bool'))nope(b.t,a.t,l);common(a.t,b.t,l);const cs=(a.t==='Char'||a.t==='#char'||b.t==='#char')&&!isStr(a.t)&&!isStr(b.t)?x=>typeof x==='string'?x.charCodeAt(0):x:x=>x;return{t:'Bool',get:CMP[o]?c=>CMP[o](cs(A(c)),cs(B(c))):null}}
 if(o==='+'&&(isStr(a.t)||isStr(b.t)))E(L('Use CONCAT para unir cadenas.','Use CONCAT to join strings.'),l);
 for(const x of[a,b])if(!isNum(x.t)&&!x.t.startsWith('#')&&x.t!=='Time'&&!BITS.includes(x.t))nope(x.t,'Int',l);
 if(o==='**')return{t:'Real',get:c=>Math.fround(A(c)**B(c))};
 let t=common(a.t,b.t,l);const fl=REALS.includes(t)||t==='#real',cv=t[0]==='#'?x=>x:x=>cvt(x,t);
 const f={'+':(x,y)=>x+y,'-':(x,y)=>x-y,'*':(x,y)=>x*y}[o];if(f)return{t,get:c=>cv(f(A(c),B(c)))};if(fl&&o!=='/')nope(t,'DInt',l);
 if(!fl&&b.lit===0)E(L('División por cero.','Division by zero.'),l);
 return{t,get:c=>{const x=A(c),y=B(c);if(y===0&&!fl){c.eno=false;return 0}return cv(o==='MOD'?x%y:fl?x/y:Math.trunc(x/y))}}}
const CMP={'=':(a,b)=>a===b||+a===+b,'<>':(a,b)=>!(a===b||+a===+b),'<':(a,b)=>a<b,'>':(a,b)=>a>b,'<=':(a,b)=>a<=b,'>=':(a,b)=>a>=b};
CMP['=']=(a,b)=>a===b;CMP['<>']=(a,b)=>a!==b;
const lim=(mn,x,mx)=>x<mn?mn:x>mx?mx:x;
function coerce(x,t,l){if(!assignable(x.t,t,x.lit)){if(x.lit!==undefined&&x.t[0]==='#'&&NUM[t])E(L(`El valor ${x.lit} está fuera del rango de ${t}.`,`Value ${x.lit} is outside the range of ${t}.`),l);nope(x.t,t,l)}if(x.t===t&&!isStr(t))return x.get;const g=x.get;if(!NUM[t]&&t!=='Bool'&&!REALS.includes(t)&&!isStr(t))return c=>clone(g(c));return c=>cvt(g(c),t)}
function cCall(e,val){const f=e.f,l=e.line,{dev}=G;const nm=f.name.toUpperCase();
 if(f.kind==='id'&&!f.path.length&&!blk(dev,f.name)){
  const P=names=>{const o={};e.args.forEach((a,i)=>{const n=(a.n||names[i]||'').toUpperCase();if(!n||(!names.includes(n)&&!/^IN\d+$/.test(n)&&n!=='INELSE'))E(L(`Parámetro no válido en ${nm}: ${a.n||i+1}.`,`Invalid parameter in ${nm}: ${a.n||i+1}.`),l);o[n]=a.out?cVar(a.e,true):cEx(a.e)});return o};
  const rq=(p,...n)=>{for(const x of n)if(!p[x])E(L(`Falta el parámetro ${x} en ${nm}.`,`Parameter ${x} is missing in ${nm}.`),l)};
  if(FN1[nm]){const p=P(['IN']);rq(p,'IN');const t=(nm==='ABS'||nm==='SQR')&&isNum(p.IN.t)?p.IN.t:p.IN.t==='LReal'?'LReal':'Real',g=coerce(p.IN,t,l),fn=FN1[nm];return{t,get:c=>cvt(fn(g(c)),t)}}
  let m=nm.match(/^(ROUND|TRUNC|CEIL|FLOOR)(?:_([A-Z]+))?$/);if(m){const p=P(['IN']);rq(p,'IN');const t=m[2]?_canon[m[2].toLowerCase()]:'DInt',g=coerce(p.IN,'LReal',l),fn=RND[m[1]];return{t,get:c=>cvt(fn(g(c)),t)}}
  if((m=nm.match(/^([A-Z]+?)_TO_([A-Z]+)$/))&&_canon[m[1].toLowerCase()]&&_canon[m[2].toLowerCase()]){const p=P(['IN']);rq(p,'IN');const s=_canon[m[1].toLowerCase()],t=_canon[m[2].toLowerCase()],g=coerce(p.IN,s,l);return{t,get:c=>conv(g(c),s,t)}}
  switch(nm){
   case'NORM_X':{const p=P(['MIN','VALUE','MAX']);rq(p,'MIN','VALUE','MAX');return{t:'Real',get:c=>{const a=p.MIN.get(c),b=p.MAX.get(c);return a>=b?0:Math.fround((p.VALUE.get(c)-a)/(b-a))}}}
   case'SCALE_X':case'SCALE_X_INT':{const p=P(['MIN','VALUE','MAX']);rq(p,'MIN','VALUE','MAX');let t=common(p.MIN.t,p.MAX.t,l);if(t==='#real')t='Real';if(t==='#int')t='Int';return{t,flex:p.MIN.t[0]==='#'&&p.MAX.t[0]==='#',get:c=>{const a=p.MIN.get(c),v=p.VALUE.get(c)*(p.MAX.get(c)-a)+a;return cvt(REALS.includes(t)?v:rnd(v),t)}}}
   case'LIMIT':{const p=P(['MN','IN','MX']);rq(p,'MN','IN','MX');const t=common(common(p.MN.t,p.IN.t,l),p.MX.t,l);return{t,get:c=>lim(p.MN.get(c),p.IN.get(c),p.MX.get(c))}}
   case'MIN':case'MAX':{const p=P(['IN1','IN2','IN3','IN4','IN5']);rq(p,'IN1','IN2');const x=Object.values(p),t=x.map(y=>y.t).reduce((a,b)=>common(a,b,l)),fn=nm==='MIN'?Math.min:Math.max;return{t,get:c=>fn(...x.map(y=>y.get(c)))}}
   case'SEL':{const p=P(['G','IN0','IN1']);rq(p,'G','IN0','IN1');const t=common(p.IN0.t,p.IN1.t,l);return{t,get:c=>p.G.get(c)?p.IN1.get(c):p.IN0.get(c)}}
   case'MUX':{const p=P(['K','IN0','IN1','IN2','IN3','IN4','IN5']);rq(p,'K','IN0');const t=p.IN0.t;return{t,get:c=>{const q=p['IN'+p.K.get(c)]||p.INELSE;return q?q.get(c):0}}}
   case'SHL':case'SHR':case'ROL':case'ROR':{const p=P(['IN','N']);rq(p,'IN','N');const t=p.IN.t;if(!NUM[t])nope(t,'Word',l);return{t,get:c=>shift(nm,p.IN.get(c),p.N.get(c),t)}}
   case'SWAP':{const p=P(['IN']);rq(p,'IN');const t=p.IN.t;return{t,get:c=>swap(p.IN.get(c),t)}}
   case'CONCAT':{const p=P(['IN1','IN2','IN3','IN4']);rq(p,'IN1','IN2');const x=Object.values(p);return{t:'String',get:c=>x.map(y=>y.get(c)).join('').slice(0,254)}}
   case'LEN':{const p=P(['IN']);return{t:'Int',get:c=>p.IN.get(c).length}}case'LEFT':{const p=P(['IN','L']);rq(p,'IN','L');return{t:'String',get:c=>p.IN.get(c).slice(0,p.L.get(c))}}
   case'RIGHT':{const p=P(['IN','L']);rq(p,'IN','L');return{t:'String',get:c=>{const s=p.IN.get(c);return s.slice(Math.max(0,s.length-p.L.get(c)))}}}
   case'MID':{const p=P(['IN','L','P']);rq(p,'IN','L','P');return{t:'String',get:c=>p.IN.get(c).substr(p.P.get(c)-1,p.L.get(c))}}case'FIND':{const p=P(['IN1','IN2']);rq(p,'IN1','IN2');return{t:'Int',get:c=>p.IN1.get(c).indexOf(p.IN2.get(c))+1}}
   case'RD_LOC_T':case'RD_SYS_T':{const p=P(['OUT']);rq(p,'OUT');const o=p.OUT;return{t:'Int',get:c=>{o.set(c,dtl(nm==='RD_SYS_T'));return 0}}}
   case'RESET_TIMER':{const p=P(['TIMER']);const g=Object.values(p)[0];return{t:'Void',get:c=>rstT(g.get(c))}}
   case'STP':return{t:'Void',get:c=>{c.rt.stopReq='STP'}};case'RE_TRIGR':return{t:'Void',get:c=>{c.rt.t0=performance.now()}}}
  E(L(`La función "${f.name}" no está definida.`,`Function "${f.name}" is not defined.`),l)}
 // instancias y bloques
 const b=!f.path.length&&f.kind!=='loc'?blk(dev,f.name):null;
 if(b&&b.kind==='FC')return cBlockCall(b,null,argMap(b,e.args,l),l,val);
 if(b&&b.kind==='FB')E(L(`Para llamar a "${b.name}" se necesita un bloque de datos de instancia.`,`An instance data block is needed to call "${b.name}".`),l);
 let v=f,op=null;const lp=f.path[f.path.length-1];if(lp&&lp.f&&/^(TON|TOF|TP|TONR|CTU|CTD|CTUD)$/i.test(lp.f)){op=lp.f.toUpperCase();v={...f,path:f.path.slice(0,-1)}}
 const r=cVar(v),t=r.db&&r.db.of?r.db.of:r.t;if(!op){const q=String(t).match(/^(TON|TOF|TP|TONR|CTU|CTD|CTUD)_/);if(q)op=q[1]}if(/^(R|F)_TRIG$/.test(t)||t==='PID_Compact')op=t;
 if(op){const okT=/TRIG|PID/.test(op)||(/^C/.test(op)?CTR_T:TIMER_T).includes(t);if(!okT)E(L(`La instancia no es del tipo adecuado para ${op}.`,`The instance is not of a suitable type for ${op}.`),l);const D={TON:'IN PT Q ET',TOF:'IN PT Q ET',TP:'IN PT Q ET',TONR:'IN R PT Q ET',CTU:'CU R PV Q CV',CTD:'CD LD PV Q CV',CTUD:'CU CD R LD PV QU QD CV',R_TRIG:'CLK Q',F_TRIG:'CLK Q',PID_Compact:'Setpoint Input Input_PER ManualEnable ManualValue ErrorAck Reset ModeActivate Mode ScaledInput Output Output_PER Output_PWM SetpointLimit_H SetpointLimit_L InputWarning_H InputWarning_L State Error ErrorBits'}[op].split(' ');const vt={IN:'Bool',PT:'Time',ET:'Time',PV:/DINT/.test(t)?'DInt':'Int',CV:/DINT/.test(t)?'DInt':'Int'};
  if(op==='PID_Compact')for(const m of SYS.PID_Compact)vt[m.name]=m.type;const gi={},go={};for(const a of e.args){const n=op==='PID_Compact'?D.find(x=>x.toLowerCase()===(a.n||'').toLowerCase())||'':(a.n||'').toUpperCase();if(!D.includes(n))E(L(`${op} no tiene el parámetro "${a.n||'?'}".`,`${op} has no parameter "${a.n||'?'}".`),l);if(a.out)go[n]=outRef(a.e,vt[n]||'Bool',l);else gi[n]=coerce(cEx(a.e),vt[n]||'Bool',l)}
  const run=STDFB[op],gk=Object.keys(gi),ok=Object.keys(go);return{t:'Void',get:c=>{const s=r.get(c),p={};for(const k of gk)p[k]=gi[k](c);run(s,p,c.rt.now);for(const k of ok)go[k](c,k==='Q'&&/^C/.test(op)?(op==='CTD'?s.QD:s.QU):s[k])}}}
 const fb=/^"/.test(t)?blk(dev,t.slice(1,-1)):null;if(fb&&fb.kind==='FB')return cBlockCall(fb,r.get,argMap(fb,e.args,l),l,val);
 E(L(`"${f.name}" no se puede llamar.`,`"${f.name}" cannot be called.`),l)}
const outRef=(e,t,l)=>{if(e.k!=='var')E(L('Se requiere una variable en el parámetro de salida.','A tag is required for the output parameter.'),l);const r=cVar(e,true);if(!r.set)E(L('El operando no se puede escribir.','The operand cannot be written.'),l);if(!assignable(t,r.t))nope(t,r.t,l);return(c,v)=>r.set(c,cvt(v,r.t))};
const argMap=(b,args,l)=>{const o={},all=[...(b.iface.Input||[]),...(b.iface.Output||[]),...(b.iface.InOut||[])];args.forEach((a,i)=>{const n=a.n?all.find(x=>x.name.toLowerCase()===a.n.toLowerCase()):all[i];if(!n)E(L(`El bloque "${b.name}" no tiene el parámetro "${a.n||i+1}".`,`Block "${b.name}" has no parameter "${a.n||i+1}".`),l);o[n.name]=a.e});return o};
function cBlockCall(b,inst,args,l,val){const inp=[],io=[],out=[];if(b.name===G.block.name&&b.kind===G.block.kind)E(L('Llamada recursiva no permitida.','Recursive call is not allowed.'),l);
 for(const m of b.iface.Input||[]){const a=args[m.name];if(a)inp.push([m.name,coerce(cEx(a),normType(m.type),l)]);else if(b.kind==='FC')E(L(`Falta conectar el parámetro "${m.name}" de "${b.name}".`,`Parameter "${m.name}" of "${b.name}" is not connected.`),l)}
 for(const m of b.iface.InOut||[]){const a=args[m.name];if(a){if(a.k!=='var')E(L(`El parámetro "${m.name}" requiere una variable.`,`Parameter "${m.name}" requires a tag.`),l);const r=cVar(a,true);if(base(r.t)!==base(normType(m.type)))nope(r.t,m.type,l);io.push([m.name,r])}else if(b.kind==='FC')E(L(`Falta conectar el parámetro "${m.name}" de "${b.name}".`,`Parameter "${m.name}" of "${b.name}" is not connected.`),l)}
 for(const m of b.iface.Output||[]){const a=args[m.name];if(a){const r=cVar(a.k==='var'?a:E(L('Se requiere una variable en el parámetro de salida.','A tag is required for the output parameter.'),l),true);if(!r.set)E(L('El operando no se puede escribir.','The operand cannot be written.'),l);if(!assignable(normType(m.type),r.t))nope(m.type,r.t,l);out.push([m.name,r,r.t])}else if(b.kind==='FC')E(L(`Falta conectar el parámetro "${m.name}" de "${b.name}".`,`Parameter "${m.name}" of "${b.name}" is not connected.`),l)}
 const ret=(b.iface.Return||[])[0],rt=ret&&normType(ret.type)!=='Void'?normType(ret.type):'Void',n=b.name;if(val===true&&false)return;
 return{t:rt,get:c=>{const R=c.rt,I=inst?inst(c):R.frame(n);for(const[k,g]of inp)I[k]=g(c);for(const[k,r]of io)I[k]=r.get(c);const eno=R.exec(n,I,c);for(const[k,r]of io)r.set(c,I[k]);for(const[k,r,t]of out)r.set(c,cvt(I[k],t));c.callEno=eno;return ret?I[ret.name]:undefined}}}
const conv=(v,s,t)=>{if(isStr(t))return REALS.includes(s)?String(+v.toPrecision(7)):NUM[s]&&s!=='Char'&&v>=0&&INTS.includes(s)?'+'+v:String(v);if(isStr(s)){const x=parseFloat(v);return cvt(isNaN(x)?0:x,t)}if(REALS.includes(s)&&NUM[t]){return cvt(rnd(v),t)}return cvt(v,t)};
const swap=(v,t)=>{let b=[],u=U(v,t);for(let i=0;i<NUM[t][0];i++){b.push(u%256);u=Math.floor(u/256)}return cvt(b.reduce((a,x)=>a*256+x,0),t)};
const dtl=u=>{const d=new Date();return u?{YEAR:d.getUTCFullYear(),MONTH:d.getUTCMonth()+1,DAY:d.getUTCDate(),WEEKDAY:d.getUTCDay()+1,HOUR:d.getUTCHours(),MINUTE:d.getUTCMinutes(),SECOND:d.getUTCSeconds(),NANOSECOND:d.getMilliseconds()*1e6}:{YEAR:d.getFullYear(),MONTH:d.getMonth()+1,DAY:d.getDate(),WEEKDAY:d.getDay()+1,HOUR:d.getHours(),MINUTE:d.getMinutes(),SECOND:d.getSeconds(),NANOSECOND:d.getMilliseconds()*1e6}};
// ---------- temporizadores, contadores y flancos. Estado auxiliar en propiedades no visibles ($)
const rstT=s=>{s.ET=0;s.Q=false;s.$st=undefined;s.$run=false;s.$acc=0};
const STDFB={
 TON(s,p,now){if(p.PT!==undefined)s.PT=p.PT;const i=!!p.IN;if(!i){s.ET=0;s.Q=false}else{if(!s.IN||s.$st===undefined)s.$st=now;s.ET=Math.min(Math.round(now-s.$st),Math.max(0,s.PT));s.Q=s.ET>=s.PT}s.IN=i},
 TOF(s,p,now){if(p.PT!==undefined)s.PT=p.PT;const i=!!p.IN;if(i){s.Q=true;s.ET=0;s.$st=undefined}else{if(s.IN)s.$st=now;if(s.$st!==undefined){s.ET=Math.min(Math.round(now-s.$st),Math.max(0,s.PT));if(s.ET>=s.PT)s.Q=false}}s.IN=i},
 TP(s,p,now){if(p.PT!==undefined)s.PT=p.PT;const i=!!p.IN;if(i&&!s.IN&&!s.$run){s.$run=true;s.$st=now;s.Q=true}if(s.$run){s.ET=Math.min(Math.round(now-s.$st),Math.max(0,s.PT));if(s.ET>=s.PT){s.Q=false;if(!i){s.$run=false;s.ET=0}else if(!s.$d)s.$d=true}}if(s.$run&&!s.Q&&!i){s.$run=false;s.ET=0}s.IN=i},
 TONR(s,p,now){if(p.PT!==undefined)s.PT=p.PT;const i=!!p.IN;if(p.R){s.ET=0;s.Q=false;s.$acc=0;s.$st=i?now:undefined}else{if(i){if(!s.IN||s.$st===undefined){s.$st=now;s.$acc=s.ET||0}s.ET=Math.min(Math.round(s.$acc+now-s.$st),s.PT)}else{s.$st=undefined}s.Q=s.ET>=s.PT&&(s.PT>0)}s.IN=i;s.R=!!p.R},
 CTU(s,p){if(p.PV!==undefined)s.PV=p.PV;if(p.R)s.CV=0;else if(p.CU&&!s.CU&&s.CV<32767)s.CV++;s.CU=!!p.CU;s.R=!!p.R;s.QU=s.CV>=s.PV},
 CTD(s,p){if(p.PV!==undefined)s.PV=p.PV;if(p.LD)s.CV=s.PV;else if(p.CD&&!s.CD&&s.CV>-32768)s.CV--;s.CD=!!p.CD;s.LD=!!p.LD;s.QD=s.CV<=0},
 CTUD(s,p){if(p.PV!==undefined)s.PV=p.PV;if(p.R)s.CV=0;else if(p.LD)s.CV=s.PV;else{const u=p.CU&&!s.CU,d=p.CD&&!s.CD;if(u&&!d&&s.CV<32767)s.CV++;if(d&&!u&&s.CV>-32768)s.CV--}s.CU=!!p.CU;s.CD=!!p.CD;s.R=!!p.R;s.LD=!!p.LD;s.QU=s.CV>=s.PV;s.QD=s.CV<=0},
 // regulador PID con limitación de integral, modo manual y sintonía por oscilación
 PID_Compact(s,p,now){for(const k in p)s[k]=p[k];const C=s.Config,K=s.Retain.CtrlParams,sc=C.InputScaling;const dt=s.$t===undefined?0:Math.min(5,(now-s.$t)/1000);s.$t=now;const lo=C.OutputLowerLimit,hi=C.OutputUpperLimit;
  const pv=C.InputPerOn?(s.Input_PER-sc.LowerPointIn)/((sc.UpperPointIn-sc.LowerPointIn)||1)*(sc.UpperPointOut-sc.LowerPointOut)+sc.LowerPointOut:s.Input;s.ScaledInput=Math.fround(pv);
  s.SetpointLimit_H=s.Setpoint>=C.SetpointUpperLimit;s.SetpointLimit_L=s.Setpoint<=C.SetpointLowerLimit;const sp=lim(C.SetpointLowerLimit,s.Setpoint,C.SetpointUpperLimit);s.InputWarning_H=pv>=C.InputUpperWarning;s.InputWarning_L=pv<=C.InputLowerWarning;
  let eb=0;if(pv>C.InputUpperLimit||pv<C.InputLowerLimit)eb|=1;if(!isFinite(pv))eb|=0x1000;s.ErrorBits=eb;s.Error=eb!==0;
  if(s.$s===undefined)s.$s=s.Mode;if(s.ModeActivate&&!s.$ma)s.$s=s.Mode;s.$ma=s.ModeActivate;if(s.$req!==undefined){s.$s=s.$req;s.$req=undefined;s.$tn=null}
  let st=s.$s;if(s.Reset){st=0;s.$i=0;s.$tn=null}else if(s.ManualEnable)st=4;if(eb&&(st===1||st===2)){s.$s=st=0;s.$tn=null;s.$msg='err'}
  const sg=C.InvertControl?-1:1,e=sg*(sp-pv);let u=s.Output;
  if(st===0)u=eb?lim(lo,0,hi):lim(lo,0,hi);else if(st===4){u=lim(lo,s.ManualEnable?s.ManualValue:s.$man??s.Output,hi);s.$i=u-K.Gain*e}
  else if(st===1||st===2){const T=s.$tn=s.$tn||{n:0,hi:true,mx:pv,mn:pv,t0:now,am:[],pr:[]},mid=(hi+lo)/2,d=(hi-lo)/2,h=Math.max(.05,Math.abs(C.InputScaling.UpperPointOut-C.InputScaling.LowerPointOut)*.003);T.mx=Math.max(T.mx,pv);T.mn=Math.min(T.mn,pv);
   if(T.hi&&e<-h){T.hi=false}else if(!T.hi&&e>h){T.hi=true;T.n++;if(T.n>1){T.am.push((T.mx-T.mn)/2);T.pr.push((now-T.t0)/1000)}T.t0=now;T.mx=T.mn=pv}u=T.hi?mid+d:mid-d;s.$prog=Math.min(99,Math.round(T.pr.length/(st===1?2:4)*100));
   if(T.pr.length>=(st===1?2:4)){const a=T.am.slice(-2).reduce((x,y)=>x+y)/Math.min(2,T.am.length),P=T.pr.slice(-2).reduce((x,y)=>x+y)/Math.min(2,T.pr.length),Ku=4*d/(Math.PI*Math.max(a,1e-6));K.Gain=Math.fround(Ku*(st===1?.35:.45));K.Ti=Math.fround(Math.max(.1,P*(st===1?2.6:2.2)));K.Td=Math.fround(P/6.3);s.$i=mid;s.$tn=null;s.$s=3;s.$msg='ok';s.$prog=100}}
  else{const prev=s.$pv===undefined?pv:s.$pv;if(s.$i===undefined)s.$i=u-K.Gain*e;const dv=dt>0?-sg*(pv-prev)/dt:0;s.$d=(s.$d||0)+(dv-(s.$d||0))*Math.min(1,dt/(.1*Math.max(K.Td,.01)+dt||1));let i=s.$i;if(K.Ti>0)i+=K.Gain*e*dt/K.Ti;const x=K.Gain*e+i+K.Gain*K.Td*s.$d;u=lim(lo,x,hi);if(x===u||(x>hi&&e<0)||(x<lo&&e>0))s.$i=i}
  s.$pv=pv;s.State=st;s.Output=Math.fround(u);s.Output_PER=Math.round((u-lo)/((hi-lo)||1)*27648);s.Output_PWM=((now/1000)%1)<(u-lo)/((hi-lo)||1)},
 R_TRIG(s,p){s.Q=!!p.CLK&&!s.Stat_Bit;s.Stat_Bit=s.CLK=!!p.CLK},F_TRIG(s,p){s.Q=!p.CLK&&!!s.Stat_Bit;s.Stat_Bit=s.CLK=!!p.CLK}};
// ---------- sentencias
const EXIT=1,CONT=2,RET=3;
function cBlockSt(list,errs){const fs=[];for(const s of list){try{fs.push(cSt(s,errs))}catch(e){if(!(e instanceof CErr))throw e;errs.push({line:e.line||s.line,msg:e.message})}}return c=>{for(const f of fs){const r=f(c);if(r)return r}return 0}}
const tick=c=>{if((++c.rt.ops&511)===0&&performance.now()-c.rt.t0>c.rt.cycMax)throw{plc:'CYC',blk:c.name}};
function cond(e){const x=cEx(e);if(x.t!=='Bool')nope(x.t,'Bool',e.line);return x.get}
function cSt(s,errs){switch(s.k){
 case'asg':{const v=cVar(s.v,true),e=cEx(s.e);if(!v.set)E(L(`No se puede escribir en "${s.v.name}".`,`"${s.v.name}" cannot be written.`),s.line);if(e.t==='Void')E(L('La llamada no devuelve ningún valor.','The call returns no value.'),s.line);const g=e.flex&&NUM[v.t]||e.flex&&REALS.includes(v.t)?(x=>c=>cvt(x(c),v.t))(e.get):coerce(e,v.t,s.line),ln=s.line;return c=>{v.set(c,g(c));if(c.lines)c.lines[ln]=1}}
 case'callst':{const f=cCall(s.e,false).get;return c=>{f(c)}}
 case'if':{const br=s.br.map(([a,b])=>[tryC(()=>cond(a),errs,s.line),cBlockSt(b,errs)]),el=s.el&&cBlockSt(s.el,errs);return c=>{for(const[q,b]of br)if(q(c))return b(c);return el?el(c):0}}
 case'case':{const e=cEx(s.e);if(!assignable(e.t,'DInt')&&!NUM[e.t])nope(e.t,'Int',s.line);const cs=s.cs.map(([ls,b])=>[ls.map(([a,z])=>[cEx(a).get,cEx(z).get]),cBlockSt(b,errs)]),el=s.el&&cBlockSt(s.el,errs);return c=>{const v=e.get(c);for(const[ls,b]of cs)for(const[a,z]of ls)if(v>=a(c)&&v<=z(c))return b(c);return el?el(c):0}}
 case'for':{const v=cVar(s.v,true);if(!INTS.includes(v.t))nope(v.t,'Int',s.line);const a=coerce(cEx(s.a),v.t,s.line),b=cEx(s.b).get,st=s.s?cEx(s.s).get:()=>1,d=cBlockSt(s.d,errs);return c=>{const end=b(c),k=st(c);for(let i=a(c);k>=0?i<=end:i>=end;i+=k){tick(c);v.set(c,i);const r=d(c);if(r===EXIT)break;if(r===RET)return r;i=v.get(c);if(k===0)tick(c)}return 0}}
 case'while':{const e=cond(s.e),d=cBlockSt(s.d,errs);return c=>{while(e(c)){tick(c);const r=d(c);if(r===EXIT)break;if(r===RET)return r}return 0}}
 case'repeat':{const e=cond(s.e),d=cBlockSt(s.d,errs);return c=>{do{tick(c);const r=d(c);if(r===EXIT)break;if(r===RET)return r}while(!e(c));return 0}}
 case'exit':return()=>EXIT;case'continue':return()=>CONT;case'return':return()=>RET}}
const tryC=(f,errs,line)=>{try{return f()}catch(e){if(!(e instanceof CErr))throw e;errs.push({line:e.line||line,msg:e.message});return()=>false}};
function parseOperand(txt){const er=[],p=new Parser(lex(txt,er),er);if(er.length)throw new CErr(er[0].msg);const e=p.unary();if(p.c.k!=='eof')throw new CErr(L(`Operando no válido: ${txt}`,`Invalid operand: ${txt}`));return e}
