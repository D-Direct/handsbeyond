-- Home page "What do you need help with?" section reads from the tasks table.
-- Adds a "Show on home page" setting (edited in the admin Tasks tab) and
-- copies the home page's previous picks and durations into the database.
-- Safe to run more than once.

alter table public.tasks
  add column if not exists show_on_home boolean not null default false;

comment on column public.tasks.show_on_home is
  'Shown in the home page "What do you need help with?" section (all ticked tasks per group, by sort_order).';

-- The tasks the home page showed before this change, with their durations.
update public.tasks t
   set show_on_home = true,
       duration_text = coalesce(t.duration_text, v.duration)
  from (values
    ('welfare-visit', '~60–90 mins'),
    ('doctor-escort', '3–4 hours'),
    ('phone-and-tech-help', '~60 mins'),
    ('almsgiving-support', 'Half-day'),
    ('house-check', '~60–90 mins'),
    ('house-cleaning', '3–4 hours'),
    ('technician-visit', '2–3 hours'),
    ('parked-vehicle-care', '~45 mins'),
    ('construction-monitoring', '~90 mins'),
    ('property-inspection', '~90 mins'),
    ('airbnb-management', '2–3 hours'),
    ('buy-and-deliver', '~90 mins'),
    ('buy-and-send-abroad', '2–3 hours'),
    ('land-registry-search', 'Half-day'),
    ('notary-and-translation', '2–3 hours'),
    ('airport-pickup-and-drop', 'Transfer'),
    ('driver-for-the-day', 'Full day')
  ) as v(slug, duration)
 where t.slug = v.slug;
