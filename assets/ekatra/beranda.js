/* Beranda ekatra 2027: peta, dinding instansi pusat, halaman instansi, pencarian (Ctrl+K), dan presentasi. */
{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const f=n=>Math.round(n).toLocaleString('id-ID'),sum=a=>a.reduce((x,y)=>x+y,0),pc=(a,b,d=1)=>b?(a/b*100).toLocaleString('id-ID',{minimumFractionDigits:d,maximumFractionDigits:d})+'%':'–';
const JN=['Terampil','Mahir','Penyelia','Ahli Pertama','Ahli Muda','Ahli Madya','Ahli Utama'],KL=['Kementerian','LPNK','Setjen Lembaga Negara','Alat Negara','Lembaga Non Struktural','Penyiaran Publik','Provinsi','Kabupaten/Kota'];
const TR=[['2015',2537],['2016',3541],['2017',3857],['2018',3967],['2019',4367],['2020',5195],['2021',7991],['2022',10961],['2023',11389],['2024',14323],['2025',23336],['2026',0]];
const ME=[['beranda','Beranda','M3 11 12 4l9 7v9h-6v-6H9v6H3z'],['instansi','Instansi','M4 21V5l8-3 8 3v16M9 9h0M15 9h0M9 13h0M15 13h0M9 21v-4h6v4'],['dashboard.html#grafik','Statistik','M5 20V11M12 20V4M19 20v-6'],['layanan','Layanan','M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z']];
const luar=x=>x.includes('.html');let INFO={bkn:'',butuh:'',profil:{}};
$('nav').innerHTML=ME.map(m=>`<${luar(m[0])?`a href="${m[0]}"`:`button data-go="${m[0]}"`}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${m[2]}"/></svg>${m[1]}</${luar(m[0])?'a':'button'}>`).join('');
let D=[],PV={},PK=[],PP=[],mode=1,fokus=null,cur=null,back='beranda';
const tot=a=>({b:sum(a.map(r=>r.B)),a:sum(a.map(r=>r.A))});
const bar=(a,b)=>`<div class="bar"><i style="width:${b?Math.min(100,a/b*100):0}%"></i></div>`;
const noB=r=>!r.d&&!r.bkn;
const st=r=>!r.B?'Belum ada angka kebutuhan':noB(r)?'Belum ada data BKN':`${f(r.A)} dari ${f(r.B)}`;
const row=(r,act='i',v=r.i)=>`<button class="row" data-${act}="${esc(v)}"><b>${esc(r.n)}</b><em>${r.B&&!noB(r)?pc(r.A,r.B):'–'}</em><small>${st(r)}</small>${r.B?bar(noB(r)?0:r.A,r.B):''}</button>`;
const tri=t=>`<div class="tri"><div><b>${f(t.b)}</b><small>Kebutuhan</small></div><div><b>${f(t.a)}</b><small>Arsiparis</small></div><div><b>${f(Math.max(0,t.b-t.a))}</b><small>Kekurangan</small></div></div>`;

const BT=[.1,.2,.3,.5,1],ci=(a,b)=>!b?'x':(p=>{const i=BT.findIndex(t=>p<t);return i<0?5:i})(a/b),KP=KL.slice(0,6);
let sorot=null,V={x:0,y:0,s:1};const CY=212;
const kr=r=>r.B&&noB(r)?'n':ci(r.A,r.B),sg=r=>r.sg||r.n.replace(/^Kabupaten /,'');
const laut=l=>[[34,1],[17,2]].map(([w,n])=>`<g class="s" style="stroke:var(--s${n});stroke-width:${w}">${l.map(d=>`<path d="${d}"/>`).join('')}</g>`).join('')+`<g class="s" style="stroke:var(--s3);stroke-width:4">${l.map(d=>`<path d="${d}"/>`).join('')}</g>`;
const wil=(x,at,k)=>`<path class="w${k=='n'?' nob':''}" d="${x.d}" ${at} data-z="${k}"${k=='n'?'':` style="fill:var(--c${k})"`}/>`;
const tek=(x,n,p,k,w,o='')=>`<text data-o="${o}" x="${x.c[0]}" y="${x.c[1]}" dy="-.1em" data-w="${w}" data-h="${x.h||99}" data-l="${n.length}" style="fill:var(--t${k=='n'?'x':k});stroke:var(--c${k=='n'?'x':k})"><tspan>${esc(n)}</tspan><tspan class="p" x="${x.c[0]}" dy="1.15em">${p}</tspan></text>`;
function petaSVG(){return laut(PP.map(p=>p.d))+PP.map(p=>wil(p,`data-p="${esc(p.n)}"`,ci(PV[p.n].a,PV[p.n].b))).join('')+PP.map(p=>tek(p,p.n,pc(PV[p.n].a,PV[p.n].b,0),ci(PV[p.n].a,PV[p.n].b),Math.min(p.b[2]-p.b[0],Math.sqrt(p.a)*1.5),Math.sqrt(p.a).toFixed(1))).join('')}
// nama muncul kalau wilayahnya cukup lebar pada perbesaran saat ini
function nama(svg=$('peta'),s=V.s){const k=svg.clientWidth&&Math.min(svg.clientWidth/1000,svg.clientHeight/(svg.viewBox.baseVal.height))||1;svg.style.setProperty('--s',s);svg.querySelectorAll('text[data-w]').forEach(e=>{const d=e.dataset,W=d.w*s*k,q=Math.min(21,Math.max(11.5,(W-12)/d.l/.64)),ok=d.l*q*.6<W-7&&d.h*s*k>q*3.4;const pd=!ok&&d.o&&W>34&&d.o*s*k>22;e.firstChild.style.display=pd?'none':'';e.style.display=ok||pd?'':'none';e.style.setProperty('--q',(pd?12.5:q)/k+'px')});}
let tn;function pasang(v,an){V=v;$('z').classList.toggle('anim',!!an);$('z').style.transform=`translate(${v.x}px,${v.y}px) scale(${v.s})`;clearTimeout(tn);if(an)tn=setTimeout(nama,280);else nama()}
function bingkai(b,mx=14){const s=Math.min(mx,.8*Math.min(1000/(b[2]-b[0]),470/(b[3]-b[1])));pasang({s,x:500-(b[0]+b[2])/2*s,y:CY-(b[1]+b[3])/2*s},1)}
function skala(m,cx=500,cy=CY,an){const s=Math.max(1,Math.min(26,V.s*m)),k=s/V.s;if(s==1)return pasang({x:0,y:0,s:1},an);pasang({s,x:cx-(cx-V.x)*k,y:cy-(cy-V.y)*k},an)}
const LG=[['0','<10%'],['1','10–20%'],['2','20–30%'],['3','30–50%'],['4','50–100%'],['5','Terpenuhi'],['n','Belum ada data BKN'],['x','Belum ada kebutuhan']];
function legenda(){const n={};[...$('lp').querySelectorAll('.w')].filter(x=>!fokus||x.dataset.b).forEach(x=>n[x.dataset.z]=(n[x.dataset.z]||0)+1);$('leg').innerHTML=LG.filter(x=>n[x[0]]).map(x=>`<button data-s="${x[0]}" aria-pressed="${sorot==x[0]}"><i${x[0]=='n'?' class="d"':` style="background:var(--c${x[0]})"`}></i>${esc(x[1])} <em>${n[x[0]]}</em></button>`).join('');redup()}
function redup(){setTimeout(()=>[$('lp'),...document.querySelectorAll('.kb')].forEach(g=>{const T=[...g.children].filter(x=>x.dataset.w);[...g.children].filter(x=>x.dataset.z).forEach((w,i)=>T[i]?.classList.toggle('hil',w.classList.contains('redup')))}));$('lp').querySelectorAll('.w').forEach(x=>{const luar=fokus&&!x.dataset.b;x.classList.toggle('redup',!!(luar||(sorot!=null&&x.dataset.z!=sorot)));x.style.pointerEvents=fokus&&!x.dataset.b?'none':''})}
// alamat halaman: #pusat, #provinsi/riau, #instansi, #instansi/kabupaten-kampar, #layanan
let diamRute=0;const slugP=n=>n.toLowerCase().replace(/[^a-z0-9]+/g,'-');
function catat(h){const u=h?'#'+h:'';if(!diamRute&&location.hash!=u)history.pushState(null,'',u||location.pathname+location.search);judul()}
function judul(){document.title=(cur?cur.n+' · ':fokus&&!$('beranda').hidden?fokus+' · ':!$('instansi').hidden?'Instansi · ':!$('layanan').hidden?'Layanan · ':'')+'ekatra'}
function rute(){diamRute=1;tanpa=1;const [a,b]=decodeURIComponent(location.hash.slice(1)).split('/');
 if(a=='instansi'){const r=b&&D.find(x=>x.slug==b);if(r)buka(r.i);else go('instansi')}
 else if(a=='layanan')go('layanan');
 else{go('beranda');if(a=='pusat')ganti(0);else{ganti(1);const p=a=='provinsi'&&PP.find(x=>slugP(x.n)==b);if((p?p.n:null)!=fokus)ke(p?p.n:null)}}
 tanpa=0;diamRute=0;judul()}
addEventListener('popstate',rute);addEventListener('hashchange',rute);
const alamatBeranda=()=>mode?(fokus?'provinsi/'+slugP(fokus):''):'pusat';
function draw(){$('lp').innerHTML=petaSVG();const n=tot(D),d=tot(D.filter(r=>r.d)),p=tot(D.filter(r=>!r.d));$('sd').textContent=pc(d.a,d.b)+' terisi';$('sp').textContent=pc(p.a,p.b)+' terisi';kepala(n);sisi();legenda()}
let hv=0,hf;function hitung(e,n){cancelAnimationFrame(hf);const a=hv,t0=performance.now(),T=matchMedia('(prefers-reduced-motion:reduce)').matches?1:900;(function l(t){const u=Math.min(1,Math.max(0,(t-t0)/T)),v=a+(n-a)*(1-Math.pow(1-u,4));hv=v;e.textContent=v.toLocaleString('id-ID',{minimumFractionDigits:1,maximumFractionDigits:1})+'%';if(u<1)hf=requestAnimationFrame(l)})(t0)}
addEventListener('scroll',()=>document.body.classList.toggle('gul',scrollY>30),{passive:true});
function kepala(t,j='Keterisian arsiparis nasional'){$('bt').textContent=j;hitung($('bp'),t.b?t.a/t.b*100:0);$('bs').textContent=`${f(t.a)} arsiparis dari ${f(t.b)} kebutuhan`}
function sisi(){let h;
 if(fokus){const l=D.filter(r=>r.d&&r.p==fokus),pr=l.find(r=>r.kl=='Provinsi'),k=l.filter(r=>r!=pr).sort((a,b)=>(b.B-b.A)-(a.B-a.A)||b.B-a.B);h=`<h2>${esc(fokus)}</h2>${tri(tot(l))}<div class="list">${pr?row(pr):''}${k.map(r=>row(r)).join('')}</div>`}
 else{const l=Object.keys(PV).map(n=>({n,A:PV[n].a,B:PV[n].b,d:1})).sort((a,b)=>(b.B-b.A)-(a.B-a.A));h=`<h2>Pemerintah daerah</h2>${tri(tot(D.filter(r=>r.d)))}<small class="mut">Urut kekurangan terbesar</small><div class="list">${l.map(r=>row(r,'f',r.n)).join('')}</div>`}
 $('side').innerHTML=h;$('back').hidden=!fokus}
function ke(n){$('tip').style.opacity=0;fokus=n;sorot=null;garis();$('lp').querySelectorAll('.kb').forEach(e=>e.remove());
 if(!n){pasang({x:0,y:0,s:1},1);kepala(tot(D));$('lp').querySelectorAll('text').forEach(e=>e.style.visibility='')}
 else{const p=PP.find(x=>x.n==n);$('lp').querySelectorAll('text').forEach(e=>e.style.visibility='hidden');const g=document.createElementNS('http://www.w3.org/2000/svg','g');g.setAttribute('class','kb');const l=PK.filter(k=>k.p==n).map(k=>({k,r:D.find(r=>r.n==k.n)}));g.innerHTML=l.map(({k,r})=>wil(k,`data-b="${r.i}"`,kr(r))).join('')+l.map(({k,r})=>tek({...k,h:k.b[3]-k.b[1]},sg(r),pc(r.A,r.B,0),kr(r),Math.min(k.b[2]-k.b[0],Math.sqrt(k.a)*1.4))).join('');$('lp').append(g);bingkai(p.b);kepala(PV[n],'Keterisian '+n)}
 sisi();legenda();if(!$('beranda').hidden)catat(alamatBeranda())}
function ganti(m){if(m==mode)return;if(fokus)ke(null);mode=m;$('beranda').classList.toggle('pst',!m);$('seg').classList.toggle('r',!m);$('seg').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m==m));$('dk').hidden=!!m;if(!m){kg='';dinding(1)}else nama();if(!$('beranda').hidden)catat(alamatBeranda())}
function garis(e){$('pil').setAttribute('d',e?e.getAttribute('d'):'')}


