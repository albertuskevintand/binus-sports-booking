-- =====================================================================
-- BINUS Sports Facility Booking System - skema database Supabase
-- Cara pakai: buka Supabase > SQL Editor > New query, tempel SELURUH isi
-- file ini, lalu klik "Run". Aman dijalankan sekali di project baru.
--
-- Aturan bisnis yang dijaga langsung oleh database:
--   * Jam operasional 06:00-19:00, slot 1 jam, jam mulai 06:00-18:00 (13 slot)
--   * Satu fasilitas tidak bisa dibooking dua user pada slot yang sama
--   * Satu user hanya boleh satu fasilitas per slot
--   * Hanya user terdaftar yang bisa booking
--   * Pembatalan hanya sebelum jam main dimulai
--   * Semua perhitungan waktu memakai WIB (Asia/Jakarta)
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. TABEL
-- ---------------------------------------------------------------------

-- Data user terdaftar (mahasiswa, dosen, staf, dan admin).
-- Baris dibuat otomatis oleh trigger saat user mendaftar (lihat bagian 4).
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null,
  binusian_id text not null unique,
  user_type   text not null default 'Mahasiswa'
              check (user_type in ('Mahasiswa', 'Dosen', 'Staf')),
  role        text not null default 'user' check (role in ('user', 'admin')),
  created_at  timestamptz not null default now()
);

-- Fasilitas olahraga.
create table public.facilities (
  id          smallint generated always as identity primary key,
  slug        text not null unique,
  name        text not null,
  description text,
  image_url   text,
  is_active   boolean not null default true,
  sort_order  integer not null default 0
);

insert into public.facilities (slug, name, description, image_url, sort_order) values
  ('basketball', 'Basketball', 'Lapangan basket indoor', '/facilities/basketball.png', 1),
  ('volleyball', 'Volleyball', 'Lapangan voli indoor', '/facilities/volleyball.png', 2),
  ('futsal', 'Futsal', 'Lapangan futsal indoor', '/facilities/futsal.png', 3),
  ('badminton', 'Badminton Court', 'Lapangan badminton indoor', '/facilities/badminton.png', 4);

-- Slot yang ditutup admin (maintenance, event kampus, dll).
create table public.slot_blocks (
  id          bigint generated always as identity primary key,
  facility_id smallint not null references public.facilities (id) on delete cascade,
  block_date  date not null,
  start_hour  smallint not null check (start_hour between 6 and 18),
  reason      text not null default 'Maintenance',
  created_by  uuid references auth.users (id) on delete set null,
  created_at  timestamptz not null default now(),
  unique (facility_id, block_date, start_hour)
);

-- Data booking.
create table public.bookings (
  id                 bigint generated always as identity primary key,
  user_id            uuid not null references public.profiles (id) on delete cascade,
  facility_id        smallint not null references public.facilities (id),
  booking_date       date not null,
  start_hour         smallint not null check (start_hour between 6 and 18),
  activity_type      text not null,
  purpose            text,
  additional_request text,
  special_notes      text,
  status             text not null default 'Aktif'
                     check (status in ('Aktif', 'Dibatalkan')),
  created_at         timestamptz not null default now(),
  cancelled_at       timestamptz,
  cancelled_by       uuid references auth.users (id) on delete set null
);

-- Satu fasilitas hanya boleh punya SATU booking aktif per tanggal + slot.
create unique index bookings_one_active_per_facility_slot
  on public.bookings (facility_id, booking_date, start_hour)
  where status = 'Aktif';

-- Satu user hanya boleh punya SATU booking aktif per tanggal + slot.
create unique index bookings_one_active_per_user_slot
  on public.bookings (user_id, booking_date, start_hour)
  where status = 'Aktif';

create index bookings_user_idx on public.bookings (user_id, booking_date desc);
create index bookings_date_idx on public.bookings (booking_date);

-- ---------------------------------------------------------------------
-- 2. FUNGSI BANTU
-- ---------------------------------------------------------------------

-- Waktu sekarang dalam WIB (tanpa zona waktu).
create or replace function public.now_wib()
returns timestamp
language sql
stable
as $$
  select (now() at time zone 'Asia/Jakarta');
$$;

-- Apakah user yang sedang login adalah admin?
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Cek apakah BINUSIAN ID sudah dipakai (dipakai di halaman daftar).
create or replace function public.binusian_id_taken(p_binusian_id text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where lower(binusian_id) = lower(trim(p_binusian_id))
  );
$$;

