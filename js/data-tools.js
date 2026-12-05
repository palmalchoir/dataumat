/* Alat admin: cadangan lengkap (Excel) dan perapian isian data. */
const STDR=['Milik sendiri','Kontrak/Sewa','Kos','Menumpang'];
const RAPI={
  'Pendidikan':{col:'pendidikan',tb:'anggota',std:OPT.a_pend,def:'',rules:[[/S3|STRATA III|DOKTOR/,'S3'],[/S2|STRATA II(?!I)|MAGISTER/,'S2'],[/D4|S1|STRATA I(?!I)|DIPLOMA IV|SARJANA/,'D4/S1'],[/D1|D2|D3|DIPLOMA I|AKADEMI/,'D1-D3'],[/SLTA|SMA|SMK|ALIYAH/,'SMA/SMK'],[/SLTP|SMP|MTS/,'SMP'],[/TK|PAUD/,'TK/PAUD'],[/TIDAK|BELUM/,'Belum sekolah'],[/\bSD\b|SEKOLAH DASAR/,'SD']]},
  'Status Pekerjaan':{col:'status_pekerjaan',tb:'anggota',std:OPT.a_kerja,def:'Bekerja',rules:[[/PELAJAR|MAHASISWA/,'Pelajar/Mahasiswa'],[/RUMAH TANGGA|IRT/,'Ibu rumah tangga'],[/PENSIUN/,'Pensiunan'],[/BELUM|TIDAK BEKERJA|TIDAK ADA/,'Tidak bekerja'],[/MENCARI|PENGANGGUR/,'Mencari kerja'],[/WIRASWASTA|PEDAGANG|BERDAGANG/,'Wiraswasta']]},
  'Hubungan':{col:'hubungan',tb:'anggota',std:OPT.a_hub,def:'Lainnya',rules:[[/KEPALA/,'Kepala Keluarga'],[/ISTRI/,'Istri'],[/SUAMI/,'Suami'],[/ANAK/,'Anak'],[/MENANTU/,'Menantu'],[/CUCU/,'Cucu'],[/ORANG ?TUA|MERTUA|AYAH|IBU/,'Orang Tua'],[/SAUDARA|KAKAK|ADIK|FAMILI/,'Saudara']]},
  'Jenis Kelamin':{col:'jenis_kelamin',tb:'anggota',std:['Laki-laki','Perempuan'],def:'',rules:[[/PEREMPUAN|WANITA|^P$/,'Perempuan'],[/LAKI|PRIA|^L$/,'Laki-laki']]},
  'Status Rumah':{col:'status_rumah',tb:'keluarga',std:STDR,def:'',rules:[[/MILIK/,'Milik sendiri'],[/KONTRAK|SEWA/,'Kontrak/Sewa'],[/KOS/,'Kos'],[/NUMPANG|DINAS/,'Menumpang']]}
};
let RP=[];
const rapiSaran=(f,v)=>{const u=v.toUpperCase();for(const r of RAPI[f].rules)if(r[0].test(u))return r[1];return RAPI[f].def};
function rapiScan(){const out=[];Object.keys(RAPI).forEach(f=>{const R=RAPI[f],cnt={};(R.tb==='keluarga'?D.keluarga:D.anggota).forEach(x=>{const v=x[f];if(v&&!R.std.includes(v))cnt[v]=(cnt[v]||0)+1});
  Object.keys(cnt).forEach(v=>out.push({f:f,v:v,n:cnt[v],s:rapiSaran(f,v)}))});return out}
function rapiCek(){RP=rapiScan();const b=$('rapi_out');
  if(!RP.length){b.innerHTML='<div class="warnbar" style="background:#e3f3ea;border-color:#bfe0cc;color:#1b6b3a">Semua isian sudah sesuai daftar standar. Tidak ada yang perlu dirapikan.</div>';return}
  b.innerHTML=`<div class="tw"><table class="rs"><tr><th>Isian</th><th>Nilai sekarang</th><th>Jumlah</th><th>Ubah menjadi</th></tr>`+RP.map((r,i)=>`<tr><td data-l="Isian">${r.f}</td><td data-l="Nilai sekarang"><b>${esc(r.v)}</b></td><td data-l="Jumlah">${r.n}</td><td data-l="Ubah menjadi"><select id="rp${i}"><option value="">(biarkan)</option>${RAPI[r.f].std.map(o=>`<option${o===r.s?' selected':''}>${o}</option>`).join('')}</select></td></tr>`).join('')+
  `</table></div><p class="sub2">Untuk Status Pekerjaan, teks lama dipindah ke Pekerjaan/Instansi jika statusnya Bekerja atau Wiraswasta. Perubahan tercatat di Riwayat.</p><button onclick="rapiTerap()">Terapkan perubahan</button>`}
