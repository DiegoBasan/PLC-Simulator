'use strict';
let LANG='es'; const L=(es,en)=>LANG==='es'?es:en;
let _uid=Date.now()%1e9; const uid=()=>'e'+(++_uid).toString(36);
const clone=o=>JSON.parse(JSON.stringify(o));
// ---------- tipos elementales: [bytes,min,max]
const NUM={SInt:[1,-128,127],USInt:[1,0,255],Byte:[1,0,255],Char:[1,0,255],Int:[2,-32768,32767],UInt:[2,0,65535],Word:[2,0,65535],Date:[2,0,65535],
 DInt:[4,-2147483648,2147483647],UDInt:[4,0,4294967295],DWord:[4,0,4294967295],Time:[4,-2147483648,2147483647],Time_Of_Day:[4,0,86399999],
 LInt:[8,-9007199254740991,9007199254740991],ULInt:[8,0,9007199254740991],LWord:[8,0,9007199254740991]};
const REALS=['Real','LReal'],INTS=['SInt','USInt','Int','UInt','DInt','UDInt','LInt','ULInt'],BITS=['Byte','Word','DWord','LWord'];
const ELEM=['Bool','Byte','Word','DWord','LWord','SInt','USInt','Int','UInt','DInt','UDInt','LInt','ULInt','Real','LReal','Time','Date','Time_Of_Day','Char'];
const isNum=t=>INTS.includes(t)||REALS.includes(t);
const TIMER_T=['TON_TIME','TP_TIME','TOF_TIME','TONR_TIME','IEC_TIMER'],CTR_T=['CTU_INT','CTD_INT','CTUD_INT','CTU_DINT','CTD_DINT','CTUD_DINT','IEC_COUNTER'];
const M=(name,type)=>({name,type,def:''});
const SYS={DTL:[M('YEAR','UInt'),M('MONTH','USInt'),M('DAY','USInt'),M('WEEKDAY','USInt'),M('HOUR','USInt'),M('MINUTE','USInt'),M('SECOND','USInt'),M('NANOSECOND','UDInt')],
 R_TRIG:[M('CLK','Bool'),M('Q','Bool'),M('Stat_Bit','Bool')],F_TRIG:[M('CLK','Bool'),M('Q','Bool'),M('Stat_Bit','Bool')]};
for(const t of TIMER_T)SYS[t]=[M('PT','Time'),M('ET','Time'),...(t==='TONR_TIME'?[M('R','Bool')]:[]),M('IN','Bool'),M('Q','Bool')];
for(const t of CTR_T){const v=/DINT/.test(t)?'DInt':'Int';SYS[t]=[M('CU','Bool'),M('CD','Bool'),M('R','Bool'),M('LD','Bool'),M('QU','Bool'),M('QD','Bool'),M('PV',v),M('CV',v)]}
const SM=(name,kids)=>({name,type:'Struct',def:'',kids}),DM=(name,type,def)=>({name,type,def});
SYS.PID_Compact=[M('Setpoint','Real'),M('Input','Real'),M('Input_PER','Int'),M('ManualEnable','Bool'),M('ManualValue','Real'),M('ErrorAck','Bool'),M('Reset','Bool'),M('ModeActivate','Bool'),DM('Mode','Int','3'),M('ScaledInput','Real'),M('Output','Real'),M('Output_PER','Int'),M('Output_PWM','Bool'),M('SetpointLimit_H','Bool'),M('SetpointLimit_L','Bool'),M('InputWarning_H','Bool'),M('InputWarning_L','Bool'),M('State','Int'),M('Error','Bool'),M('ErrorBits','DWord'),
 SM('Config',[M('InputPerOn','Bool'),M('InvertControl','Bool'),DM('InputUpperLimit','Real','120.0'),DM('InputLowerLimit','Real','0.0'),DM('InputUpperWarning','Real','100.0'),DM('InputLowerWarning','Real','0.0'),DM('OutputUpperLimit','Real','100.0'),DM('OutputLowerLimit','Real','0.0'),DM('SetpointUpperLimit','Real','100.0'),DM('SetpointLowerLimit','Real','0.0'),SM('InputScaling',[DM('UpperPointIn','Real','27648.0'),DM('LowerPointIn','Real','0.0'),DM('UpperPointOut','Real','100.0'),DM('LowerPointOut','Real','0.0')])]),
 SM('Retain',[SM('CtrlParams',[DM('Gain','Real','1.0'),DM('Ti','Real','20.0'),DM('Td','Real','0.0'),DM('Cycle','Real','1.0')])])];
