-- Tambahan v2: status anggota, jadwal (doa, tugas gereja, latihan koor), catatan kunjungan.
-- Jalankan SEKALI di SQL Editor (proyek baru: jalankan schema.sql dulu, baru file ini).

alter table public.anggota
  add column if not exists status_anggota text not null default 'Aktif',  -- Aktif / Pindah / Meninggal
  add column if not exists tgl_status date;

create table if not exists public.jadwal (
  id uuid primary key default gen_random_uuid(),
  jenis text not null,   -- Doa Lingkungan, Tugas Tata Tertib, Tugas Parkir, Tugas Tata Altar, Tugas Koor, Latihan Koor
  tanggal date not null,
  jam text not null default '',
  id_keluarga uuid references public.keluarga(id) on delete set null,  -- tuan rumah doa
  tuan_rumah text not null default '',
  lokasi text not null default '',
  petugas text not null default '',
  catatan text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists jadwal_tanggal on public.jadwal (tanggal);

create table if not exists public.kunjungan (
  id uuid primary key default gen_random_uuid(),
  tanggal date not null,
  id_keluarga uuid not null references public.keluarga(id) on delete cascade,
  petugas text not null default '',
  catatan text not null default '',
  created_at timestamptz not null default now()
);

alter table public.jadwal enable row level security;
alter table public.kunjungan enable row level security;

-- Jadwal: admin kelola; umat dan tamu hanya melihat. Kunjungan: khusus admin.
create policy jad_admin on public.jadwal for all
  using (public.peran() = 'admin') with check (public.peran() = 'admin');
create policy jad_baca on public.jadwal for select to authenticated
  using (public.peran() is not null);
create policy jad_tamu on public.jadwal for select to anon
  using (public.tamu_aktif());
create policy kun_admin on public.kunjungan for all
  using (public.peran() = 'admin') with check (public.peran() = 'admin');

grant select, insert, update, delete on public.jadwal, public.kunjungan to authenticated;
grant select on public.jadwal to anon;

-- Mode tamu: tambahkan status anggota.
create or replace function public.data_tamu() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.tamu_aktif() then raise exception 'Akses tamu dinonaktifkan'; end if;
  return jsonb_build_object(
    'keluarga', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', id, 'kepala_keluarga', kepala_keluarga, 'alamat', alamat,
        'tgl_pernikahan', tgl_pernikahan, 'telepon', telepon,
        'status_rumah', status_rumah, 'catatan', catatan)), '[]'::jsonb)   -- no_kk disembunyikan
      from public.keluarga),
    'anggota', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', id, 'id_keluarga', id_keluarga, 'nama', nama, 'hubungan', hubungan,
        'jenis_kelamin', jenis_kelamin, 'status_baptis', status_baptis,
        'pendidikan', pendidikan, 'status_pekerjaan', status_pekerjaan,
        'jenis_pekerjaan', jenis_pekerjaan, 'catatan', catatan, 'komuni', komuni,
        'krisma', krisma, 'status_perkawinan', status_perkawinan, 'pelayanan', pelayanan, 'status_anggota', status_anggota,
        'usia', case when tgl_lahir is null then null
                     else extract(year from age(current_date, tgl_lahir))::int end)), '[]'::jsonb)  -- tgl_lahir disembunyikan, usia saja
      from public.anggota));
end $$;
