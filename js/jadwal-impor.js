/* Impor jadwal dari Excel (admin). Jenis: Doa Lingkungan, Tugas ..., Latihan Koor. */
const JIH={jenis:['jenis'],tanggal:['tanggal','tgl'],jam:['jam','jammisa','waktu','misa','waktumisa'],tuan:['tuanrumah','tuanrumahkepalakeluarga','tuanrumahkeluarga'],lokasi:['lokasi','tempat'],petugas:['petugas','dirigen','pengisi','dirigenpengisi'],catatan:['catatan','keterangan']};
let JIR=[];
const hn=h=>String(h).toLowerCase().replace(/[^a-z]/g,''),kn=s=>String(s||'').trim().toLowerCase().replace(/\s+/g,' ');
API.jadwalImpor=async rows=>{for(let i=0;i<rows.length;i+=200)ck(await sb.from('jadwal').insert(rows.slice(i,i+200)));return rows.length};
function jadJenis(v){v=kn(v);if(!v)return '';const ex=JN.find(n=>n.toLowerCase()===v);if(ex)return ex;const c=JN.filter(n=>n.toLowerCase().includes(v));return c.length===1?c[0]:''}
function jadTgl(v){if(v instanceof Date){const d=new Date(v.getTime()+12*36e5);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
  if(typeof v==='number'&&v>20000){const d=new Date(Math.round((v-25569)*864e5));return d.getUTCFullYear()+'-'+pad(d.getUTCMonth()+1)+'-'+pad(d.getUTCDate())}
  v=String(v||'').trim();if(/^\d{4}-\d{2}-\d{2}$/.test(v))return v;const m=v.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/);return m?m[3]+'-'+pad(m[2])+'-'+pad(m[1]):''}
function jadJam(v){if(typeof v==='number'&&v>0&&v<1){const mnt=Math.round(v*1440);return pad(Math.floor(mnt/60))+'.'+pad(mnt%60)}return String(v==null?'':v).trim()}
function jadImpor(){if(!$('dJadImp'))document.body.insertAdjacentHTML('beforeend',`<dialog id="dJadImp" class="wide"><form method="dialog" onsubmit="return false"><h3 style="margin-top:0">Impor jadwal dari Excel</h3>
  <p style="margin:0 0 10px;color:var(--mute);font-size:14px">1. Unduh template dan isi jadwalnya (hapus baris contoh). 2. Pilih file Excel. 3. Periksa pratinjau lalu impor.</p>
  <div class="row"><button type="button" class="alt" onclick="tplJadwal()">Unduh template Excel</button><input type="file" id="ji_file" accept=".xlsx,.xls" onchange="bacaJad(this.files[0])"></div>
  <div id="ji_out" style="margin-top:14px"></div><div class="row" style="margin-top:14px"><button type="button" class="alt" onclick="dJadImp.close()">Tutup</button></div></form></dialog>`);
  $('ji_out').innerHTML='';$('ji_file').value='';JIR=[];$('dJadImp').showModal()}
