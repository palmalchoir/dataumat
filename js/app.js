
const OPT={
  a_hub:['Kepala Keluarga','Istri','Suami','Anak','Menantu','Cucu','Orang Tua','Saudara','Lainnya'],
  a_baptis:['Sudah dibaptis','Belum dibaptis','Katekumen'],
  a_pend:['Belum sekolah','TK/PAUD','SD','SMP','SMA/SMK','D1-D3','D4/S1','S2','S3'],
  a_kerja:['Bekerja','Wiraswasta','Tidak bekerja','Mencari kerja','Pelajar/Mahasiswa','Ibu rumah tangga','Pensiunan']
};
OPT.a_komuni=['Sudah','Belum'];OPT.a_krisma=['Sudah','Belum'];OPT.a_kawin=['Belum menikah','Menikah (sakramen)','Menikah (belum sakramen)','Cerai','Duda/Janda'];
const PEL=['OMK','Wanita Katolik','Koor','Lektor','Pemazmur','Prodiakon','Misdinar','Legio Maria','Pengurus Lingkungan','Lainnya'];
document.getElementById('a_pel').innerHTML=PEL.map(p=>`<label style="display:inline-flex;gap:5px;margin:4px 12px 0 0;align-items:center"><input type="checkbox" value="${p}" style="width:auto"> ${p}</label>`).join('');
Object.keys(OPT).forEach(id=>document.getElementById(id).innerHTML=OPT[id].map(o=>`<option>${o}</option>`).join(''));
const $=id=>document.getElementById(id);
let D={keluarga:[],anggota:[]},sel=null,editKel=null,editAng=null;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function msg(t){const m=$('msg');m.textContent=t;m.style.display='block';setTimeout(()=>m.style.display='none',2500)}
const sb=supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY);let ME=null,UL=[];
const MK=[['ID','id'],['No KK','no_kk'],['Kepala Keluarga','kepala_keluarga'],['Alamat','alamat'],['Tgl Pernikahan','tgl_pernikahan'],['Telepon','telepon'],['Status Rumah','status_rumah'],['Catatan','catatan']];
const MA=[['ID','id'],['ID Keluarga','id_keluarga'],['Nama','nama'],['Hubungan','hubungan'],['Jenis Kelamin','jenis_kelamin'],['Tgl Lahir','tgl_lahir'],['Status Baptis','status_baptis'],['Pendidikan','pendidikan'],['Status Pekerjaan','status_pekerjaan'],['Jenis Pekerjaan/Instansi','jenis_pekerjaan'],['Catatan','catatan'],['Komuni','komuni'],['Krisma','krisma'],['Status Perkawinan','status_perkawinan'],['Pelayanan','pelayanan'],['Status Anggota','status_anggota'],['Tgl Status','tgl_status']];
const fromDb=(M,r)=>{const o={};M.forEach(([a,b])=>o[a]=r[b]==null?'':String(r[b]));if(o['Status Anggota']==='')o['Status Anggota']='Aktif';return o};
const toDb=(M,o)=>{const r={};M.forEach(([a,b])=>{if(o[a]===undefined||(a==='ID'&&!o[a]))return;r[b]=(/^Tgl/.test(a)&&o[a]==='')?null:o[a]});return r};
const ck=r=>{if(r.error)throw new Error(r.error.message);return r.data};
async function semua(t){let o=[],i=0;for(;;){const r=ck(await sb.from(t).select('*').order('id').range(i,i+999));o=o.concat(r);if(r.length<1000)return o;i+=1000}}
async function simpan_(t,M,o){const r=toDb(M,o);if(o.ID){ck(await sb.from(t).update(r).eq('id',o.ID));return o.ID}return ck(await sb.from(t).insert(r).select('id').single()).id}
const API={
  async getData(){
    if(ME.role==='tamu'){const d=ck(await sb.rpc('data_tamu'));return{keluarga:d.keluarga.map(r=>fromDb(MK,r)),anggota:d.anggota.map(r=>{const o=fromDb(MA,r);o._usia=r.usia==null?null:+r.usia;return o})}}
    const[k,a]=await Promise.all([semua('keluarga'),semua('anggota')]);return{keluarga:k.map(r=>fromDb(MK,r)),anggota:a.map(r=>fromDb(MA,r))}},
  simpanKeluarga:o=>simpan_('keluarga',MK,o),
  simpanAnggota:o=>simpan_('anggota',MA,o),
  async hapusAnggota(id){ck(await sb.from('anggota').delete().eq('id',id))},
  async hapusKeluarga(id){ck(await sb.from('keluarga').delete().eq('id',id))},
  async gantiPassword(lama,baru){if(baru.length<6)throw new Error('Kata sandi minimal 6 karakter');
    if((await sb.auth.signInWithPassword({email:ME.email,password:lama})).error)throw new Error('Kata sandi lama salah');ck(await sb.auth.updateUser({password:baru}))},
  async daftarUser(){return ck(await sb.from('profiles').select('*').order('created_at',{ascending:false}))},
  async simpanUser(o){ck(await sb.from('profiles').update({status:o.status,role:o.role,id_keluarga:o.role==='umat'?(o.idKel||null):null}).eq('id',o.id))},
  async jadwalList(){const r=await sb.from('jadwal').select('*').order('tanggal');return r.error?[]:r.data},
  async kunjList(){const r=await sb.from('kunjungan').select('*').order('tanggal',{ascending:false});return r.error?[]:r.data},
  async jadwalSimpan(o){const r={jenis:o.jenis,tanggal:o.tanggal,jam:o.jam,id_keluarga:o.id_keluarga||null,tuan_rumah:o.tuan_rumah,lokasi:o.lokasi,petugas:o.petugas,catatan:o.catatan};
    ck(await(o.id?sb.from('jadwal').update(r).eq('id',o.id):sb.from('jadwal').insert(r)))},
  async jadwalHapus(id){ck(await sb.from('jadwal').delete().eq('id',id))},
  async kunjSimpan(o){const r={tanggal:o.tanggal,id_keluarga:o.id_keluarga,petugas:o.petugas,catatan:o.catatan};ck(await(o.id?sb.from('kunjungan').update(r).eq('id',o.id):sb.from('kunjungan').insert(r)))},
  async kunjHapus(id){ck(await sb.from('kunjungan').delete().eq('id',id))},
  async tamuAktif(){return !!(await sb.rpc('tamu_aktif')).data},
  async aturTamu(v){ck(await sb.from('pengaturan').update({nilai:v?'1':'0'}).eq('kunci','tamu'))},
  async imporData(rows){
    if(rows.length>2000)throw new Error('Maksimal 2000 baris sekali impor');
    const d=await API.getData(),h={kelBaru:0,kelUbah:0,angBaru:0,dilewati:0,galat:[]};
    const OP={'Status Rumah':['Milik sendiri','Kontrak/Sewa','Kos','Menumpang'],Hubungan:OPT.a_hub,'Status Baptis':OPT.a_baptis,Pendidikan:OPT.a_pend,'Status Pekerjaan':OPT.a_kerja,Komuni:OPT.a_komuni,Krisma:OPT.a_krisma,'Status Perkawinan':OPT.a_kawin};
    const rapi=(k,v)=>{v=String(v==null?'':v).trim();if(k==='Jenis Kelamin'){if(/^l/i.test(v))return'Laki-laki';if(/^p/i.test(v))return'Perempuan'}
      const l=OP[k];if(l){const m=l.find(x=>x.toLowerCase()===v.toLowerCase());if(m)return m}
      if(/^Tgl/.test(k)&&v&&!/^\d{4}-\d{2}-\d{2}$/.test(v))return null;return v};
    const ada={},grup={},angBaru=[];d.anggota.forEach(a=>ada[a['ID Keluarga']+'|'+a.Nama.toLowerCase()]=1);
    rows.forEach((r,i)=>{const bar='Baris '+(i+2)+': ';
      const val=k=>{const v=rapi(k,r[k]);if(v===null){h.galat.push(bar+k+' tidak valid (pakai yyyy-mm-dd), dikosongkan');return''}return v};
      const kk=val('No KK'),kepala=val('Kepala Keluarga'),alamat=val('Alamat');
      if(!kepala){h.galat.push(bar+'Kepala Keluarga kosong, baris dilewati');h.dilewati++;return}
      const key=kk?'kk:'+kk:'n:'+kepala.toLowerCase()+'|'+alamat.toLowerCase();
      if(!grup[key]){const ex=d.keluarga.find(x=>kk?x['No KK']===kk:(x['Kepala Keluarga'].toLowerCase()===kepala.toLowerCase()&&x.Alamat.toLowerCase()===alamat.toLowerCase()));
        const o=ex?Object.assign({},ex):{ID:crypto.randomUUID()};
        ['Kepala Keluarga','Alamat','Tgl Pernikahan','Telepon','Status Rumah'].forEach(k=>{const v=val(k);if(v||!ex)o[k]=v});
        o['No KK']=kk||(ex?ex['No KK']:'');grup[key]={o:o,baru:!ex}}
      const nama=val('Nama');if(!nama)return;const id=grup[key].o.ID,dk=id+'|'+nama.toLowerCase();
      if(ada[dk]){h.dilewati++;return}ada[dk]=1;
      const a={ID:crypto.randomUUID(),'ID Keluarga':id,Nama:nama};
      ['Hubungan','Jenis Kelamin','Tgl Lahir','Status Baptis','Pendidikan','Status Pekerjaan','Jenis Pekerjaan/Instansi','Komuni','Krisma','Status Perkawinan','Pelayanan'].forEach(k=>a[k]=val(k));
      angBaru.push(a);h.angBaru++});
    const baru=[];for(const k in grup){const g=grup[k];if(g.baru){baru.push(g.o);h.kelBaru++}else{ck(await sb.from('keluarga').update(toDb(MK,g.o)).eq('id',g.o.ID));h.kelUbah++}}
    for(let i=0;i<baru.length;i+=200)ck(await sb.from('keluarga').insert(baru.slice(i,i+200).map(o=>toDb(MK,o))));
    for(let i=0;i<angBaru.length;i+=200)ck(await sb.from('anggota').insert(angBaru.slice(i,i+200).map(o=>toDb(MA,o))));
    return h}
};
function call(fn,args,ok){API[fn](...args).then(ok).catch(e=>{msg(e.message);if(/JWT|session/i.test(e.message))keluar()})}
function load(){API.getData().then(async d=>{d.jadwal=await API.jadwalList();d.kunj=ME.role==='admin'?await API.kunjList():[];D=d;if(ME.role==='umat'&&D.keluarga[0])sel=D.keluarga[0].ID;render()}).catch(e=>msg('Gagal memuat: '+e.message))}
async function masuk(session){
  const{data:p,error:pe}=await sb.from('profiles').select('*').eq('id',session.user.id).maybeSingle();
  if(pe){await sb.auth.signOut();throw new Error('Gagal membaca profil: '+pe.message)}
  if(!p||p.status!=='aktif'){await sb.auth.signOut();throw new Error(p&&p.status==='ditolak'?'Akun ditolak atau dinonaktifkan admin.':'Akun menunggu persetujuan admin.')}
  ME={email:p.email,role:p.role,idKel:p.id_keluarga||''};$('login').style.display='none';start()}
