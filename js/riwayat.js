/* Riwayat perubahan (audit): siapa mengubah apa dan kapan. Khusus admin. */
const LBLR={};MK.concat(MA).forEach(([a,b])=>LBLR[b]=a);
Object.assign(LBLR,{jenis:'Jenis',tanggal:'Tanggal',jam:'Jam',tuan_rumah:'Tuan rumah',lokasi:'Lokasi',petugas:'Petugas',role:'Peran',status:'Status',id_keluarga:'Keluarga'});
const TBL={keluarga:'Keluarga',anggota:'Anggota',jadwal:'Jadwal',kunjungan:'Kunjungan',profiles:'Akun'},AKS={INSERT:'Tambah',UPDATE:'Ubah',DELETE:'Hapus'};
let RL=[],RN=50,RT='',RQ='';
API.riwayatList=async()=>{const r=await sb.from('riwayat').select('*').order('waktu',{ascending:false}).limit(400);return r.error?[]:r.data};
const rwDiff=r=>{if(r.aksi!=='UPDATE')return '';const a=r.sebelum||{},b=r.sesudah||{};
  return Object.keys(b).filter(k=>!['created_at','id'].includes(k)&&JSON.stringify(a[k])!==JSON.stringify(b[k])).slice(0,6)
    .map(k=>`<li><b>${esc(LBLR[k]||k)}</b>: ${esc(a[k]??'')||'<i>kosong</i>'} → ${esc(b[k]??'')||'<i>kosong</i>'}</li>`).join('')};
function renderRiw(){const had=document.activeElement&&document.activeElement.id==='rq';
  const r=RL.filter(x=>(!RT||x.tabel===RT)&&(!RQ||((x.ringkasan||'')+' '+(x.email||'')).toLowerCase().includes(RQ)));
  $('riw').innerHTML=`<div class="jh"><div><h2>Riwayat perubahan</h2><p>${RL.length} catatan terakhir. Hanya admin yang bisa melihat.</p></div>
  <div class="row"><select class="msel" style="margin:0;padding:8px" onchange="RT=this.value;RN=50;renderRiw()"><option value="">Semua data</option>${Object.keys(TBL).map(k=>`<option value="${k}"${RT===k?' selected':''}>${TBL[k]}</option>`).join('')}</select>
  <input class="search" id="rq" style="width:220px;margin:0" placeholder="Cari nama atau email" value="${esc(RQ)}" oninput="RQ=this.value.toLowerCase();RN=50;renderRiw()"></div></div>
  ${r.length?r.slice(0,RN).map(x=>`<div class="rw"><div class="rw-t"><i class="bd rw-${x.aksi}">${AKS[x.aksi]||x.aksi}</i><b>${TBL[x.tabel]||esc(x.tabel)}</b><span>${esc(x.ringkasan)}</span></div>
  <div class="rw-m">${esc(x.email||'sistem / SQL Editor')} · ${new Date(x.waktu).toLocaleString('id-ID',{dateStyle:'medium',timeStyle:'short'})}</div>${rwDiff(x)?`<ul>${rwDiff(x)}</ul>`:''}</div>`).join('')+(r.length>RN?`<button class="alt" style="margin-top:8px" onclick="RN+=50;renderRiw()">Tampilkan lebih banyak</button>`:''):
  `<div class="jempty"><div>${IC.note}</div><b>Belum ada riwayat</b><p>Perubahan data akan tercatat di sini setelah tambahan-v3.sql dijalankan.</p></div>`}`;
  if(had){const e=$('rq');e.focus();e.setSelectionRange(e.value.length,e.value.length)}}
(()=>{const o=tab;tab=function(n){o(n);$('riw').style.display=n==9?'block':'none';$('t9').classList.toggle('on',n==9);
  if(n==9){$('ptitle').textContent='Riwayat perubahan';API.riwayatList().then(r=>{RL=r;renderRiw()})}}})();