function tplJadwal(){const l=document.createElement('a');l.href='assets/template-impor-jadwal.xlsx';l.download='template-impor-jadwal.xlsx';l.click()}
function bacaJad(f){if(!f)return;if(typeof XLSX==='undefined'){msg('Pustaka Excel gagal dimuat. Muat ulang halaman.');return}
  const r=new FileReader();r.onload=e=>{try{const wb=XLSX.read(e.target.result,{type:'array',raw:true}),raw=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{defval:'',raw:true});
    const col=o=>{const m={};Object.keys(o).forEach(k=>{const n=hn(k);for(const c in JIH)if(JIH[c].includes(n))m[c]=k});return m};
    const rows=[],err=[],seen=new Set((D.jadwal||[]).map(j=>[j.jenis,j.tanggal,j.jam,j.tuan_rumah,j.petugas].map(kn).join('|')));let dup=0;
    raw.forEach((o,i)=>{const m=col(o),g=c=>m[c]===undefined?'':o[m[c]],bar='Baris '+(i+2)+': ';
      if(!Object.values(o).some(v=>String(v).trim()))return;
      const jn=jadJenis(g('jenis')),tg=jadTgl(g('tanggal'));
      if(!jn){err.push(bar+'jenis tidak dikenali ("'+g('jenis')+'"), dilewati');return}
      if(!tg){err.push(bar+'tanggal tidak valid ("'+g('tanggal')+'"), dilewati');return}
      let kid=null,tuan=String(g('tuan')||'').trim(),lok=String(g('lokasi')||'').trim();
      if(jn==='Doa Lingkungan'&&tuan){let c=D.keluarga.filter(k=>kn(k['Kepala Keluarga'])===kn(tuan));if(!c.length&&kn(tuan).length>=4)c=D.keluarga.filter(k=>kn(k['Kepala Keluarga']).includes(kn(tuan)));
        if(c.length===1){kid=c[0].ID;tuan=c[0]['Kepala Keluarga'];if(!lok)lok=c[0].Alamat||''}else err.push(bar+'keluarga "'+tuan+'" '+(c.length?'cocok dengan lebih dari satu':'tidak ditemukan')+', disimpan sebagai teks')}
      else if(jn==='Doa Lingkungan'&&!tuan)err.push(bar+'tuan rumah kosong');
      const row={jenis:jn,tanggal:tg,jam:jadJam(g('jam')),id_keluarga:kid,tuan_rumah:jn==='Doa Lingkungan'?tuan:'',lokasi:lok,petugas:jn==='Doa Lingkungan'?'':String(g('petugas')||'').trim(),catatan:String(g('catatan')||'').trim()};
      const key=[row.jenis,row.tanggal,row.jam,row.tuan_rumah,row.petugas].map(kn).join('|');if(seen.has(key)){dup++;return}seen.add(key);rows.push(row)});
    JIR=rows;const cnt={};rows.forEach(x=>cnt[x.jenis]=(cnt[x.jenis]||0)+1);
    $('ji_out').innerHTML=(rows.length?`<p><b>${rows.length}</b> jadwal siap diimpor${dup?`, ${dup} sudah ada (dilewati)`:''}.</p><div class="jp" style="margin:0 0 10px">${Object.keys(cnt).map(k=>`<span>${esc(k)}: ${cnt[k]}</span>`).join('')}</div>
    <div class="tw"><table class="rs"><tr><th>Jenis</th><th>Tanggal</th><th>Jam</th><th>Tuan rumah / petugas</th><th>Lokasi</th></tr>${rows.slice(0,8).map(x=>`<tr><td data-l="Jenis">${esc(x.jenis)}</td><td data-l="Tanggal">${esc(fmtH(x.tanggal))}</td><td data-l="Jam">${esc(x.jam)}</td><td data-l="Tuan rumah / petugas">${esc(x.tuan_rumah||x.petugas)}</td><td data-l="Lokasi">${esc(x.lokasi)}</td></tr>`).join('')}</table></div>
    <p class="sub2">Menampilkan 8 baris pertama. Pastikan baris contoh sudah dihapus.</p><button type="button" onclick="jalankanJad()">Impor ${rows.length} jadwal</button>`:'<div class="empty">Tidak ada jadwal yang bisa diimpor. Pastikan judul kolom sama dengan template.</div>')+
    (err.length?`<div class="warnbar" style="margin-top:12px"><b>${err.length} catatan:</b><ul style="margin:6px 0 0;padding-left:18px">${err.slice(0,10).map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`:'')}
    catch(x){msg('File tidak dapat dibaca: '+x.message)}};r.readAsArrayBuffer(f)}
function jalankanJad(){call('jadwalImpor',[JIR],n=>{$('dJadImp').close();msg(n+' jadwal diimpor');JIR=[];load()})}
