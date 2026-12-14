# Membuat assets/data_bkn_profil.js dari CSV data BKN per arsiparis (triwulanan).
# Pakai: python3 tools/gen_bkn_profil.py Backup.csv assets/data_bkn_profil.js
import pandas as pd,json,re,sys
SRC=sys.argv[1]; OUT=sys.argv[2]
d=pd.read_csv(SRC,sep=';',encoding='utf-8-sig',dtype=str).fillna('-')
src=d['Sumber'].mode()[0]; m=re.search(r'(\d{4})(\d{2})',src); Y,M=int(m.group(1)),int(m.group(2))
REF=pd.Timestamp(Y,M,1)+pd.offsets.MonthEnd(0)
BL=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember']
JEN=['Arsiparis Terampil','Arsiparis Mahir','Arsiparis Penyelia','Arsiparis Ahli Pertama','Arsiparis Ahli Muda','Arsiparis Ahli Madya','Arsiparis Ahli Utama']
TP=['SLTA','Diploma I/II','Diploma III','Diploma IV','S-1','S-2','S-3']
def tp(s):
    s=s.upper()
    if 'S-3' in s: return 6
    if 'S-2' in s: return 5
    if 'S-1' in s: return 4
    if 'DIPLOMA IV' in s: return 3
    if 'DIPLOMA III' in s: return 2
    if 'DIPLOMA I' in s: return 1
    return 0
GOL=['PNS Golongan 2','PNS Golongan 3','PNS Golongan 4','PPPK Golongan VI','PPPK Golongan VII','PPPK Golongan IX','PPPK Golongan X','PPPK Golongan XI']
RUMPUN=[('Kearsipan',r'ARSIP|REKAMAN INFORMASI'),('Perpustakaan dan informasi',r'PERPUSTAKAAN|DOKUMENTASI|ILMU INFORMASI'),('Akuntansi',r'AKUNTANSI'),('Hukum',r'HUKUM'),
 ('Komputer dan TI',r'INFORMATIKA|KOMPUTER|SISTEM INFORMASI|TEKNOLOGI INFORMASI'),('Pendidikan dan keguruan',r'PENDIDIKAN|PGSD|KEGURUAN|TARBIYAH|PG ?SD|PAUD'),
 ('Administrasi dan kesekretariatan',r'ADMINISTRASI|SEKRETAR|PERKANTORAN|PEMERINTAHAN|KEBIJAKAN|KEPEGAWAIAN|PRAJA'),
 ('Manajemen dan ekonomi',r'MANAJ|EKONOMI|BISNIS|NIAGA|PERBANKAN|KEUANGAN|PAJAK|PERPAJAKAN|PEMASARAN|MAGISTER MANAJEMEN|KOPERASI'),
 ('Agama',r'AGAMA|ISLAM|SYARI|DAKWAH|USHULUDDIN|TEOLOGI|KRISTEN|KATOLIK|HINDU|BUDDHA|TAFSIR|HADIS|QUR'),
 ('Kesehatan',r'KESEHATAN|KEPERAWATAN|KEBIDANAN|FARMASI|GIZI|KEDOKTERAN|ANALIS|RADIOLOGI|NERS|BIDAN|PERAWAT'),
 ('Teknik dan sains',r'TEKNIK|MATEMATIKA|FISIKA|KIMIA|BIOLOGI|STATISTI|ARSITEK|GEOGRAFI|PERTANIAN|AGRI|AGRO|KEHUTANAN|PERIKANAN|KELAUTAN|PETERNAKAN|SAINS|GEOLOGI|PLANOLOGI|LINGKUNGAN'),
 ('Sosial dan humaniora',r'SOSIO|KOMUNIKASI|PSIKOLOGI|POLITIK|HUBUNGAN INTERNASIONAL|SASTRA|BAHASA|SEJARAH|ANTROPOLOGI|KESEJAHTERAAN|PARIWISATA|SOSIAL|JURNALIS|HUMAS|SENI|DESAIN|FILSAFAT|KRIMINOLOGI')]
def rumpun(p,t):
    s=p.upper()
    for i,(n,r) in enumerate(RUMPUN):
        if re.search(r,s): return i
    return len(RUMPUN) if t==0 or re.search(r'KKNI|STRATA|^\W*(SLTA|SMA|SMU|SMK|STM|SMEA|MA|ALIYAH|UMUM|IPA|IPS)\b',s) or len(s)<8 else len(RUMPUN)+1
RNAMES=[r[0] for r in RUMPUN]+['SLTA dan umum','Lainnya']
def ked(s):
    if s=='PPPK Aktif': return 'pppk'
    if s=='Aktif': return 'pns'
    return 'lain'