async function doLogin(){$('l_err').textContent='';try{const r=await sb.auth.signInWithPassword({email:$('l_u').value.trim(),password:$('l_p').value});
  if(r.error)throw r.error;await masuk(r.data.session)}catch(e){$('l_err').textContent=loginErr(e)}}
function loginErr(e){const m=String(e&&e.message||e);
  if(/ISI-PROJECT-ID|ISI-ANON/.test(SUPABASE_URL+SUPABASE_ANON_KEY))return 'config.js belum diisi dengan URL dan kunci Supabase Anda.';
  if(/fetch|network|load failed|timeout/i.test(m)||e.status===0||e.status>=500)return 'Tidak bisa terhubung ke Supabase. Periksa koneksi internet, isi config.js, atau apakah proyek Supabase sedang dijeda (Resume project).';
  if(/not confirmed/i.test(m))return 'Email belum dikonfirmasi. Cek email Anda, atau matikan Confirm email di pengaturan Auth Supabase.';
  if(/invalid login|credentials/i.test(m)||e.status===400)return 'Email atau kata sandi salah';
  return m}
async function doDaftar(){$('l_err').textContent='';const email=$('l_u').value.trim(),password=$('l_p').value;
  if(!email||password.length<6){$('l_err').textContent='Isi email dan kata sandi (minimal 6 karakter), lalu klik Daftar.';return}
  const r=await sb.auth.signUp({email,password});if(r.error){$('l_err').textContent=r.error.message;return}
  await sb.auth.signOut();msg('Pendaftaran berhasil. Tunggu admin menyetujui akun Anda.')}
async function doTamu(){$('l_err').textContent='';try{if(!await API.tamuAktif())throw new Error('Akses tamu sedang dinonaktifkan oleh admin');
  ME={email:'tamu',role:'tamu',idKel:''};$('login').style.display='none';start()}catch(e){$('l_err').textContent=e.message}}
async function pulihkan(){if(RECOVERY){$('login').style.display='none';setTimeout(()=>{if(!$('dReset').open)$('dReset').showModal()},900);return}
  const{data}=await sb.auth.getSession();if(!data.session)return;$('login').style.display='none';
  try{await masuk(data.session)}catch(e){$('login').style.display='grid';$('l_err').textContent=e.message}}
function keluar(){document.body.classList.remove('tamu');ME=null;D={keluarga:[],anggota:[]};sel=null;$('l_p').value='';$('login').style.display='grid'}
async function logout(){await sb.auth.signOut();keluar()}
function start(){const ad=ME.role==='admin',tm=ME.role==='tamu';document.body.classList.toggle('tamu',tm);
  document.querySelectorAll('.adm').forEach(e=>e.style.display=(ad||(tm&&e.classList.contains('vw')))?'':'none');
  $('t1').style.display=(ad||tm)?'':'none';$('btnSandi').style.display=tm?'none':'';
  $('me').textContent=tm?'Mode tamu (hanya lihat)':ME.email+' ('+ME.role+')  ';tab(ad||tm?1:2);load()}
function gantiSandi(){const a=prompt('Kata sandi lama:');if(a==null)return;const b=prompt('Kata sandi baru (minimal 6 karakter):');if(!b)return;call('gantiPassword',[a,b],()=>msg('Kata sandi diganti'))}
function renderAkun(){call('daftarUser',[],async U=>{UL=U.sort((a,b)=>(a.status==='pending'?0:1)-(b.status==='pending'?0:1));const on=await API.tamuAktif(),ST={pending:'Menunggu',aktif:'Aktif',ditolak:'Ditolak'},np=UL.filter(x=>x.status==='pending').length;
  $('akun').innerHTML=`<div class="jh"><div><h2>Akun pengguna</h2><p>${UL.length} akun terdaftar</p></div></div>
  ${np?`<div class="warnbar"><b>${np} akun menunggu persetujuan.</b> Klik Setujui, pilih keluarga, lalu simpan.</div>`:''}
  <div class="sw-card"><div><b>Akses tamu</b><span>Tamu bisa melihat data tanpa login. No KK dan tanggal lahir disembunyikan, dan tamu tidak bisa mengubah apa pun.</span></div><label class="sw"><input type="checkbox" ${on?'checked':''} onchange="call('aturTamu',[this.checked],()=>msg('Pengaturan tamu disimpan'))"><i></i></label></div>
  <div class="ucg">${UL.map(x=>{const kk=(D.keluarga.find(k=>k.ID===x.id_keluarga)||{})['Kepala Keluarga'];return `<div class="uc"><div class="av" style="background:${avc(x.email)}">${ini(x.email)}</div><div class="uc-n"><b>${esc(x.email)}</b><span>${x.role==='admin'?'Admin':'Umat'}${kk?' · '+esc(kk):''} <i class="bd st-${x.status}">${ST[x.status]||esc(x.status)}</i></span></div><button class="${x.status==='pending'?'':'alt'} sm" onclick="formUser('${x.id}')">${x.status==='pending'?'Setujui':'Ubah'}</button></div>`}).join('')}</div>`})}
function formUser(id){const x=UL.find(u=>u.id===id);$('u_name').value=x.email;$('u_name').dataset.id=id;$('u_status').value=x.status==='pending'?'aktif':x.status;$('u_role').value=x.role;
  $('u_kel').innerHTML=D.keluarga.map(k=>`<option value="${k.ID}">${esc(k['Kepala Keluarga'])} - ${esc(k.Alamat)}</option>`).join('');if(x.id_keluarga)$('u_kel').value=x.id_keluarga;$('u_role').onchange();$('dUser').showModal()}
function saveUser(){const o={id:$('u_name').dataset.id,status:$('u_status').value,role:$('u_role').value,idKel:$('u_kel').value};
  if(o.role==='umat'&&o.status==='aktif'&&!o.idKel){msg('Pilih keluarga untuk akun umat');return}
  call('simpanUser',[o],()=>{$('dUser').close();msg('Akun tersimpan');renderAkun()})}
