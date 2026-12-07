-- Padanan nama instansi BKN yang diatur admin + riwayat impor/hapus periode.

-- 1. Padanan: nama di file BKN -> nama di daftar acuan (referensi_kluster_instansi.js),
--    atau klaster untuk instansi yang tidak ada di daftar acuan.
create table if not exists public.bkn_padanan (
  nama_bkn   text primary key,
  nama_ref   text,
  kluster    text check (kluster in ('A','B','C','D','E','F','G','H')),
  catatan    text,
  updated_at timestamptz not null default now(),
  check (nama_ref is not null or kluster is not null)
);
alter table public.bkn_padanan enable row level security;
drop policy if exists bkn_padanan_read_public on public.bkn_padanan;
create policy bkn_padanan_read_public on public.bkn_padanan for select using (true);
drop policy if exists bkn_padanan_admin_write on public.bkn_padanan;
create policy bkn_padanan_admin_write on public.bkn_padanan for all to authenticated
  using (((auth.jwt() -> 'app_metadata') ->> 'role') = 'admin')
  with check (((auth.jwt() -> 'app_metadata') ->> 'role') = 'admin');
grant select on public.bkn_padanan to anon, authenticated;
grant insert, update, delete on public.bkn_padanan to authenticated;

insert into public.bkn_padanan (nama_bkn, nama_ref, kluster, catatan) values
  ('Pemerintah Kab. Nduga', 'Kabupaten Nduga', null, 'Padanan awal'),
  ('Badan Gizi Nasional', null, 'C', 'Tidak ada di daftar tujuan surat')
on conflict (nama_bkn) do nothing;

-- 2. Log impor, hapus, dan padanan (hanya admin yang bisa melihat).
create table if not exists public.bkn_impor_log (
  id bigint generated always as identity primary key,
  aksi text not null,
  snapshot_key text,
  keterangan text,
  instansi integer,
  total integer,
  oleh text,
  waktu timestamptz not null default now()
);
alter table public.bkn_impor_log enable row level security;
drop policy if exists bkn_impor_log_admin on public.bkn_impor_log;
create policy bkn_impor_log_admin on public.bkn_impor_log for all to authenticated
  using (((auth.jwt() -> 'app_metadata') ->> 'role') = 'admin')
  with check (((auth.jwt() -> 'app_metadata') ->> 'role') = 'admin');
grant select, insert on public.bkn_impor_log to authenticated;

-- 3. Impor: sama seperti sebelumnya + mencatat log.
create or replace function public.bkn_import_snapshot(p_key text, p_label text, p_date date, p_source text, p_rows jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare n integer; t integer; ganti boolean;
begin
  if coalesce((auth.jwt() -> 'app_metadata') ->> 'role', '') <> 'admin' then
    raise exception 'Hanya admin yang dapat mengimpor data BKN';
  end if;
  if p_key is null or p_key !~ '^[a-z0-9-]{3,40}$' then raise exception 'Kode periode tidak valid'; end if;
  if p_date is null then raise exception 'Tanggal penarikan data wajib diisi'; end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) = 0 then raise exception 'Tidak ada baris data'; end if;

  select exists(select 1 from public.bkn_eksisting where snapshot_key = p_key) into ganti;
  delete from public.bkn_eksisting where snapshot_key = p_key;
  insert into public.bkn_eksisting (snapshot_key, nama, terampil, mahir, penyelia, ahli_pertama, ahli_muda, ahli_madya, ahli_utama,
    total, snapshot_label, source_file, snapshot_date)
  select p_key, btrim(r->>'nama'),
    coalesce((r->>'terampil')::int,0), coalesce((r->>'mahir')::int,0), coalesce((r->>'penyelia')::int,0),
    coalesce((r->>'ahli_pertama')::int,0), coalesce((r->>'ahli_muda')::int,0), coalesce((r->>'ahli_madya')::int,0),
    coalesce((r->>'ahli_utama')::int,0),
    coalesce((r->>'terampil')::int,0) + coalesce((r->>'mahir')::int,0) + coalesce((r->>'penyelia')::int,0)
      + coalesce((r->>'ahli_pertama')::int,0) + coalesce((r->>'ahli_muda')::int,0) + coalesce((r->>'ahli_madya')::int,0)
      + coalesce((r->>'ahli_utama')::int,0),
    coalesce(nullif(btrim(p_label),''), p_key), coalesce(nullif(btrim(p_source),''), 'impor Excel'), p_date
  from jsonb_array_elements(p_rows) r
  where nullif(btrim(r->>'nama'), '') is not null;
  get diagnostics n = row_count;
  select coalesce(sum(total),0) into t from public.bkn_eksisting where snapshot_key = p_key;
  insert into public.bkn_impor_log (aksi, snapshot_key, keterangan, instansi, total, oleh)
  values (case when ganti then 'impor ulang' else 'impor' end, p_key, coalesce(nullif(btrim(p_source),''), 'impor Excel'), n, t, auth.jwt() ->> 'email');
  return jsonb_build_object('key', p_key, 'instansi', n, 'total', t);