// dinding kartu instansi pusat
let kg='',ur='kurang',cq='';
const UR={kurang:['Kekurangan terbesar',(a,b)=>(b.B-b.A)-(a.B-a.A)],rendah:['Keterisian terendah',(a,b)=>a.A/a.B-b.A/b.B],tinggi:['Keterisian tertinggi',(a,b)=>b.A/b.B-a.A/a.B],butuh:['Kebutuhan terbesar',(a,b)=>b.B-a.B],nama:['Nama A–Z',(a,b)=>sg(a).localeCompare(sg(b))]};
const wr=(a,b)=>a/b<.1?'var(--low)':a>=b?'var(--c5)':'var(--blue)';
const cincin=(r,s=1)=>`<svg class="ring" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="27" pathLength="100"${noB(r)?' class="pt"':''}/>${noB(r)?'':`<circle class="is" cx="32" cy="32" r="27" pathLength="100" style="stroke:${wr(r.A,r.B)};--v:${Math.max(.6,Math.min(100,r.A/r.B*100)).toFixed(1)}"/>`}<text x="32" y="37">${noB(r)?'–':pc(r.A,r.B,0)}</text></svg>`;
const kls=()=>KP.map(k=>{const l=D.filter(r=>r.kl==k&&r.B),t=tot(D.filter(r=>r.kl==k));return{k,n:l.length,...t}}).sort((a,b)=>b.b-a.b);
function donat(aktif){const K=kls(),T=sum(K.map(k=>k.b));let x=0;return`<svg class="donat" viewBox="0 0 220 220" role="img" aria-label="Keterisian instansi pusat per kluster"><g transform="rotate(-90 110 110)">${K.map(k=>{const p=k.b/T*1000,g=5,o=`stroke-dashoffset="${-x-g/2}"`,z=`<g data-kl="${esc(k.k)}" class="${aktif&&aktif!=k.k?'luar':''}"><circle cx="110" cy="110" r="92" pathLength="1000" stroke-dasharray="${Math.max(2,p-g)} 2000" ${o}/><circle class="is" cx="110" cy="110" r="92" pathLength="1000" stroke-dasharray="${Math.max(1,(p-g)*Math.min(1,k.a/k.b))} 2000" ${o}/></g>`;x+=p;return z}).join('')}</g>${(k=>`<text x="110" y="116" class="a">${pc(k.a,k.b)}</text><text x="110" y="138" class="b">${esc(aktif||'Instansi pusat')}</text>`)(aktif?K.find(k=>k.k==aktif):tot(D.filter(r=>!r.d)))}</svg>`}
function kartuH(r){const n=noB(r);return`<button class="kt${n?' ks':''}" data-b="${r.i}"><span class="ju">${n?'–':pc(r.A,r.B,0).replace('%','<u>%</u>')}</span><span class="bar"><i style="width:${n?0:Math.min(100,r.A/r.B*100)}%"></i></span><b>${esc(sg(r))}</b><span class="nl">${esc(r.n)}</span><span class="nk">${n?`Kebutuhan ${f(r.B)}, belum ada data BKN`:`<strong>${f(r.A)}</strong> dari ${f(r.B)}`}</span></button>`}
function dinding(awal){const G=$('kw'),q=cq.toLowerCase(),L=D.filter(r=>!r.d&&r.B&&(!kg||r.kl==kg)&&(r.n+' '+sg(r)).toLowerCase().includes(q)),U=UR[ur][1];L.sort((a,b)=>(ur=='nama'||ur=='butuh'?0:noB(a)-noB(b))||U(a,b));
 $('dn2').innerHTML=donat(kg);$('kk').innerHTML=kls().map(k=>`<button data-kl="${esc(k.k)}" aria-pressed="${k.k==kg}"><b>${esc(k.k)}</b><em>${pc(k.a,k.b)}</em><span>${k.n} instansi, kurang ${f(k.b-k.a)}</span>${bar(k.a,k.b)}</button>`).join('');
 $('ku').innerHTML=Object.entries(UR).map(([k,v])=>`<button data-u="${k}" aria-pressed="${k==ur}">${v[0]}</button>`).join('');$('kn').textContent=`${L.length} instansi`+(kg?` di ${kg}`:'');
 const diam=matchMedia('(prefers-reduced-motion:reduce)').matches,P=new Map([...G.children].map(e=>[e.dataset.b,e.getBoundingClientRect()])),E=new Map([...G.children].map(e=>[e.dataset.b,e])),buat=document.createElement('div');
 const N=L.map(r=>{let e=E.get(''+r.i);if(!e){buat.innerHTML=kartuH(r);e=buat.firstChild}return e});G.replaceChildren(...N);if(diam)return;
 const H=innerHeight;let j=0;N.forEach(e=>{const a=P.get(e.dataset.b),b=e.getBoundingClientRect();if(b.top>H+200&&(!a||a.top>H+200))return;const d=Math.min(260,j++*9);
  if(a&&!awal){const x=a.left-b.left,y=a.top-b.top;if(x||y)e.animate([{transform:`translate(${x}px,${y}px)`},{transform:'none'}],{duration:620,delay:d*.5,easing:'cubic-bezier(.2,1.1,.3,1)',fill:'backwards'})}
  else{e.classList.add('baru');e.animate([{opacity:0,transform:'translateY(26px) scale(.94)'},{opacity:1,transform:'none'}],{duration:480,delay:d,easing:'cubic-bezier(.22,1,.36,1)',fill:'backwards'})}});
 if(!N.length)G.innerHTML='<p class="mut">Tidak ada instansi yang cocok.</p>'}
