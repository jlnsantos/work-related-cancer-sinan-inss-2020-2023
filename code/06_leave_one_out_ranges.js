/* State-level rank coefficients and their range when one state is left out at a time,
   computed from outputs 04, 08, 30 and 37. Requires only Node.js.
   Usage: node code/06_leave_one_out_ranges.js outputs outputs/37_denominators_uf_year.csv [sidra_4094.json] */
const fs=require('fs'),[,,D,Q]=process.argv;
const csv=f=>{const L=fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'').trim().split(/\r?\n/).map(l=>l.split(','));return L.slice(1).map(r=>Object.fromEntries(L[0].map((h,i)=>[h,isNaN(r[i])||r[i]===''?r[i]:+r[i]])))};
const rank=a=>a.map(v=>a.filter(x=>x<v).length+(a.filter(x=>x===v).length+1)/2);
const pear=(a,b)=>{const m=x=>x.reduce((s,v)=>s+v,0)/x.length,A=m(a),B=m(b);let n=0,p=0,q=0;a.forEach((v,i)=>{n+=(v-A)*(b[i]-B);p+=(v-A)**2;q+=(b[i]-B)**2});return n/Math.sqrt(p*q)};
const rho=(x,y)=>pear(rank(x),rank(y));
const part=(x,y,z)=>{const a=rho(x,y),b=rho(x,z),c=rho(y,z);return(a-b*c)/Math.sqrt((1-b*b)*(1-c*c))};
const U=csv(D+'/08_por_uf.csv'),P=csv(D+'/04_painel_integrado_uf_ano_sexo.csv'),R=csv(D+'/30_painel_uf_sem_c44_c73.csv'),W=csv(Q);
const w={};W.forEach(r=>{const o=w[r.uf]??={e:0,c:0,m:0};o.e+=r.occupied_14plus;o.c+=r.contributors_monthly_mean;o.m+=r.employees_monthly_mean});
const S=U.map(u=>u.notificacoes_sinan),I=U.map(u=>u.acidentario),N=U.map(u=>u.populacao),div=(a,b)=>a.map((v,i)=>v/b[i]);
const E=U.map(u=>w[u.uf].e),C=U.map(u=>w[u.uf].c),M=U.map(u=>w[u.uf].m),K=U.map(u=>u.casos_oncologicos),A=U.map(u=>u.concessoes),cov=div(C,E);
const f=v=>v.toFixed(2).replace('-0.00','0.00');
const out=(n,x,y,z)=>{const g=z?part:rho,l=x.map((_,k)=>{const q=a=>a&&a.filter((_,i)=>i!==k);return g(q(x),q(y),q(z))});console.log(n.padEnd(46),x.length,g(x,y,z).toFixed(4),'| leave one out',f(Math.min(...l)),'to',f(Math.max(...l)))};
const pop=(g,h)=>{const t={};P.filter(h).forEach(r=>{const o=t[r.uf]??={s:0,i:0,p:0};o.s+=r.notificacoes_sinan;o.i+=r.acidentario;o.p+=r.populacao});return U.map(u=>t[u.uf][g]/t[u.uf].p)};
const sub=(a,k)=>a.filter((_,i)=>k[i]),core=U.map(u=>!['ES','MG','PR'].includes(u.uf)),five=S.map(v=>v>=5),sp=div(S,N),ip=div(I,N);
const eb=(c)=>{const T=c.reduce((a,b)=>a+b),Z=N.reduce((a,b)=>a+b),m=T/Z,r=div(c,N),b=Math.max(r.reduce((s,v,i)=>s+N[i]*(v-m)**2,0)/Z-m/(Z/N.length),0);return r.map((v,i)=>m+b/(b+m/N[i])*(v-m))};
out('Primary, population',sp,ip);out('Cancer cases',div(S,K),div(I,K));out('Employed people',div(S,E),div(I,E));out('Contributors',div(S,C),div(I,C));out('Employees',div(S,M),div(I,M));out('Own denominators',div(S,E),div(I,C));
out('C44 and C73 excluded',R.map(r=>r.sinan_sem_100k_pop),R.map(r=>r.inss_sem_100k_pop));out('Empirical Bayes',eb(S),eb(I));out('At least five notifications',sub(sp,five),sub(ip,five));out('ES, MG and PR excluded',sub(sp,core),sub(ip,core));out('Accident-related share',sp,div(I,A));
for(const x of ['Feminino','Masculino'])out(x,pop('s',r=>r.sexo===x),pop('i',r=>r.sexo===x));
out('2020-21',pop('s',r=>r.ano<=2021),pop('i',r=>r.ano<=2021));out('2022-23',pop('s',r=>r.ano>=2022),pop('i',r=>r.ano>=2022));
out('Cancer cases, adjusted for coverage',div(S,K),div(I,K),cov);out('Share, adjusted for coverage',sp,div(I,A),cov);out('Primary, adjusted for coverage',sp,ip,cov);
out('Cancer cases, ES, MG and PR excluded',sub(div(S,K),core),sub(div(I,K),core));out('Share, ES, MG and PR excluded',sub(sp,core),sub(div(I,A),core));
out('Notification rate and coverage',sp,cov);out('Benefit rate and coverage',ip,cov);out('Notification rate and all cancer benefits',sp,div(A,N));out('Share and coverage',div(I,A),cov);
const sum=a=>a.reduce((x,y)=>x+y,0);
const low=U.filter(u=>u.notificacoes_sinan<=6),mais=U.filter(u=>u.acidentario>u.notificacoes_sinan),zero=U.filter(u=>!u.notificacoes_sinan);
for(const [n,g] of [['<=6',low],['more benefits than notifications',mais],['no notification',zero]])console.log(n,g.length,g.map(u=>u.uf+':'+u.notificacoes_sinan+'/'+u.acidentario).join(' '),'| notifications',sum(g.map(u=>u.notificacoes_sinan)),'benefits',sum(g.map(u=>u.acidentario)),'population %',(100*sum(g.map(u=>u.populacao))/sum(N)).toFixed(1),'cancer cases',sum(g.map(u=>u.casos_oncologicos)),'all cancer benefits',sum(g.map(u=>u.concessoes)));
console.log('totals',sum(S),sum(I),sum(A),sum(K));
for(const g of [['ES','MG','PR'],['SP']]){const u=U.filter(x=>g.includes(x.uf));console.log(g,sum(u.map(x=>x.notificacoes_sinan)),sum(u.map(x=>x.acidentario)),(100*sum(u.map(x=>x.populacao))/sum(N)).toFixed(1)+'% pop')}
const an={};P.forEach(r=>{(an[r.uf]??=new Set());if(r.notificacoes_sinan>0)an[r.uf].add(r.ano)});console.log('years with notification',Object.entries(an).map(([k,v])=>k+v.size).join(' '));
// lags, tau-b, cancer cases with C44/C73 removed from the numerators only, sex standardization
const yr=(g,a)=>pop(g,r=>a.includes(r.ano));
out('Benefits lagged by one year',yr('s',[2020,2021,2022]),yr('i',[2021,2022,2023]));
out('Notifications lagged by one year',yr('s',[2021,2022,2023]),yr('i',[2020,2021,2022]));
const tau=(x,y)=>{let c=0,tx=0,ty=0,n=0;for(let i=0;i<x.length;i++)for(let j=0;j<i;j++){const a=Math.sign(x[i]-x[j]),b=Math.sign(y[i]-y[j]);c+=a*b;tx+=a*a;ty+=b*b;n++}return c/Math.sqrt(tx*ty)};
console.log('tau-b',tau(sp,ip).toFixed(4));
const rk=Object.fromEntries(R.map(r=>[r.uf,r]));
out('Cancer cases, numerators without C44/C73',U.map((u,i)=>rk[u.uf].sinan_sem_c44_c73/K[i]),U.map((u,i)=>rk[u.uf].acidentario/K[i]));
const sx=g=>{const pf=P.filter(r=>r.sexo==='Feminino').reduce((s,r)=>s+r.populacao,0),t=sum(N),f=pop(g,r=>r.sexo==='Feminino'),m=pop(g,r=>r.sexo==='Masculino');return f.map((v,i)=>v*pf/t+m[i]*(1-pf/t))};
out('Standardized by sex',sx('s'),sx('i'));out('Own denominators, adjusted for coverage',div(S,E),div(I,C),cov);
const hh=a=>a.reduce((s,v)=>s+(v/sum(a))**2,0),top=(a,n)=>100*sum([...a].sort((p,q)=>q-p).slice(0,n))/sum(a);
console.log('HHI',hh(S).toFixed(3),hh(I).toFixed(3),'top3',top(S,3).toFixed(1),top(I,3).toFixed(1),'top5',top(S,5).toFixed(1),top(I,5).toFixed(1));
const cel=(a,b)=>P.filter(r=>(r.notificacoes_sinan>0)===a&&(r.acidentario>0)===b).length;console.log('cells',P.length,'benefits only',cel(false,true),'notifications only',cel(true,false),'both',cel(true,true),'neither',cel(false,false));

