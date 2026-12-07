-- Impor data BKN dari Excel oleh admin + sumber data BKN terkini untuk situs.
-- Jalankan sekali di Supabase (SQL Editor) proyek rhdegjdncazdixurpsnl.

alter table public.bkn_eksisting add column if not exists snapshot_date date;
update public.bkn_eksisting set snapshot_date = case snapshot_key
  when 'oktober-2026' then date '2026-10-08'
  when 'november-2026' then date '2026-11-13'
  when 'desember-2026' then date '2026-12-02' end
where snapshot_date is null;

-- Admin (app_metadata.role = 'admin') boleh menulis; publik tetap hanya membaca.
drop policy if exists bkn_eksisting_admin_write on public.bkn_eksisting;
create policy bkn_eksisting_admin_write on public.bkn_eksisting for all to authenticated
  using (((auth.jwt() -> 'app_metadata') ->> 'role') = 'admin')
  with check (((auth.jwt() -> 'app_metadata') ->> 'role') = 'admin');

create or replace function public.bkn_snapshot_terkini() returns text
language sql stable security invoker set search_path = '' as $$
  select snapshot_key from public.bkn_eksisting
  order by snapshot_date desc nulls last, created_at desc, id desc limit 1
$$;

-- View publik untuk API: selalu periode terbaru menurut tanggal penarikan.
create or replace view public.bkn_terkini with (security_invoker = true) as
select nama, terampil, mahir, penyelia, ahli_pertama, ahli_muda, ahli_madya, ahli_utama, total, snapshot_key, snapshot_label
from public.bkn_eksisting
where snapshot_key = (select snapshot_key from public.bkn_eksisting order by snapshot_date desc nulls last, created_at desc, id desc limit 1);
grant select on public.bkn_terkini to anon, authenticated;

-- Rekap periode terbaru dalam satu panggilan (dipakai halaman situs).
create or replace function public.bkn_rekap_json() returns jsonb
language sql stable security invoker set search_path = '' as $$
  with k as (select public.bkn_snapshot_terkini() as key)
  select jsonb_build_object(
    'key', max(e.snapshot_key), 'label', max(e.snapshot_label), 'date', max(e.snapshot_date), 'source', max(e.source_file),
    'records', jsonb_agg(jsonb_build_object('nama', e.nama, 'terampil', e.terampil, 'mahir', e.mahir, 'penyelia', e.penyelia,
      'ahli_pertama', e.ahli_pertama, 'ahli_muda', e.ahli_muda, 'ahli_madya', e.ahli_madya, 'ahli_utama', e.ahli_utama, 'total', e.total)
      order by e.total desc, e.nama))
  from public.bkn_eksisting e, k where e.snapshot_key = k.key
$$;

-- Jumlah per instansi untuk setiap periode (grafik tren).
create or replace function public.bkn_tren_json() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select coalesce(jsonb_agg(s order by s->>'date'), '[]'::jsonb) from (
    select jsonb_build_object('key', snapshot_key, 'label', max(snapshot_label), 'date', max(snapshot_date), 'instansi', count(*),
      'jenjang', jsonb_build_object('terampil', sum(terampil), 'mahir', sum(mahir), 'penyelia', sum(penyelia),
        'ahli_pertama', sum(ahli_pertama), 'ahli_muda', sum(ahli_muda), 'ahli_madya', sum(ahli_madya), 'ahli_utama', sum(ahli_utama),
        'total', sum(total)),
      'rows', jsonb_agg(jsonb_build_array(nama, total))) as s
    from public.bkn_eksisting where snapshot_date is not null group by snapshot_key
  ) x
$$;

-- Simpan satu periode sekaligus (menimpa periode yang sama). Hanya admin.
create or replace function public.bkn_import_snapshot(p_key text, p_label text, p_date date, p_source text, p_rows jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare n integer; t integer;
begin
  if coalesce((auth.jwt() -> 'app_metadata') ->> 'role', '') <> 'admin' then
    raise exception 'Hanya admin yang dapat mengimpor data BKN';
  end if;
  if p_key is null or p_key !~ '^[a-z0-9-]{3,40}$' then raise exception 'Kode periode tidak valid'; end if;
  if p_date is null then raise exception 'Tanggal penarikan data wajib diisi'; end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) = 0 then raise exception 'Tidak ada baris data'; end if;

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
  return jsonb_build_object('key', p_key, 'instansi', n, 'total', t);
end $$;

revoke all on function public.bkn_import_snapshot(text,text,date,text,jsonb) from public, anon;
grant execute on function public.bkn_import_snapshot(text,text,date,text,jsonb) to authenticated;
grant execute on function public.bkn_rekap_json() to anon, authenticated;
grant execute on function public.bkn_tren_json() to anon, authenticated;
grant execute on function public.bkn_snapshot_terkini() to anon, authenticated;