-- ---------------------------------------------------------------------
-- 3. VIEW DETAIL BOOKING (ikut aturan RLS user yang membaca)
-- ---------------------------------------------------------------------
create or replace view public.booking_details
with (security_invoker = true)
as
select
  b.id,
  'BK-' || lpad(b.id::text, 4, '0') as booking_code,
  b.user_id,
  p.full_name,
  p.binusian_id,
  p.user_type,
  b.facility_id,
  f.slug  as facility_slug,
  f.name  as facility_name,
  b.booking_date,
  b.start_hour,
  b.activity_type,
  b.purpose,
  b.additional_request,
  b.special_notes,
  b.status,
  case
    when b.status = 'Dibatalkan' then 'Dibatalkan'
    when b.booking_date + make_interval(hours => b.start_hour + 1) <= public.now_wib()
      then 'Selesai'
    else 'Aktif'
  end as display_status,
  (b.status = 'Aktif'
    and b.booking_date + make_interval(hours => b.start_hour) > public.now_wib()
  ) as can_cancel,
  b.created_at,
  b.cancelled_at
from public.bookings b
join public.profiles p on p.id = b.user_id
join public.facilities f on f.id = b.facility_id;

-- ---------------------------------------------------------------------
-- 4. TRIGGER: buat profil otomatis saat user mendaftar
-- ---------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, binusian_id, user_type)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1)),
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'binusian_id'), ''), new.id::text),
    case
      when new.raw_user_meta_data ->> 'user_type' in ('Mahasiswa', 'Dosen', 'Staf')
        then new.raw_user_meta_data ->> 'user_type'
      else 'Mahasiswa'
    end
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- 5. PROSES UTAMA (sesuai pseudocode)
-- ---------------------------------------------------------------------

-- Proses 3: Facility Availability Checking
-- Mengembalikan 13 slot (06:00-18:00) beserta statusnya.
create or replace function public.get_availability(p_facility_slug text, p_date date)
returns table (start_hour smallint, slot_label text, status text)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_facility public.facilities%rowtype;
begin
  if p_facility_slug is null or p_date is null then
    raise exception 'Fasilitas dan tanggal harus diisi';
  end if;
  if p_date < public.now_wib()::date then
    raise exception 'Tanggal tidak valid';
  end if;

  select * into v_facility from public.facilities where slug = p_facility_slug;
  if not found then
    raise exception 'Fasilitas tidak ditemukan';
  end if;

  return query
  select
    h.hour::smallint,
    lpad(h.hour::text, 2, '0') || ':00 - ' || lpad((h.hour + 1)::text, 2, '0') || ':00',
    case
      when exists (
        select 1 from public.bookings b
        where b.facility_id = v_facility.id and b.booking_date = p_date
          and b.start_hour = h.hour and b.status = 'Aktif'
      ) then 'Terisi'
      when not v_facility.is_active then 'Tidak Tersedia'
      when exists (
        select 1 from public.slot_blocks s
        where s.facility_id = v_facility.id and s.block_date = p_date
          and s.start_hour = h.hour
      ) then 'Tidak Tersedia'
      when p_date + make_interval(hours => h.hour) <= public.now_wib() then 'Tidak Tersedia'
      else 'Tersedia'
    end
  from generate_series(6, 18) as h(hour)
  order by h.hour;
end;
$$;

-- Proses 2: Sports Facility Booking
create or replace function public.create_booking(
  p_facility_slug      text,
  p_date               date,
  p_start_hour         integer,
  p_activity_type      text,
  p_purpose            text default null,
  p_additional_request text default null,
  p_special_notes      text default null
)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id  uuid := auth.uid();
  v_facility public.facilities%rowtype;
  v_id       bigint;
  v_constraint text;
begin
  -- Hanya user terdaftar
  if v_user_id is null or not exists (select 1 from public.profiles where id = v_user_id) then
    raise exception 'Hanya user terdaftar yang dapat melakukan reservasi';
  end if;

  -- Semua data wajib harus diisi
  if coalesce(trim(p_facility_slug), '') = '' or p_date is null or p_start_hour is null
     or coalesce(trim(p_activity_type), '') = '' then
    raise exception 'Semua data booking harus diisi';
  end if;

  select * into v_facility from public.facilities where slug = p_facility_slug;
  if not found then
    raise exception 'Fasilitas tidak ditemukan';
  end if;
  if not v_facility.is_active then
    raise exception 'Fasilitas sedang tidak tersedia';
  end if;

  -- Slot harus 06:00 - 18:00 (tepat di awal jam)
  if p_start_hour < 6 or p_start_hour > 18 then
    raise exception 'Slot waktu tidak valid';
  end if;

  -- Tidak boleh memilih waktu yang sudah lewat
  if p_date + make_interval(hours => p_start_hour) <= public.now_wib() then
    raise exception 'Waktu yang dipilih sudah lewat';
  end if;

  -- Slot yang ditutup admin
  if exists (
    select 1 from public.slot_blocks
    where facility_id = v_facility.id and block_date = p_date and start_hour = p_start_hour
  ) then
    raise exception 'Slot tidak tersedia (ditutup oleh admin)';
  end if;

  -- Fasilitas sudah dibooking orang lain di slot ini
  if exists (
    select 1 from public.bookings
    where facility_id = v_facility.id and booking_date = p_date
      and start_hour = p_start_hour and status = 'Aktif'
  ) then
    raise exception 'Slot sudah dibooking';
  end if;

  -- User sudah punya booking lain di slot ini
  if exists (
    select 1 from public.bookings
    where user_id = v_user_id and booking_date = p_date
      and start_hour = p_start_hour and status = 'Aktif'
  ) then
    raise exception 'Hanya boleh satu fasilitas per slot';
  end if;

  begin
    insert into public.bookings (
      user_id, facility_id, booking_date, start_hour,
      activity_type, purpose, additional_request, special_notes
    ) values (
      v_user_id, v_facility.id, p_date, p_start_hour,
      trim(p_activity_type), nullif(trim(p_purpose), ''),
      nullif(trim(p_additional_request), ''), nullif(trim(p_special_notes), '')
    )
    returning id into v_id;
  exception when unique_violation then
    -- Terjadi jika dua orang menekan tombol booking di detik yang sama
    get stacked diagnostics v_constraint = constraint_name;
    if v_constraint = 'bookings_one_active_per_user_slot' then
      raise exception 'Hanya boleh satu fasilitas per slot';
    end if;
    raise exception 'Slot sudah dibooking';
  end;

  return v_id;
