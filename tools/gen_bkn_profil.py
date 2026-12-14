# Membuat assets/data_bkn_profil.js dari CSV data BKN per arsiparis (triwulanan).
# Pakai: python3 tools/gen_bkn_profil.py Backup.csv assets/data_bkn_profil.js [YYYY-MM-DD tanggal data]
# Disimpan per arsiparis dalam bentuk kolom ringkas, tanpa nama/NIP/UNOR/jurusan persis/tanggal lengkap.
import pandas as pd,json,re,sys
SRC=sys.argv[1]; OUT=sys.argv[2]
d=pd.read_csv(SRC,sep=';',encoding='utf-8-sig',dtype=str).fillna('-')
src=d['Sumber'].mode()[0]
if len(sys.argv)>3: REF=pd.Timestamp(sys.argv[3])  # tanggal penarikan data sebenarnya
else:
    m=re.search(r'(\d{4})(\d{2})',src); REF=pd.Timestamp(int(m.group(1)),int(m.group(2)),1)+pd.offsets.MonthEnd(0)
Y,M=REF.year,REF.month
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
 ('Manajemen dan ekonomi',r'MANAJ|EKONOMI|BISNIS|NIAGA|PERBANKAN|KEUANGAN|PAJAK|PERPAJAKAN|PEMASARAN|KOPERASI'),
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
KED={'Tugas Belajar':0,'CLTN':1,'Pemberhentian Sementara':3}
dt=lambda c:pd.to_datetime(d[c],format='%d/%m/%Y',errors='coerce')
cp,jb,gl=dt('TMT CPNS'),dt('TMT Jabatan'),dt('TMT Golongan')
yrs=lambda s:((REF-s).dt.days/365.25)
mk,lj,lg=yrs(cp),yrs(jb),yrs(gl)
usia=pd.to_numeric(d['Usia'],errors='coerce') if 'Usia' in d.columns else None
inst=sorted(d['Instansi Kerja'].unique()); ix={n:i for i,n in enumerate(inst)}
C={k:[] for k in ['i','j','p','u','yc','yj','g','t','r','mk','lj','lg','k']}
n10=lambda v:-1 if pd.isna(v) else int(round(max(v,0)*10))
for i,r in d.iterrows():
    kh=r['Kedudukan Hukum']
    C['i'].append(ix[r['Instansi Kerja']]); C['j'].append(JEN.index(r['Jabatan'])); C['p'].append(1 if 'PPPK' in kh else 0)
    C['u'].append(-1 if usia is None or pd.isna(usia[i]) else int(usia[i]))
    C['yc'].append(-1 if pd.isna(cp[i]) else int(cp[i].year)); C['yj'].append(-1 if pd.isna(jb[i]) else int(jb[i].year))
    C['g'].append(GOL.index(r['Golongan']) if r['Golongan'] in GOL else -1)
    t=tp(r['Tingkat Pendidikan']); C['t'].append(t); C['r'].append(rumpun(r['Pendidikan'],t))
    C['mk'].append(n10(mk[i])); C['lj'].append(n10(lj[i])); C['lg'].append(n10(lg[i]))
    C['k'].append(-1 if kh in ('Aktif','PPPK Aktif') else (2 if 'hukuman' in kh.lower() else KED.get(kh,2)))
meta={'sumber':src,'periode':f'{REF.day} {BL[M-1]} {Y}','tahun':Y,'acuan_label':f'{REF.day} {BL[M-1]} {Y}','jumlah':len(d),'usia':usia is not None,
 'jenjang':[j.replace('Arsiparis ','') for j in JEN],'gol':['II','III','IV','VI','VII','IX','X','XI'],'tp':TP,'rp':RNAMES,
 'kl':['Tugas belajar','CLTN','Hukuman disiplin','Pemberhentian sementara'],'bup':[58,58,58,58,58,60,65]}
js=('/* Data BKN per arsiparis '+meta['periode']+' ('+src+'), tanpa nama, NIP, unit kerja, jurusan persis, dan tanggal lengkap.\n'
    ' * Kolom: i instansi, j jenjang, p PPPK, u usia, yc tahun TMT CPNS, yj tahun TMT jabatan, g golongan, t tingkat pendidikan,\n'
    ' * r rumpun jurusan, mk/lj/lg masa kerja/lama di jenjang/lama di golongan (x10 tahun), k kedudukan khusus. */\n'
    'window.BKN_PROFIL = '+json.dumps({'meta':meta,'inst':inst,'c':C},ensure_ascii=False,separators=(',',':'))+';\n')
open(OUT,'w').write(js); print(len(d),'baris',len(js)//1024,'KB')
