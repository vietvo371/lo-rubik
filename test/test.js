const C=require('../core.js'),A=require('../algs.js'),Cube=require('../vendor/cube.js');
// moves agree with cubejs
for(const t of "U R F D L B M E S x y z u r f d l b U' R2 M' r'".split(' ')){const a=C.toStr(C.apply(C.solved(),"R U F' "+t));const b=new Cube().move("R U F' "+t).asString();if(a!==b)console.log('MOVE DIFF',t)}
const s0=C.apply(C.solved(),'z2');const U=['','U','U2',"U'"];
const oc=new Set(),pc=new Set();
const norm=s=>{ // recolor-invariant
 return s};
for(const o of A.OLL){const s=C.apply(s0,C.invert(o.alg));if(!C.flDone(s)||s[4]!==3){console.log('OLL bad F2L',o.id);continue}
 const m=s=>[0,1,2,3,5,6,7,8].map(i=>s[i]===3?1:0).join('')+[9,10,11,18,19,20,36,37,38,45,46,47].map(i=>s[i]===3?1:0).join('');
 const k=U.map(u=>m(C.apply(s,u))).sort()[0];if(oc.has(k))console.log('OLL dup',o.id);oc.add(k)}
for(const o of A.PLL){const s=C.apply(s0,C.invert(o.alg));if(!C.flDone(s)||!C.topAll(s)){console.log('PLL bad',o.id);continue}
 const ks=[];for(const y of['','y','y2',"y'"])for(const u of U){let t=C.apply(s,[y,u].filter(Boolean));const map={};['F','R','B','L'].forEach((f,i)=>map[t[C.FACES.indexOf(f)*9+4]]=i);ks.push([9,10,11,18,19,20,36,37,38,45,46,47].map(i=>map[t[i]]).join(''))}
 const k=ks.sort()[0];if(pc.has(k))console.log('PLL dup',o.id);pc.add(k)}
console.log('OLL',oc.size,'PLL',pc.size);
const f=C.f2lCases();console.log('F2L',f.length,f.filter(x=>!x.alg).length,Math.max(...f.map(x=>C.split(x.alg).length)));
for(const x of f){const s=C.apply(s0,C.invert(x.alg));const bad=['x'];const t=C.apply(s,x.alg);if(!C.isSolved(t))console.log('f2l bad')}
let n=+process.argv[2]||2000,b=0,c=0,bm=0,cm=0,t0=Date.now(),tb=0;
for(let i=0;i<n;i++){const s=C.fromStr(Cube.random().asString());if(C.check(s)){console.log('check false neg');break}
 let t1=Date.now();const p=C.solveBasic(s);tb=Math.max(tb,Date.now()-t1);const q=C.solveCFOP(s,A);
 for(const r of[p,q])if(!C.isSolved(C.apply(s,r.flatMap(x=>x.alg))))console.log('FAIL');
 const l=C.count(p.flatMap(x=>x.alg)),m=C.count(q.flatMap(x=>x.alg));b+=l;c+=m;bm=Math.max(bm,l);cm=Math.max(cm,m)}
console.log('basic avg',b/n,'max',bm,'cfop avg',c/n,'max',cm,(Date.now()-t0)/n,'ms each; worst first',tb);
// repair
let ok=0,wrong=0;t0=Date.now();for(let i=0;i<60;i++){const s=C.fromStr(Cube.random().asString()),t=s.slice();const fs=[i%6,(i*5+1)%6];for(const f of fs){const r=C.RF[1+i%3];const o=t.slice();for(let j=0;j<9;j++)t[f*9+j]=o[f*9+r[j]]}
 const r=C.repair(t);if(r&&C.toStr(r.s)===C.toStr(s))ok++;else wrong++}console.log('repair',ok,wrong,(Date.now()-t0)/60);
// near solved states
for(const a of ['R','U',"R U R' U'",'U2 D2','M2 E2 S2',"R L' U"]){const s=C.apply(C.solved(),a);const cen=[4,13,22,31,40,49].every((i,k)=>s[i]===k);if(!cen)continue;C.solveBasic(s);C.solveCFOP(s,A);console.log(a,'ok')}
