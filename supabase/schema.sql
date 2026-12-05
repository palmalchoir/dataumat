-- Pendataan Umat Lingkungan Santo Paulus Malang
-- Jalankan sekali di Supabase: SQL Editor > New query > tempel > Run.

create table public.keluarga (
  id uuid primary key default gen_random_uuid(),
  no_kk text not null default '',
  kepala_keluarga text not null,
  alamat text not null default '',
  tgl_pernikahan date,
  telepon text not null default '',
  status_rumah text not null default '',
  catatan text not null default '',
  created_at timestamptz not null default now()
);

create table public.anggota (
  id uuid primary key default gen_random_uuid(),
  id_keluarga uuid not null references public.keluarga(id) on delete cascade,
  nama text not null,
  hubungan text not null default '',
  jenis_kelamin text not null default '',
  tgl_lahir date,
  status_baptis text not null default '',
  pendidikan text not null default '',
  status_pekerjaan text not null default '',
  jenis_pekerjaan text not null default '',
  catatan text not null default '',
  komuni text not null default '',
  krisma text not null default '',
  status_perkawinan text not null default '',
  pelayanan text not null default '',
  created_at timestamptz not null default now()
);
create index on public.anggota (id_keluarga);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  role text not null default 'umat' check (role in ('admin', 'umat')),
  status text not null default 'pending' check (status in ('pending', 'aktif', 'ditolak')),
  id_keluarga uuid references public.keluarga(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.pengaturan (kunci text primary key, nilai text not null);
insert into public.pengaturan values ('tamu', '1'); -- mode tamu aktif

-- Profil dibuat otomatis saat orang mendaftar (status: pending).
create function public.buat_profil() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email);
  return new;
end $$;
create trigger saat_daftar after insert on auth.users
  for each row execute function public.buat_profil();

-- Peran dan keluarga milik pengguna yang sedang login (hanya jika status aktif).
create function public.peran() returns text
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid() and status = 'aktif' $$;
create function public.kel_saya() returns uuid
language sql stable security definer set search_path = public as $$
  select id_keluarga from public.profiles where id = auth.uid() and status = 'aktif' $$;

alter table public.keluarga enable row level security;
alter table public.anggota enable row level security;
alter table public.profiles enable row level security;
alter table public.pengaturan enable row level security;

-- Admin: semua. Umat: hanya keluarganya sendiri (tidak bisa menambah/menghapus keluarga).
create policy kel_admin on public.keluarga for all
  using (public.peran() = 'admin') with check (public.peran() = 'admin');
create policy kel_umat_baca on public.keluarga for select
  using (id = public.kel_saya());
create policy kel_umat_ubah on public.keluarga for update
  using (id = public.kel_saya() and public.peran() = 'umat')
  with check (id = public.kel_saya());

create policy ang_admin on public.anggota for all
  using (public.peran() = 'admin') with check (public.peran() = 'admin');
create policy ang_umat on public.anggota for all
  using (id_keluarga = public.kel_saya() and public.peran() = 'umat')
  with check (id_keluarga = public.kel_saya() and public.peran() = 'umat');

-- Profil: lihat milik sendiri; admin lihat dan ubah semua. Umat tidak bisa menaikkan perannya.
create policy prof_baca on public.profiles for select
  using (id = auth.uid() or public.peran() = 'admin');
create policy prof_admin_ubah on public.profiles for update
  using (public.peran() = 'admin') with check (public.peran() = 'admin');

create policy set_admin on public.pengaturan for all
  using (public.peran() = 'admin') with check (public.peran() = 'admin');

-- Mode tamu: bisa melihat data seperti admin, kecuali No KK dan tanggal lahir (hanya usia).
create function public.tamu_aktif() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select nilai = '1' from public.pengaturan where kunci = 'tamu'), false) $$;

create function public.data_tamu() returns jsonb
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
        'krisma', krisma, 'status_perkawinan', status_perkawinan, 'pelayanan', pelayanan,
        'usia', case when tgl_lahir is null then null
                     else extract(year from age(current_date, tgl_lahir))::int end)), '[]'::jsonb)  -- tgl_lahir disembunyikan, usia saja
      from public.anggota));
end $$;
grant execute on function public.tamu_aktif(), public.data_tamu() to anon, authenticated;

-- Izin Data API. Sejak 2026 Supabase tidak lagi memberi izin otomatis pada tabel baru,
-- tanpa GRANT ini aplikasi menerima "permission denied" meski aturan RLS sudah benar.
grant select, insert, update, delete on public.keluarga, public.anggota to authenticated;
grant select, update on public.profiles, public.pengaturan to authenticated;
grant execute on function public.peran(), public.kel_saya() to authenticated;

-- SETELAH Anda mendaftar di aplikasi dengan email Anda, jadikan diri Anda admin:
-- update public.profiles set role = 'admin', status = 'aktif' where email = 'EMAIL_ANDA@contoh.com';