function render(){
  $('sum').textContent=D.keluarga.length+' keluarga, '+D.anggota.filter(AKT).length+' jiwa';
  renderDash();renderList();renderDetail();if(ME.role!=='umat'){renderAll();renderPas()}renderJad();if(ME.role==='admin')renderKun();
}
const AKT=a=>(a['Status Anggota']||'Aktif')==='Aktif';
let _mx=null,_md=null;
function membersAll(id){if(_md!==D){_mx={};D.anggota.forEach(a=>(_mx[a['ID Keluarga']]=_mx[a['ID Keluarga']]||[]).push(a));_md=D}return _mx[id]||[]}
function members(id){return membersAll(id).filter(AKT)}
const inis=n=>String(n||'').trim().split(/\s+/).slice(0,2).map(w=>w[0]||'').join('').toUpperCase(),GR=()=>[[C.navy,C.sky],[C.teal,C.navy],[C.gold,C.brick],[C.plum,C.navy],[C.sky,C.teal],[C.brick,C.plum],[C.gray,C.navy]],avc=n=>{const G=GR(),g=G[String(n||'').length%G.length];return `linear-gradient(135deg,${g[0]},${g[1]})`},rbc=h=>h==='Kepala Keluarga'?'r-kep':/Istri|Suami/.test(h||'')?'r-psg':h==='Anak'?'r-ank':'';
const PI={users:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5M16 5.2a3 3 0 010 5.6M18 14.8c1.8.7 3 2.4 3 5.2"/>',rings:'<circle cx="9" cy="12" r="5"/><circle cx="15" cy="12" r="5"/>',clock:'<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',star:'<path d="M12 4l2.5 5 5.5.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.5-.8z"/>',sprout:'<path d="M12 20v-8M12 12c0-3 2-5 6-5 0 4-2 6-6 5zM12 14c0-2.5-1.8-4-5-4 0 3.5 1.8 5 5 4z"/>',male:'<circle cx="10" cy="14" r="4.5"/><path d="M13.5 10.5L19 5M15 5h4v4"/>',female:'<circle cx="12" cy="9" r="4.5"/><path d="M12 13.5V20M9 17h6"/>'};
const PSC=()=>({p:[[C.navy,PI.rings],[C.teal,PI.clock],[C.sky,PI.sprout],[C.gold,PI.star]],a:[[C.navy,PI.users],[C.sky,PI.male],[C.rose,PI.female],[C.gold,PI.clock]]});
const psTile=(a,i,k)=>{const t=PSC()[k][i];return `<div class="ps" style="--c:${t[0]}"><i class="pi"><svg viewBox="0 0 24 24">${t[1]}</svg></i><div><b>${a[0]}</b><span>${a[1]}</span></div></div>`};
let AV='kartu',MV='kartu';
const skm=(l,ok,c)=>`<span class="sk${ok?' y '+c:''}">${l}</span>`;
function pcard(a,o){const ak=AKT(a),u=usiaA(a),gk=a['Jenis Kelamin']==='Laki-laki'?'L':a['Jenis Kelamin']==='Perempuan'?'P':'x';
  return `<div class="pc g-${gk}${ak?'':' nonaktif'}"${o.go?` onclick="pick('${a['ID Keluarga']}');tab(2)"`:''}><div class="pc-top"><div class="av g-${gk}">${inis(a.Nama)}</div><div class="pc-n"><b>${esc(a.Nama)}</b><span>${a.Hubungan?`<i class="rb ${rbc(a.Hubungan)}">${esc(a.Hubungan)}</i>`:''}${o.kel?esc(o.kel):''}</span></div>${ak?'':`<i class="bd t-">${esc(a['Status Anggota'])}</i>`}</div>
  <div class="pc-c">${a['Jenis Kelamin']?`<span class="bd">${esc(a['Jenis Kelamin'])}</span>`:''}<span class="bd">${u==null||u===''?'Usia -':u+' th'}</span>${skm('Baptis',a['Status Baptis']==='Sudah dibaptis','sb')}${skm('Komuni',a.Komuni==='Sudah','sk2')}${skm('Krisma',a.Krisma==='Sudah','sr')}</div>
  ${(a.Pendidikan||a['Status Pekerjaan'])?`<div class="pc-l">${[a.Pendidikan,a['Status Pekerjaan'],a['Jenis Pekerjaan/Instansi']].filter(Boolean).map(esc).join(' · ')}</div>`:''}
  ${a.Pelayanan?`<div class="jp">${a.Pelayanan.split(', ').filter(Boolean).map(x=>`<span>${esc(x)}</span>`).join('')}</div>`:''}
  <div class="cp-f"><span>${esc(a['Status Perkawinan'])||'&nbsp;'}</span><span class="row edt"><button class="alt sm" onclick="event.stopPropagation();editUmat('${a.ID}')">Edit</button><button class="del sm" onclick="event.stopPropagation();delAng('${a.ID}')">Hapus</button></span></div></div>`}
function renderList(){
  const q=$('q').value.toLowerCase();
  const rows=D.keluarga.filter(k=>(k['Kepala Keluarga']+k.Alamat+k['No KK']).toLowerCase().includes(q)&&(!KF||KF.fn(k)))
    .sort((a,b)=>a['Kepala Keluarga'].localeCompare(b['Kepala Keluarga']));
  $('list').innerHTML=rows.length?rows.map(k=>`<div class="item ${k.ID===sel?'on':''}" onclick="pick('${k.ID}')"><div class="av sm" style="background:${avc(k['Kepala Keluarga'])}">${inis(k['Kepala Keluarga'])}</div><div class="it"><b>${esc(k['Kepala Keluarga'])}</b><small>${esc(k.Alamat||'Alamat belum diisi')}</small></div><em class="cnt" title="jiwa aktif">${members(k.ID).length}</em></div>`).join(''):'<div class="empty">Belum ada data.</div>';
}
function pick(id){sel=id;renderList();renderDetail()}
function renderDetail(){
  const k=D.keluarga.find(x=>x.ID===sel);
  if(!k){$('detail').innerHTML='<div class="jempty"><div>'+IC.pin+'</div><b>Pilih keluarga</b><p>Pilih keluarga di daftar sebelah kiri untuk melihat anggotanya.</p></div>';return}
  const m=[...membersAll(k.ID)].sort(urutAng),na=m.filter(AKT).length,lama=umur(k['Tgl Pernikahan']),tm=ME.role==='tamu',nm=k['Kepala Keluarga'];
  const inf=(i,l,v)=>`<div>${IC[i]}<span>${l}</span><b>${esc(v)||'-'}</b></div>`;
  $('detail').innerHTML=`<div class="dh"><div class="av lg" style="background:${avc(nm)}">${inis(nm)}</div><div class="dh-n"><h2>Keluarga ${esc(nm)}</h2><div class="pc-c">${k['Status Rumah']?`<span class="bd">${esc(k['Status Rumah'])}</span>`:''}${lama!=null?`<span class="bd t25">Menikah ${lama} th</span>`:''}<span class="bd">${na} jiwa aktif</span></div></div>
  <div class="row"><button class="alt sm edt" onclick="formKel('${k.ID}')">Ubah</button>${ME.role==='admin'?`<button class="del sm" onclick="delKel('${k.ID}')">Hapus</button>`:''}</div></div>
  <div class="info">${tm?'':inf('id','No KK',k['No KK'])}${inf('pin','Alamat',k.Alamat)}${inf('cal','Pernikahan',k['Tgl Pernikahan']?tglNikah(k['Tgl Pernikahan']):'')}${inf('phone','Telepon',k.Telepon)}${inf('note','Catatan',k.Catatan)}</div>
  <div class="row sp" style="margin:18px 0 10px"><h3 style="margin:0;font-size:18px">Anggota keluarga <span class="sub2">(${m.length})</span></h3><div class="row"><div class="seg vt"><button class="${MV==='kartu'?'on':''}" onclick="MV='kartu';renderDetail()">Kartu</button><button class="${MV==='tabel'?'on':''}" onclick="MV='tabel';renderDetail()">Tabel</button></div><button class="sm edt" onclick="formAng()">Tambah anggota</button></div></div>
  ${!m.length?'<div class="empty">Belum ada anggota. Mulai dengan menambahkan kepala keluarga.</div>':MV==='kartu'?'<div class="pcg">'+m.map(a=>pcard(a,{})).join('')+'</div>':`<div class="tw"><table class="rs"><tr>${DC.map(c=>`<th data-l="${c[1]}">${c[1]}</th>`).join('')}<th class="aksi"></th></tr>`+
  m.map(a=>`<tr class="${AKT(a)?'':'nonaktif'}">${DC.map(c=>`<td data-l="${c[1]}">${esc(c[0]==='Jenis Kelamin'?(a[c[0]]||'')[0]||'':a[c[0]])}</td>`).join('')}<td data-l=""><button class="alt sm" onclick="formAng('${a.ID}')">Ubah</button> <button class="del sm" onclick="delAng('${a.ID}')">Hapus</button></td></tr>`).join('')+'</table></div>'}`;
}
function formKel(id){
  editKel=id||null;const k=D.keluarga.find(x=>x.ID===id)||{};
  $('k_kepala').value=k['Kepala Keluarga']||'';$('k_kk').value=k['No KK']||'';$('k_tel').value=k.Telepon||'';$('k_alamat').value=k.Alamat||'';
  $('k_nikah').value=k['Tgl Pernikahan']||'';setSel('k_rumah',id?(k['Status Rumah']||''):'Milik sendiri');$('k_cat').value=k.Catatan||'';$('dKel').showModal();
}
function saveKel(){
  const n=$('k_kepala').value.trim();if(!n){msg('Nama kepala keluarga wajib diisi');return}
  const o={ID:editKel||'','No KK':$('k_kk').value.trim(),'Kepala Keluarga':n,Alamat:$('k_alamat').value.trim(),'Tgl Pernikahan':$('k_nikah').value,
    Telepon:$('k_tel').value.trim(),'Status Rumah':$('k_rumah').value,Catatan:$('k_cat').value.trim()};
  call('simpanKeluarga',[o],id=>{$('dKel').close();sel=id;msg('Keluarga tersimpan');load()});
}
function delKel(id){if(confirm('Hapus keluarga ini beserta seluruh anggotanya?'))call('hapusKeluarga',[id],()=>{sel=null;msg('Keluarga dihapus');load()})}
function setSel(id,v){const el=$(id);el.querySelectorAll('.x').forEach(o=>o.remove());
  if(!el.querySelector('option[value=""]')){const b=document.createElement('option');b.value='';b.textContent='(belum diisi)';el.prepend(b)}
  if(v&&![...el.options].some(o=>o.value===v)){const o=document.createElement('option');o.value=o.textContent=v;o.className='x';el.append(o)}
  el.value=v||''}
let PELX=[];
function formAng(id){
  editAng=id||null;const a=D.anggota.find(x=>x.ID===id)||{},nw=!id,d=(x,y)=>nw?y:(x||'');
  $('a_nama').value=a.Nama||'';setSel('a_hub',d(a.Hubungan,members(sel).length?'Anak':'Kepala Keluarga'));setSel('a_jk',d(a['Jenis Kelamin'],'Laki-laki'));
  $('a_lahir').value=a['Tgl Lahir']||'';setSel('a_baptis',d(a['Status Baptis'],'Sudah dibaptis'));setSel('a_pend',d(a.Pendidikan,'SMA/SMK'));
  setSel('a_kerja',d(a['Status Pekerjaan'],'Bekerja'));$('a_jenis').value=a['Jenis Pekerjaan/Instansi']||'';$('a_cat').value=a.Catatan||'';
  setSel('a_komuni',d(a.Komuni,'Belum'));setSel('a_krisma',d(a.Krisma,'Belum'));setSel('a_kawin',d(a['Status Perkawinan'],'Belum menikah'));
  $('a_status').value=a['Status Anggota']||'Aktif';$('a_tglst').value=a['Tgl Status']||'';
  const pl=(a.Pelayanan||'').split(', ').filter(Boolean);PELX=pl.filter(x=>!PEL.includes(x));
  $('a_pel').querySelectorAll('input').forEach(i=>i.checked=pl.includes(i.value));$('dAng').showModal();
}
function saveAng(){
  const n=$('a_nama').value.trim();if(!n){msg('Nama wajib diisi');return}
  const o={ID:editAng||'','ID Keluarga':sel,Nama:n,Hubungan:$('a_hub').value,'Jenis Kelamin':$('a_jk').value,'Tgl Lahir':$('a_lahir').value,
    'Status Baptis':$('a_baptis').value,Pendidikan:$('a_pend').value,'Status Pekerjaan':$('a_kerja').value,'Jenis Pekerjaan/Instansi':$('a_jenis').value.trim(),Catatan:$('a_cat').value.trim(),Komuni:$('a_komuni').value,Krisma:$('a_krisma').value,'Status Perkawinan':$('a_kawin').value,
    'Status Anggota':$('a_status').value,'Tgl Status':$('a_tglst').value,Pelayanan:[...[...$('a_pel').querySelectorAll('input:checked')].map(i=>i.value),...PELX].join(', ')};
  call('simpanAnggota',[o],()=>{$('dAng').close();msg('Anggota tersimpan');load()});
}
function delAng(id){if(confirm('Hapus anggota ini?'))call('hapusAnggota',[id],()=>{msg('Anggota dihapus');load()})}

const C={navy:'#25456b',gold:'#b8862b',teal:'#2f7d6d',brick:'#a43a2f',sky:'#5b8fc7',plum:'#7a4f7d',gray:'#98a2b3',rose:'#b4546b'};
const PAL=[C.navy,C.teal,C.gold,C.brick,C.sky,C.plum,C.gray];
function tglNikah(t){const d=new Date(t);return t&&!isNaN(d)?d.toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'})+' ('+umur(t)+' tahun)':'-'}
function tab(n){$('dash').style.display=n==1?'block':'none';$('data').style.display=n==2?'grid':'none';$('akun').style.display=n==3?'block':'none';$('imp').style.display=n==4?'block':'none';$('all').style.display=n==5?'block':'none';[1,2,3,4,5].forEach(i=>$('t'+i).classList.toggle('on',n==i));if(n==3)renderAkun();if(n==4)renderImp()}
function umur(t){if(!t)return null;const d=new Date(t);if(isNaN(d))return null;const n=new Date();let u=n.getFullYear()-d.getFullYear();if(n<new Date(n.getFullYear(),d.getMonth(),d.getDate()))u--;return u}
function count(arr,fn,order){const m={};arr.forEach(x=>{const k=fn(x)||'Belum diisi';m[k]=(m[k]||0)+1});
  const ks=order?order.filter(k=>m[k]).concat(Object.keys(m).filter(k=>!order.includes(k))):Object.keys(m).sort((a,b)=>m[b]-m[a]);return ks.map(k=>({label:k,value:m[k]}))}
const UG=[['0-5',0,5],['6-12',6,12],['13-17',13,17],['18-25',18,25],['26-45',26,45],['46-59',46,59],['60+',60,200]];
const bv=l=>l==='Belum diisi'?'__kosong':l;
const lamaLbl=k=>{const u=umur(k['Tgl Pernikahan']);return u==null?'Belum diisi':u<5?'< 5 tahun':u<=10?'5-10 tahun':u<=20?'11-20 tahun':u<=30?'21-30 tahun':'> 30 tahun'};
const besarLbl=k=>{const c=members(k.ID).length;return c>=6?'6+ orang':c+' orang'};
const LAMA=['< 5 tahun','5-10 tahun','11-20 tahun','21-30 tahun','> 30 tahun','Belum diisi'],BESAR=['0 orang','1 orang','2 orang','3 orang','4 orang','5 orang','6+ orang'];
const GA=a=>!a?'':' data-go="'+a.go+'"'+(a.f?' data-f="'+esc(a.f)+'" data-v="'+esc(a.v)+'"':'')+(a.f2?' data-f2="'+esc(a.f2)+'" data-v2="'+esc(a.v2)+'"':'')+(a.u?' data-u="'+a.u+'"':'')+(a.kf?' data-kf="'+a.kf+'" data-v="'+esc(a.v)+'"':'')+' tabindex="0"';
function donut(d,dim){const t=d.reduce((a,x)=>a+x.value,0);if(!t)return '<div class="empty">Belum ada data</div>';let off=0;const R=40,L=2*Math.PI*R;
  const arcs=d.map((x,i)=>{const len=x.value/t*L,c=PAL[i%PAL.length];const e=`<circle class="seg" r="${R}" cx="60" cy="60" fill="none" stroke="${c}" stroke-width="20" stroke-dasharray="${len} ${L-len}" stroke-dashoffset="${-off}" transform="rotate(-90 60 60)"${GA(dim(x))}><title>${esc(x.label)}: ${x.value}</title></circle>`;off+=len;return e}).join('');
  return `<div class="donut"><svg viewBox="0 0 120 120" role="img">${arcs}<text x="60" y="66" text-anchor="middle" font-size="22" font-weight="600" font-family="Newsreader,Georgia,serif" fill="#1d2433">${t}</text></svg>
  <div class="leg">${d.map((x,i)=>`<div class="lg"${GA(dim(x))}><i style="background:${PAL[i%PAL.length]}"></i>${esc(x.label)}<em>${x.value} · ${Math.round(x.value/t*100)}%</em></div>`).join('')}</div></div>`}
function hbar(d,dim,c){const mx=Math.max(1,...d.map(x=>x.value));if(!d.length)return '<div class="empty">Belum ada data</div>';
  return `<div class="hb">${d.map(x=>`<div class="hr"${GA(x.a||dim(x))}><span class="hl">${esc(x.label)}</span><div class="t"><u style="width:${x.value/mx*100}%;background:${c}"></u></div><span class="n">${x.value}</span></div>`).join('')}</div>`}
function pyr(A){const cn=(g,jk)=>A.filter(a=>{const u=usiaA(a);return u!=null&&u>=g[1]&&u<=g[2]&&a['Jenis Kelamin']===jk}).length;
  const rows=UG.map(g=>({g:g,L:cn(g,'Laki-laki'),P:cn(g,'Perempuan')}));const mx=Math.max(1,...rows.map(r=>Math.max(r.L,r.P)));
  const at=(g,jk)=>GA({go:'u',f:'Jenis Kelamin',v:jk,u:g[1]+'-'+g[2]});
  return `<div class="pyr"><b style="text-align:right;color:${C.navy}">Laki-laki</b><span></span><b style="color:${C.brick}">Perempuan</b>`+
  rows.map(r=>`<div class="l"${at(r.g,'Laki-laki')}><small>${r.L}</small><u style="width:${r.L/mx*85}%;background:${C.navy}"></u></div><div class="c">${r.g[0]} th</div><div class="r"${at(r.g,'Perempuan')}><u style="width:${r.P/mx*85}%;background:${C.brick}"></u><small>${r.P}</small></div>`).join('')+'</div>'}
function renderDash(){
  const K=D.keluarga,A=D.anggota.filter(AKT),n=A.length,tm=false;
  const ages=A.map(a=>usiaA(a)),inR=(lo,hi)=>ages.filter(u=>u!=null&&u>=lo&&u<=hi).length;
  const dewasa=A.filter(a=>{const u=usiaA(a);return u!=null&&u>=18&&u<=59});
  const aktif=dewasa.filter(a=>['Bekerja','Wiraswasta'].includes(a['Status Pekerjaan'])).length;
  const U=f=>x=>({go:'u',f:f,v:bv(x.label)}),Kd=kf=>x=>({go:'k',kf:kf,v:x.label});
  const sak=(l,f,v)=>({label:l,value:A.filter(a=>a[f]===v).length,a:{go:'u',f:f,v:v}});
  let ci=0;const card=(t,h)=>`<div class="card" style="--i:${ci++}"><h3>${t}</h3>${h}</div>`;
  const kpi=(v,l,c,a)=>`<div class="kpi" style="--c:${c}"${GA(a)}><b>${v}</b><span>${l}</span>${tm?'':'<em class="kgo">Lihat data →</em>'}</div>`;
  const seg=UG.map((g,i)=>({g:g,c:inR(g[1],g[2]),col:PAL[i]})),tot=seg.reduce((s,x)=>s+x.c,0)||1;
  $('dash').innerHTML=`<div class="hero"><div><h2>Umat Lingkungan Santo Paulus</h2><div class="hero-n">${n}</div><div class="hero-s">jiwa dalam ${K.length} keluarga</div>${tm?'':`<a class="hero-a"${GA({go:'u'})}>Buka seluruh data umat →</a>`}</div>
  <div><div class="hero-t">Sebaran usia</div><div class="strip">${seg.map(x=>`<div style="--w:${x.c};background:${x.col}"${GA({go:'u',u:x.g[1]+'-'+x.g[2]})} title="${x.g[0]} th: ${x.c} jiwa"></div>`).join('')}</div>
  <div class="sl">${seg.map(x=>`<span${GA({go:'u',u:x.g[1]+'-'+x.g[2]})}><i style="background:${x.col}"></i>${x.g[0]} th <b>${x.c}</b></span>`).join('')}</div></div></div>
  <div class="kpis">${kpi(K.length,'Keluarga',C.navy,{go:'k',kf:'semua',v:''})}${kpi(K.length?(n/K.length).toFixed(1):0,'Rata-rata jiwa per keluarga',C.gold,{go:'k',kf:'semua',v:''})}
  ${kpi(inR(13,25),'Remaja & OMK (13-25 th)',C.sky,{go:'u',u:'13-25'})}${kpi(inR(60,200),'Lansia (60+ th)',C.plum,{go:'u',u:'60-200'})}
  ${kpi(dewasa.length?Math.round(aktif/dewasa.length*100)+'%':'-','Usia 18-59 yang bekerja',C.brick,{go:'u',u:'18-59'})}</div>
  ${tm?'':'<p class="hint">Klik kartu, potongan donat, atau batang grafik untuk langsung membuka datanya.</p>'}
  <div class="grid">
  ${extra()}
  ${card('Komposisi usia dan jenis kelamin',pyr(A))}
  ${card('Jenis kelamin',donut(count(A,a=>a['Jenis Kelamin']),U('Jenis Kelamin')))}
  ${card('Status pekerjaan',donut(count(A,a=>a['Status Pekerjaan']),U('Status Pekerjaan')))}
  ${card('Pendidikan terakhir',hbar(count(A,a=>a.Pendidikan,OPT.a_pend),U('Pendidikan'),C.navy))}
  ${card('Sakramen (jumlah jiwa yang sudah menerima)',hbar([sak('Baptis','Status Baptis','Sudah dibaptis'),sak('Komuni pertama','Komuni','Sudah'),sak('Krisma','Krisma','Sudah'),sak('Pernikahan sakramen','Status Perkawinan','Menikah (sakramen)')],null,C.gold))}
  ${card('Status perkawinan',donut(count(A,a=>a['Status Perkawinan']),U('Status Perkawinan')))}
  ${card('Pelayanan dan kategorial',hbar(PEL.map(p=>({label:p,value:A.filter(a=>(a.Pelayanan||'').split(', ').includes(p)).length,a:{go:'u',f:'Pelayanan',v:p}})).filter(x=>x.value).sort((a,b)=>b.value-a.value),null,C.plum))}
  ${card('Status baptis',donut(count(A,a=>a['Status Baptis']),U('Status Baptis')))}
  ${card('Status rumah',donut(count(K,k=>k['Status Rumah']),Kd('rumah')))}
  ${card('Lama pernikahan keluarga',hbar(count(K,lamaLbl,LAMA),Kd('lama'),C.teal))}
  ${card('Besar keluarga',hbar(count(K,besarLbl,BESAR),Kd('besar'),C.gold))}
  </div>
  <p class="empty" style="padding:10px">Data usia dihitung dari tanggal lahir; anggota tanpa tanggal lahir tidak masuk grafik usia.</p>`}
function unduhXlsx(file,sheet,head,rows){if(typeof XLSX==='undefined'){msg('Pustaka Excel gagal dimuat. Muat ulang halaman.');return}
  const ws=XLSX.utils.aoa_to_sheet([head].concat(rows));ws['!cols']=head.map(h=>({wch:Math.max(12,String(h).length+2)}));
  const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,sheet);
  const u=XLSX.write(wb,{bookType:'xlsx',type:'array'});const l=document.createElement('a');
  l.href=URL.createObjectURL(new Blob([u],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));l.download=file;l.click()}
function xlsxSemua(){const km={};D.keluarga.forEach(k=>km[k.ID]=k);
  const rows=D.anggota.map(a=>{const k=km[a['ID Keluarga']]||{};return IMPH.map(c=>(c in a)?a[c]:(k[c]||''))}).sort((x,y)=>String(x[1]).localeCompare(String(y[1]),'id'));
  unduhXlsx('data-umat-st-paulus.xlsx','Data Umat',IMPH,rows)}
function xlsxTampilan(){unduhXlsx('data-seluruh-umat.xlsx','Data Umat',ACOL.map(c=>c[1]),allRows().map(a=>ACOL.map(c=>a[c[0]]==null?'':a[c[0]])))}

const IMPH=['No KK','Kepala Keluarga','Alamat','Tgl Pernikahan','Telepon','Status Rumah','Nama','Hubungan','Jenis Kelamin','Tgl Lahir','Status Baptis','Pendidikan','Status Pekerjaan','Jenis Pekerjaan/Instansi','Komuni','Krisma','Status Perkawinan','Pelayanan'];
let IMP=[];
function renderImp(){$('imp').innerHTML=`<div class="jh"><div><h2>Impor dari Excel</h2><p>Tambahkan banyak keluarga dan anggota sekaligus.</p></div></div>
<div class="steps"><div class="step"><i>1</i><b>Unduh template</b><p>Template berisi kolom, pilihan dropdown, dan satu contoh keluarga.</p><button class="alt" onclick="tplXlsx()">Unduh template Excel</button></div>
<div class="step"><i>2</i><b>Isi data</b><p>Satu baris satu anggota. Baris dengan No KK yang sama menjadi satu keluarga. Hapus baris contoh.</p></div>
<div class="step"><i>3</i><b>Pilih file dan impor</b><p>Keluarga yang sudah ada diperbarui, anggota dengan nama sama dilewati.</p><input type="file" id="i_file" accept=".xlsx,.xls" onchange="bacaFile(this.files[0])"></div></div><div id="i_out" style="margin-top:16px"></div>`}
function tglIso(v){if(v instanceof Date){const d=new Date(v.getTime()+12*3600e3);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
  v=String(v==null?'':v).trim();const m=v.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/);return m?m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0'):v}
function bacaFile(f){if(!f)return;if(typeof XLSX==='undefined'){msg('Pustaka Excel gagal dimuat. Periksa koneksi internet, lalu muat ulang halaman.');return}
  const r=new FileReader();r.onload=e=>{try{const wb=XLSX.read(e.target.result,{type:'array',cellDates:true,raw:true});
    const raw=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{defval:'',raw:true});
    IMP=raw.map(o=>{const x={};IMPH.forEach(h=>{x[h]=/^Tgl/.test(h)?tglIso(o[h]):String(o[h]==null?'':o[h]).trim()});return x}).filter(x=>x['Kepala Keluarga']||x.Nama);previewImp()}
    catch(err){msg('File tidak dapat dibaca: '+err.message)}};r.readAsArrayBuffer(f)}
function previewImp(){const fam=new Set(IMP.map(x=>x['No KK']||(x['Kepala Keluarga']+'|'+x.Alamat).toLowerCase()));const cols=['Kepala Keluarga','Nama','Hubungan','Tgl Lahir','Pendidikan','Status Pekerjaan'];
  $('i_out').innerHTML=IMP.length?`<p><b>${IMP.length}</b> baris, <b>${fam.size}</b> keluarga ditemukan. Periksa pratinjau, lalu klik Impor.</p><div class="tw"><table><tr>${cols.map(h=>`<th>${h}</th>`).join('')}</tr>`+
  IMP.slice(0,8).map(x=>`<tr>${cols.map(h=>`<td>${esc(x[h])}</td>`).join('')}</tr>`).join('')+`</table></div><p style="color:var(--mute);font:13px system-ui,sans-serif">Menampilkan 8 baris pertama. Pastikan baris contoh sudah dihapus.</p><button onclick="jalankanImp()">Impor ${IMP.length} baris</button>`
  :'<div class="empty">Tidak ada baris data. Pastikan judul kolom sama dengan template dan data ada di sheet pertama.</div>'}
function jalankanImp(){call('imporData',[IMP],r=>{$('i_out').innerHTML=`<p><b>Impor selesai.</b> Keluarga baru: ${r.kelBaru}, diperbarui: ${r.kelUbah}. Anggota baru: ${r.angBaru}, dilewati: ${r.dilewati}.</p>`+
  (r.galat.length?`<p>Catatan (${r.galat.length}):</p><ul>${r.galat.slice(0,15).map(g=>`<li>${esc(g)}</li>`).join('')}</ul>`:'');IMP=[];$('i_file').value='';load()})}
function tplXlsx(){const l=document.createElement('a');l.href='assets/template-impor-umat.xlsx';l.download='template-impor-umat.xlsx';l.click()}

let PG=0,SK='Kepala Keluarga',SD=1;
const FLT=[['Jenis Kelamin',['Laki-laki','Perempuan']],['Pendidikan',OPT.a_pend],['Status Pekerjaan',OPT.a_kerja],['Status Baptis',OPT.a_baptis],['Komuni',OPT.a_komuni],['Krisma',OPT.a_krisma],['Status Perkawinan',OPT.a_kawin],['Pelayanan',PEL],['Status Anggota',['Aktif','Pindah','Meninggal']]];
$('f_box').innerHTML=FLT.map((f,i)=>`<select id="f${i}" onchange="PG=0;renderAll()"><option value="">${f[0]}: semua</option><option value="__kosong">(belum diisi)</option>${f[1].map(o=>`<option>${o}</option>`).join('')}</select>`).join('')+
 `<select id="f_u" onchange="PG=0;renderAll()"><option value="">Usia: semua</option><option value="0-5">0-5 th</option><option value="6-12">6-12 th</option><option value="13-17">13-17 th</option><option value="18-25">18-25 th</option><option value="26-45">26-45 th</option><option value="46-59">46-59 th</option><option value="60-200">60+ th</option><option value="13-25">13-25 th (remaja &amp; OMK)</option><option value="18-59">18-59 th (usia kerja)</option><option value="kosong">Tanpa tanggal lahir</option></select>`;
const ACOL=[['Nama','Nama'],['Kepala Keluarga','Keluarga'],['Hubungan','Hubungan'],['Jenis Kelamin','L/P'],['Tgl Lahir','Tgl lahir'],['Usia','Usia'],['Status Baptis','Baptis'],['Komuni','Komuni'],['Krisma','Krisma'],['Status Perkawinan','Perkawinan'],['Pendidikan','Pendidikan'],['Status Pekerjaan','Status kerja'],['Jenis Pekerjaan/Instansi','Pekerjaan/instansi'],['Pelayanan','Pelayanan'],['Status Anggota','Status'],['Alamat','Alamat'],['Telepon','Telepon']];
function allRows(){
  const km={};D.keluarga.forEach(k=>km[k.ID]=k);
  const q=$('f_q').value.toLowerCase(),fv=FLT.map((f,i)=>$('f'+i).value),u=$('f_u').value;
  let r=D.anggota.map(a=>{const k=km[a['ID Keluarga']]||{},us=usiaA(a);return Object.assign({},a,{'Kepala Keluarga':k['Kepala Keluarga']||'',Alamat:k.Alamat||'',Telepon:k.Telepon||'',Usia:us==null?'':us})});
  r=r.filter(a=>{
    if(q&&!(a.Nama+' '+a['Kepala Keluarga']+' '+a.Alamat).toLowerCase().includes(q))return false;
    for(let i=0;i<FLT.length;i++){const v=fv[i];if(!v)continue;const f=FLT[i][0];if(v==='__kosong'){if(a[f])return false;continue}
      if(f==='Pelayanan'){if(!(a.Pelayanan||'').split(', ').includes(v))return false}else if((a[f]||(f==='Status Anggota'?'Aktif':''))!==v)return false}
    if(u){const x=a.Usia===''?null:+a.Usia;
      const ok=u==='kosong'?x==null:(x!=null&&x>=+u.split('-')[0]&&x<=+u.split('-')[1]);if(!ok)return false}
    return true});
  r.sort((a,b)=>{const x=a[SK],y=b[SK];const c=SK==='Usia'?(x===''?-1:+x)-(y===''?-1:+y):String(x).localeCompare(String(y),'id');return c*SD||urutAng(a,b)||String(a.Nama).localeCompare(String(b.Nama),'id')});
  return r}
function renderAll(){syncOpts();$('f_sort').value=SK;$('f_dir').textContent=SD>0?'▲':'▼';$('f_box').classList.toggle('cv',AV==='kartu');$('av1').classList.toggle('on',AV==='kartu');$('av2').classList.toggle('on',AV!=='kartu');
  const r=allRows(),N=AV==='kartu'?24:25,pages=Math.max(1,Math.ceil(r.length/N));if(PG>=pages)PG=pages-1;const v=r.slice(PG*N,PG*N+N);
  const us=r.map(a=>a.Usia).filter(x=>x!==''&&x!=null);
  $('a_sum').innerHTML=[[r.length,'Jiwa ditampilkan'],[r.filter(a=>a['Jenis Kelamin']==='Laki-laki').length,'Laki-laki'],[r.filter(a=>a['Jenis Kelamin']==='Perempuan').length,'Perempuan'],[us.length?Math.round(us.reduce((a,b)=>a+ +b,0)/us.length):'-','Rata-rata usia (th)']].map((a,i)=>psTile(a,i,'a')).join('');
  $('all_n').textContent='('+r.length+' dari '+D.anggota.filter(AKT).length+' jiwa)';
  const empty='<div class="jempty"><div>'+IC.id+'</div><b>Tidak ada data yang cocok</b><p>Ubah kata kunci atau hapus sebagian filter.</p></div>';
  $('all_t').innerHTML=!r.length?empty:AV==='kartu'?'<div class="pcg">'+v.map(a=>pcard(a,{go:1,kel:a['Kepala Keluarga']})).join('')+'</div>':
    `<table class="rs"><tr><th class="aksi">Aksi</th>${ACOL.map(c=>`<th class="sortable${SK===c[0]?' on':''}" data-l="${c[1]}" tabindex="0" aria-sort="${SK===c[0]?(SD>0?'ascending':'descending'):'none'}" title="Klik untuk mengurutkan" onclick="sortAll('${c[0]}')" onkeydown="if(event.key==='Enter')sortAll('${c[0]}')">${c[1]}<i class="sa">${SK===c[0]?(SD>0?'▲':'▼'):'↕'}</i></th>`).join('')}</tr>`+
    v.map(a=>`<tr style="cursor:pointer" title="Buka data keluarga" onclick="pick('${a['ID Keluarga']}');tab(2)"><td data-l="" style="white-space:nowrap"><button class="alt sm" onclick="event.stopPropagation();editUmat('${a.ID}')">Edit</button> <button class="del sm" onclick="event.stopPropagation();delAng('${a.ID}')">Hapus</button></td>${ACOL.map(c=>`<td data-l="${c[1]}">${esc(a[c[0]])}</td>`).join('')}</tr>`).join('')+'</table>';
  $('all_p').innerHTML=`<button class="alt" ${PG?'':'disabled'} onclick="PG--;renderAll()">Sebelumnya</button><span style="font:13px system-ui,sans-serif;color:var(--mute)">Halaman ${PG+1} dari ${pages}</span><button class="alt" ${PG<pages-1?'':'disabled'} onclick="PG++;renderAll()">Berikutnya</button>`}
function editUmat(id){const a=D.anggota.find(x=>x.ID===id);if(!a)return;sel=a['ID Keluarga'];formAng(id)}
function sortAll(k){if(SK===k)SD=-SD;else{SK=k;SD=1}renderAll()}
let LM='masuk';function modeLogin(m){LM=m;const d=m==='daftar';$('m1').classList.toggle('on',!d);$('m2').classList.toggle('on',d);
  $('l_h').textContent=d?'Buat akun umat':'Selamat datang';$('l_p2').textContent=d?'Setelah mendaftar, akun aktif setelah disetujui admin lingkungan.':'Masuk untuk mengelola data umat lingkungan.';
  $('l_go').textContent=d?'Daftar':'Masuk';$('l_err').textContent=''}
(()=>{const T=['','Dashboard','Data keluarga','Akun pengguna','Impor dari Excel','Data seluruh umat'],o=tab;tab=function(n){o(n);$('ptitle').textContent=T[n]}})();
const usiaA=a=>a._usia!==undefined?a._usia:umur(a['Tgl Lahir']);
const URUT={'Kepala Keluarga':0,Istri:1,Suami:1,Anak:2,Menantu:3,Cucu:4,'Orang Tua':5,Saudara:6,Lainnya:7};
function urutAng(a,b){const x=URUT[a.Hubungan]??8,y=URUT[b.Hubungan]??8;if(x!==y)return x-y;const l=a['Tgl Lahir']||'9999',m=b['Tgl Lahir']||'9999';return l<m?-1:l>m?1:0}
const DC=[['Nama','Nama'],['Hubungan','Hubungan'],['Jenis Kelamin','L/P'],['Tgl Lahir','Tgl lahir'],['Status Baptis','Baptis'],['Pendidikan','Pendidikan'],['Status Pekerjaan','Status kerja'],['Jenis Pekerjaan/Instansi','Pekerjaan/instansi'],['Komuni','Komuni'],['Krisma','Krisma'],['Status Perkawinan','Perkawinan'],['Pelayanan','Pelayanan'],['Status Anggota','Status']];
$('f_box').insertAdjacentHTML('beforeend','<div class="sortbar"><select id="f_sort" onchange="SK=this.value;SD=1;PG=0;renderAll()">'+ACOL.map(c=>`<option value="${c[0]}">Urutkan: ${c[1]}</option>`).join('')+'</select><button type="button" class="alt" id="f_dir" onclick="SD=-SD;PG=0;renderAll()" aria-label="Balik urutan">▲</button></div>');$('f_sort').value=SK;
let KF=null;
function syncOpts(){FLT.forEach((f,i)=>{if(f[0]==='Pelayanan')return;const el=$('f'+i),have=new Set([...el.options].map(o=>o.value));
  [...new Set(D.anggota.map(a=>a[f[0]]).filter(Boolean))].forEach(v=>{if(!have.has(v))el.insertAdjacentHTML('beforeend','<option>'+esc(v)+'</option>')})})}
function goUmat(F,u){syncOpts();$('f_q').value='';FLT.forEach((f,i)=>$('f'+i).value=F[f[0]]||(f[0]==='Status Anggota'?'Aktif':''));$('f_u').value=u||'';PG=0;tab(5);renderAll()}
function renderKF(){$('kf').innerHTML=KF?`<div class="chip">${esc(KF.label)}<button onclick="KF=null;renderKF();renderList()" aria-label="Hapus filter">✕</button></div>`:''}
function goKel(kind,v){const fn={rumah:k=>(k['Status Rumah']||'Belum diisi')===v,lama:k=>lamaLbl(k)===v,besar:k=>besarLbl(k)===v,kosong:k=>!k[v]}[kind];
  KF=fn?{label:({rumah:'Status rumah',lama:'Lama pernikahan',besar:'Besar keluarga',kosong:'Belum diisi'})[kind]+': '+v,fn:fn}:null;$('q').value='';sel=null;tab(2);renderList();renderDetail();renderKF()}
$('dash').addEventListener('click',e=>{const t=e.target.closest('[data-go]');if(!t)return;const g=t.dataset;
  if(g.go==='u'){const F={};if(g.f)F[g.f]=g.v;if(g.f2)F[g.f2]=g.v2;goUmat(F,g.u||'')}else if(g.go==='j'){JK=g.j;JP=false;tab(7)}else goKel(g.kf,g.v)});
$('dash').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset&&e.target.dataset.go)e.target.click()});
const BLN=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const fmtTgl=t=>{if(!t)return '';const p=String(t).split('-');return p.length===3?(+p[2])+' '+BLN[+p[1]-1]+' '+p[0]:t};
let PP=0,PSK='Suami',PSD=1;
const PCOL=[['Suami','Suami'],['Istri','Istri'],['Tgl Pernikahan','Tgl pernikahan'],['Lama','Lama (th)'],['Usia Suami','Usia suami'],['Usia Istri','Usia istri'],['Alamat','Alamat'],['Telepon','Telepon']];
function pasAll(){const out=[];D.keluarga.forEach(k=>{const m=membersAll(k.ID).filter(AKT);
  const h=m.find(a=>a.Hubungan==='Kepala Keluarga'),sp=m.find(a=>a.Hubungan==='Istri'||a.Hubungan==='Suami');if(!h||!sp)return;
  const su=sp.Hubungan==='Suami'?sp:h,is=sp.Hubungan==='Suami'?h:sp,l=umur(k['Tgl Pernikahan']),ua=usiaA(su),ub=usiaA(is);
  out.push({id:k.ID,Suami:su.Nama,Istri:is.Nama,'Tgl Pernikahan':k['Tgl Pernikahan'],Lama:l==null?'':l,'Usia Suami':ua==null?'':ua,'Usia Istri':ub==null?'':ub,Alamat:k.Alamat,Telepon:k.Telepon})});return out}
