/* Simulations of Table S12, computed from outputs/08_por_uf.csv. Defined after the results were known.
   1) INSS population rates distributed among the states at random: coefficient expected from shared components.
   2) Same order of the states in both systems with Poisson counts: loss of correspondence caused by small counts alone.
   10,000 simulations in each row, fixed seed. Requires only Node.js.
   Usage: node code/08_simulations.js outputs */
const fs=require('fs'),D=process.argv[2],R=10000;
const L=fs.readFileSync(D+'/08_por_uf.csv','utf8').replace(/^\uFEFF/,'').trim().split(/\r?\n/).map(l=>l.split(','));
const U=L.slice(1).map(r=>Object.fromEntries(L[0].map((h,i)=>[h,isNaN(r[i])||r[i]===''?r[i]:+r[i]])));
const rank=a=>a.map(v=>{let m=0,e=0;for(const x of a){if(x<v)m++;else if(x===v)e++}return m+(e+1)/2});
const pear=(a,b)=>{const m=x=>x.reduce((s,v)=>s+v,0)/x.length,A=m(a),B=m(b);let n=0,p=0,q=0;a.forEach((v,i)=>{n+=(v-A)*(b[i]-B);p+=(v-A)**2;q+=(b[i]-B)**2});return n/Math.sqrt(p*q)};
const rho=(x,y)=>pear(rank(x),rank(y)),div=(a,b)=>a.map((v,i)=>v/b[i]);
let s=20261230;const rnd=()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}; // mulberry32
const normal=()=>Math.sqrt(-2*Math.log(1-rnd()))*Math.cos(2*Math.PI*rnd());
const poisson=l=>{if(l>60)return Math.max(0,Math.round(l+Math.sqrt(l)*normal()));const e=Math.exp(-l);let k=0,p=1;do{k++;p*=rnd()}while(p>e);return k-1};
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const q=(a,p)=>[...a].sort((x,y)=>x-y)[Math.floor(p*(a.length-1))].toFixed(2),row=(n,obs,a)=>console.log(n+' | observed '+obs.toFixed(2)+' | median '+q(a,.5)+' | 2.5th '+q(a,.025)+' | 97.5th '+q(a,.975)+' | minimum '+q(a,0));
const g=k=>U.map(u=>u[k]),S=g('notificacoes_sinan'),I=g('acidentario'),N=g('populacao'),A=g('concessoes'),K=g('casos_oncologicos'),sp=div(S,N),ip=div(I,N);
const a=[],b=[];for(let r=0;r<R;r++){const x=shuffle(ip);a.push(rho(sp,x.map((v,i)=>v*N[i]/A[i])));b.push(rho(div(S,K),x.map((v,i)=>v*N[i]/K[i])))}
row('INSS rates at random, accident-related share',rho(sp,div(I,A)),a);row('INSS rates at random, cancer cases as denominator',rho(div(S,K),div(I,K)),b);
// states with no notification receive half an event only when the order of SINAN is used
const rs=S.map((v,i)=>(v||.5)/N[i]),ss=[...rs].sort((x,y)=>x-y),si=[...ip].sort((x,y)=>x-y);
for(const [n,base] of [['order of SINAN',rs],['order of INSS',ip]]){const o=rank(base).map(v=>Math.round(v)-1),c=[];for(let r=0;r<R;r++)c.push(rho(o.map((k,i)=>poisson(ss[Math.min(k,26)]*N[i])/N[i]),o.map((k,i)=>poisson(si[Math.min(k,26)]*N[i])/N[i])));row('Same order in both systems, '+n,rho(sp,ip),c)}