// kartu membesar jadi halaman instansi, dan sebaliknya
let gulir=0,asal=null;function bukaKartu(e){const i=e.dataset.b;gulir=scrollY;asal=i;if(!document.startViewTransition)return buka(i);e.style.viewTransitionName='kartu';document.startViewTransition(()=>{e.style.viewTransitionName='';tanpa=1;buka(i);tanpa=0;const h=$('instansi').querySelector('.hero');if(h)h.style.viewTransitionName='kartu'})}
function tutupKartu(){const lk=()=>{tanpa=1;go('beranda');tanpa=0;scrollTo(0,gulir)},e=()=>$('kw').querySelector(`[data-b="${asal}"]`);if(!document.startViewTransition)return lk();const t=document.startViewTransition(()=>{$('instansi').innerHTML='';lk();if(e())e().style.viewTransitionName='kartu'});t.finished.finally(()=>{if(e())e().style.viewTransitionName=''})}
let tanpa=0;

function jenjang(r){const m=Math.max(1,...r.b,...r.a);return JN.map((j,i)=>`<div class="jr"><span>${j}</span><div class="bar" style="width:${Math.max(1.5,r.b[i]/m*100)}%"><i style="${r.a[i]>=r.b[i]&&r.a[i]?'background:var(--teal);':''}width:${r.b[i]?Math.min(100,r.a[i]/r.b[i]*100):r.a[i]?100:0}%"></i></div><span><b>${f(r.a[i])}</b> <span class="mut">/ ${f(r.b[i])}</span></span></div>`).join('')}
const cols=(a,l)=>{const m=Math.max(1,...a.map(x=>x[1]));return`<div class="cols">${a.map((x,i)=>`<div><b>${f(x[1])}</b><i class="${l&&i==a.length-1?'l':''}" style="height:${x[1]/m*76}%"></i><span class="t">${x[0]}</span></div>`).join('')}</div>`};
function halaman(r){cur=r;const kk=Math.max(0,r.B-r.A),l=D.filter(x=>x.kl==r.kl&&(r.kl!='Kabupaten/Kota'||x.p==r.p)&&x.B&&!noB(x)),q=[...l].sort((a,b)=>b.A/b.B-a.A/a.B),rk=q.indexOf(r)+1,kel=r.kl=='Kabupaten/Kota'?'kabupaten/kota di '+r.p:r.kl;
 $('instansi').innerHTML=`<div class="crumb"><button data-kembali>← ${back=='beranda'?(mode?'Kembali ke peta':'Kembali ke daftar'):'Semua instansi'}</button></div>
 <div class="hero"><div><h1>${esc(r.n)}</h1><span class="tag">${esc(r.kl)}${r.kl=='Kabupaten/Kota'?', '+esc(r.p):''}</span> <span class="tag ${r.s?'ok':''}">${r.s?'Ada rekomendasi'+(r.t?' '+r.t:''):r.B?'Belum ada rekomendasi':'Belum ada angka kebutuhan'}</span></div>
 <div><div class="big"><b>${r.B&&!noB(r)?pc(r.A,r.B):'–'}</b><span class="mut">${noB(r)?'Belum ada data BKN':'keterisian'}</span></div><div style="margin:14px 0">${bar(noB(r)?0:r.A,r.B)}</div>${tri({b:r.B,a:r.A})}</div></div>
 <div class="g"><div class="card s7"><h2>Arsiparis dan kebutuhan per jenjang</h2>${jenjang(r)}</div>
 <div class="card s5"><h2>Pegawai</h2>${r.pn+r.pk?`<div class="kv"><span>PNS</span><b>${f(r.pn)}</b></div><div class="kv"><span>PPPK</span><b>${f(r.pk)}</b></div><div class="kv"><span>Rata-rata usia</span><b>${String(r.u).replace('.',',')} tahun</b></div><h2 style="margin:18px 0 6px">Perkiraan pensiun: ${f(sum(r.pe))} orang</h2>${sum(r.pe)?cols(r.pe.map((v,i)=>[INFO.profil.tahun+i,v])):'<p class="mut">Tidak ada yang mencapai batas usia pensiun sampai '+(INFO.profil.tahun+5)+'.</p>'}<p class="mut" style="margin-top:16px;font-size:14px">Data arsiparis per ${esc(INFO.profil.periode)}</p>`:'<p class="mut">Tidak ada arsiparis tercatat pada data BKN '+esc(INFO.bkn)+'.</p>'}</div>
 <div class="card s7"><h2>Posisi di antara ${esc(kel)}</h2>${rk?`<p>Peringkat <b>${rk}</b> dari ${l.length} menurut keterisian</p><div class="strip">${l.map(x=>`<button class="${x==r?'me':''}" data-i="${x.i}" data-t="${x.i}" aria-label="${esc(x.n)}" style="left:${Math.min(100,x.A/x.B*100)}%"></button>`).join('')}<span style="left:0">0%</span><span style="right:0">100% atau lebih</span></div>`:'<p class="mut">Belum bisa dibandingkan karena datanya belum lengkap.</p>'}</div>
 <div class="card s5"><h2>Pengawasan dan rekomendasi</h2><div class="kv"><span>Nilai hasil pengawasan 2025</span><b>${r.h?String(r.h[0]).replace('.',',')+' ('+esc(r.h[1])+')':r.kl=='Kabupaten/Kota'?'Belum dimuat':'Tidak ada'}</b></div><div class="kv"><span>${r.s?'Rekomendasi':'Dasar angka'}</span><b style="font-weight:600">${esc(r.k)||'–'}</b></div></div></div>`}