const _canon={};[...ELEM,...Object.keys(SYS),'String','Struct','Variant','Void'].forEach(t=>_canon[t.toLowerCase()]=t);_canon.tod='Time_Of_Day';
const TYPE_LIST=[...ELEM,'String','DTL','Struct','Array[0..9] of Int','IEC_TIMER','TON_TIME','TP_TIME','TOF_TIME','TONR_TIME','IEC_COUNTER','CTU_INT','CTD_INT','CTUD_INT','R_TRIG','F_TRIG','PID_Compact'];
function normType(s){s=(s||'').trim();const a=s.match(/^array\s*\[(.+?)\]\s*of\s+(.+)$/i);
 if(a){const r=a[1].match(/^\s*(-?\d+)\s*\.\.\s*(-?\d+)\s*$/),of=normType(a[2]);if(!r||!of||+r[2]<+r[1])return null;return `Array[${+r[1]}..${+r[2]}] of ${of}`}
 const st=s.match(/^string\s*\[\s*(\d+)\s*\]$/i);if(st)return +st[1]>0&&+st[1]<255?`String[${+st[1]}]`:null;
 if(/^".+"$/.test(s))return s;return _canon[s.toLowerCase()]||null}
const isArr=t=>/^Array\[/.test(t||'');
const arrInfo=t=>{const m=t.match(/^Array\[(-?\d+)\.\.(-?\d+)\] of (.+)$/);return{lo:+m[1],hi:+m[2],of:m[3]}};
const isStr=t=>/^String/.test(t||'');
const blk=(dev,n)=>dev.blocks.find(b=>b.name.toLowerCase()===String(n).toLowerCase());
const udt=(dev,n)=>(dev.udts||[]).find(u=>u.name.toLowerCase()===n.toLowerCase());
const fbMembers=b=>[...(b.iface.Input||[]),...(b.iface.Output||[]),...(b.iface.InOut||[]),...(b.iface.Static||[])];
// miembros de un tipo compuesto (o null)
function membersOf(dev,type,m){if(SYS[type])return SYS[type];if(type==='Struct')return (m&&m.kids)||[];
 if(/^"/.test(type)){const n=type.slice(1,-1),u=udt(dev,n);if(u)return u.members;const b=blk(dev,n);if(b&&b.kind==='FB')return fbMembers(b)}return null}
const dbMembers=(dev,db)=>db.of?(membersOf(dev,db.of)||[]):db.members;
function typeExists(dev,t){t=normType(t);if(!t)return false;if(isArr(t))return typeExists(dev,arrInfo(t).of);if(/^"/.test(t)){const n=t.slice(1,-1);return !!udt(dev,n)||(blk(dev,n)||{}).kind==='FB'}return true}
// ---------- literales
const TU={d:864e5,h:36e5,m:6e4,s:1e3,ms:1};
function parseTime(s){let neg=false;s=s.replace(/_/g,'').toLowerCase();if(s[0]==='-'){neg=true;s=s.slice(1)}let r=0,p=0,m;const re=/(\d+(?:\.\d+)?)(ms|d|h|m|s)/y;re.lastIndex=0;if(!s)return null;
 while(p<s.length){re.lastIndex=p;m=re.exec(s);if(!m)return null;r+=parseFloat(m[1])*TU[m[2]];p=re.lastIndex}r=Math.round(r);return neg?-r:r}
function parseLit(x){const s=x.trim();let m;if(/^(bool#)?(true|false)$/i.test(s))return{v:/true$/i.test(s),t:'Bool'};if(/^bool#[01]$/i.test(s))return{v:s.endsWith('1'),t:'Bool'};
 if(m=s.match(/^(?:lt|ltime|t|time)#(.+)$/i)){const v=parseTime(m[1]);return v===null?null:{v,t:'Time'}}
 if(m=s.match(/^(?:tod|time_of_day)#(\d+):(\d+):(\d+)(?:\.(\d+))?$/i))return{v:(+m[1]*3600+ +m[2]*60+ +m[3])*1e3+ +(m[4]||0),t:'Time_Of_Day'};
 if(m=s.match(/^(?:d|date)#(\d+)-(\d+)-(\d+)$/i))return{v:Math.round((Date.UTC(+m[1],m[2]-1,+m[3])-Date.UTC(1990,0,1))/864e5),t:'Date'};
 if(m=s.match(/^(?:([a-z]+)#)?(2|8|16)#([0-9a-f_]+)$/i)){const v=parseInt(m[3].replace(/_/g,''),+m[2]);if(isNaN(v))return null;const P={b:'Byte',w:'Word',dw:'DWord',lw:'LWord'};const t=m[1]?P[m[1].toLowerCase()]||_canon[m[1].toLowerCase()]:'#hex';return t?{v,t}:null}
 if(m=s.match(/^([a-z]+)#([+-]?[\d_.]+(?:e[+-]?\d+)?)$/i)){const t=_canon[m[1].toLowerCase()];if(!t||!(NUM[t]||REALS.includes(t)))return null;return{v:parseFloat(m[2].replace(/_/g,'')),t}}
 if(/^[+-]?\d[\d_]*$/.test(s))return{v:parseInt(s.replace(/_/g,'')),t:'#int'};
 if(/^[+-]?\d[\d_]*(\.\d+)?(e[+-]?\d+)?$/i.test(s))return{v:parseFloat(s.replace(/_/g,'')),t:'#real'};
 if(m=s.match(/^'(.*)'$/s))return{v:m[1].replace(/\$'/g,"'"),t:m[1].length===1?'#char':'String'};return null}
// ---------- conversión y compatibilidad
function cvt(v,t){if(t==='Bool')return !!v;if(t==='Real')return Math.fround(+v||0);if(t==='LReal')return +v||0;const n=NUM[t];
 if(n){if(t==='Char'&&typeof v==='string')return v.charCodeAt(0)||0;if(v===true)return 1;v=Math.trunc(+v||0);if(v>=n[1]&&v<=n[2])return v;if(n[0]===8)return v;const s=2**(8*n[0]);v=((v%s)+s)%s;return n[1]<0&&v>=s/2?v-s:v}
 if(isStr(t)){const mx=(t.match(/\[(\d+)\]/)||[,254])[1];return String(typeof v==='number'?String.fromCharCode(v):v).slice(0,+mx)}return v}
const WID={SInt:['Int','DInt','LInt','Real','LReal'],USInt:['Int','UInt','DInt','UDInt','LInt','ULInt','Real','LReal'],Int:['DInt','LInt','Real','LReal'],UInt:['DInt','UDInt','LInt','ULInt','Real','LReal'],DInt:['LInt','LReal'],UDInt:['LInt','ULInt','LReal'],
 Real:['LReal'],Byte:['Word','DWord','LWord'],Word:['DWord','LWord'],DWord:['LWord'],Char:['String','Byte'],Time:['DInt','LInt'],LInt:[],ULInt:['LInt']};
const base=t=>isStr(t)?'String':t;
function assignable(f,t,v){f=base(f);t=base(t);if(f===t||t==='any'||f==='any')return true;
 if(f==='#int'){if(REALS.includes(t))return true;const n=NUM[t];return !!n&&t!=='Char'&&(v===undefined||(v>=n[1]&&v<=n[2]))}
 if(f==='#real')return REALS.includes(t);if(f==='#hex'){const n=NUM[t];return !!n&&(v===undefined||v<2**(8*n[0]))}
 if(f==='#char')return t==='Char'||t==='String';
 if((WID[f]||[]).includes(t))return true;
 const bi=BITS.includes(f),bt=BITS.includes(t),ii=INTS.includes(f)||f==='Time',it=INTS.includes(t)||t==='Time';
 if((bi&&it||ii&&bt||ii&&it)&&NUM[f][0]===NUM[t][0])return true;if(bi&&it||ii&&bt)return NUM[f][0]<NUM[t][0];if(f==='DInt'&&t==='Real')return true;return false}
// ---------- formato
const tstr=ms=>{if(ms===0)return'T#0ms';let s=ms<0?'-':'',r='';ms=Math.abs(ms);for(const u of['d','h','m','s','ms']){const n=Math.floor(ms/TU[u]);if(n){r+=(r?'_':'')+n+u;ms-=n*TU[u]}}return'T#'+s+r};
const HEXW=t=>NUM[t]?NUM[t][0]*2:4;
function fmtVal(v,t,f){if(v===undefined||v===null)return'';if(typeof v==='object')return'';if(t==='Bool')return f==='DEC'||f==='Bin'||f==='Hex'?(v?'1':'0'):v?'TRUE':'FALSE';
 if(isStr(t))return"'"+v+"'";if(!f||f==='auto')f=t==='Time'?'Time':REALS.includes(t)?'Float':BITS.includes(t)?'Hex':t==='Char'?'Char':'DEC';
 const u=v<0&&NUM[t]?v+2**(8*NUM[t][0]):v;
 if(f==='Hex')return'16#'+Math.trunc(u).toString(16).toUpperCase().padStart(HEXW(t),'0');
 if(f==='Bin')return'2#'+Math.trunc(u).toString(2).padStart(HEXW(t)*4,'0').replace(/(.{4})(?=.)/g,'$1_');
 if(f==='Time')return tstr(Math.round(v));if(f==='Char')return"'"+String.fromCharCode(v)+"'";
 if(f==='Float')return Number.isInteger(v)&&Math.abs(v)<1e7?v.toFixed(1):isFinite(v)?String(+Number(v).toPrecision(7)):v>0?'+Inf':isNaN(v)?'NaN':'-Inf';
 if(t==='Date')return'D#'+new Date(Date.UTC(1990,0,1)+v*864e5).toISOString().slice(0,10);
 return String(v)}
// ---------- direcciones
function parseAddr(s){let m=String(s).trim().match(/^%?([IQMEA])(X|B|W|D)?(\d+)(?:\.(\d))?(:P)?$/i);if(!m)return null;let a=m[1].toUpperCase();a={E:'I',A:'Q'}[a]||a;let z=(m[2]||'X').toUpperCase();
 if(z==='X'){if(m[4]===undefined||+m[4]>7)return null}else if(m[4]!==undefined)return null;if(m[5]&&a==='M')return null;const lim=a==='M'?8192:1024;if(+m[3]+({X:1,B:1,W:2,D:4}[z])>lim)return null;
 return{area:a,size:z,by:+m[3],bi:z==='X'?+m[4]:0,p:!!m[5]}}
const addrStr=a=>`%${a.area}${a.size==='X'?`${a.by}.${a.bi}`:a.size+a.by}${a.p?':P':''}`;
const sizeOfT=t=>t==='Bool'?'X':REALS.includes(t)?(t==='Real'?'D':'L'):NUM[t]?({1:'B',2:'W',4:'D',8:'L'})[NUM[t][0]]:null;
const typeOfSize={X:'Bool',B:'Byte',W:'Word',D:'DWord'};
const normAddr=s=>{const a=parseAddr(s);return a?addrStr(a):null};
const bytesOf=a=>({X:1,B:1,W:2,D:4})[a.size];
const allTags=dev=>dev.tagTables.flatMap(t=>t.tags.map(x=>x)).concat(sysTags(dev));
function sysTags(dev){const r=[];if(dev.sysMem&&dev.sysMem.on)['FirstScan','DiagStatusUpdate','AlwaysTRUE','AlwaysFALSE'].forEach((n,i)=>r.push({name:n,type:'Bool',addr:`%M${dev.sysMem.by}.${i}`,sys:1}));
 if(dev.sysMem&&dev.sysMem.on)r.unshift({name:'System_Byte',type:'Byte',addr:`%MB${dev.sysMem.by}`,sys:1});
 if(dev.clkMem&&dev.clkMem.on){r.push({name:'Clock_Byte',type:'Byte',addr:`%MB${dev.clkMem.by}`,sys:1});['Clock_10Hz','Clock_5Hz','Clock_2.5Hz','Clock_2Hz','Clock_1.25Hz','Clock_1Hz','Clock_0.625Hz','Clock_0.5Hz'].forEach((n,i)=>r.push({name:n,type:'Bool',addr:`%M${dev.clkMem.by}.${i}`,sys:1}))}return r}
const findTag=(dev,n)=>{n=n.toLowerCase();return allTags(dev).find(t=>t.name.toLowerCase()===n)};
const tagByAddr=(dev,a)=>{const n=a.replace(/:P$/i,'').toUpperCase();return allTags(dev).find(t=>(t.addr||'').toUpperCase()===n)};
const allConsts=dev=>dev.tagTables.flatMap(t=>t.consts||[]);
const findConst=(dev,n)=>allConsts(dev).find(t=>t.name.toLowerCase()===n.toLowerCase());
function rdMem(dv,a,t){const b=a.by;switch(a.size){case'X':return !!(dv.getUint8(b)>>a.bi&1);case'B':return t==='SInt'?dv.getInt8(b):dv.getUint8(b);case'W':return t==='Int'?dv.getInt16(b):dv.getUint16(b);
 default:return t==='Real'?dv.getFloat32(b):t==='DInt'||t==='Time'?dv.getInt32(b):dv.getUint32(b)}}
function wrMem(dv,a,t,v){const b=a.by;switch(a.size){case'X':{const o=dv.getUint8(b);dv.setUint8(b,v?o|1<<a.bi:o&~(1<<a.bi));break}case'B':dv.setUint8(b,typeof v==='string'?v.charCodeAt(0):v&255);break;case'W':dv.setUint16(b,v&65535);break;default:t==='Real'?dv.setFloat32(b,v):dv.setUint32(b,v>>>0)}}
// ---------- valores iniciales y offsets
function initVal(dev,m){const t=normType(m.type);if(!t)return 0;if(isArr(t)){const a=arrInfo(t);const r=[];for(let i=a.lo;i<=a.hi;i++)r.push(initVal(dev,{type:a.of,def:(m.defs||{})[i]||'',kids:m.kids}));return r}
 const ms=membersOf(dev,t,m);if(ms){const o={};for(const x of ms)o[x.name]=initVal(dev,x);return o}
 if(m.def!==undefined&&m.def!==''){const l=parseLit(m.def)||(findConst(dev,m.def.replace(/"/g,''))?parseLit(findConst(dev,m.def.replace(/"/g,'')).val):null);if(l)return cvt(l.v,t)}
 return t==='Bool'?false:isStr(t)?'':0}
function layout(dev,ms,off=0,out=[],pre=''){ // offsets de acceso estándar
 let by=off,bi=0;const al=()=>{if(bi){by++;bi=0}if(by%2)by++};
 for(const m of ms){const t=normType(m.type)||'Int';if(t==='Bool'){out.push({m,path:pre+m.name,t,by,bi,size:'X'});if(++bi===8){bi=0;by++}}
  else if(isArr(t)){al();const a=arrInfo(t);out.push({m,path:pre+m.name,t,by,bi:0});for(let i=a.lo;i<=a.hi;i++){const sub=[];const r=layout(dev,[{name:`[${i}]`,type:a.of,kids:m.kids}],by,sub,pre+m.name);if(a.of==='Bool'){sub[0].by=by+((i-a.lo)>>3);sub[0].bi=(i-a.lo)&7;out.push(...sub);if(i===a.hi)by=by+((i-a.lo)>>3)+1}else{out.push(...sub);by=NUM[a.of]&&NUM[a.of][0]===1?by+1:r}}}
  else{const ms2=membersOf(dev,t,m);if(ms2){al();out.push({m,path:pre+m.name,t,by,bi:0});by=layout(dev,ms2,by,out,pre+m.name+'.');}
   else if(isStr(t)){al();out.push({m,path:pre+m.name,t,by,bi:0});by+=2+ +((t.match(/\[(\d+)\]/)||[,254])[1])}
   else{const n=t==='Real'?4:t==='LReal'?8:NUM[t][0];if(n===1){if(bi){by++;bi=0}}else al();out.push({m,path:pre+m.name,t,by,bi:0,size:sizeOfT(t)});by+=n}}}
 if(bi){by++;bi=0}if(by%2)by++;return by}