end;
$$;

-- Proses 4: Booking Cancellation (dipakai user dan admin)
create or replace function public.cancel_booking(p_booking_id bigint)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_booking public.bookings%rowtype;
begin
  if v_user_id is null then
    raise exception 'Silakan login terlebih dahulu';
  end if;

  select * into v_booking from public.bookings where id = p_booking_id for update;
  if not found or (v_booking.user_id <> v_user_id and not public.is_admin()) then
    raise exception 'Booking tidak ditemukan';
  end if;

  if v_booking.status <> 'Aktif' then
    raise exception 'Hanya booking aktif yang dapat dibatalkan';
  end if;

  if public.now_wib() >= v_booking.booking_date + make_interval(hours => v_booking.start_hour) then
    raise exception 'Pembatalan ditolak: waktu bermain sudah dimulai';
  end if;

  update public.bookings
  set status = 'Dibatalkan', cancelled_at = now(), cancelled_by = v_user_id
  where id = p_booking_id;
end;
$$;

-- ---------------------------------------------------------------------
-- 6. ROW LEVEL SECURITY (siapa boleh baca/ubah apa)
-- ---------------------------------------------------------------------
alter table public.profiles    enable row level security;
alter table public.facilities  enable row level security;
alter table public.slot_blocks enable row level security;
alter table public.bookings    enable row level security;

-- profiles: user lihat profil sendiri, admin lihat & ubah semua
create policy "profiles: baca milik sendiri atau admin" on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin());
create policy "profiles: admin ubah" on public.profiles
  for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- facilities: semua orang boleh lihat, hanya admin yang ubah
create policy "facilities: semua boleh lihat" on public.facilities
  for select to anon, authenticated using (true);
create policy "facilities: admin tambah" on public.facilities
  for insert to authenticated with check (public.is_admin());
create policy "facilities: admin ubah" on public.facilities
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- slot_blocks: semua boleh lihat, hanya admin yang kelola
create policy "slot_blocks: semua boleh lihat" on public.slot_blocks
  for select to anon, authenticated using (true);
create policy "slot_blocks: admin tambah" on public.slot_blocks
  for insert to authenticated with check (public.is_admin());
create policy "slot_blocks: admin hapus" on public.slot_blocks
  for delete to authenticated using (public.is_admin());

-- bookings: user lihat booking sendiri, admin lihat semua.
-- Membuat & membatalkan booking HANYA lewat fungsi create_booking/cancel_booking.
create policy "bookings: baca milik sendiri atau admin" on public.bookings
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- ---------------------------------------------------------------------
-- 7. HAK AKSES FUNGSI
-- ---------------------------------------------------------------------
revoke execute on function public.create_booking(text, date, integer, text, text, text, text) from public, anon;
revoke execute on function public.cancel_booking(bigint) from public, anon;
grant execute on function public.create_booking(text, date, integer, text, text, text, text) to authenticated;
grant execute on function public.cancel_booking(bigint) to authenticated;
grant execute on function public.get_availability(text, date) to anon, authenticated;
grant execute on function public.binusian_id_taken(text) to anon, authenticated;
grant select on public.booking_details to authenticated;

-- Hak akses tabel (RLS di atas tetap membatasi baris yang boleh diakses)
grant select on public.facilities, public.slot_blocks to anon, authenticated;
grant select on public.profiles, public.bookings to authenticated;
grant update (full_name, binusian_id, user_type, role) on public.profiles to authenticated;
grant insert, update on public.facilities to authenticated;
grant insert, delete on public.slot_blocks to authenticated;

-- ---------------------------------------------------------------------
-- 8. MENJADIKAN SEORANG USER ADMIN (jalankan terpisah setelah user mendaftar)
--    Ganti emailnya, lalu jalankan baris di bawah ini di SQL Editor:
--
--    update public.profiles set role = 'admin'
--    where id = (select id from auth.users where email = 'email.admin@binus.ac.id');
-- ---------------------------------------------------------------------