let fk='Semua',fq='',mx=60;
function direktori(){cur=null;$('instansi').innerHTML=`<div style="padding-top:18px"><h1>Instansi</h1></div><div class="fil"><input id="dq" placeholder="Saring nama" aria-label="Saring nama" value="${esc(fq)}">${['Semua',...KL].map(k=>`<button data-k="${k}" aria-pressed="${k==fk}">${k}</button>`).join('')}</div><p class="mut" id="dn"></p><div class="dir" id="dl"></div><p style="padding:18px 0"><button class="pri" id="dm">Tampilkan lagi</button></p>`;isi()}
function isi(){const l=D.filter(r=>(fk=='Semua'||r.kl==fk)&&(r.n+' '+(r.p||'')).toLowerCase().includes(fq.toLowerCase())).sort((a,b)=>b.B-a.B);$('dn').textContent=f(l.length)+' instansi, urut kebutuhan terbesar';$('dl').innerHTML=l.slice(0,mx).map(r=>row(r)).join('');$('dm').hidden=l.length<=mx}
$('layanan').innerHTML=`<div style="padding:18px 0 20px"><h1>Layanan</h1></div><div class="g">${[["Penghitungan JFA", "Hitung kebutuhan arsiparis menurut beban kerja, lalu kirim ke ANRI.", "dashboard.html#kalkulator"], ["Rekomendasi kebutuhan", "Rekomendasi ANRI per kluster, provinsi, dan jenjang.", "dashboard.html"], ["Data BKN", "Arsiparis per instansi dan jenjang dari periode ke periode.", "dashboard.html#bkn"], ["Sertifikasi", "Jadwal, persyaratan, dan data sertifikasi 2021–2026.", "dashboard.html#sertifikasi"], ["Pengawasan", "Nilai hasil pengawasan dan tingkat digitalisasi arsip.", "dashboard.html#pengawasan"], ["Standar kompetensi", "Standar kompetensi teknis per jenjang.", "dashboard.html#kompetensi"], ["Kelola data", "Impor data BKN dan rekomendasi, khusus admin.", "dashboard.html"], ["Tentang ekatra", "Sumber data dan dasar hukum.", "tentang.html"]].map(x=>`<a class="card s4" href="${x[2]}"><h2 style="margin-bottom:6px">${x[0]}</h2><p class="mut">${x[1]}</p></a>`).join('')}</div>`;

