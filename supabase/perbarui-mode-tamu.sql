-- Untuk proyek yang sudah berjalan: jalankan di SQL Editor Supabase (cukup sekali).
-- Mode tamu: data seperti admin, kecuali No KK dan tanggal lahir (diganti usia).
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
        'krisma', krisma, 'status_perkawinan', status_perkawinan, 'pelayanan', pelayanan,
        'usia', case when tgl_lahir is null then null
                     else extract(year from age(current_date, tgl_lahir))::int end)), '[]'::jsonb)  -- tgl_lahir disembunyikan, usia saja
      from public.anggota));
end $$;