KED_LAIN=['Tugas Belajar','CLTN','Hukuman disiplin','Pemberhentian Sementara']
def kedl(s): return 2 if 'hukuman' in s.lower() else (KED_LAIN.index(s) if s in KED_LAIN else 2)
dt=lambda c:pd.to_datetime(d[c],format='%d/%m/%Y',errors='coerce')
mk=(REF-dt('TMT CPNS')).dt.days/365.25; lj=(REF-dt('TMT Jabatan')).dt.days/365.25; lg=(REF-dt('TMT Golongan')).dt.days/365.25
thn=dt('TMT CPNS').dt.year
MKB=[1,3,5,10,20]; LJB=[2,4,6]
def b(v,edges):
    if pd.isna(v): return None
    for i,e in enumerate(edges):
        if v<e: return i
    return len(edges)
Y0=2016
USB=[25,30,35,40,45,50,55,60]
BUP={'Arsiparis Ahli Utama':65,'Arsiparis Ahli Madya':60}
usia=pd.to_numeric(d['Usia'],errors='coerce') if 'Usia' in d.columns else None
out={}
for i,r in d.iterrows():
    n=r['Instansi Kerja']; o=out.get(n)
    if not o:
        o=out[n]={'st':[0,0],'stj':[[0,0] for _ in JEN],'kl':[0]*4,'mk':[0]*6,'th':[0]*(2026-Y0+2),'lj':[[0]*4 for _ in JEN],'gol':[0]*8,'lgp':[0,0],'tp':[0]*7,'rp':[0]*len(RNAMES),'us':[[0,0] for _ in range(len(USB)+1)],'usj':[[0,0] for _ in JEN],'pj':[[0]*7 for _ in JEN]}
    kh=r['Kedudukan Hukum']; ki=1 if 'PPPK' in kh else 0; o['st'][ki]+=1
    if kh not in ('Aktif','PPPK Aktif'): o['kl'][kedl(kh)]+=1
    j=JEN.index(r['Jabatan']); o['stj'][j][ki]+=1
    x=b(mk[i],MKB)
    if x is not None: o['mk'][x]+=1
    t=thn[i]
    if not pd.isna(t): o['th'][0 if t<Y0 else int(t)-Y0+1]+=1
    x=b(lj[i],LJB)
    if x is not None: o['lj'][j][x]+=1
    if r['Golongan'] in GOL:
        g=GOL.index(r['Golongan']); o['gol'][g]+=1
        if g<3 and not pd.isna(lg[i]): o['lgp'][0 if lg[i]<4 else 1]+=1
    t=tp(r['Tingkat Pendidikan']); o['tp'][t]+=1
    o['rp'][rumpun(r['Pendidikan'],t)]+=1
    if usia is not None and not pd.isna(usia[i]):
        u=int(usia[i]); o['us'][b(u,USB)][ki]+=1; o['usj'][j][0]+=u; o['usj'][j][1]+=1
        sisa=BUP.get(r['Jabatan'],58)-u  # tahun menuju batas usia pensiun
        o['pj'][j][0 if sisa<=0 else (sisa if sisa<=5 else 6)]+=1
meta={'sumber':src,'periode':f'{BL[M-1]} {Y}','acuan':REF.strftime('%Y-%m-%d'),'acuan_label':f'{REF.day} {BL[M-1]} {Y}','jumlah':len(d),
 'jenjang':[j.replace('Arsiparis ','') for j in JEN],'mk':['< 1 th','1–3 th','3–5 th','5–10 th','10–20 th','≥ 20 th'],'th_awal':Y0,'th':['< '+str(Y0)]+[str(y) for y in range(Y0,2027)],
 'lj':['< 2 th','2–4 th','4–6 th','≥ 6 th'],'gol':['II','III','IV','VI','VII','IX','X','XI'],'tp':TP,'rp':RNAMES,'kl':['Tugas belajar','CLTN','Hukuman disiplin','Pemberhentian sementara'],'usia':usia is not None,'us':['< 25','25–29','30–34','35–39','40–44','45–49','50–54','55–59','≥ 60'],'bup':{'Ahli Utama':65,'Ahli Madya':60,'lainnya':58},'pj':[f'{Y} atau sudah lewat']+[str(Y+k) for k in range(1,6)]+['Lebih dari 5 tahun']}
js='/* Profil arsiparis dari data BKN per orang (tanpa nama/NIP), diagregasi per instansi.\n * Dibuat dengan gen.py dari '+src+'. Durasi dihitung terhadap '+meta['acuan_label']+'. */\nwindow.BKN_PROFIL = '+json.dumps({'meta':meta,'inst':out},ensure_ascii=False,separators=(',',':'))+';\n'
open(OUT,'w').write(js)
tot={k:sum(v['st'][i] for v in out.values()) for i,k in enumerate(['pns','pppk'])}; tot['kl']=[sum(v['kl'][i] for v in out.values()) for i in range(4)]
rp=[sum(v['rp'][i] for v in out.values()) for i in range(len(RNAMES))]
print(len(out),tot,len(js)//1024,'KB'); print(dict(zip(RNAMES,rp)))