end $$;

-- 4. Hapus satu periode (admin).
create or replace function public.bkn_hapus_snapshot(p_key text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare n integer; t integer; sisa integer;
begin
  if coalesce((auth.jwt() -> 'app_metadata') ->> 'role', '') <> 'admin' then
    raise exception 'Hanya admin yang dapat menghapus periode';
  end if;
  select count(distinct snapshot_key) into sisa from public.bkn_eksisting;
  if sisa <= 1 then raise exception 'Periode terakhir yang tersisa tidak bisa dihapus'; end if;
  select count(*), coalesce(sum(total),0) into n, t from public.bkn_eksisting where snapshot_key = p_key;
  if n = 0 then raise exception 'Periode % tidak ditemukan', p_key; end if;
  delete from public.bkn_eksisting where snapshot_key = p_key;
  insert into public.bkn_impor_log (aksi, snapshot_key, keterangan, instansi, total, oleh)
  values ('hapus', p_key, null, n, t, auth.jwt() ->> 'email');
  return jsonb_build_object('key', p_key, 'instansi', n, 'total', t);
end $$;

-- 5. Simpan padanan (admin): [{nama_bkn, nama_ref|null, kluster|null, catatan}]
create or replace function public.bkn_simpan_padanan(p_rows jsonb)
returns integer language plpgsql security invoker set search_path = '' as $$
declare n integer;
begin
  if coalesce((auth.jwt() -> 'app_metadata') ->> 'role', '') <> 'admin' then
    raise exception 'Hanya admin yang dapat mengubah padanan';
  end if;
  insert into public.bkn_padanan (nama_bkn, nama_ref, kluster, catatan, updated_at)
  select btrim(r->>'nama_bkn'), nullif(btrim(r->>'nama_ref'),''), nullif(btrim(r->>'kluster'),''), nullif(btrim(r->>'catatan'),''), now()
  from jsonb_array_elements(p_rows) r
  where nullif(btrim(r->>'nama_bkn'),'') is not null
    and (nullif(btrim(r->>'nama_ref'),'') is not null or nullif(btrim(r->>'kluster'),'') is not null)
  on conflict (nama_bkn) do update set nama_ref = excluded.nama_ref, kluster = excluded.kluster, catatan = excluded.catatan, updated_at = now();
  get diagnostics n = row_count;
  if n > 0 then
    insert into public.bkn_impor_log (aksi, keterangan, instansi, oleh) values ('padanan', n || ' padanan disimpan', n, auth.jwt() ->> 'email');
  end if;
  return n;
end $$;

-- 6. Daftar periode untuk riwayat (publik: tanpa nama admin).
create or replace function public.bkn_riwayat_json() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select coalesce(jsonb_agg(s order by s->>'date' desc), '[]'::jsonb) from (
    select jsonb_build_object('key', snapshot_key, 'label', max(snapshot_label), 'date', max(snapshot_date),
      'instansi', count(*), 'total', sum(total), 'source', max(source_file), 'diimpor', max(created_at)) as s
    from public.bkn_eksisting group by snapshot_key
  ) x
$$;

revoke all on function public.bkn_hapus_snapshot(text) from public, anon;
grant execute on function public.bkn_hapus_snapshot(text) to authenticated;
revoke all on function public.bkn_simpan_padanan(jsonb) from public, anon;
grant execute on function public.bkn_simpan_padanan(jsonb) to authenticated;
grant execute on function public.bkn_riwayat_json() to anon, authenticated;