function go(v,r){document.body.classList.toggle('im',v=='beranda');$('tip').style.opacity=0;document.querySelectorAll('.v').forEach(e=>e.hidden=e.id!=v);document.querySelectorAll('nav button').forEach(b=>b.dataset.go==v?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));if(v=='instansi')r?halaman(r):direktori();if(v!='instansi')cur=null;catat(v=='beranda'?alamatBeranda():v=='instansi'?(r?'instansi/'+r.slug:'instansi'):v);scrollTo(0,0);if(!tanpa&&$(v).animate&&!matchMedia('(prefers-reduced-motion:reduce)').matches)$(v).animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:320,easing:'cubic-bezier(.22,1,.36,1)'})}
const buka=i=>{back=$('beranda').hidden?back:'beranda';if(!$('instansi').hidden&&!cur)back='instansi';go('instansi',D[i])};

let hi=0,H=[];
function cari(){const q=$('q').value.trim().toLowerCase(),w=q.split(/\s+/);const sk=n=>{n=n.toLowerCase();return w.every(x=>n.includes(x))?(n.startsWith(q)?0:n.includes(' '+q)?1:2):9};
 H=q?[...ME.map(m=>({n:m[1],k:'Menu',s:sk(m[1]),g:()=>luar(m[0])?location.href=m[0]:go(m[0])})),...Object.keys(PV).map(p=>({n:p,k:'Buka di peta',s:sk(p),g:()=>{go('beranda');ganti(1);ke(p)}})),...D.map(r=>({n:r.n,k:r.B&&!noB(r)?pc(r.A,r.B)+' terisi':r.kl,s:sk(r.n),g:()=>buka(r.i)}))].filter(x=>x.s<9).sort((a,b)=>a.s-b.s||a.n.length-b.n.length).slice(0,30):['Kabupaten Nunukan','Kementerian Agama','Arsip Nasional Republik Indonesia'].map(n=>D.find(r=>r.n.startsWith(n))).filter(Boolean).map(r=>({n:r.n,k:r.kl,g:()=>buka(r.i)})).concat(ME.map(m=>({n:m[1],k:'Menu',g:()=>luar(m[0])?location.href=m[0]:go(m[0])})));
 hi=0;tulis()}