function pasRows(){const q=$('p_q').value.toLowerCase(),lm=$('p_lama').value,bl=$('p_bln').value;
  const r=pasAll().filter(x=>{if(q&&!(x.Suami+' '+x.Istri+' '+x.Alamat).toLowerCase().includes(q))return false;
    if(bl&&(x['Tgl Pernikahan']||'').slice(5,7)!==bl)return false;
    if(lm){const L=x.Lama;if(lm==='kosong'){if(L!=='')return false}else{const ab=lm.split('-').map(Number);if(L===''||L<ab[0]||L>ab[1])return false}}return true});
  const num=['Lama','Usia Suami','Usia Istri'].includes(PSK);
  r.sort((a,b)=>{const x=a[PSK],y=b[PSK],c=num?(x===''?-1:x)-(y===''?-1:y):String(x).localeCompare(String(y),'id');return c*PSD||String(a.Suami).localeCompare(String(b.Suami),'id')});return r}
const IC={cal:'<svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/></svg>',pin:'<svg viewBox="0 0 24 24"><path d="M12 21s7-6.2 7-11a7 7 0 10-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>',clock:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/></svg>',phone:'<svg viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z"/></svg>',id:'<svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 11h4M7 14h6M15 10h2v3h-2z"/></svg>',note:'<svg viewBox="0 0 24 24"><path d="M6 4h9l3 3v13H6zM9 11h6M9 15h6"/></svg>'};
const ini=n=>String(n||'').trim().slice(0,1).toUpperCase();let PV='kartu';
function renderPas(){$('p_sort').value=PSK;$('p_dir').textContent=PSD>0?'▲':'▼';$('p_box').classList.toggle('cv',PV==='kartu');$('pv1').classList.toggle('on',PV==='kartu');$('pv2').classList.toggle('on',PV!=='kartu');
  const all=pasAll(),r=pasRows(),N=PV==='kartu'?24:25,pages=Math.max(1,Math.ceil(r.length/N));if(PP>=pages)PP=pages-1;const v=r.slice(PP*N,PP*N+N);
  const ls=all.map(x=>x.Lama).filter(x=>x!==''),yr=new Date().getFullYear(),jub=all.filter(x=>x['Tgl Pernikahan']&&[25,40,50,60].includes(yr-+x['Tgl Pernikahan'].slice(0,4))).length;
  $('p_sum').innerHTML=[[all.length,'Pasangan'],[ls.length?Math.round(ls.reduce((a,b)=>a+b,0)/ls.length):'-','Rata-rata lama menikah (th)'],[all.filter(x=>x.Lama!==''&&x.Lama<5).length,'Menikah kurang dari 5 th'],[jub,'Jubileum tahun ini (25, 40, 50, 60 th)']].map((a,i)=>psTile(a,i,'p')).join('');
  $('p_n').textContent='('+r.length+' dari '+all.length+' pasangan)';
  const empty='<div class="empty">Belum ada pasangan yang cocok. Pasangan dibaca dari anggota berhubungan "Kepala Keluarga" dan "Istri" atau "Suami".</div>';
  if(PV==='kartu')$('p_t').innerHTML=r.length?'<div class="cpg">'+v.map(x=>{const L=x.Lama,t=L===''?'t-':L>=50?'t50':L>=25?'t25':'t0',ua=x['Usia Suami']===''?'-':x['Usia Suami'],ub=x['Usia Istri']===''?'-':x['Usia Istri'];
    return `<div class="cp ${t}" onclick="pick('${x.id}');tab(2)"><div class="cp-top"><div class="av cpl">${ini(x.Suami)}${ini(x.Istri)}</div><div class="cp-n"><b>${esc(x.Suami)}</b><span><em>&amp;</em> ${esc(x.Istri)}</span></div><i class="bd ${t}">${L===''?'Tgl kosong':L+' th'}</i></div>
    <div class="cp-m">${IC.cal}<span>${x['Tgl Pernikahan']?fmtTgl(x['Tgl Pernikahan']):'Tanggal pernikahan belum diisi'}</span></div><div class="cp-m">${IC.pin}<span>${esc(x.Alamat)||'-'}</span></div>${x.Telepon?`<div class="cp-m">${IC.phone}<span>${esc(x.Telepon)}</span></div>`:''}
    <div class="cp-f"><span>Usia ${ua} · ${ub} th</span><button class="alt sm edt" onclick="event.stopPropagation();formKel('${x.id}')">Ubah</button></div></div>`}).join('')+'</div>':empty;
  else $('p_t').innerHTML=r.length?`<table class="rs"><tr><th class="aksi">Aksi</th><th>No</th>${PCOL.map(c=>`<th class="sortable${PSK===c[0]?' on':''}" data-l="${c[1]}" tabindex="0" aria-sort="${PSK===c[0]?(PSD>0?'ascending':'descending'):'none'}" title="Klik untuk mengurutkan" onclick="sortPas('${c[0]}')" onkeydown="if(event.key==='Enter')sortPas('${c[0]}')">${c[1]}<i class="sa">${PSK===c[0]?(PSD>0?'▲':'▼'):'↕'}</i></th>`).join('')}</tr>`+
    v.map((x,i)=>`<tr style="cursor:pointer" title="Buka data keluarga" onclick="pick('${x.id}');tab(2)"><td data-l="" style="white-space:nowrap"><button class="alt sm" onclick="event.stopPropagation();formKel('${x.id}')">Ubah</button></td><td data-l="No">${PP*N+i+1}</td>`+
    PCOL.map(c=>`<td data-l="${c[1]}">${esc(c[0]==='Tgl Pernikahan'?fmtTgl(x[c[0]]):x[c[0]])}</td>`).join('')+'</tr>').join('')+'</table>':empty;
  $('p_p').innerHTML=`<button class="alt" ${PP?'':'disabled'} onclick="PP--;renderPas()">Sebelumnya</button><span style="font:13px system-ui,sans-serif;color:var(--mute)">Halaman ${PP+1} dari ${pages}</span><button class="alt" ${PP<pages-1?'':'disabled'} onclick="PP++;renderPas()">Berikutnya</button>`;
  $('p_note').textContent=(D.keluarga.length-all.length)+' keluarga tanpa pasangan tidak ditampilkan di sini.'}
function sortPas(k){if(PSK===k)PSD=-PSD;else{PSK=k;PSD=1}renderPas()}
function xlsxPas(){unduhXlsx('data-pasangan.xlsx','Pasangan',['No','Suami','Istri','Tgl Pernikahan','Lama (tahun)','Usia suami','Usia istri','Alamat','Telepon'],pasRows().map((x,i)=>[i+1,x.Suami,x.Istri,x['Tgl Pernikahan'],x.Lama,x['Usia Suami'],x['Usia Istri'],x.Alamat,x.Telepon]))}
(()=>{const o=tab;tab=function(n){o(n);$('pas').style.display=n==6?'block':'none';$('t6').classList.toggle('on',n==6);if(n==6){$('ptitle').textContent='Data pasangan';renderPas()}}})();
const RECOVERY=/type=recovery/.test(location.hash);
sb.auth.onAuthStateChange(ev=>{if(ev==='PASSWORD_RECOVERY'){$('login').style.display='none';if(!$('dReset').open)$('dReset').showModal()}});
async function lupa(){const e=$('l_u').value.trim();if(!e){$('l_err').textContent='Isi email Anda dulu, lalu klik Lupa kata sandi.';return}
  const r=await sb.auth.resetPasswordForEmail(e,{redirectTo:location.origin+location.pathname});$('l_err').textContent='';
  msg(r.error?'Gagal: '+r.error.message:'Jika email terdaftar, tautan reset sudah dikirim. Cek kotak masuk dan folder spam.')}
async function simpanReset(){const a=$('r_p1').value;if(a.length<6||a!==$('r_p2').value){$('r_err').textContent='Kata sandi minimal 6 karakter dan harus sama.';return}
  const r=await sb.auth.updateUser({password:a});if(r.error){$('r_err').textContent=r.error.message;return}
  $('dReset').close();await sb.auth.signOut();history.replaceState(null,'',location.pathname);keluar();msg('Kata sandi diganti. Silakan masuk.')}
async function batalReset(){$('dReset').close();await sb.auth.signOut();history.replaceState(null,'',location.pathname);keluar()}
$('a_status').innerHTML=['Aktif','Pindah','Meninggal'].map(o=>`<option>${o}</option>`).join('');
$('f'+(FLT.length-1)).value='Aktif';
const pad=n=>String(n).padStart(2,'0'),HARI=['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
const hariIni=()=>new Date().toLocaleDateString('sv-SE');
const fmtH=t=>{if(!t)return '';const p=t.split('-').map(Number);return HARI[new Date(p[0],p[1]-1,p[2]).getDay()]+', '+p[2]+' '+BLN[p[1]-1]+' '+p[0]};
const wa=(tel,txt)=>{let n=String(tel||'').replace(/\D/g,'');if(!n)return '';if(n[0]==='0')n='62'+n.slice(1);return `<a class="wa" target="_blank" rel="noopener" href="https://wa.me/${n}?text=${encodeURIComponent(txt)}">Ucapkan</a>`};
let UM=new Date().getMonth();
function extra(){const ad=ME&&ME.role==='admin',km={};D.keluarga.forEach(k=>km[k.ID]=k);let h='',i=0;
  const card=(t,b)=>`<div class="card" style="--i:${i++}"><h3>${t}</h3>${b}</div>`,row=(d,t,w)=>`<div class="ur"><b>${d}</b><span>${t}</span>${w||''}</div>`;
  const ag=(D.jadwal||[]).filter(j=>j.tanggal>=hariIni()).sort((a,b)=>a.tanggal.localeCompare(b.tanggal)).slice(0,6);
  h+=card('Agenda terdekat',ag.length?ag.map(j=>`<div class="ur" data-go="j" data-j="${esc(j.jenis)}" tabindex="0"><b>${+j.tanggal.slice(8)}</b><span>${esc(j.jenis)}<small>${fmtH(j.tanggal)} ${esc(j.jam)} · ${esc(j.tuan_rumah||j.petugas||j.lokasi)}</small></span></div>`).join(''):'<div class="empty">Belum ada jadwal mendatang.</div>');
  if(!ad)return h;
  const sel=`<select class="msel" onchange="UM=+this.value;renderDash()">${BLN.map((b,x)=>`<option value="${x}"${x===UM?' selected':''}>${b}</option>`).join('')}</select>`,yr=new Date().getFullYear(),mm=pad(UM+1);
  const ul=D.anggota.filter(AKT).filter(a=>(a['Tgl Lahir']||'').slice(5,7)===mm).map(a=>{const k=km[a['ID Keluarga']]||{},u=yr-+a['Tgl Lahir'].slice(0,4);return{d:+a['Tgl Lahir'].slice(8,10),t:`${esc(a.Nama)}<small>${u} tahun · ${esc(k['Kepala Keluarga']||'')}</small>`,w:wa(k.Telepon,`Selamat ulang tahun ke-${u}, ${a.Nama}! Semoga Tuhan memberkati dan menyertai Anda selalu. Salam dari Lingkungan Santo Paulus Malang.`)}}).sort((a,b)=>a.d-b.d);
  h+=card('Ulang tahun '+sel,ul.length?ul.map(x=>row(x.d,x.t,x.w)).join(''):'<div class="empty">Tidak ada ulang tahun bulan ini.</div>');
  const pn=pasAll().filter(x=>(x['Tgl Pernikahan']||'').slice(5,7)===mm).map(x=>{const u=yr-+x['Tgl Pernikahan'].slice(0,4),k=km[x.id]||{};return{d:+x['Tgl Pernikahan'].slice(8,10),t:`${esc(x.Suami)} &amp; ${esc(x.Istri)}<small>ke-${u} tahun</small>`,w:wa(k.Telepon,`Selamat ulang tahun pernikahan ke-${u}, ${x.Suami} & ${x.Istri}! Semoga kasih dan berkat Tuhan selalu menyertai keluarga Anda. Salam dari Lingkungan Santo Paulus Malang.`)}}).sort((a,b)=>a.d-b.d);
  h+=card('Ulang tahun pernikahan '+sel,pn.length?pn.map(x=>row(x.d,x.t,x.w)).join(''):'<div class="empty">Tidak ada ulang tahun pernikahan bulan ini.</div>');
  const A=D.anggota.filter(AKT),K=D.keluarga,ms=(r,f)=>r.filter(x=>!x[f]).length,u=(l,f)=>({label:l,value:ms(A,f),a:{go:'u',f:f,v:'__kosong'}}),kk=(l,f)=>({label:l,value:ms(K,f),a:{go:'k',kf:'kosong',v:f}});
  h+=card('Kelengkapan data <small class="sub2">yang belum diisi</small>',hbar([{label:'Tanggal lahir',value:A.filter(a=>!a['Tgl Lahir']).length,a:{go:'u',u:'kosong'}},u('Jenis kelamin','Jenis Kelamin'),u('Pendidikan','Pendidikan'),u('Status pekerjaan','Status Pekerjaan'),u('Status baptis','Status Baptis'),kk('No KK keluarga','No KK'),kk('Telepon keluarga','Telepon'),kk('Alamat keluarga','Alamat')],null,C.brick));
  return h}
const JN=['Doa Lingkungan','Tugas Tata Tertib','Tugas Parkir','Tugas Tata Altar','Tugas Koor','Latihan Koor'];let JK='Doa Lingkungan',JP=false;
const JC={'Doa Lingkungan':C.teal,'Tugas Tata Tertib':C.navy,'Tugas Parkir':C.gold,'Tugas Tata Altar':C.plum,'Tugas Koor':C.brick,'Latihan Koor':C.sky},BLNS=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
function giliranHtml(){const t=hariIni(),last={},fut=new Set();(D.jadwal||[]).filter(j=>j.jenis==='Doa Lingkungan'&&j.id_keluarga).forEach(j=>{if(j.tanggal>=t)fut.add(j.id_keluarga);else if(!last[j.id_keluarga]||j.tanggal>last[j.id_keluarga])last[j.id_keluarga]=j.tanggal});
  const c=D.keluarga.filter(k=>!fut.has(k.ID)&&members(k.ID).length).sort((a,b)=>(last[a.ID]||'').localeCompare(last[b.ID]||'')||a['Kepala Keluarga'].localeCompare(b['Kepala Keluarga'])).slice(0,6);
  return `<div class="gh"><h3>Usulan giliran tuan rumah</h3><p>Keluarga yang belum pernah atau paling lama tidak menjadi tuan rumah, dan belum punya jadwal mendatang.</p><div class="gg">${c.map(k=>`<div class="gc"><b>${esc(k['Kepala Keluarga'])}</b><span>${last[k.ID]?'Terakhir: '+fmtH(last[k.ID]):'Belum pernah jadi tuan rumah'}</span><button class="alt sm" onclick="formJad(null,'${k.ID}')">Jadwalkan</button></div>`).join('')}</div></div>`}
function renderJad(){const ad=ME&&ME.role==='admin',t=hariIni(),J=D.jadwal||[],doa=JK==='Doa Lingkungan',up=n=>J.filter(j=>j.jenis===n&&j.tanggal>=t).length;
  const r=J.filter(j=>j.jenis===JK&&(JP?j.tanggal<t:j.tanggal>=t)).sort((a,b)=>JP?b.tanggal.localeCompare(a.tanggal):a.tanggal.localeCompare(b.tanggal));
  const tm=new Date();tm.setDate(tm.getDate()+1);const bsk=tm.toLocaleDateString('sv-SE');let cur='',items='';
  r.forEach(j=>{const ym=j.tanggal.slice(0,7);if(ym!==cur){cur=ym;items+=`<h4 class="jm-h">${BLN[+ym.slice(5)-1]} ${ym.slice(0,4)}</h4>`}
    const p=j.tanggal.split('-').map(Number),dt=new Date(p[0],p[1]-1,p[2]),tag=j.tanggal===t?'<i class="tg now">Hari ini</i>':j.tanggal===bsk?'<i class="tg">Besok</i>':'';
    const pet=!doa&&j.petugas?`<div class="jp">${j.petugas.split(',').map(x=>x.trim()).filter(Boolean).map(x=>`<span>${esc(x)}</span>`).join('')}</div>`:'';
    items+=`<div class="ji" style="--c:${JC[j.jenis]||C.navy}"><div class="jd"><b>${p[2]}</b><span>${BLNS[p[1]-1]}</span><small>${HARI[dt.getDay()]}</small></div><div class="jb"><div class="jt">${doa?'Tuan rumah: '+esc(j.tuan_rumah):esc(JK)}${tag}</div>
    <div class="jm">${j.jam?`<span>${IC.clock}${esc(j.jam)}</span>`:''}${j.lokasi?`<span>${IC.pin}${esc(j.lokasi)}</span>`:''}</div>${pet}${j.catatan?`<div class="jc">${esc(j.catatan)}</div>`:''}</div>${ad?`<div class="ja"><button class="alt sm" onclick="formJad('${j.id}')">Ubah</button><button class="del sm" onclick="hapusJad('${j.id}')">Hapus</button></div>`:''}</div>`});
  $('jad').innerHTML=`<div class="jl"><nav class="jcats">${JN.map(n=>`<button class="jcat${n===JK?' on':''}" style="--c:${JC[n]}" onclick="JK='${n}';renderJad()"><i></i><span>${n}</span><em>${up(n)}</em></button>`).join('')}</nav>
  <div class="jr"><div class="jh"><div><h2>${JK}</h2><p>${up(JK)} jadwal mendatang</p></div><div class="row"><div class="seg"><button class="${JP?'':'on'}" onclick="JP=false;renderJad()">Akan datang</button><button class="${JP?'on':''}" onclick="JP=true;renderJad()">Sudah lewat</button></div>${ad?'<button class="alt" onclick="jadImpor()">Impor Excel</button><button onclick="formJad()">Tambah jadwal</button>':''}</div></div>
  ${items||`<div class="jempty"><div>${IC.cal}</div><b>${JP?'Belum ada riwayat jadwal':'Belum ada jadwal mendatang'}</b><p>${ad?'Klik Tambah jadwal untuk membuat jadwal '+JK+'.':'Jadwal akan tampil di sini setelah diatur oleh pengurus.'}</p></div>`}${doa&&ad&&!JP?giliranHtml():''}</div></div>`}
function jadUi(){const j=$('j_jenis').value,doa=j==='Doa Lingkungan',tug=j.startsWith('Tugas');$('j_kelw').style.display=doa?'':'none';$('j_petw').style.display=doa?'none':'';
  $('j_petL').textContent=tug?'Petugas':'Dirigen / pengisi';$('j_jamL').textContent=tug?'Waktu / misa':'Jam'}
let JE=null;
function formJad(id,kelId){JE=id||null;const j=(D.jadwal||[]).find(x=>x.id===id)||{};$('j_jenis').innerHTML=JN.map(n=>`<option>${n}</option>`).join('');$('j_jenis').value=j.jenis||JK;
  $('j_kel').innerHTML='<option value="">(pilih keluarga)</option>'+[...D.keluarga].sort((a,b)=>a['Kepala Keluarga'].localeCompare(b['Kepala Keluarga'])).map(k=>`<option value="${k.ID}">${esc(k['Kepala Keluarga'])}</option>`).join('');
  $('j_kel').value=j.id_keluarga||kelId||'';$('j_tgl').value=j.tanggal||'';$('j_jam').value=j.jam||'';$('j_lok').value=j.lokasi||(kelId?((D.keluarga.find(k=>k.ID===kelId)||{}).Alamat||''):'');$('j_pet').value=j.petugas||'';$('j_cat').value=j.catatan||'';jadUi();$('dJad').showModal()}
function simpanJad(){const jn=$('j_jenis').value,tg=$('j_tgl').value;if(!tg){msg('Tanggal wajib diisi');return}const kid=jn==='Doa Lingkungan'?$('j_kel').value:'',k=D.keluarga.find(x=>x.ID===kid)||{};
  if(jn==='Doa Lingkungan'&&!kid){msg('Pilih keluarga tuan rumah');return}
  call('jadwalSimpan',[{id:JE,jenis:jn,tanggal:tg,jam:$('j_jam').value.trim(),id_keluarga:kid,tuan_rumah:k['Kepala Keluarga']||'',lokasi:$('j_lok').value.trim(),petugas:jn==='Doa Lingkungan'?'':$('j_pet').value.trim(),catatan:$('j_cat').value.trim()}],()=>{$('dJad').close();JK=jn;msg('Jadwal tersimpan');load()})}
function hapusJad(id){if(confirm('Hapus jadwal ini?'))call('jadwalHapus',[id],()=>{msg('Jadwal dihapus');load()})}
let KE=null,KQ='';
function renderKun(){const had=document.activeElement&&document.activeElement.id==='kq',km={};D.keluarga.forEach(k=>km[k.ID]=k);const last={};(D.kunj||[]).forEach(v=>{if(!last[v.id_keluarga]||v.tanggal>last[v.id_keluarga])last[v.id_keluarga]=v.tanggal});
  const lim=new Date();lim.setMonth(lim.getMonth()-6);const bl=lim.toLocaleDateString('sv-SE'),bel=D.keluarga.filter(k=>members(k.ID).length&&(!last[k.ID]||last[k.ID]<bl)).sort((a,b)=>(last[a.ID]||'').localeCompare(last[b.ID]||''));
  const r=(D.kunj||[]).filter(v=>!KQ||((km[v.id_keluarga]||{})['Kepala Keluarga']||'').toLowerCase().includes(KQ));let cur='',items='';
  r.forEach(v=>{const ym=v.tanggal.slice(0,7);if(ym!==cur){cur=ym;items+=`<h4 class="jm-h">${BLN[+ym.slice(5)-1]} ${ym.slice(0,4)}</h4>`}const p=v.tanggal.split('-').map(Number),dt=new Date(p[0],p[1]-1,p[2]),k=km[v.id_keluarga]||{};
    items+=`<div class="ji" style="--c:${C.gold}"><div class="jd"><b>${p[2]}</b><span>${BLNS[p[1]-1]}</span><small>${HARI[dt.getDay()]}</small></div><div class="jb"><div class="jt">${esc(k['Kepala Keluarga']||'-')}</div><div class="jm">${v.petugas?`<span><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-3.6 3-6 7-6s7 2.4 7 6"/></svg>Petugas: ${esc(v.petugas)}</span>`:''}${k.Alamat?`<span>${IC.pin}${esc(k.Alamat)}</span>`:''}</div>${v.catatan?`<div class="jc">${esc(v.catatan)}</div>`:''}</div><div class="ja"><button class="alt sm" onclick="formKun('${v.id}')">Ubah</button><button class="del sm" onclick="hapusKun('${v.id}')">Hapus</button></div></div>`});
  $('kun').innerHTML=`<div class="jh"><div><h2>Catatan kunjungan</h2><p>${(D.kunj||[]).length} kunjungan tercatat</p></div><div class="row"><input class="search" id="kq" style="width:230px;margin:0" placeholder="Cari nama keluarga" value="${esc(KQ)}" oninput="KQ=this.value.toLowerCase();renderKun()"><button onclick="formKun()">Catat kunjungan</button></div></div>
  ${items||`<div class="jempty"><div>${IC.note}</div><b>Belum ada catatan kunjungan</b><p>Klik Catat kunjungan untuk mencatat kunjungan pertama.</p></div>`}
  <div class="gh"><h3>Belum dikunjungi lebih dari 6 bulan <span class="sub2">(${bel.length} keluarga)</span></h3><p>Diurutkan dari yang paling lama tidak dikunjungi.</p><div class="gg">${bel.slice(0,9).map(k=>`<div class="gc"><b>${esc(k['Kepala Keluarga'])}</b><span>${last[k.ID]?'Terakhir: '+fmtH(last[k.ID]):'Belum pernah dikunjungi'}</span><button class="alt sm" onclick="formKun(null,'${k.ID}')">Catat kunjungan</button></div>`).join('')}</div></div>`;
  if(had){const e=$('kq');e.focus();e.setSelectionRange(e.value.length,e.value.length)}}
function formKun(id,kelId){KE=id||null;const v=(D.kunj||[]).find(x=>x.id===id)||{};
  $('v_kel').innerHTML='<option value="">(pilih keluarga)</option>'+[...D.keluarga].sort((a,b)=>a['Kepala Keluarga'].localeCompare(b['Kepala Keluarga'])).map(k=>`<option value="${k.ID}">${esc(k['Kepala Keluarga'])}</option>`).join('');
  $('v_kel').value=v.id_keluarga||kelId||'';$('v_tgl').value=v.tanggal||hariIni();$('v_pet').value=v.petugas||'';$('v_cat').value=v.catatan||'';$('dKun').showModal()}
function simpanKun(){if(!$('v_tgl').value||!$('v_kel').value){msg('Tanggal dan keluarga wajib diisi');return}
  call('kunjSimpan',[{id:KE,tanggal:$('v_tgl').value,id_keluarga:$('v_kel').value,petugas:$('v_pet').value.trim(),catatan:$('v_cat').value.trim()}],()=>{$('dKun').close();msg('Kunjungan tersimpan');load()})}
function hapusKun(id){if(confirm('Hapus catatan ini?'))call('kunjHapus',[id],()=>{msg('Catatan dihapus');load()})}
(()=>{const o=tab;tab=function(n){o(n);$('jad').style.display=n==7?'block':'none';$('kun').style.display=n==8?'block':'none';$('t7').classList.toggle('on',n==7);$('t8').classList.toggle('on',n==8);
  const adm=ME&&ME.role==='admin';$('b_cetak').style.display=adm&&n==1?'':'none';$('b_xlsx').style.display=adm&&n==5?'':'none';
  if(n==7){$('ptitle').textContent='Jadwal';renderJad()}if(n==8){$('ptitle').textContent='Catatan kunjungan';renderKun()}}})();
window.APP_OK=true;