// accident-related share without social assistance benefits (species 87) in the denominator
const B=U.map(u=>P.filter(r=>r.uf===u.uf).reduce((s,r)=>s+r.assistencial,0)),AB=A.map((v,i)=>v-B[i]);console.log('social assistance benefits',sum(B),(100*sum(B)/sum(A)).toFixed(1)+'%');
out('Share without social assistance',sp,div(I,AB));out('Share without social assist., adj. coverage',sp,div(I,AB),cov);
// optional third argument: JSON response of SIDRA table 4094 (variable 4090, eight quarters) for the age-range check
if(process.argv[4]){const J=JSON.parse(fs.readFileSync(process.argv[4]))[0].resultados,id={RO:11,AC:12,AM:13,RR:14,PA:15,AP:16,TO:17,MA:21,PI:22,CE:23,RN:24,PB:25,PE:26,AL:27,SE:28,BA:29,MG:31,ES:32,RJ:33,SP:35,PR:41,SC:42,RS:43,MS:50,MT:51,GO:52,DF:53};
const G={};J.forEach(x=>{const k=Object.keys(x.classificacoes[0].categoria)[0];G[k]=U.map(u=>sum(Object.values(x.series.find(s=>+s.localidade.id===id[u.uf]).serie).map(Number)))});
const ad=(...k)=>U.map((_,i)=>sum(k.map(q=>G[q][i]))),t=sum(G[95253]);console.log('14-17',(100*sum(G[114535])/t).toFixed(1),'60+',(100*sum(G[3302])/t).toFixed(1));
for(const [n,d] of [['14+',G[95253]],['18+',ad(100052,108875,99127,3302)],['18-59',ad(100052,108875,99127)]])out('Employed people aged '+n,div(S,d),div(I,d))}