function tulis(){$('hs').innerHTML=H.map((h,i)=>`<button class="row ${i==hi?'hi':''}" data-h="${i}"><b>${esc(h.n)}</b><em>${h.k}</em></button>`).join('')||'<p class="mut" style="padding:14px">Tidak ditemukan.</p>';$('hs').querySelector('.hi')?.scrollIntoView({block:'nearest'})}
const palet=()=>{if($('pal').open)return;$('q').value='';cari();$('pal').showModal();$('q').focus()};
const pilih=i=>{const h=H[i];if(h){$('pal').close();h.g()}};

let SL=[],si=0;
function slide(){const n=tot(D),nums=t=>`<div class="nums"><div><b>${f(t.b)}</b><span>Kebutuhan</span></div><div><b>${f(t.a)}</b><span>Arsiparis</span></div><div><b>${f(Math.max(0,t.b-t.a))}</b><span>Kekurangan</span></div></div>`,sv=x=>`<svg class="map" viewBox="0 -62 1000 516">${x}</svg>`,dd=tot(D.filter(r=>r.d)),pp=tot(D.filter(r=>!r.d)),J={b:JN.map((_,i)=>sum(D.map(r=>r.b[i]))),a:JN.map((_,i)=>sum(D.map(r=>r.a[i])))};
 SL=[()=>`<h1>Keterisian arsiparis nasional</h1><div class="mid"><div class="huge">${pc(n.a,n.b)}</div>${nums(n)}</div>`,()=>`<h1>Daerah terisi ${pc(dd.a,dd.b)}</h1>${sv(petaSVG())}${nums(dd)}`,()=>`<h1>Pusat terisi ${pc(pp.a,pp.b)}</h1><div class="mid" style="flex-direction:row;align-items:center;justify-content:flex-start;gap:6vw"><div style="width:min(56vh,38vw);flex:none">${donat()}</div><div style="flex:1">${kls().map(k=>`<div style="padding:1.3vh 0;font-size:clamp(15px,1.7vw,28px)"><div style="display:flex;justify-content:space-between;font-weight:700;margin-bottom:.7vh"><span>${esc(k.k)}</span><span>${pc(k.a,k.b)}</span></div>${bar(k.a,k.b)}</div>`).join('')}</div></div>${nums(pp)}`,()=>`<h1>Arsiparis dan kebutuhan per jenjang</h1><div class="mid" style="gap:0">${jenjang(J)}</div>`,()=>`<h1>Jumlah arsiparis, 2015 sampai ${esc(INFO.bkn)}</h1>${cols(TR,1)}`];
 if(cur){const r=cur;SL.unshift(()=>`<h1>${esc(r.n)}</h1><div class="mid"><div class="huge">${r.B&&!noB(r)?pc(r.A,r.B):'–'}</div>${nums({b:r.B,a:r.A})}</div>`,()=>`<h1>${esc(r.n)}, per jenjang</h1><div class="mid" style="gap:0">${jenjang(r)}</div>`)}
 si=0;tampil();$('show').showModal();$('show').requestFullscreen?.().catch(()=>{})}
