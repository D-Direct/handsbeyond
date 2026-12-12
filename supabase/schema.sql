-- =====================================================================
-- Hands Beyond: main database tables (first version)
-- Follows the "Hands Beyond database plan" doc (12 Dec 2026).
--
-- How to run: Supabase > SQL Editor > New query > paste this file > Run.
-- Then run seed.sql the same way for the starting data.
-- Safe to run on a new, empty project. It does not touch the existing
-- "interest" table used by the website's Register interest form.
--
-- Money is stored in Sri Lankan rupees (LKR) unless a column says otherwise.
-- Sample prices are examples only, not final prices.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 0. Lists of allowed values
-- ---------------------------------------------------------------------
create type public.user_role        as enum ('customer', 'agent', 'coordinator', 'admin');
create type public.publish_status   as enum ('live', 'coming_soon', 'hidden');
create type public.coverage_status  as enum ('live', 'coming_soon', 'not_covered');
create type public.assignment_mode  as enum ('coordinator', 'open_pool');
create type public.agent_status     as enum ('applied', 'under_review', 'approved', 'paused', 'removed');
create type public.approval_status  as enum ('pending', 'approved', 'refused');
create type public.consent_status   as enum ('not_asked', 'pending', 'given', 'refused');
create type public.booking_status   as enum (
  'requested', 'offered', 'awaiting_customer', 'confirmed', 'on_the_way',
  'in_progress', 'done', 'closed', 'disputed', 'cancelled', 'no_agent_found');
create type public.offer_response   as enum ('waiting', 'accepted', 'declined', 'counter_offer', 'quote', 'no_reply', 'withdrawn');
create type public.price_line_type  as enum (
  'base', 'time', 'item_budget', 'extra_item_budget', 'travel', 'urgency',
  'out_of_hours', 'certified_premium', 'discount', 'cancellation_fee', 'tip');
create type public.payee_type       as enum ('agent', 'platform', 'pass_through');
create type public.price_line_status as enum ('estimated', 'held', 'final', 'refunded');
create type public.request_status   as enum ('waiting', 'approved', 'declined');
create type public.event_type       as enum ('on_my_way', 'arrived', 'started', 'nobody_home', 'sos', 'finished');
create type public.photo_kind       as enum ('start', 'finish', 'receipt', 'other');
create type public.payment_purpose  as enum ('booking', 'extra_budget', 'cancellation_fee', 'tip');
create type public.payment_status   as enum ('pending', 'held', 'released', 'partly_refunded', 'refunded', 'failed');
create type public.refund_reason    as enum ('unused_budget', 'rate_estimate', 'cancellation', 'no_agent', 'dispute', 'other');
create type public.refund_status    as enum ('pending', 'sent', 'failed');
create type public.earning_status   as enum ('pending', 'payable', 'on_hold', 'paid', 'cancelled');
create type public.payout_status    as enum ('draft', 'sent', 'failed');
create type public.issue_type       as enum ('not_satisfied', 'no_show', 'late_cancel', 'safety', 'damage', 'other');
create type public.issue_status     as enum ('open', 'under_review', 'resolved');
create type public.contract_status  as enum ('draft', 'active', 'paused', 'ended', 'cancelled');
create type public.notify_channel   as enum ('push', 'sms', 'whatsapp', 'email');
create type public.notify_status    as enum ('queued', 'sent', 'delivered', 'failed');
create type public.document_type    as enum ('nic', 'police_clearance', 'reference', 'certificate', 'other');

-- Keeps updated_at current on every change.
create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------------
-- 1. Master data: settings, areas, holidays
-- ---------------------------------------------------------------------
create table public.settings (
  key         text primary key,
  value       text not null,
  description text,
  updated_at  timestamptz not null default now()
);

create table public.districts (
  id          smallint generated always as identity primary key,
  name_en     text not null unique,
  name_si     text,
  name_ta     text,
  province    text not null,
  lat         numeric(9,6),
  lng         numeric(9,6),
  sort_order  int not null default 0
);

create table public.towns (
  id              int generated always as identity primary key,
  district_id     smallint not null references public.districts(id),
  name_en         text not null,
  name_si         text,
  name_ta         text,
  lat             numeric(9,6),
  lng             numeric(9,6),
  coverage_status public.coverage_status not null default 'not_covered',
  unique (district_id, name_en)
);

create table public.public_holidays (
  holiday_date date primary key,
  name         text not null,
  is_poya      boolean not null default false
);

-- ---------------------------------------------------------------------
-- 2. Master data: tasks and pricing
-- ---------------------------------------------------------------------
create table public.pricing_methods (
  id          smallint generated always as identity primary key,
  code        text not null unique,          -- e.g. fixed, rate, quotes
  name        text not null,
  method_type text not null check (method_type in
                ('core', 'agent_price_input', 'add_on', 'policy', 'growth', 'avoid')),
  how_it_works text,
  customer_explainer text,
  phase       smallint check (phase between 1 and 3),
  is_active   boolean not null default true,
  sort_order  int not null default 0
);

