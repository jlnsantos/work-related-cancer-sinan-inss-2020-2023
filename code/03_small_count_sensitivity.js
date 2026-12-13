// Post hoc small-count sensitivity analyses (Node.js 24, no dependencies).
// Reads the state-level output outputs/08_por_uf.csv and reports Spearman correlations for
// (1) the primary population rates (check against the main pipeline), (2) rates smoothed in both
// systems with a global empirical Bayes estimator (Marshall 1991), and (3) the subset of federative
// units with at least 5 (and 10) SINAN notifications. p values use the t approximation with n - 2 df.
// Usage: node code/03_small_count_sensitivity.js [outputs/08_por_uf.csv]
const fs=require('fs');const L=fs.readFileSync(process.argv[2]||require('path').join(__dirname,'..','outputs','08_por_uf.csv'),'utf8').replace(/^\uFEFF/,'').trim().split(/\r?\n/);const H=L[0].split(',');
const uf=L.slice(1).map(l=>{const c=l.split(',');const o={};H.forEach((h,k)=>o[h]=c[k]);return {uf:o.uf,s:+o.notificacoes_sinan,i:+o.acidentario,pop:+o.populacao,sr:+o.sinan_100k_pop,ir:+o.inss_100k_pop}});
const sum=a=>a.reduce((x,y)=>x+y,0);
const rank=v=>{const o=v.map((x,k)=>[x,k]).sort((a,b)=>b[0]-a[0]);const r=Array(v.length);let k=0;while(k<o.length){let j=k;while(j+1<o.length&&o[j+1][0]===o[k][0])j++;for(let m=k;m<=j;m++)r[o[m][1]]=(k+j)/2+1;k=j+1;}return r};
const pear=(a,b)=>{const ma=sum(a)/a.length,mb=sum(b)/b.length;let n=0,da=0,db=0;for(let k=0;k<a.length;k++){n+=(a[k]-ma)*(b[k]-mb);da+=(a[k]-ma)**2;db+=(b[k]-mb)**2}return n/Math.sqrt(da*db)};
const sp=(a,b)=>pear(rank(a),rank(b));
function betacf(a,b,x){let m,aa,c=1,d=1-(a+b)*x/(a+1);d=1/d;let h=d;for(m=1;m<300;m++){const m2=2*m;aa=m*(b-m)*x/((a+m2-1)*(a+m2));d=1+aa*d;c=1+aa/c;d=1/d;h*=d*c;aa=-(a+m)*(a+b+m)*x/((a+m2)*(a+m2+1));d=1+aa*d;c=1+aa/c;d=1/d;h*=d*c}return h}
function lgam(x){const c=[76.18009172947146,-86.50532032941677,24.01409824083091,-1.231739572450155,0.1208650973866179e-2,-0.5395239384953e-5];let y=x,tmp=x+5.5;tmp-=(x+0.5)*Math.log(tmp);let ser=1.000000000190015;for(const cc of c)ser+=cc/++y;return -tmp+Math.log(2.5066282746310005*ser/x)}
function ibeta(a,b,x){const bt=Math.exp(lgam(a+b)-lgam(a)-lgam(b)+a*Math.log(x)+b*Math.log(1-x));return x<(a+1)/(a+b+2)?bt*betacf(a,b,x)/a:1-bt*betacf(b,a,1-x)/b}
const pval=(r,n)=>{const t=r*Math.sqrt((n-2)/(1-r*r)),df=n-2;return ibeta(df/2,0.5,df/(df+t*t))};
const out=(nome,a,b)=>{const r=sp(a,b);console.log(nome,'n',a.length,'rho',r.toFixed(4),'p',pval(r,a.length).toFixed(4))};
out('primary (check)',uf.map(u=>u.sr),uf.map(u=>u.ir));
function eb(cnt,pop){const N=sum(cnt),P=sum(pop),m=N/P;const r=cnt.map((c,k)=>c/pop[k]);const pbar=P/pop.length;const s2=sum(r.map((x,k)=>pop[k]*(x-m)**2))/P;const A=Math.max(s2-m/pbar,0);return r.map((x,k)=>m+(A/(A+m/pop[k]))*(x-m))}
out('global empirical Bayes, both systems',eb(uf.map(u=>u.s),uf.map(u=>u.pop)),eb(uf.map(u=>u.i),uf.map(u=>u.pop)));
for(const lim of [5,10]){const g=uf.filter(u=>u.s>=lim);out('units with SINAN >= '+lim,g.map(u=>u.sr),g.map(u=>u.ir));}
