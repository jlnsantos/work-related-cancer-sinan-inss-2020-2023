/* Check on the public SINAN files of work-related cancer (CANC), 2020-2023, downloaded again on 30 December 2026.
   Prints only aggregated counts: note to Table S6, cancer sites and figures without Espirito Santo in Table S10,
   last two columns of Table S11, and the coefficients with all records. Requires only Node.js.
   Source files: ftp://ftp.datasus.gov.br/dissemin/publicos/SINAN/DADOS/ (CANCBR20.dbc to CANCBR23.dbc, not redistributed here).
   Usage: node code/09_public_file_check.js outputs <folder with the four .dbc files> */
const fs=require('fs'),path=require('path'),crypto=require('crypto'),{dbcParaDbf,lerDbf}=require('./lib_dbc.js'),[,,D,F]=process.argv;
const UF={11:'RO',12:'AC',13:'AM',14:'RR',15:'PA',16:'AP',17:'TO',21:'MA',22:'PI',23:'CE',24:'RN',25:'PB',26:'PE',27:'AL',28:'SE',29:'BA',31:'MG',32:'ES',33:'RJ',35:'SP',41:'PR',42:'SC',43:'RS',50:'MS',51:'MT',52:'GO',53:'DF'};
const R=[];for(const y of [20,21,22,23]){const buf=fs.readFileSync(path.join(F,`CANCBR${y}.dbc`)),t=lerDbf(dbcParaDbf(buf)),fields=Object.keys(t.campos),seen=new Set();for(let i=0;i<t.n;i++){if(t.apagado(i))continue;const r={};fields.forEach(c=>r[c]=String(t.ler(i,c)).trim());const k=JSON.stringify(r);if(seen.has(k))continue;seen.add(k);R.push(r)}console.log(`CANCBR${y}.dbc`,'unique records',seen.size,'SHA-256',crypto.createHash('sha256').update(buf).digest('hex'))}
for(const r of R){const a=r.NU_IDADE_N===''?NaN:+r.NU_IDADE_N;r.age=a>=4000&&a<5000?a-4000:a>=0&&a<=120?a:NaN;r.res=UF[+r.SG_UF.slice(0,2)];r.not=UF[+r.SG_UF_NOT.slice(0,2)];r.adult=r.age>=18&&r.age<=64;r.dx=/^C\d\d/.test(r.DIAG_ESP)&&+r.DIAG_ESP.slice(1,3)<=97}
const E=R.filter(r=>r.adult&&/^[MF]$/.test(r.CS_SEXO)&&r.res),C=E.filter(r=>r.dx);
console.log('unique records',R.length,'| aged 18-64 with valid sex and residence',E.length,'| with a specific C00-C97 diagnosis',C.length);
const pct=(n,t)=>n+' ('+(100*n/t).toFixed(1)+'%)';
for(const [n,L] of [['Brazil',C],['Without Espirito Santo',C.filter(r=>r.res!=='ES')]]){const o={};L.forEach(r=>{const k=r.DIAG_ESP.slice(0,3);o[k]=(o[k]||0)+1});console.log('\n'+n,L.length,'\ncancer sites',Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,9).map(([k,v])=>k+' '+pct(v,L.length)).join(', '));console.log('agricultural occupations (groups 61 and 62)',pct(L.filter(r=>/^6[12]/.test(r.ID_OCUPA_N)).length,L.length),'| self-employed',pct(L.filter(r=>+r.SIT_TRAB===3).length,L.length))}
const V=C.filter(r=>[1,5,8,10].includes(+r.SIT_TRAB)),yes=V.filter(r=>+r.CAT===1).length,no=V.filter(r=>+r.CAT===2).length;console.log('\nCAT among employment categories 01, 05, 08 and 10: yes',yes,'of',yes+no,'with a yes or no response',(100*yes/(yes+no)).toFixed(1)+'%');
console.log('\nRecords at any age and with any diagnosis in the states without notifications in the study');for(const u of ['AP','PE','PI','RR','SE'])console.log(u,'residents',R.filter(r=>r.res===u).length,'notified in the state',R.filter(r=>r.not===u).length);
const T=fs.readFileSync(D+'/08_por_uf.csv','utf8').replace(/^\uFEFF/,'').trim().split(/\r?\n/).map(l=>l.split(',')),U=T.slice(1).map(r=>Object.fromEntries(T[0].map((h,i)=>[h,r[i]])));
const rank=a=>a.map(v=>a.filter(x=>x<v).length+(a.filter(x=>x===v).length+1)/2),pear=(a,b)=>{const m=x=>x.reduce((s,v)=>s+v,0)/x.length,A=m(a),B=m(b);let n=0,p=0,q=0;a.forEach((v,i)=>{n+=(v-A)*(b[i]-B);p+=(v-A)**2;q+=(b[i]-B)**2});return n/Math.sqrt(p*q)};
const ip=U.map(u=>u.acidentario/u.populacao),rho=L=>pear(rank(U.map(u=>L.filter(r=>r.res===u.uf).length/u.populacao)),rank(ip)).toFixed(2);
console.log('\nCoefficient with the INSS population rate: all records aged 18-64',rho(E),'| all records of any age',rho(R));