function tampil(){$('sl').innerHTML=SL[si]();requestAnimationFrame(()=>{const m=$('sl').querySelector('svg.map');if(m)nama(m,1)});$('sn').innerHTML=`${si+1} / ${SL.length}<i style="font-style:normal"> · Data BKN ${esc(INFO.bkn)}${INFO.butuh?', kebutuhan per '+esc(INFO.butuh):''}</i>`;$('sl').animate?.([{opacity:0,transform:'translateX(24px)'},{opacity:1,transform:'none'}],{duration:380,easing:'cubic-bezier(.22,1,.36,1)'})}
const geser=d=>{si=Math.max(0,Math.min(SL.length-1,si+d));tampil()};
$('present').onclick=slide;$('pv').onclick=()=>geser(-1);$('nx').onclick=()=>geser(1);$('ex').onclick=()=>$('show').close();$('show').addEventListener('close',()=>{if(document.fullscreenElement)document.exitFullscreen()});

document.addEventListener('click',e=>{const t=e.target.closest('[data-go],[data-m],[data-i],[data-f],[data-p],[data-b],[data-s],[data-kl],[data-u],[data-k],[data-h],[data-kembali]');if(e.target==$('pal'))$('pal').close();if(!t||t.closest('#show'))return;const d=t.dataset;
 if(d.go){back='beranda';go(d.go)}else if(d.m)ganti(+d.m);else if(d.i)buka(d.i);else if(geserPeta)return;else if(d.s){sorot=sorot==d.s?null:d.s;legenda()}else if(d.f||d.p)ke(d.f||d.p);else if(d.kl){kg=kg==d.kl?'':d.kl;dinding()}else if(d.u){ur=d.u;dinding()}else if(d.b){t.classList.contains('kt')?bukaKartu(t):buka(d.b)}else if(d.k){fk=d.k;mx=60;document.querySelectorAll('.fil button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k==fk));isi()}else if(d.h)pilih(+d.h);else back!='beranda'?go('instansi'):!mode&&asal?tutupKartu():go('beranda')});
document.addEventListener('input',e=>{if(e.target.id=='dq'){fq=e.target.value;mx=60;isi()}if(e.target.id=='q')cari();if(e.target.id=='cq'){cq=e.target.value;dinding()}});
document.addEventListener('click',e=>{if(e.target.id=='dm'){mx+=60;isi()}});
$('back').onclick=()=>ke(null);$('zi').onclick=()=>skala(1.7,500,CY,1);$('zo').onclick=()=>skala(1/1.7,500,CY,1);
let geserPeta=0,jr=0;const pt=new Map(),SV=$('peta'),ks=e=>{const m=SV.getScreenCTM();return[(e.clientX-m.e)/m.a,(e.clientY-m.f)/m.d]};
SV.addEventListener('wheel',e=>{if(V.s==1&&e.deltaY>0)return;e.preventDefault();skala(Math.exp(-e.deltaY*.0022),...ks(e))},{passive:false});
SV.addEventListener('touchmove',e=>{if(V.s>1||e.touches.length>1)e.preventDefault()},{passive:false});
SV.addEventListener('pointerdown',e=>{pt.set(e.pointerId,ks(e));geserPeta=0;jr=0});
addEventListener('pointermove',e=>{if(!pt.has(e.pointerId))return;const a=pt.get(e.pointerId),b=ks(e);if(pt.size==2){const o=[...pt].find(x=>x[0]!=e.pointerId)[1],d=p=>Math.hypot(p[0]-o[0],p[1]-o[1]);skala(d(b)/d(a),(b[0]+o[0])/2,(b[1]+o[1])/2);geserPeta=1}else if(V.s>1){jr+=Math.hypot(b[0]-a[0],b[1]-a[1]);if(jr>4){geserPeta=1;SV.classList.add('drag');pasang({s:V.s,x:V.x+b[0]-a[0],y:V.y+b[1]-a[1]})}}pt.set(e.pointerId,b)});
for(const x of['pointerup','pointercancel'])addEventListener(x,e=>{pt.delete(e.pointerId);SV.classList.remove('drag');setTimeout(()=>geserPeta=0,30)});
const ro=new ResizeObserver(()=>D.length&&nama());ro.observe(SV);
$('cari').onclick=palet;
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()=='k'){e.preventDefault();return palet()}
 if($('pal').open){if(e.key=='ArrowDown'||e.key=='ArrowUp'){e.preventDefault();hi=(hi+(e.key=='ArrowDown'?1:-1)+H.length)%H.length;tulis()}if(e.key=='Enter'){e.preventDefault();pilih(hi)}}
 else if($('show').open){if(e.key=='ArrowRight'||e.key==' '||e.key=='PageDown'){e.preventDefault();geser(1)}if(e.key=='ArrowLeft'||e.key=='PageUp')geser(-1)}
 else if(e.key=='Escape'&&fokus&&!$('beranda').hidden)ke(null)});
document.addEventListener('pointermove',e=>{if(e.pointerType!='mouse')return;const q=e.target.closest?.('.map [data-p],.map [data-b],[data-t],#side .row'),T=$('tip');if(!q||pt.size){T.style.opacity=0;garis();return}const d=q.dataset;
 if(q.matches('#side .row')){T.style.opacity=0;garis(d.f?$('lp').querySelector(`[data-p="${CSS.escape(d.f)}"]`):$('lp').querySelector(`.w[data-b="${d.i}"]`));return}
 if(q.closest('#peta'))garis(q);const r=d.p?{n:d.p,A:PV[d.p].a,B:PV[d.p].b,d:1}:D[d.b||d.t],b=noB(r);
 T.innerHTML=`<b>${esc(r.n)}</b><strong>${r.B&&!b?pc(r.A,r.B):'–'}</strong>${bar(b?0:r.A,r.B)}<span class="mut">${b?`Belum ada data BKN. Kebutuhan ${f(r.B)}`:r.B?`${f(r.A)} dari ${f(r.B)}, kurang ${f(Math.max(0,r.B-r.A))}`:'Belum ada angka kebutuhan'}</span>`;
 T.style.opacity=1;const w=264,h=T.offsetHeight;T.style.transform=`translate(${e.clientX+20+w>innerWidth?e.clientX-w-20:e.clientX+20}px,${Math.min(innerHeight-h-10,Math.max(10,e.clientY-h/2))}px)`});

document.body.classList.add('awal');(function tunggu(n){const w=document.querySelectorAll('.map .w');if(!w.length&&n<300)return requestAnimationFrame(()=>tunggu(n+1));const b=[...w].map(x=>x.getBoundingClientRect().left),a=Math.min(...b),z=Math.max(...b)-a||1;w.forEach((x,i)=>x.style.setProperty('--d',((b[i]-a)/z*1.1).toFixed(2)+'s'));setTimeout(()=>document.body.classList.remove('awal'),3200)})(0);
$('side').innerHTML='<p class="mut">Memuat data…</p>';
function mulai(){EKATRA_DATA.muat().then(x=>{D=x.D;INFO=x;TR[TR.length-1]=[x.bkn.replace(/^(\w{3})\w*/,'$1'),sum(D.map(r=>r.A))];PP=x.peta.filter(p=>p.t=='p');PK=x.peta.filter(p=>p.t=='k');PP.forEach(p=>{PV[p.n]=tot(D.filter(r=>r.d&&r.p==p.n))});draw();rute();nama()}).catch(e=>{console.error(e);$('side').innerHTML='<div class="gagal"><p>Data gagal dimuat. Periksa koneksi internet.</p><button id="ulang">Muat ulang</button></div>';$('ulang').onclick=()=>{$('side').innerHTML='<p class="mut">Memuat data…</p>';mulai()}})}
mulai();
}