function rapiTerap(){const ops=RP.map((r,i)=>({f:r.f,from:r.v,to:$('rp'+i).value})).filter(o=>o.to);if(!ops.length){msg('Belum ada yang dipilih');return}
  if(confirm('Terapkan '+ops.length+' perubahan?'))call('rapikan',[ops],()=>{msg('Data dirapikan');$('rapi_out').innerHTML='';load()})}
API.rapikan=async ops=>{for(const o of ops){const R=RAPI[o.f];
  if(o.f==='Status Pekerjaan'&&['Bekerja','Wiraswasta'].includes(o.to))ck(await sb.from('anggota').update({jenis_pekerjaan:o.from}).eq('status_pekerjaan',o.from).eq('jenis_pekerjaan',''));
  ck(await sb.from(R.tb).update({[R.col]:o.to}).eq(R.col,o.from))}};
function xlsxBackup(){if(typeof XLSX==='undefined'){msg('Pustaka Excel gagal dimuat. Muat ulang halaman.');return}
  const wb=XLSX.utils.book_new(),add=(n,h,rows)=>XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([h].concat(rows)),n),km={};D.keluarga.forEach(k=>km[k.ID]=k['Kepala Keluarga']);
  add('Keluarga',MK.map(x=>x[0]),D.keluarga.map(k=>MK.map(x=>k[x[0]])));add('Anggota',MA.map(x=>x[0]).concat('Kepala Keluarga'),D.anggota.map(a=>MA.map(x=>a[x[0]]).concat(km[a['ID Keluarga']]||'')));
  add('Jadwal',['Jenis','Tanggal','Jam','Tuan rumah','Lokasi','Petugas','Catatan'],(D.jadwal||[]).map(j=>[j.jenis,j.tanggal,j.jam,j.tuan_rumah,j.lokasi,j.petugas,j.catatan]));
  add('Kunjungan',['Tanggal','Keluarga','Petugas','Catatan'],(D.kunj||[]).map(v=>[v.tanggal,km[v.id_keluarga]||'',v.petugas,v.catatan]));
  const t=hariIni(),l=document.createElement('a');l.href=URL.createObjectURL(new Blob([XLSX.write(wb,{bookType:'xlsx',type:'array'})],{type:'application/octet-stream'}));l.download='cadangan-umat-'+t+'.xlsx';l.click();
  try{localStorage.setItem('umat_cadangan',fmtH(t))}catch(e){}msg('Cadangan diunduh');renderImp()}
function toolsHtml(){let t='';try{t=localStorage.getItem('umat_cadangan')||''}catch(e){}
  return `<div class="steps" style="margin-top:16px"><div class="step"><b>Cadangan data</b><p>Unduh seluruh data (keluarga, anggota, jadwal, kunjungan) dalam satu file Excel. Lakukan tiap bulan, karena paket gratis Supabase tidak punya backup otomatis.</p><button class="alt" onclick="xlsxBackup()">Unduh cadangan lengkap</button><span class="sub2">${t?'Terakhir diunduh: '+t:'Belum pernah diunduh dari perangkat ini'}</span></div>
  <div class="step" style="grid-column:1/-1"><b>Rapikan data</b><p>Periksa isian yang tidak sesuai daftar standar (misalnya SLTA/SMA atau MILIK KELUARGA) lalu samakan sekaligus.</p><button class="alt" onclick="rapiCek()">Periksa data</button><div id="rapi_out" style="width:100%;margin-top:10px"></div></div></div>`}
{const o=renderImp;renderImp=function(){o();$('imp').insertAdjacentHTML('beforeend',toolsHtml())}}
