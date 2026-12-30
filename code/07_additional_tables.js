/* Additional state-level results reported in the article and its supplement (Tables 3, S9, S11 and S13),
   computed from outputs 04, 08, 30 and 37. Requires only Node.js.
   Usage: node code/07_additional_tables.js outputs */
const fs=require('fs'),D=process.argv[2];
const csv=f=>{const L=fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'').trim().split(/\r?\n/).map(l=>l.split(','));return L.slice(1).map(r=>Object.fromEntries(L[0].map((h,i)=>[h,isNaN(r[i])||r[i]===''?r[i]:+r[i]])))};
const U=csv(D+'/08_por_uf.csv'),P=csv(D+'/04_painel_integrado_uf_ano_sexo.csv'),X=csv(D+'/30_painel_uf_sem_c44_c73.csv'),Q=csv(D+'/37_denominators_uf_year.csv');
const sum=a=>a.reduce((x,y)=>x+y,0),div=(a,b)=>a.map((v,i)=>v/b[i]);
const rank=a=>a.map(v=>a.filter(x=>x<v).length+(a.filter(x=>x===v).length+1)/2);
const pear=(a,b)=>{const A=sum(a)/a.length,B=sum(b)/b.length;let n=0,p=0,q=0;a.forEach((v,i)=>{n+=(v-A)*(b[i]-B);p+=(v-A)**2;q+=(b[i]-B)**2});return n/Math.sqrt(p*q)};
const rho=(x,y)=>pear(rank(x),rank(y)),f=v=>v.toFixed(2).replace('-0.00','0.00');
const out=(n,x,y)=>{const l=x.map((_,k)=>rho(x.filter((_,i)=>i!==k),y.filter((_,i)=>i!==k)));console.log(n.padEnd(52),'n='+x.length,f(rho(x,y)),'| leave one out',f(Math.min(...l)),'to',f(Math.max(...l)))};
const g=k=>U.map(u=>u[k]),S=g('notificacoes_sinan'),I=g('acidentario'),N=g('populacao'),K=g('casos_oncologicos'),sp=div(S,N),ip=div(I,N);
const w={};Q.forEach(r=>{const o=w[r.uf]??={e:0,m:0};o.e+=r.occupied_14plus;o.m+=r.employees_monthly_mean});
const E=U.map(u=>w[u.uf].e),M=U.map(u=>w[u.uf].m),keep=(a,c)=>a.filter((_,i)=>c[i]);
console.log('Spearman coefficients across states');
out('Notification rate and cancer cases',sp,div(K,N));
out('SINAN by employed people, INSS by employees',div(S,E),div(I,M));
const ten=S.map(v=>v>=10),big=N.map(v=>v>=1e7);
out('At least ten notifications',keep(sp,ten),keep(ip,ten));
out('At least ten million person-years',keep(sp,big),keep(ip,big));
const o=Object.fromEntries(X.map(r=>[r.uf,r]));
out('C44 and C73 excluded from the numerators only',U.map((u,i)=>o[u.uf].sinan_sem_c44_c73/K[i]),U.map((u,i)=>o[u.uf].acidentario/K[i]));
console.log('State-year-sex cells ('+P.length+'), population',f(rho(P.map(r=>r.notificacoes_sinan/r.populacao),P.map(r=>r.acidentario/r.populacao))),'cancer cases',f(rho(P.map(r=>r.notificacoes_sinan/r.casos_oncologicos),P.map(r=>r.acidentario/r.casos_oncologicos))));
console.log('\nStates grouped by number of notifications');
for(const [n,h] of [['0',v=>v===0],['1-6',v=>v>0&&v<=6],['13-106',v=>v>6&&v<=106],['>300',v=>v>300]]){const L=U.filter(u=>h(u.notificacoes_sinan));console.log(n,L.length,'states, population %',(100*sum(L.map(u=>u.populacao))/sum(N)).toFixed(1),'notifications',sum(L.map(u=>u.notificacoes_sinan)),'benefits',sum(L.map(u=>u.acidentario)))}
const rest=U.filter(u=>!['ES','MG','PR'].includes(u.uf)),r=sum(rest.map(u=>u.notificacoes_sinan))/sum(rest.map(u=>u.populacao));
console.log('\nExpected notifications at the rate of the 24 states other than ES, MG and PR ('+(r*1e5).toFixed(3)+' per 100,000 person-years)');
const z=U.filter(u=>!u.notificacoes_sinan);z.forEach(u=>console.log(u.uf,'person-years',u.populacao,'benefits',u.acidentario,'expected',(r*u.populacao).toFixed(1)));console.log('total expected',(r*sum(z.map(u=>u.populacao))).toFixed(1));
