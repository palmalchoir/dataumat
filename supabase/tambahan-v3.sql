-- Tambahan v3: riwayat perubahan (audit). Jalankan SEKALI di SQL Editor Supabase.
-- Setiap tambah/ubah/hapus pada keluarga, anggota, jadwal, kunjungan, dan akun dicatat otomatis.

create table if not exists public.riwayat (
  id bigint generated always as identity primary key,
  waktu timestamptz not null default now(),
  user_id uuid,
  email text,
  tabel text not null,
  aksi text not null,          -- INSERT / UPDATE / DELETE
  id_baris uuid,
  ringkasan text not null default '',
  sebelum jsonb,
  sesudah jsonb
);
create index if not exists riwayat_waktu on public.riwayat (waktu desc);
alter table public.riwayat enable row level security;
create policy riw_admin on public.riwayat for select using (public.peran() = 'admin');
grant select on public.riwayat to authenticated;

create or replace function public.catat_riwayat() returns trigger
language plpgsql security definer set search_path = public as $$
declare r record; j jsonb; em text;
begin
  select email into em from public.profiles where id = auth.uid();
  if tg_op = 'DELETE' then r := old; else r := new; end if;
  j := to_jsonb(r);
  insert into public.riwayat (user_id, email, tabel, aksi, id_baris, ringkasan, sebelum, sesudah)
  values (auth.uid(), em, tg_table_name, tg_op, r.id,
          coalesce(j->>'nama', j->>'kepala_keluarga', j->>'jenis', j->>'email', ''),
          case when tg_op <> 'INSERT' then to_jsonb(old) end,
          case when tg_op <> 'DELETE' then to_jsonb(new) end);
  return coalesce(new, old);
end $$;

drop trigger if exists log_keluarga on public.keluarga;
create trigger log_keluarga after insert or update or delete on public.keluarga for each row execute function public.catat_riwayat();
drop trigger if exists log_anggota on public.anggota;
create trigger log_anggota after insert or update or delete on public.anggota for each row execute function public.catat_riwayat();
drop trigger if exists log_jadwal on public.jadwal;
create trigger log_jadwal after insert or update or delete on public.jadwal for each row execute function public.catat_riwayat();
drop trigger if exists log_kunjungan on public.kunjungan;
create trigger log_kunjungan after insert or update or delete on public.kunjungan for each row execute function public.catat_riwayat();
drop trigger if exists log_profiles on public.profiles;
create trigger log_profiles after update or delete on public.profiles for each row execute function public.catat_riwayat();