create table public.task_groups (
  id          smallint generated always as identity primary key,
  slug        text not null unique,
  name_en     text not null,
  name_si     text,
  name_ta     text,
  tile_text   text,
  description text,
  status      public.publish_status not null default 'live',
  sort_order  int not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.tasks (
  id                        int generated always as identity primary key,
  group_id                  smallint not null references public.task_groups(id),
  slug                      text not null unique,
  name_en                   text not null,
  name_si                   text,
  name_ta                   text,
  summary                   text,
  description               text,
  duration_text             text,              -- e.g. "~60-90 mins"
  default_pricing_method_id smallint references public.pricing_methods(id),
  sample_price              numeric(12,2),     -- SAMPLE only, LKR
  price_unit                text,              -- e.g. per visit, per hour
  price_note                text,              -- e.g. "+ items"
  phase                     smallint check (phase between 1 and 3),
  status                    public.publish_status not null default 'hidden',
  needs_receiving_party     boolean not null default false,
  needs_place               boolean not null default false,
  -- Task master settings. Blank (null) = use the default in settings.
  commission_pct            numeric(5,2) check (commission_pct between 0 and 100),
  needs_approval            boolean not null default false,
  assignment                public.assignment_mode not null default 'coordinator',
  offer_reply_minutes       int check (offer_reply_minutes > 0),
  nobody_home_wait_minutes  int check (nobody_home_wait_minutes > 0),
  counter_offer_max_ratio   numeric(4,2) check (counter_offer_max_ratio >= 1),
  cancel_cutoff_hours       int check (cancel_cutoff_hours >= 0),
  source                    text,              -- source codes from the spreadsheet
  team_notes                text,
  sort_order                int not null default 0,
  created_at                timestamptz not null default now(),
  updated_at                timestamptz not null default now()
);
create index on public.tasks (group_id);

create table public.task_highlights (
  id         int generated always as identity primary key,
  task_id    int not null references public.tasks(id) on delete cascade,
  text_en    text not null,
  text_si    text,
  text_ta    text,
  sort_order int not null default 0
);
create index on public.task_highlights (task_id);

-- One tick in the "Task x Pricing" matrix, with the task's own amounts if any.
create table public.task_pricing_options (
  task_id           int not null references public.tasks(id) on delete cascade,
  pricing_method_id smallint not null references public.pricing_methods(id),
  is_default        boolean not null default false,
  amount            numeric(12,2),
  percent           numeric(5,2),
  per_km            numeric(12,2),
  min_price         numeric(12,2),
  notes             text,
  primary key (task_id, pricing_method_id)
);

-- ---------------------------------------------------------------------
-- 3. People and places
-- ---------------------------------------------------------------------
create table public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  role         public.user_role not null default 'customer',
  display_name text,
  phone        text,
  email        text,
  app_language text not null default 'en' check (app_language in ('en', 'si', 'ta')),
  is_active    boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table public.customers (
  id                uuid primary key default gen_random_uuid(),
  profile_id        uuid not null unique references public.profiles(id) on delete cascade,
  full_name         text not null,
  email             text,
  phone             text,
  country           text,
  time_zone         text,
  marketing_consent boolean not null default false,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create table public.receiving_parties (
  id                 uuid primary key default gen_random_uuid(),
  customer_id        uuid not null references public.customers(id) on delete cascade,
  full_name          text not null,
  relationship       text,                 -- Father, Aunt, Tenant ...
  phone              text not null,        -- phone / WhatsApp
  preferred_language text not null default 'si' check (preferred_language in ('en', 'si', 'ta')),
  consent_status     public.consent_status not null default 'not_asked',
  consent_at         timestamptz,
  photo_consent      boolean not null default false,
  notes              text,                 -- health, access, things to know
  archived_at        timestamptz,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index on public.receiving_parties (customer_id);

create table public.places (
  id           uuid primary key default gen_random_uuid(),
  customer_id  uuid not null references public.customers(id) on delete cascade,
  label        text not null,              -- "Parents' home"
  place_type   text not null default 'home'
               check (place_type in ('home', 'rental', 'land', 'hospital', 'other')),
  address_line text not null,
  town_id      int references public.towns(id),
  district_id  smallint references public.districts(id),
  lat          numeric(9,6) not null check (lat between -90 and 90),
  lng          numeric(9,6) not null check (lng between -180 and 180),
  landmarks    text,                       -- directions for the agent
  size_note    text,                       -- for property inspections
  archived_at  timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index on public.places (customer_id);
create index on public.places (town_id);

create table public.receiving_party_places (
  receiving_party_id uuid not null references public.receiving_parties(id) on delete cascade,
  place_id           uuid not null references public.places(id) on delete cascade,
  is_usual           boolean not null default true,
  primary key (receiving_party_id, place_id)
);

create table public.agents (
  id           uuid primary key default gen_random_uuid(),
  profile_id   uuid not null unique references public.profiles(id) on delete cascade,
  full_name    text not null,
  phone        text not null,
  photo_path   text,                        -- Storage path
  home_lat     numeric(9,6),
  home_lng     numeric(9,6),
  languages    text[] not null default '{si}',
  status       public.agent_status not null default 'applied',
  tier         smallint not null default 1,
  available    boolean not null default false,
  rating_avg   numeric(3,2),
  rating_count int not null default 0,
  approved_at  timestamptz,
  approved_by  uuid references public.profiles(id),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index on public.agents (status, available);

-- Kept apart from agents so only admins can read them.
create table public.agent_private (
  agent_id   uuid primary key references public.agents(id) on delete cascade,
  nic_number text,
  interview_notes text,
  updated_at timestamptz not null default now()
);

create table public.agent_tasks (
  agent_id        uuid not null references public.agents(id) on delete cascade,
  task_id         int not null references public.tasks(id),
  approval_status public.approval_status not null default 'approved',
  approved_by     uuid references public.profiles(id),
  created_at      timestamptz not null default now(),
  primary key (agent_id, task_id)
);
create index on public.agent_tasks (task_id, approval_status);

-- town_id blank = the whole district
create table public.agent_areas (
  id          int generated always as identity primary key,
  agent_id    uuid not null references public.agents(id) on delete cascade,
  district_id smallint not null references public.districts(id),
  town_id     int references public.towns(id),
  unique nulls not distinct (agent_id, district_id, town_id)
);
create index on public.agent_areas (town_id);
create index on public.agent_areas (district_id);

create table public.agent_availability (
  id         int generated always as identity primary key,
  agent_id   uuid not null references public.agents(id) on delete cascade,
  weekday    smallint not null check (weekday between 0 and 6), -- 0 = Sunday
  start_time time not null,
  end_time   time not null check (end_time > start_time)
);
create index on public.agent_availability (agent_id);

create table public.agent_documents (
  id           uuid primary key default gen_random_uuid(),
  agent_id     uuid not null references public.agents(id) on delete cascade,
  doc_type     public.document_type not null,
  file_path    text not null,              -- Storage path (private bucket)
  issued_on    date,
  expires_on   date,
  check_result public.approval_status not null default 'pending',
  checked_by   uuid references public.profiles(id),
  checked_at   timestamptz,
  notes        text,
  created_at   timestamptz not null default now()
);
create index on public.agent_documents (agent_id);

create table public.agent_bank_accounts (
  id             uuid primary key default gen_random_uuid(),
  agent_id       uuid not null references public.agents(id) on delete cascade,
  bank_name      text not null,
  branch         text,
  account_name   text not null,
  account_number text not null,
  is_current     boolean not null default true,
  created_at     timestamptz not null default now()
);
create unique index agent_bank_one_current on public.agent_bank_accounts (agent_id) where is_current;

-- ---------------------------------------------------------------------
-- 4. Transactions: bookings and offers
-- ---------------------------------------------------------------------
create sequence public.booking_ref_seq start 1;

create table public.contracts (               -- phase 2: regular visits
  id              uuid primary key default gen_random_uuid(),
  customer_id     uuid not null references public.customers(id),
  task_id         int not null references public.tasks(id),
  place_id        uuid references public.places(id),
  receiving_party_id uuid references public.receiving_parties(id),
  schedule_note   text not null,           -- e.g. "Tue and Fri mornings"
  visits_planned  int,
  price_per_visit numeric(12,2),
  starts_on       date not null,
  ends_on         date,
  status          public.contract_status not null default 'draft',
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create table public.bookings (
  id                 uuid primary key default gen_random_uuid(),
  reference          text not null unique
                     default ('HB-' || lpad(nextval('public.booking_ref_seq')::text, 6, '0')),
  customer_id        uuid not null references public.customers(id),
  task_id            int not null references public.tasks(id),
  pricing_method_id  smallint references public.pricing_methods(id),
  receiving_party_id uuid references public.receiving_parties(id),
  place_id           uuid references public.places(id),
  contract_id        uuid references public.contracts(id),
  scheduled_start    timestamptz not null,
  scheduled_end      timestamptz,
  is_urgent          boolean not null default false,
  notes              text,
  scope              text,
  status             public.booking_status not null default 'requested',
  agent_id           uuid references public.agents(id),
  distance_km        numeric(7,2),
  price_cap          numeric(12,2),
  total_price        numeric(12,2) not null default 0,
  total_held         numeric(12,2) not null default 0,
  total_refunded     numeric(12,2) not null default 0,
  done_at            timestamptz,         -- starts the 48-hour check window
  closed_at          timestamptz,
  cancelled_reason   text,
  created_by         uuid references public.profiles(id),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  check (scheduled_end is null or scheduled_end > scheduled_start)
);
create index on public.bookings (status, scheduled_start);
create index on public.bookings (agent_id, status);
create index on public.bookings (customer_id);

-- The door ID code is kept apart so an agent who was only offered the job can't see it.
create table public.booking_secrets (
  booking_id uuid primary key references public.bookings(id) on delete cascade,
  door_code  text not null default lpad((floor(random() * 10000))::int::text, 4, '0')
);

create table public.booking_status_history (
  id          bigint generated always as identity primary key,
  booking_id  uuid not null references public.bookings(id) on delete cascade,
  from_status public.booking_status,
  to_status   public.booking_status not null,
  changed_by  uuid references public.profiles(id),
  actor_role  text not null default 'system',
  reason      text,
  created_at  timestamptz not null default now()
);
create index on public.booking_status_history (booking_id, created_at);

create table public.booking_offers (
  id                   uuid primary key default gen_random_uuid(),
  booking_id           uuid not null references public.bookings(id) on delete cascade,
  agent_id             uuid not null references public.agents(id),
  sent_at              timestamptz not null default now(),
  reply_by             timestamptz,
  response             public.offer_response not null default 'waiting',
  responded_at         timestamptz,
  proposed_amount      numeric(12,2),   -- counter-offer or quote
  reason               text,
  accepted_by_customer boolean,
  unique (booking_id, agent_id)
);
create index on public.booking_offers (agent_id, response);

create table public.booking_price_lines (
  id          uuid primary key default gen_random_uuid(),
  booking_id  uuid not null references public.bookings(id) on delete cascade,
  line_type   public.price_line_type not null,
  description text not null,
  quantity    numeric(10,2) not null default 1,
  unit_price  numeric(12,2) not null,
  amount      numeric(12,2) not null,
  payee       public.payee_type not null,
  status      public.price_line_status not null default 'estimated',
  created_at  timestamptz not null default now()
);
create index on public.booking_price_lines (booking_id);

create table public.budget_requests (
  id          uuid primary key default gen_random_uuid(),
  booking_id  uuid not null references public.bookings(id) on delete cascade,
  agent_id    uuid not null references public.agents(id),
  amount      numeric(12,2) not null check (amount > 0),
  note        text not null,
  photo_path  text,
  status      public.request_status not null default 'waiting',
  decided_at  timestamptz,
  created_at  timestamptz not null default now()
);
create index on public.budget_requests (booking_id);

create table public.receipts (
  id            uuid primary key default gen_random_uuid(),
  booking_id    uuid not null references public.bookings(id) on delete cascade,
  agent_id      uuid not null references public.agents(id),
  price_line_id uuid references public.booking_price_lines(id),
  amount        numeric(12,2) not null check (amount >= 0),
  shop_name     text,
  photo_path    text not null,
  created_at    timestamptz not null default now()
);
create index on public.receipts (booking_id);

-- ---------------------------------------------------------------------
-- 5. Transactions: visit proof
-- ---------------------------------------------------------------------
create table public.booking_events (
  id           bigint generated always as identity primary key,
  booking_id   uuid not null references public.bookings(id) on delete cascade,
  agent_id     uuid not null references public.agents(id),
  event        public.event_type not null,
  lat          numeric(9,6),
  lng          numeric(9,6),
  distance_m   int,                    -- from the place pin
  note         text,
  created_at   timestamptz not null default now()
);
create index on public.booking_events (booking_id, created_at);

create table public.visit_reports (
  booking_id      uuid primary key references public.bookings(id) on delete cascade,
  agent_id        uuid not null references public.agents(id),
  notes           text,
  started_at      timestamptz,
  finished_at     timestamptz,
  receiver_thumbs boolean,             -- receiving party thumbs up / down
  sent_to_customer_at timestamptz,
  created_at      timestamptz not null default now()
);

create table public.booking_photos (
  id          uuid primary key default gen_random_uuid(),
  booking_id  uuid not null references public.bookings(id) on delete cascade,
  uploaded_by uuid references public.profiles(id),
  kind        public.photo_kind not null,
  file_path   text not null,
  lat         numeric(9,6),
  lng         numeric(9,6),
  taken_at    timestamptz not null default now()
);
create index on public.booking_photos (booking_id);

-- ---------------------------------------------------------------------
-- 6. Transactions: money
-- ---------------------------------------------------------------------
create table public.payouts (
  id           uuid primary key default gen_random_uuid(),
  agent_id     uuid not null references public.agents(id),
  period_start date not null,
  period_end   date not null,
  total        numeric(12,2) not null default 0,
  bank_account_id uuid references public.agent_bank_accounts(id),
  bank_reference text,
  status       public.payout_status not null default 'draft',
  paid_at      timestamptz,
  created_at   timestamptz not null default now()
);
create index on public.payouts (agent_id, period_start);

create table public.payments (
  id           uuid primary key default gen_random_uuid(),
  booking_id   uuid not null references public.bookings(id),
  customer_id  uuid not null references public.customers(id),
  provider     text not null default 'payhere',
  provider_ref text unique,
  purpose      public.payment_purpose not null default 'booking',
  amount       numeric(12,2) not null check (amount >= 0), -- in the currency paid
  currency     char(3) not null default 'LKR',
  fx_rate      numeric(14,6) not null default 1,           -- to LKR
  amount_lkr   numeric(12,2) not null,
  status       public.payment_status not null default 'pending',
  paid_at      timestamptz,
  released_at  timestamptz,
  created_at   timestamptz not null default now()
);
create index on public.payments (booking_id);
create index on public.payments (customer_id);

create table public.refunds (
  id           uuid primary key default gen_random_uuid(),
  payment_id   uuid not null references public.payments(id),
  amount_lkr   numeric(12,2) not null check (amount_lkr > 0),
  reason       public.refund_reason not null,
  note         text,
  status       public.refund_status not null default 'pending',
  provider_ref text,
  approved_by  uuid references public.profiles(id),
  created_at   timestamptz not null default now()
);
create index on public.refunds (payment_id);

create table public.agent_earnings (
  id                 uuid primary key default gen_random_uuid(),
  booking_id         uuid not null references public.bookings(id),
  agent_id           uuid not null references public.agents(id),
  agreed_price       numeric(12,2) not null default 0,
  commission_pct     numeric(5,2) not null,
  commission_amount  numeric(12,2) not null default 0,
  tip                numeric(12,2) not null default 0,
  item_reimbursement numeric(12,2) not null default 0,
  cancellation_share numeric(12,2) not null default 0,
  adjustment         numeric(12,2) not null default 0,
  net_amount         numeric(12,2) generated always as
                     (agreed_price - commission_amount + tip + item_reimbursement
                      + cancellation_share + adjustment) stored,
  status             public.earning_status not null default 'pending',
  payout_id          uuid references public.payouts(id),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  unique (booking_id, agent_id)
);
create index on public.agent_earnings (agent_id, status);

-- ---------------------------------------------------------------------
-- 7. Reviews, issues, consent, notifications
-- ---------------------------------------------------------------------
create table public.reviews (
  booking_id  uuid primary key references public.bookings(id) on delete cascade,
  agent_id    uuid not null references public.agents(id),
  customer_id uuid not null references public.customers(id),
  stars       smallint not null check (stars between 1 and 5),
  comment     text,
  is_public   boolean not null default false,
  created_at  timestamptz not null default now()
);
create index on public.reviews (agent_id);

create table public.issues (
  id          uuid primary key default gen_random_uuid(),
  booking_id  uuid references public.bookings(id),
  raised_by   uuid references public.profiles(id),
  issue_type  public.issue_type not null,
  description text not null,
  status      public.issue_status not null default 'open',
  outcome     text,
  resolved_by uuid references public.profiles(id),
  resolved_at timestamptz,
  created_at  timestamptz not null default now()
);
create index on public.issues (booking_id);
create index on public.issues (status);

create table public.agent_warnings (
  id         uuid primary key default gen_random_uuid(),
  agent_id   uuid not null references public.agents(id),
  booking_id uuid references public.bookings(id),
  reason     text not null,
  issued_by  uuid references public.profiles(id),
  created_at timestamptz not null default now()
);
create index on public.agent_warnings (agent_id);

create table public.consents (
  id                 uuid primary key default gen_random_uuid(),
  receiving_party_id uuid not null references public.receiving_parties(id) on delete cascade,
  customer_id        uuid not null references public.customers(id),
  channel            public.notify_channel not null default 'whatsapp',
  message_sent       text not null,
  reply              text,
  status             public.consent_status not null default 'pending',
  sent_at            timestamptz not null default now(),
  replied_at         timestamptz
);
create index on public.consents (receiving_party_id);

create table public.notifications (
  id           bigint generated always as identity primary key,
  profile_id   uuid references public.profiles(id),
  to_phone     text,                     -- for receiving parties (no login)
  channel      public.notify_channel not null,
  template     text not null,
  booking_id   uuid references public.bookings(id),
  status       public.notify_status not null default 'queued',
  provider_ref text,
  sent_at      timestamptz,
  created_at   timestamptz not null default now(),
  check (profile_id is not null or to_phone is not null)
);
create index on public.notifications (booking_id);

-- updated_at triggers
do $$
declare t text;
begin
  foreach t in array array['task_groups', 'tasks', 'profiles', 'customers',
    'receiving_parties', 'places', 'agents', 'agent_private', 'contracts',
    'bookings', 'agent_earnings', 'settings']
  loop
    execute format('create trigger touch_updated_at before update on public.%I
                    for each row execute function public.touch_updated_at()', t);
  end loop;
end $$;

-- =====================================================================
-- 8. Helper functions
-- =====================================================================

-- Role of the person logged in (null if not logged in).
create or replace function public.current_role_name() returns public.user_role
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid() and is_active
$$;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.current_role_name() in ('coordinator', 'admin'), false)
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.current_role_name() = 'admin', false)
$$;

create or replace function public.my_customer_id() returns uuid
language sql stable security definer set search_path = public as $$
  select id from public.customers where profile_id = auth.uid()
$$;

create or replace function public.my_agent_id() returns uuid
language sql stable security definer set search_path = public as $$
  select id from public.agents where profile_id = auth.uid()
$$;

-- Bookings the logged-in person may see (customer's own, agent's assigned or offered).
create or replace function public.can_see_booking(b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_staff()
      or exists (select 1 from public.bookings x
                 where x.id = b
                   and (x.customer_id = public.my_customer_id()
                        or x.agent_id = public.my_agent_id()))
      or exists (select 1 from public.booking_offers o
                 where o.booking_id = b and o.agent_id = public.my_agent_id())
$$;

-- Straight-line distance in km between two map points (no PostGIS needed).
create or replace function public.distance_km(lat1 numeric, lng1 numeric, lat2 numeric, lng2 numeric)
returns numeric language sql immutable set search_path = public as $$
  select round((6371 * 2 * asin(sqrt(
           power(sin(radians(lat2 - lat1) / 2), 2) +
           cos(radians(lat1)) * cos(radians(lat2)) *
           power(sin(radians(lng2 - lng1) / 2), 2))))::numeric, 2)
$$;

-- New login -> profile row. Only customer or agent can be chosen at sign up;
-- staff roles are given by an admin in the Table Editor.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare r public.user_role := 'customer';
begin
  if new.raw_user_meta_data ->> 'role' = 'agent' then r := 'agent'; end if;
  insert into public.profiles (id, role, display_name, phone, email)
  values (new.id, r, new.raw_user_meta_data ->> 'name', new.phone, new.email);
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Guards: logged-in users who are not staff cannot change the fields that
-- staff control (roles, approvals, ratings). The dashboard and the service
-- key have no logged-in user (auth.uid() is null) and are not affected.
create or replace function public.guard_profile() returns trigger
language plpgsql set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin()
     and (new.role is distinct from old.role or new.is_active is distinct from old.is_active) then
    raise exception 'Only an admin can change a role or block a login';
  end if;
  return new;
end $$;
create trigger guard_profile before update on public.profiles
  for each row execute function public.guard_profile();

create or replace function public.guard_agent() returns trigger
language plpgsql set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_staff() then
    if tg_op = 'INSERT' then
      new.status := 'applied'; new.tier := 1; new.available := false;
      new.rating_avg := null; new.rating_count := 0;
      new.approved_at := null; new.approved_by := null;
    elsif (new.status, new.tier, new.rating_avg, new.rating_count, new.approved_at, new.approved_by, new.profile_id)
          is distinct from
          (old.status, old.tier, old.rating_avg, old.rating_count, old.approved_at, old.approved_by, old.profile_id) then
      raise exception 'Only staff can change an agent''s status, tier or rating';
    end if;
  end if;
  return new;
end $$;
create trigger guard_agent before insert or update on public.agents
  for each row execute function public.guard_agent();

-- An agent picking a task that needs approval starts as pending.
create or replace function public.guard_agent_task() returns trigger
language plpgsql set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_staff() then
    if tg_op = 'INSERT' then
      new.approval_status := case when (select needs_approval from public.tasks where id = new.task_id)
                                  then 'pending' else 'approved' end;
      new.approved_by := null;
    elsif new.approval_status is distinct from old.approval_status
       or new.approved_by is distinct from old.approved_by then
      raise exception 'Only staff can approve an agent for a task';
    end if;
  end if;
  return new;
end $$;
create trigger guard_agent_task before insert or update on public.agent_tasks
  for each row execute function public.guard_agent_task();

-- An agent replying to an offer can change only the reply fields.
create or replace function public.guard_offer() returns trigger
language plpgsql set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_staff() then
    if (new.booking_id, new.agent_id, new.sent_at, new.reply_by, new.accepted_by_customer)
       is distinct from (old.booking_id, old.agent_id, old.sent_at, old.reply_by, old.accepted_by_customer)
       or old.response <> 'waiting'
       or new.response not in ('accepted', 'declined', 'counter_offer', 'quote') then
      raise exception 'This offer can no longer be changed';
    end if;
    new.responded_at := now();
  end if;
  return new;
end $$;
create trigger guard_offer before update on public.booking_offers
  for each row execute function public.guard_offer();

-- The one way to change a booking's status: checks the move and logs it.
create or replace function public.set_booking_status(
  p_booking uuid, p_to public.booking_status, p_reason text default null)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_from public.booking_status;
  v_role public.user_role := public.current_role_name();
  ok boolean;
begin
  select status into v_from from public.bookings where id = p_booking for update;
  if v_from is null then raise exception 'Booking not found'; end if;
  if not public.can_see_booking(p_booking) then raise exception 'Not allowed'; end if;

  ok := case v_from
    when 'requested'         then p_to in ('offered', 'confirmed', 'cancelled', 'no_agent_found')
    when 'offered'           then p_to in ('awaiting_customer', 'confirmed', 'cancelled', 'no_agent_found', 'requested')
    when 'awaiting_customer' then p_to in ('confirmed', 'offered', 'cancelled')
    when 'confirmed'         then p_to in ('on_the_way', 'in_progress', 'cancelled', 'offered')
    when 'on_the_way'        then p_to in ('in_progress', 'cancelled')
    when 'in_progress'       then p_to in ('done')
    when 'done'              then p_to in ('closed', 'disputed')
    when 'disputed'          then p_to in ('closed', 'cancelled')
    else false end;
  if not ok then
    raise exception 'A booking cannot move from % to %', v_from, p_to;
  end if;

  -- Agents may only move their own job through the visit steps.
  if v_role = 'agent' and p_to not in ('on_the_way', 'in_progress', 'done', 'cancelled') then
    raise exception 'Agents cannot set status %', p_to;
  end if;
  -- Customers may cancel, confirm (close) or dispute.
  if v_role = 'customer' and p_to not in ('cancelled', 'closed', 'disputed') then
    raise exception 'Customers cannot set status %', p_to;
  end if;

  update public.bookings
     set status = p_to,
         done_at = case when p_to = 'done' then now() else done_at end,
         closed_at = case when p_to = 'closed' then now() else closed_at end,
         cancelled_reason = case when p_to = 'cancelled' then p_reason else cancelled_reason end
   where id = p_booking;

  insert into public.booking_status_history (booking_id, from_status, to_status, changed_by, actor_role, reason)
  values (p_booking, v_from, p_to, auth.uid(), coalesce(v_role::text, 'system'), p_reason);

  -- Closing releases the agent's earning for the next payout.
  if p_to = 'closed' then
    update public.agent_earnings set status = 'payable'
     where booking_id = p_booking and status = 'pending';
    update public.payments set status = 'released', released_at = now()
     where booking_id = p_booking and status = 'held';
  elsif p_to = 'disputed' then
    update public.agent_earnings set status = 'on_hold'
     where booking_id = p_booking and status = 'pending';
  end if;
end $$;

-- First history row when a booking is created.
create or replace function public.log_new_booking() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.booking_status_history (booking_id, from_status, to_status, changed_by, actor_role)
  values (new.id, null, new.status, auth.uid(),
          coalesce(public.current_role_name()::text, 'system'));
  insert into public.booking_secrets (booking_id) values (new.id);
  return new;
end $$;
create trigger log_new_booking after insert on public.bookings
  for each row execute function public.log_new_booking();

-- Agents see a booking's private details (address, receiving party phone,
-- door code) only once it is confirmed and assigned to them.
create or replace function public.agent_job_details(p_booking uuid)
returns table (reference text, scheduled_start timestamptz, address_line text,
               landmarks text, lat numeric, lng numeric,
               receiving_party_name text, receiving_party_phone text, door_code text)
language sql stable security definer set search_path = public as $$
  select b.reference, b.scheduled_start, p.address_line, p.landmarks, p.lat, p.lng,
         split_part(r.full_name, ' ', 1), r.phone, s.door_code
    from public.bookings b
    left join public.booking_secrets s on s.booking_id = b.id
    left join public.places p on p.id = b.place_id
    left join public.receiving_parties r on r.id = b.receiving_party_id
   where b.id = p_booking
     and b.agent_id = public.my_agent_id()
     and b.status in ('confirmed', 'on_the_way', 'in_progress', 'done')
$$;

-- =====================================================================
-- 9. Access rules (row-level security)
-- Nothing is readable unless a rule below allows it.
-- Staff = coordinator or admin. Admin-only: bank accounts, NIC, payouts edits.
-- =====================================================================
do $$
declare t text;
begin
  foreach t in array array[
    'settings', 'districts', 'towns', 'public_holidays', 'pricing_methods',
    'task_groups', 'tasks', 'task_highlights', 'task_pricing_options',
    'profiles', 'customers', 'receiving_parties', 'places', 'receiving_party_places',
    'agents', 'agent_private', 'agent_tasks', 'agent_areas', 'agent_availability',
    'agent_documents', 'agent_bank_accounts', 'contracts', 'bookings', 'booking_secrets',
    'booking_status_history', 'booking_offers', 'booking_price_lines',
    'budget_requests', 'receipts', 'booking_events', 'visit_reports',
    'booking_photos', 'payouts', 'payments', 'refunds', 'agent_earnings',
    'reviews', 'issues', 'agent_warnings', 'consents', 'notifications']
  loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- Public catalogue: anyone (website included) reads live / coming-soon items.
create policy "Public reads districts"  on public.districts       for select using (true);
create policy "Public reads towns"      on public.towns           for select using (true);
create policy "Public reads holidays"   on public.public_holidays for select using (true);
create policy "Public reads pricing methods" on public.pricing_methods for select using (is_active or public.is_staff());
create policy "Public reads task groups" on public.task_groups for select
  using (status <> 'hidden' or public.is_staff());
create policy "Public reads tasks" on public.tasks for select
  using (status <> 'hidden' or public.is_staff());
create policy "Public reads task highlights" on public.task_highlights for select
  using (exists (select 1 from public.tasks t where t.id = task_id and (t.status <> 'hidden' or public.is_staff())));
create policy "Public reads task pricing" on public.task_pricing_options for select
  using (exists (select 1 from public.tasks t where t.id = task_id and (t.status <> 'hidden' or public.is_staff())));
create policy "Logged-in users read settings" on public.settings for select to authenticated using (true);

-- Admins manage master data.
do $$
declare t text;
begin
  foreach t in array array['settings', 'districts', 'towns', 'public_holidays',
    'pricing_methods', 'task_groups', 'tasks', 'task_highlights', 'task_pricing_options']
  loop
    execute format('create policy "Admins manage %1$s" on public.%1$I for all to authenticated
                    using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- Profiles
create policy "Own profile or staff" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_staff());
create policy "Edit own profile" on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());

-- Customers and their people and places
create policy "Customer reads self" on public.customers for select to authenticated
  using (profile_id = auth.uid() or public.is_staff());
create policy "Customer creates self" on public.customers for insert to authenticated
  with check (profile_id = auth.uid());
create policy "Customer edits self" on public.customers for update to authenticated
  using (profile_id = auth.uid() or public.is_staff()) with check (profile_id = auth.uid() or public.is_staff());

create policy "Customer manages own receiving parties" on public.receiving_parties for all to authenticated
  using (customer_id = public.my_customer_id() or public.is_staff())
  with check (customer_id = public.my_customer_id() or public.is_staff());
create policy "Customer manages own places" on public.places for all to authenticated
  using (customer_id = public.my_customer_id() or public.is_staff())
  with check (customer_id = public.my_customer_id() or public.is_staff());
create policy "Customer links own people and places" on public.receiving_party_places for all to authenticated
  using (public.is_staff() or exists (select 1 from public.receiving_parties r
         where r.id = receiving_party_id and r.customer_id = public.my_customer_id()))
  with check (public.is_staff() or (
         exists (select 1 from public.receiving_parties r where r.id = receiving_party_id and r.customer_id = public.my_customer_id())
     and exists (select 1 from public.places p where p.id = place_id and p.customer_id = public.my_customer_id())));
create policy "Customer reads own consents" on public.consents for select to authenticated
  using (customer_id = public.my_customer_id() or public.is_staff());
create policy "Staff manage consents" on public.consents for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

-- Agents
create policy "Agent reads self, staff read all" on public.agents for select to authenticated
  using (profile_id = auth.uid() or public.is_staff());
create policy "Agent signs up" on public.agents for insert to authenticated
  with check (profile_id = auth.uid() and status = 'applied');
create policy "Agent edits self" on public.agents for update to authenticated
  using (profile_id = auth.uid() or public.is_staff())
  with check (profile_id = auth.uid() or public.is_staff());
create policy "Admins only: agent private" on public.agent_private for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "Agent manages own tasks" on public.agent_tasks for all to authenticated
  using (agent_id = public.my_agent_id() or public.is_staff())
  with check (agent_id = public.my_agent_id() or public.is_staff());
create policy "Agent manages own areas" on public.agent_areas for all to authenticated
  using (agent_id = public.my_agent_id() or public.is_staff())
  with check (agent_id = public.my_agent_id() or public.is_staff());
create policy "Agent manages own availability" on public.agent_availability for all to authenticated
  using (agent_id = public.my_agent_id() or public.is_staff())
  with check (agent_id = public.my_agent_id() or public.is_staff());
create policy "Agent reads own documents" on public.agent_documents for select to authenticated
  using (agent_id = public.my_agent_id() or public.is_staff());
create policy "Agent uploads own documents" on public.agent_documents for insert to authenticated
  with check (agent_id = public.my_agent_id() and check_result = 'pending');
create policy "Staff check documents" on public.agent_documents for update to authenticated
  using (public.is_staff()) with check (public.is_staff());
create policy "Agent or admin: bank accounts" on public.agent_bank_accounts for all to authenticated
  using (agent_id = public.my_agent_id() or public.is_admin())
  with check (agent_id = public.my_agent_id() or public.is_admin());
create policy "Agent reads own warnings" on public.agent_warnings for select to authenticated
  using (agent_id = public.my_agent_id() or public.is_staff());
create policy "Staff manage warnings" on public.agent_warnings for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

-- Bookings: customers create their own; status changes go through set_booking_status().
-- Agents read the basic booking row; address and door code come from agent_job_details().
create policy "See own bookings" on public.bookings for select to authenticated
  using (public.can_see_booking(id));
create policy "Customer creates booking" on public.bookings for insert to authenticated
  with check (customer_id = public.my_customer_id() and status = 'requested' and agent_id is null
              and (receiving_party_id is null or exists (select 1 from public.receiving_parties r
                   where r.id = receiving_party_id and r.customer_id = public.my_customer_id()))
              and (place_id is null or exists (select 1 from public.places p
                   where p.id = place_id and p.customer_id = public.my_customer_id())));
create policy "Staff edit bookings" on public.bookings for update to authenticated
  using (public.is_staff()) with check (public.is_staff());
create policy "Customer manages own contracts" on public.contracts for select to authenticated
  using (customer_id = public.my_customer_id() or public.is_staff());
create policy "Staff manage contracts" on public.contracts for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "Customer or staff see door code" on public.booking_secrets for select to authenticated
  using (public.is_staff() or exists (select 1 from public.bookings b
         where b.id = booking_id and b.customer_id = public.my_customer_id()));

create policy "See history of visible bookings" on public.booking_status_history for select to authenticated
  using (public.can_see_booking(booking_id));

create policy "Agent sees own offers" on public.booking_offers for select to authenticated
  using (agent_id = public.my_agent_id() or public.is_staff()
         or exists (select 1 from public.bookings b where b.id = booking_id and b.customer_id = public.my_customer_id()));
create policy "Agent replies to own offers" on public.booking_offers for update to authenticated
  using (agent_id = public.my_agent_id() or public.is_staff())
  with check (agent_id = public.my_agent_id() or public.is_staff());
create policy "Staff send offers" on public.booking_offers for insert to authenticated
  with check (public.is_staff());

create policy "See price lines of visible bookings" on public.booking_price_lines for select to authenticated
  using (public.can_see_booking(booking_id));
create policy "Staff manage price lines" on public.booking_price_lines for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

-- Agent's on-site records: only on bookings assigned to them.
create policy "See budget requests" on public.budget_requests for select to authenticated
  using (public.can_see_booking(booking_id));
create policy "Agent asks for budget" on public.budget_requests for insert to authenticated
  with check (agent_id = public.my_agent_id() and status = 'waiting'
              and exists (select 1 from public.bookings b where b.id = booking_id and b.agent_id = public.my_agent_id()));
create policy "Customer or staff decide budget" on public.budget_requests for update to authenticated
  using (public.is_staff() or exists (select 1 from public.bookings b where b.id = booking_id and b.customer_id = public.my_customer_id()))
  with check (public.is_staff() or exists (select 1 from public.bookings b where b.id = booking_id and b.customer_id = public.my_customer_id()));

create policy "See receipts" on public.receipts for select to authenticated
  using (public.can_see_booking(booking_id));
create policy "Agent adds receipts" on public.receipts for insert to authenticated
  with check (agent_id = public.my_agent_id()
              and exists (select 1 from public.bookings b where b.id = booking_id and b.agent_id = public.my_agent_id()));

create policy "See events" on public.booking_events for select to authenticated
  using (public.can_see_booking(booking_id));
create policy "Agent logs events" on public.booking_events for insert to authenticated
  with check (agent_id = public.my_agent_id()
              and exists (select 1 from public.bookings b where b.id = booking_id and b.agent_id = public.my_agent_id()));

create policy "See reports" on public.visit_reports for select to authenticated
  using (public.can_see_booking(booking_id));
create policy "Agent writes report" on public.visit_reports for insert to authenticated
  with check (agent_id = public.my_agent_id()
              and exists (select 1 from public.bookings b where b.id = booking_id and b.agent_id = public.my_agent_id()));
create policy "Agent or staff edit report" on public.visit_reports for update to authenticated
  using (agent_id = public.my_agent_id() or public.is_staff())
  with check (agent_id = public.my_agent_id() or public.is_staff());

create policy "See photos" on public.booking_photos for select to authenticated
  using (public.can_see_booking(booking_id));
create policy "Agent adds photos" on public.booking_photos for insert to authenticated
  with check (uploaded_by = auth.uid()
              and exists (select 1 from public.bookings b where b.id = booking_id and b.agent_id = public.my_agent_id()));

-- Money: customers and agents read their own; only staff (or the payment
-- webhook using the service key, which skips these rules) write.
create policy "Customer reads own payments" on public.payments for select to authenticated
  using (customer_id = public.my_customer_id() or public.is_staff());
create policy "Staff manage payments" on public.payments for all to authenticated
  using (public.is_staff()) with check (public.is_staff());
create policy "Customer reads own refunds" on public.refunds for select to authenticated
  using (public.is_staff() or exists (select 1 from public.payments p where p.id = payment_id and p.customer_id = public.my_customer_id()));
create policy "Staff manage refunds" on public.refunds for all to authenticated
  using (public.is_staff()) with check (public.is_staff());
create policy "Agent reads own earnings" on public.agent_earnings for select to authenticated
  using (agent_id = public.my_agent_id() or public.is_staff());
create policy "Staff manage earnings" on public.agent_earnings for all to authenticated
  using (public.is_staff()) with check (public.is_staff());
create policy "Agent reads own payouts" on public.payouts for select to authenticated
  using (agent_id = public.my_agent_id() or public.is_staff());
create policy "Admins manage payouts" on public.payouts for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Reviews and issues
create policy "Read reviews" on public.reviews for select
  using (is_public or customer_id = public.my_customer_id() or agent_id = public.my_agent_id() or public.is_staff());
create policy "Customer reviews own closed booking" on public.reviews for insert to authenticated
  with check (customer_id = public.my_customer_id()
              and exists (select 1 from public.bookings b where b.id = booking_id
                          and b.customer_id = public.my_customer_id() and b.agent_id = reviews.agent_id
                          and b.status = 'closed'));
create policy "Staff manage reviews" on public.reviews for update to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "See issues on visible bookings" on public.issues for select to authenticated
  using (raised_by = auth.uid() or public.is_staff() or (booking_id is not null and public.can_see_booking(booking_id)));
create policy "Raise an issue" on public.issues for insert to authenticated
  with check (raised_by = auth.uid() and status = 'open'
              and (booking_id is null or public.can_see_booking(booking_id)));
create policy "Staff resolve issues" on public.issues for update to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "Own notifications" on public.notifications for select to authenticated
  using (profile_id = auth.uid() or public.is_staff());

-- Functions the apps may call
grant execute on function public.set_booking_status(uuid, public.booking_status, text) to authenticated;
grant execute on function public.agent_job_details(uuid) to authenticated;
grant execute on function public.distance_km(numeric, numeric, numeric, numeric) to anon, authenticated;
revoke execute on function public.set_booking_status(uuid, public.booking_status, text) from anon, public;
revoke execute on function public.agent_job_details(uuid) from anon, public;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.log_new_booking() from public, anon, authenticated;
