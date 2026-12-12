-- =====================================================================
-- Hands Beyond: starting data (run after schema.sql)
-- Tasks, groups and SAMPLE prices come from the website (src/data/services.ts)
-- and the "Tasks & Pricing" spreadsheet. Sample prices are examples only.
-- All tasks start as "coming_soon"; switch a task to "live" when bookable.
-- =====================================================================

-- Business defaults (a task's own value wins when it has one)
insert into public.settings (key, value, description) values
  ('commission_pct',        '10',     'Share Hands Beyond keeps from the agent''s price, in %'),
  ('cancel_cutoff_hours',   '24',     'Free cancellation until this many hours before the job'),
  ('confirm_window_hours',  '48',     'Hours the customer has to raise an issue before the job closes'),
  ('payout_schedule',       'weekly', 'How often agents are paid (bank transfer)'),
  ('currency',              'LKR',    'Currency prices are stored in'),
  ('tips_to_agent_pct',     '100',    'Share of a tip that goes to the agent, in %');

-- The 19 pricing options from the "Pricing Options" sheet (+1 to avoid)
insert into public.pricing_methods (code, name, method_type, how_it_works, phase, is_active, sort_order) values
  ('fixed',                  'Fixed price',                      'core',              'One total price shown upfront, including fees; held at booking', 1, true, 1),
  ('rate',                   'Rate-based (hourly/daily)',        'core',              'Rate x estimated time; estimate plus a buffer held; final price from actual time', 1, true, 2),
  ('quotes',                 'Open to quotes',                   'core',              'Requester describes the job; agents send quotes; requester picks one', 2, true, 3),
  ('contract',               'Contract with sub-tasks',          'core',              'Agreed total and schedule; each visit is a sub-task with proof', 2, true, 4),
  ('counter_offer',          'Agent counter-offer',              'agent_price_input', 'Agent suggests a price with a reason; requester accepts or declines', 1, true, 5),
  ('sealed_bidding',         'Sealed bidding',                   'agent_price_input', 'Agents can''t see each other''s quotes; requester sees at most 3', 2, true, 6),
  ('price_floor',            'Minimum price floor',              'agent_price_input', 'Lowest allowed price per task type', 2, true, 7),
  ('item_budget',            'Item budget (pass-through costs)', 'add_on',            'Requester approves a spending cap for items; agent uploads receipts; unused part refunded', 1, true, 8),
  ('cancellation_fee',       'Cancellation fee',                 'policy',            'Free until a cut-off; then a set fee, partly paid to the agent', 1, true, 9),
  ('tips',                   'Tips',                             'add_on',            'Optional after rating; 100% to the agent', 1, true, 10),
  ('travel',                 'Travel add-on',                    'add_on',            'Extra fee by zone or by km beyond the agent''s area', 1, true, 11),
  ('urgency',                'Urgency surcharge',                'add_on',            '"Within 2 hours" or "Today" adds a set percentage', 2, true, 12),
  ('quote_after_inspection', 'Quote after inspection',           'core',              'Small paid inspection visit; fee credited if the job goes ahead', 2, true, 13),
  ('price_cap',              'Price cap',                        'policy',            'Requester sets a maximum; no quote or overrun can go above it', 2, true, 14),
  ('out_of_hours',           'Out-of-hours rate',                'add_on',            'Higher rate for nights, Poya days and public holidays', 2, true, 15),
  ('certified_premium',      'Certified agent premium',          'add_on',            'Certified or top-tier agents earn a higher rate', 2, true, 16),
  ('plans',                  'Plans & credits',                  'growth',            'Monthly subscription buys task credits at a discount', 2, true, 17),
  ('referral',               'Referral & promo credits',         'growth',            'Credit for inviting family or friends', 2, true, 18),
  ('partner_rates',          'Partner price lists',              'core',              'Technicians and companies bring their own rates', 3, true, 19),
  ('surge',                  'Surge / dynamic pricing',          'avoid',             'Prices change with demand. Not recommended early', null, false, 20);

-- Sri Lanka's 25 districts
insert into public.districts (name_en, province, sort_order) values
  ('Colombo', 'Western', 1), ('Gampaha', 'Western', 2), ('Kalutara', 'Western', 3),
  ('Kandy', 'Central', 4), ('Matale', 'Central', 5), ('Nuwara Eliya', 'Central', 6),
  ('Galle', 'Southern', 7), ('Matara', 'Southern', 8), ('Hambantota', 'Southern', 9),
  ('Jaffna', 'Northern', 10), ('Kilinochchi', 'Northern', 11), ('Mannar', 'Northern', 12),
  ('Vavuniya', 'Northern', 13), ('Mullaitivu', 'Northern', 14),
  ('Batticaloa', 'Eastern', 15), ('Ampara', 'Eastern', 16), ('Trincomalee', 'Eastern', 17),
  ('Kurunegala', 'North Western', 18), ('Puttalam', 'North Western', 19),
  ('Anuradhapura', 'North Central', 20), ('Polonnaruwa', 'North Central', 21),
  ('Badulla', 'Uva', 22), ('Monaragala', 'Uva', 23),
  ('Ratnapura', 'Sabaragamuwa', 24), ('Kegalle', 'Sabaragamuwa', 25);

-- Starting towns in the two launch areas (map points are approximate).
-- Coverage "coming_soon" matches the website's "Where we work" section.
insert into public.towns (district_id, name_en, lat, lng, coverage_status)
select d.id, t.name, t.lat, t.lng, 'coming_soon'
from (values
  ('Colombo', 'Colombo',                 6.927100, 79.861200),
  ('Colombo', 'Dehiwala-Mount Lavinia',  6.840800, 79.871200),
  ('Colombo', 'Sri Jayawardenepura Kotte', 6.890000, 79.902000),
  ('Colombo', 'Nugegoda',                6.872800, 79.888600),
  ('Colombo', 'Maharagama',              6.848000, 79.926500),
  ('Colombo', 'Moratuwa',                6.773000, 79.881600),
  ('Kandy',   'Kandy',                   7.290600, 80.633700),
  ('Kandy',   'Peradeniya',              7.269000, 80.594000),
  ('Kandy',   'Katugastota',             7.333000, 80.627000),
  ('Kandy',   'Gampola',                 7.164300, 80.569600)
) as t(district, name, lat, lng)
join public.districts d on d.name_en = t.district;

-- Task groups, tasks and "What you get" highlights
insert into public.task_groups (slug, name_en, tile_text, description, status, sort_order) values ('look-after-family', 'Look after family', null, 'Caring help for parents and relatives in Sri Lanka: welfare visits, doctor escorts, hospital bystanders, tech help, almsgiving and pet visits, with photo updates to you.', 'coming_soon', 1);
insert into public.tasks (group_id, slug, name_en, summary, description, default_pricing_method_id, sample_price, price_unit, price_note, status, needs_receiving_party, needs_place, source, team_notes, sort_order)
  select g.id, 'welfare-visit', 'Welfare visit', 'A visit to check wellbeing and medication, with an update and photos.', 'A vetted local agent visits your parent or relative at home, checks how they are, makes sure they have their medication and food, and sends you a short update with photos the same day.', m.id, 12000, 'per job', null, 'coming_soon', true, true, 'P1, P2', 'Spreadsheet task #1: Welfare visit', 1
  from public.task_groups g, public.pricing_methods m where g.slug = 'look-after-family' and m.code = 'fixed';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Friendly visit of up to 1 hour', 1 from public.tasks where slug = 'welfare-visit';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Wellbeing, medication and food check', 2 from public.tasks where slug = 'welfare-visit';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Help with small things while there', 3 from public.tasks where slug = 'welfare-visit';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Written update and photos sent to you', 4 from public.tasks where slug = 'welfare-visit';
insert into public.tasks (group_id, slug, name_en, summary, description, default_pricing_method_id, sample_price, price_unit, price_note, status, needs_receiving_party, needs_place, source, team_notes, sort_order)
  select g.id, 'doctor-escort', 'Doctor escort', 'Go with them to a medical appointment, up to 3 hours.', 'An agent accompanies your family member to a doctor, clinic or hospital appointment, helps with registration and waiting, takes notes, and brings them home safely.', m.id, 18000, 'per job', null, 'coming_soon', true, true, 'P1, P2', 'Spreadsheet task #3: Doctor escort', 3
  from public.task_groups g, public.pricing_methods m where g.slug = 'look-after-family' and m.code = 'fixed';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Pick-up and return home', 1 from public.tasks where slug = 'doctor-escort';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Help with registration, queues and pharmacy', 2 from public.tasks where slug = 'doctor-escort';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Notes from the appointment sent to you', 3 from public.tasks where slug = 'doctor-escort';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Up to 3 hours', 4 from public.tasks where slug = 'doctor-escort';
insert into public.tasks (group_id, slug, name_en, summary, description, default_pricing_method_id, sample_price, price_unit, price_note, status, needs_receiving_party, needs_place, source, team_notes, sort_order)
  select g.id, 'hospital-bystander', 'Hospital bystander', 'Someone to stay with a patient in hospital.', 'A trusted bystander stays with your family member in hospital, keeps them company, speaks to nurses, and keeps you informed, by the hour or for the day.', m.id, 1900, 'per hour', null, 'coming_soon', true, true, 'P2', 'Spreadsheet task #4: Hospital bystander', 4
  from public.task_groups g, public.pricing_methods m where g.slug = 'look-after-family' and m.code = 'rate';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Company and practical help at the bedside', 1 from public.tasks where slug = 'hospital-bystander';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Liaising with nurses and staff', 2 from public.tasks where slug = 'hospital-bystander';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Regular updates to you', 3 from public.tasks where slug = 'hospital-bystander';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Day or night shifts', 4 from public.tasks where slug = 'hospital-bystander';
insert into public.tasks (group_id, slug, name_en, summary, description, default_pricing_method_id, sample_price, price_unit, price_note, status, needs_receiving_party, needs_place, source, team_notes, sort_order)
  select g.id, 'phone-and-tech-help', 'Phone & tech help', 'Set up a phone or device and show them how to use it.', 'An agent sets up a phone, tablet or video calling for your relative and patiently walks them through it, so you can stay in touch more easily.', m.id, 11500, 'per job', null, 'coming_soon', true, true, 'P1, P2', 'Spreadsheet task #5: Phone & tech help', 5
  from public.task_groups g, public.pricing_methods m where g.slug = 'look-after-family' and m.code = 'fixed';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Set-up of phone, tablet or apps', 1 from public.tasks where slug = 'phone-and-tech-help';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'WhatsApp and video calling set up', 2 from public.tasks where slug = 'phone-and-tech-help';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Simple step-by-step guidance', 3 from public.tasks where slug = 'phone-and-tech-help';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'A test call with you', 4 from public.tasks where slug = 'phone-and-tech-help';
insert into public.tasks (group_id, slug, name_en, summary, description, default_pricing_method_id, sample_price, price_unit, price_note, status, needs_receiving_party, needs_place, source, team_notes, sort_order)
  select g.id, 'almsgiving-support', 'Almsgiving support', 'Coordinate a dāna or almsgiving locally, up to 4 hours.', 'An agent helps arrange a dāna or almsgiving on your family''s behalf: coordinating with the temple, arranging food and items, and sending you photos.', m.id, 21000, 'per job', '+ items', 'coming_soon', false, false, 'P1, P2', 'Spreadsheet task #6: Almsgiving support', 6
  from public.task_groups g, public.pricing_methods m where g.slug = 'look-after-family' and m.code = 'fixed';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Coordination with the temple or caterer', 1 from public.tasks where slug = 'almsgiving-support';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Buying and delivering items (item budget)', 2 from public.tasks where slug = 'almsgiving-support';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'On-the-day help, up to 4 hours', 3 from public.tasks where slug = 'almsgiving-support';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Photos sent to you', 4 from public.tasks where slug = 'almsgiving-support';
insert into public.tasks (group_id, slug, name_en, summary, description, default_pricing_method_id, sample_price, price_unit, price_note, status, needs_receiving_party, needs_place, source, team_notes, sort_order)
  select g.id, 'pet-visits', 'Pet visits', 'Feed, walk and check on pets while you''re away.', 'An agent visits to feed, walk and check on your pets, and sends you a photo so you know they''re well.', m.id, 7000, 'per job', null, 'coming_soon', false, true, 'P2', 'Spreadsheet task #28: Pet visits', 28
  from public.task_groups g, public.pricing_methods m where g.slug = 'look-after-family' and m.code = 'fixed';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Feeding and fresh water', 1 from public.tasks where slug = 'pet-visits';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'A walk or play', 2 from public.tasks where slug = 'pet-visits';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Quick tidy of the pet area', 3 from public.tasks where slug = 'pet-visits';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Photo update', 4 from public.tasks where slug = 'pet-visits';
insert into public.tasks (group_id, slug, name_en, summary, description, default_pricing_method_id, sample_price, price_unit, price_note, status, needs_receiving_party, needs_place, source, team_notes, sort_order)
  select g.id, 'monthly-care-plan', 'Monthly care plan', 'Regular welfare visits each month, at a lower price.', 'A monthly plan for peace of mind: regular welfare visits to your parent or relative by the same trusted agent where possible, with an update after every visit.', m.id, 22000, 'per month', null, 'coming_soon', true, true, 'P1, P2', 'Spreadsheet task #33: Monthly care plan', 33
  from public.task_groups g, public.pricing_methods m where g.slug = 'look-after-family' and m.code = 'plans';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Two welfare visits a month (more on request)', 1 from public.tasks where slug = 'monthly-care-plan';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'The same agent where possible', 2 from public.tasks where slug = 'monthly-care-plan';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Update and photos after each visit', 3 from public.tasks where slug = 'monthly-care-plan';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Pause or cancel any time', 4 from public.tasks where slug = 'monthly-care-plan';
insert into public.task_groups (slug, name_en, tile_text, description, status, sort_order) values ('look-after-my-home', 'Look after my home', null, 'Help for your house in Sri Lanka while you''re away: house checks with photo reports, cleaning, pool and garden care, minor repairs and technician visits.', 'coming_soon', 2);
insert into public.tasks (group_id, slug, name_en, summary, description, default_pricing_method_id, sample_price, price_unit, price_note, status, needs_receiving_party, needs_place, source, team_notes, sort_order)
  select g.id, 'house-check', 'House check', 'A 12-point check of your house with a photo report.', 'An agent visits your empty or rented house, runs a 12-point check (doors, windows, leaks, power, water, garden, security) and sends you a photo report.', m.id, 11000, 'per job', null, 'coming_soon', false, true, 'P1', 'Spreadsheet task #9: House check', 9
  from public.task_groups g, public.pricing_methods m where g.slug = 'look-after-my-home' and m.code = 'fixed';
insert into public.task_highlights (task_id, text_en, sort_order) select id, '12-point checklist', 1 from public.tasks where slug = 'house-check';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Photos of every room and outside', 2 from public.tasks where slug = 'house-check';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Report sent to you the same day', 3 from public.tasks where slug = 'house-check';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Flags anything that needs fixing', 4 from public.tasks where slug = 'house-check';
insert into public.tasks (group_id, slug, name_en, summary, description, default_pricing_method_id, sample_price, price_unit, price_note, status, needs_receiving_party, needs_place, source, team_notes, sort_order)
  select g.id, 'house-cleaning', 'House cleaning', 'Clean the home, paid by the hour.', 'A vetted cleaner cleans your home, once or regularly, with before and after photos.', m.id, 2300, 'per hour', null, 'coming_soon', false, true, 'P2, OPS', 'Spreadsheet task #11: House cleaning', 11
  from public.task_groups g, public.pricing_methods m where g.slug = 'look-after-my-home' and m.code = 'rate';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'General or deep cleaning', 1 from public.tasks where slug = 'house-cleaning';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Before and after photos', 2 from public.tasks where slug = 'house-cleaning';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'One-off or regular visits', 3 from public.tasks where slug = 'house-cleaning';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Cleaning supplies on request', 4 from public.tasks where slug = 'house-cleaning';
insert into public.tasks (group_id, slug, name_en, summary, description, default_pricing_method_id, sample_price, price_unit, price_note, status, needs_receiving_party, needs_place, source, team_notes, sort_order)
  select g.id, 'pool-cleaning', 'Pool cleaning', 'Regular pool cleaning on a monthly contract.', 'Regular pool cleaning, for example twice a week for a month, with photo proof after every visit.', m.id, 5500, 'per visit', null, 'coming_soon', false, true, 'AR', 'Spreadsheet task #12: Pool cleaning (contract)', 12
  from public.task_groups g, public.pricing_methods m where g.slug = 'look-after-my-home' and m.code = 'contract';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Skimming, brushing and vacuuming', 1 from public.tasks where slug = 'pool-cleaning';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Chemical check', 2 from public.tasks where slug = 'pool-cleaning';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Photo proof each visit', 3 from public.tasks where slug = 'pool-cleaning';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Weekly or twice-weekly', 4 from public.tasks where slug = 'pool-cleaning';
insert into public.tasks (group_id, slug, name_en, summary, description, default_pricing_method_id, sample_price, price_unit, price_note, status, needs_receiving_party, needs_place, source, team_notes, sort_order)
  select g.id, 'garden-and-monsoon-prep', 'Garden & monsoon prep', 'Garden upkeep, gutters and storm preparation.', 'Keep the garden tidy and get the property ready for the monsoon: cutting, clearing gutters and drains, and securing loose items.', m.id, 2300, 'per hour', null, 'coming_soon', false, true, 'P2', 'Spreadsheet task #13: Garden & monsoon prep', 13
  from public.task_groups g, public.pricing_methods m where g.slug = 'look-after-my-home' and m.code = 'rate';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Grass cutting and weeding', 1 from public.tasks where slug = 'garden-and-monsoon-prep';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Gutter and drain clearing', 2 from public.tasks where slug = 'garden-and-monsoon-prep';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Securing loose items before storms', 3 from public.tasks where slug = 'garden-and-monsoon-prep';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Before and after photos', 4 from public.tasks where slug = 'garden-and-monsoon-prep';
insert into public.tasks (group_id, slug, name_en, summary, description, default_pricing_method_id, sample_price, price_unit, price_note, status, needs_receiving_party, needs_place, source, team_notes, sort_order)
  select g.id, 'minor-repairs', 'Minor repairs', 'Small fixes at your property, priced by local agents.', 'Leaking tap, broken lock, loose tiles? Describe the job and local agents send you a price. You choose, and get photos when it''s done.', m.id, null, null, null, 'coming_soon', false, true, 'P2, OPS', 'Spreadsheet task #14: Minor repairs', 14
  from public.task_groups g, public.pricing_methods m where g.slug = 'look-after-my-home' and m.code = 'quotes';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Quotes from up to 3 agents', 1 from public.tasks where slug = 'minor-repairs';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Parts bought with receipts', 2 from public.tasks where slug = 'minor-repairs';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Before and after photos', 3 from public.tasks where slug = 'minor-repairs';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Pay only once you choose', 4 from public.tasks where slug = 'minor-repairs';
insert into public.tasks (group_id, slug, name_en, summary, description, default_pricing_method_id, sample_price, price_unit, price_note, status, needs_receiving_party, needs_place, source, team_notes, sort_order)
  select g.id, 'technician-visit', 'Technician visit (e.g. CCTV)', 'We find a technician, let them in and manage the fix.', 'When something breaks, such as CCTV, water pumps or electrics, an agent finds a technician, lets them in, stays while they work and makes sure it''s fixed.', m.id, null, null, null, 'coming_soon', false, true, 'WA', 'Spreadsheet task #15: Urgent home fix via technician', 15
  from public.task_groups g, public.pricing_methods m where g.slug = 'look-after-my-home' and m.code = 'quotes';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Finding a reliable technician', 1 from public.tasks where slug = 'technician-visit';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Letting them in and staying on site', 2 from public.tasks where slug = 'technician-visit';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Checking the work is done', 3 from public.tasks where slug = 'technician-visit';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Receipts and photos sent to you', 4 from public.tasks where slug = 'technician-visit';
insert into public.task_groups (slug, name_en, tile_text, description, status, sort_order) values ('manage-my-property', 'Manage my property', null, 'Property management help in Sri Lanka for owners abroad: inspections, construction monitoring, Airbnb and rental support, and parked vehicle care.', 'coming_soon', 3);
insert into public.tasks (group_id, slug, name_en, summary, description, default_pricing_method_id, sample_price, price_unit, price_note, status, needs_receiving_party, needs_place, source, team_notes, sort_order)
  select g.id, 'property-inspection', 'Property inspection', 'A detailed inspection of a property, with a report.', 'A detailed inspection of a house, apartment or land, before you buy, rent or after a tenant leaves, with a written report and photos.', m.id, 17000, 'per job', null, 'coming_soon', false, true, 'P2', 'Spreadsheet task #10: Property inspection', 10
  from public.task_groups g, public.pricing_methods m where g.slug = 'manage-my-property' and m.code = 'fixed';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Room-by-room inspection', 1 from public.tasks where slug = 'property-inspection';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Photos and short video', 2 from public.tasks where slug = 'property-inspection';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Written report', 3 from public.tasks where slug = 'property-inspection';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Priced by property size', 4 from public.tasks where slug = 'property-inspection';
insert into public.tasks (group_id, slug, name_en, summary, description, default_pricing_method_id, sample_price, price_unit, price_note, status, needs_receiving_party, needs_place, source, team_notes, sort_order)
  select g.id, 'construction-monitoring', 'Construction monitoring', 'Regular site visits with progress photos.', 'Building or renovating from abroad? An agent visits the site on a regular schedule, checks progress and quality, and sends you photos and notes.', m.id, 9500, 'per visit', null, 'coming_soon', false, true, 'P2, DOC', 'Spreadsheet task #16: Construction monitoring', 16
  from public.task_groups g, public.pricing_methods m where g.slug = 'manage-my-property' and m.code = 'contract';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Scheduled site visits', 1 from public.tasks where slug = 'construction-monitoring';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Progress photos and notes', 2 from public.tasks where slug = 'construction-monitoring';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Checks against your plan', 3 from public.tasks where slug = 'construction-monitoring';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Flags issues early', 4 from public.tasks where slug = 'construction-monitoring';
insert into public.tasks (group_id, slug, name_en, summary, description, default_pricing_method_id, sample_price, price_unit, price_note, status, needs_receiving_party, needs_place, source, team_notes, sort_order)
  select g.id, 'airbnb-management', 'Airbnb management', 'Guest handovers, cleaning and check-ins for short lets.', 'Help running a short-let property: guest check-ins, key handovers, cleaning between stays and small fixes.', m.id, null, null, null, 'coming_soon', false, true, 'P2', 'Spreadsheet task #17: Airbnb management', 17
  from public.task_groups g, public.pricing_methods m where g.slug = 'manage-my-property' and m.code = 'contract';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Guest check-in and check-out', 1 from public.tasks where slug = 'airbnb-management';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Cleaning between stays', 2 from public.tasks where slug = 'airbnb-management';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Restocking essentials', 3 from public.tasks where slug = 'airbnb-management';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Issue reports', 4 from public.tasks where slug = 'airbnb-management';
insert into public.tasks (group_id, slug, name_en, summary, description, default_pricing_method_id, sample_price, price_unit, price_note, status, needs_receiving_party, needs_place, source, team_notes, sort_order)
  select g.id, 'rental-support', 'Rental support', 'Tenant issues, rent and repairs follow-up.', 'Help with a rented-out property: meeting tenants, following up on rent and repairs, and checking the property.', m.id, null, null, null, 'coming_soon', false, true, 'P2', 'Spreadsheet task #18: Rental support', 18
  from public.task_groups g, public.pricing_methods m where g.slug = 'manage-my-property' and m.code = 'quotes';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Tenant meetings and handovers', 1 from public.tasks where slug = 'rental-support';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Rent and repair follow-up', 2 from public.tasks where slug = 'rental-support';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Property checks', 3 from public.tasks where slug = 'rental-support';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Updates to you', 4 from public.tasks where slug = 'rental-support';
insert into public.tasks (group_id, slug, name_en, summary, description, default_pricing_method_id, sample_price, price_unit, price_note, status, needs_receiving_party, needs_place, source, team_notes, sort_order)
  select g.id, 'parked-vehicle-care', 'Parked vehicle care', 'Start, clean and check a vehicle left unused.', 'Keep a parked car or bike in good shape while you''re away: regular start-ups, cleaning and checks.', m.id, 3800, 'per visit', null, 'coming_soon', false, true, 'P2', 'Spreadsheet task #19: Parked vehicle care', 19
  from public.task_groups g, public.pricing_methods m where g.slug = 'manage-my-property' and m.code = 'contract';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Engine start and short run', 1 from public.tasks where slug = 'parked-vehicle-care';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Battery and tyre check', 2 from public.tasks where slug = 'parked-vehicle-care';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Clean inside and out', 3 from public.tasks where slug = 'parked-vehicle-care';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Photo after each visit', 4 from public.tasks where slug = 'parked-vehicle-care';
insert into public.task_groups (slug, name_en, tile_text, description, status, sort_order) values ('run-an-errand', 'Run an errand', null, 'Errands in Sri Lanka done for you: buy and deliver, market bulk-buys, multi-stop shopping runs, and buying items to send abroad, with receipts.', 'coming_soon', 4);
insert into public.tasks (group_id, slug, name_en, summary, description, default_pricing_method_id, sample_price, price_unit, price_note, status, needs_receiving_party, needs_place, source, team_notes, sort_order)
  select g.id, 'buy-and-deliver', 'Buy & deliver', 'Shop from your list and deliver.', 'An agent buys what''s on your list, such as groceries, medicine or gifts, and delivers it. You set a spending cap and see every receipt.', m.id, 10000, 'fee + items', null, 'coming_soon', false, false, 'P1, P2', 'Spreadsheet task #24: Buy & deliver', 24
  from public.task_groups g, public.pricing_methods m where g.slug = 'run-an-errand' and m.code = 'fixed';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Shopping from your list', 1 from public.tasks where slug = 'buy-and-deliver';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Delivery to the door', 2 from public.tasks where slug = 'buy-and-deliver';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Receipts uploaded', 3 from public.tasks where slug = 'buy-and-deliver';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Unused money refunded', 4 from public.tasks where slug = 'buy-and-deliver';
insert into public.tasks (group_id, slug, name_en, summary, description, default_pricing_method_id, sample_price, price_unit, price_note, status, needs_receiving_party, needs_place, source, team_notes, sort_order)
  select g.id, 'market-bulk-buy', 'Market bulk-buy', 'For example 20 kg of fish from Negombo market for a party.', 'Bulk shopping at a market, from your list, for a party or event, and delivered where you need it.', m.id, 11500, 'fee + items', null, 'coming_soon', false, false, 'WA', 'Spreadsheet task #25: Market bulk-buy errand', 25
  from public.task_groups g, public.pricing_methods m where g.slug = 'run-an-errand' and m.code = 'fixed';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Buying from your list', 1 from public.tasks where slug = 'market-bulk-buy';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Quality check', 2 from public.tasks where slug = 'market-bulk-buy';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Delivery', 3 from public.tasks where slug = 'market-bulk-buy';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Receipts uploaded', 4 from public.tasks where slug = 'market-bulk-buy';
insert into public.tasks (group_id, slug, name_en, summary, description, default_pricing_method_id, sample_price, price_unit, price_note, status, needs_receiving_party, needs_place, source, team_notes, sort_order)
  select g.id, 'shopping-run', 'Shopping run', 'Several stops in one trip.', 'Several purchases in one trip, such as drinks, groceries and a pharmacy stop, delivered together.', m.id, 10500, 'fee + items', null, 'coming_soon', false, false, 'WA', 'Spreadsheet task #26: Multi-stop shopping run', 26
  from public.task_groups g, public.pricing_methods m where g.slug = 'run-an-errand' and m.code = 'fixed';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Up to several shops in one trip', 1 from public.tasks where slug = 'shopping-run';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Delivery', 2 from public.tasks where slug = 'shopping-run';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Receipts uploaded', 3 from public.tasks where slug = 'shopping-run';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Unused money refunded', 4 from public.tasks where slug = 'shopping-run';
insert into public.tasks (group_id, slug, name_en, summary, description, default_pricing_method_id, sample_price, price_unit, price_note, status, needs_receiving_party, needs_place, source, team_notes, sort_order)
  select g.id, 'buy-and-send-abroad', 'Buy & send abroad', 'Buy items locally and ship them overseas.', 'Missing something from home? An agent buys it in Sri Lanka, packs it and ships it to you abroad.', m.id, 11500, 'fee + items', '+ items and shipping', 'coming_soon', false, false, 'P2', 'Spreadsheet task #27: Buy & send abroad', 27
  from public.task_groups g, public.pricing_methods m where g.slug = 'run-an-errand' and m.code = 'fixed';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Buying the items', 1 from public.tasks where slug = 'buy-and-send-abroad';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Careful packing', 2 from public.tasks where slug = 'buy-and-send-abroad';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Shipping arranged', 3 from public.tasks where slug = 'buy-and-send-abroad';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Receipts and tracking', 4 from public.tasks where slug = 'buy-and-send-abroad';
insert into public.task_groups (slug, name_en, tile_text, description, status, sort_order) values ('handle-paperwork', 'Handle paperwork', null, 'Paperwork in Sri Lanka handled for you: document collection, Land Registry searches, notary and translation, and utility bill follow-ups.', 'coming_soon', 5);
insert into public.tasks (group_id, slug, name_en, summary, description, default_pricing_method_id, sample_price, price_unit, price_note, status, needs_receiving_party, needs_place, source, team_notes, sort_order)
  select g.id, 'document-collection', 'Document collection', 'One collection and delivery of documents.', 'An agent collects documents from an office, bank or family member and delivers them where they need to go.', m.id, 9000, 'per job', null, 'coming_soon', false, false, 'P1, P2', 'Spreadsheet task #20: Document collection', 20
  from public.task_groups g, public.pricing_methods m where g.slug = 'handle-paperwork' and m.code = 'fixed';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Collection and delivery', 1 from public.tasks where slug = 'document-collection';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Photo of documents on request', 2 from public.tasks where slug = 'document-collection';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Signed handover', 3 from public.tasks where slug = 'document-collection';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Travel add-on for longer trips', 4 from public.tasks where slug = 'document-collection';
insert into public.tasks (group_id, slug, name_en, summary, description, default_pricing_method_id, sample_price, price_unit, price_note, status, needs_receiving_party, needs_place, source, team_notes, sort_order)
  select g.id, 'land-registry-search', 'Land Registry search', 'Search land records and report back.', 'An agent visits the Land Registry, searches the records you need and sends you copies and a short report.', m.id, 13500, 'per job', '+ official fees', 'coming_soon', false, false, 'P2, OPS', 'Spreadsheet task #21: Land Registry search', 21
  from public.task_groups g, public.pricing_methods m where g.slug = 'handle-paperwork' and m.code = 'fixed';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Visit to the Land Registry', 1 from public.tasks where slug = 'land-registry-search';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Record search', 2 from public.tasks where slug = 'land-registry-search';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Copies sent to you', 3 from public.tasks where slug = 'land-registry-search';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Official fees passed on at cost', 4 from public.tasks where slug = 'land-registry-search';
insert into public.tasks (group_id, slug, name_en, summary, description, default_pricing_method_id, sample_price, price_unit, price_note, status, needs_receiving_party, needs_place, source, team_notes, sort_order)
  select g.id, 'notary-and-translation', 'Notary & translation', 'Notarised or translated documents.', 'We arrange a notary or sworn translator, handle the paperwork and get the documents back to you.', m.id, null, null, null, 'coming_soon', false, false, 'P2', 'Spreadsheet task #22: Notary & translation', 22
  from public.task_groups g, public.pricing_methods m where g.slug = 'handle-paperwork' and m.code = 'quotes';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Finding a notary or translator', 1 from public.tasks where slug = 'notary-and-translation';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Delivering and collecting documents', 2 from public.tasks where slug = 'notary-and-translation';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Partner prices shown upfront', 3 from public.tasks where slug = 'notary-and-translation';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Scans sent to you', 4 from public.tasks where slug = 'notary-and-translation';
insert into public.tasks (group_id, slug, name_en, summary, description, default_pricing_method_id, sample_price, price_unit, price_note, status, needs_receiving_party, needs_place, source, team_notes, sort_order)
  select g.id, 'utility-follow-up', 'Utility follow-up', 'Chase bills, connections and complaints.', 'An agent visits or calls utility offices to pay bills, chase connections or follow up on complaints.', m.id, 7500, 'per job', null, 'coming_soon', false, false, 'P2', 'Spreadsheet task #23: Utility follow-up', 23
  from public.task_groups g, public.pricing_methods m where g.slug = 'handle-paperwork' and m.code = 'fixed';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Office visit or calls', 1 from public.tasks where slug = 'utility-follow-up';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Bill payment (at cost)', 2 from public.tasks where slug = 'utility-follow-up';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Follow-up until resolved', 3 from public.tasks where slug = 'utility-follow-up';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Update to you', 4 from public.tasks where slug = 'utility-follow-up';
insert into public.task_groups (slug, name_en, tile_text, description, status, sort_order) values ('get-around', 'Get around', null, 'Transport help in Sri Lanka: airport pickups and drops, a trusted driver for the day, and certified local guides.', 'coming_soon', 6);
insert into public.tasks (group_id, slug, name_en, summary, description, default_pricing_method_id, sample_price, price_unit, price_note, status, needs_receiving_party, needs_place, source, team_notes, sort_order)
  select g.id, 'airport-pickup-and-drop', 'Airport pickup / drop', 'Meet at arrivals or drop for a flight.', 'A trusted driver meets your family or guests at the airport, or drops them for a flight, priced by zone.', m.id, 13500, 'per job', null, 'coming_soon', false, false, 'P2', 'Spreadsheet task #29: Airport pickup / drop', 29
  from public.task_groups g, public.pricing_methods m where g.slug = 'get-around' and m.code = 'fixed';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Meet and greet at arrivals', 1 from public.tasks where slug = 'airport-pickup-and-drop';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Help with luggage', 2 from public.tasks where slug = 'airport-pickup-and-drop';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Flight tracking', 3 from public.tasks where slug = 'airport-pickup-and-drop';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Priced by zone', 4 from public.tasks where slug = 'airport-pickup-and-drop';
insert into public.tasks (group_id, slug, name_en, summary, description, default_pricing_method_id, sample_price, price_unit, price_note, status, needs_receiving_party, needs_place, source, team_notes, sort_order)
  select g.id, 'driver-for-the-day', 'Driver for the day', 'A trusted driver, paid by the hour.', 'A trusted driver for appointments, family visits or a day out, paid by the hour.', m.id, 3000, 'per hour', null, 'coming_soon', false, false, 'DOC', 'Spreadsheet task #30: Driver for the day', 30
  from public.task_groups g, public.pricing_methods m where g.slug = 'get-around' and m.code = 'rate';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Vetted, experienced driver', 1 from public.tasks where slug = 'driver-for-the-day';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Your vehicle or theirs', 2 from public.tasks where slug = 'driver-for-the-day';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Flexible stops', 3 from public.tasks where slug = 'driver-for-the-day';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Pay for actual time', 4 from public.tasks where slug = 'driver-for-the-day';
insert into public.tasks (group_id, slug, name_en, summary, description, default_pricing_method_id, sample_price, price_unit, price_note, status, needs_receiving_party, needs_place, source, team_notes, sort_order)
  select g.id, 'local-guide', 'Local guide', 'Certified guide for treks and village trips.', 'A certified local guide for treks, jungle walks or village visits, for visitors and locals alike.', m.id, 3800, 'per hour', null, 'coming_soon', false, false, 'WA', 'Spreadsheet task #31: Certified local guide', 31
  from public.task_groups g, public.pricing_methods m where g.slug = 'get-around' and m.code = 'rate';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Certified, local guide', 1 from public.tasks where slug = 'local-guide';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Route planning', 2 from public.tasks where slug = 'local-guide';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Day or half-day', 3 from public.tasks where slug = 'local-guide';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Languages on request', 4 from public.tasks where slug = 'local-guide';
insert into public.task_groups (slug, name_en, tile_text, description, status, sort_order) values ('something-else', 'Something else', 'Not listed? Tell us what you need and agents send prices.', 'Need help with something not listed? Tell us what you need in Sri Lanka and vetted local agents send you prices.', 'coming_soon', 7);
insert into public.tasks (group_id, slug, name_en, summary, description, default_pricing_method_id, sample_price, price_unit, price_note, status, needs_receiving_party, needs_place, source, team_notes, sort_order)
  select g.id, 'custom-request', 'Custom request', 'Tell us what you need; agents send prices.', 'If it''s legal, safe and local, we can probably help. Describe what you need, and vetted agents or partners send you a price.', m.id, null, null, null, 'coming_soon', false, false, 'P2', 'Spreadsheet task #32: Custom request', 32
  from public.task_groups g, public.pricing_methods m where g.slug = 'something-else' and m.code = 'quotes';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Describe the job in your words', 1 from public.tasks where slug = 'custom-request';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Quotes from up to 3 agents', 2 from public.tasks where slug = 'custom-request';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'You choose', 3 from public.tasks where slug = 'custom-request';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Proof when it''s done', 4 from public.tasks where slug = 'custom-request';
insert into public.task_groups (slug, name_en, tile_text, description, status, sort_order) values ('urgent-help', 'Urgent help now', 'Not answering the phone · family emergency · funeral', 'Urgent help in Sri Lanka when you can''t be there: a fast wellbeing check when someone isn''t answering, help in a family emergency, and funeral coordination.', 'coming_soon', 8);
insert into public.tasks (group_id, slug, name_en, summary, description, default_pricing_method_id, sample_price, price_unit, price_note, status, needs_receiving_party, needs_place, source, team_notes, sort_order)
  select g.id, 'urgent-wellbeing-check', 'Urgent wellbeing check', 'Someone isn''t answering the phone? The nearest agent visits fast.', 'When a parent or relative unexpectedly isn''t answering, the nearest available agent goes to check on them as soon as possible and calls you from there.', m.id, 15000, 'per job', '+ urgency fee', 'coming_soon', true, true, 'P2', 'Spreadsheet task #2: Urgent wellbeing check', 2
  from public.task_groups g, public.pricing_methods m where g.slug = 'urgent-help' and m.code = 'fixed';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Nearest available agent', 1 from public.tasks where slug = 'urgent-wellbeing-check';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Call to you from the door', 2 from public.tasks where slug = 'urgent-wellbeing-check';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Help to contact a doctor or neighbour', 3 from public.tasks where slug = 'urgent-wellbeing-check';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Urgency fee shown upfront', 4 from public.tasks where slug = 'urgent-wellbeing-check';
insert into public.tasks (group_id, slug, name_en, summary, description, default_pricing_method_id, sample_price, price_unit, price_note, status, needs_receiving_party, needs_place, source, team_notes, sort_order)
  select g.id, 'family-emergency-coordination', 'Family emergency', 'An agent acts for you until you can get there.', 'In an emergency, an agent acts on your family''s behalf: going to the hospital, dealing with staff, buying essentials and keeping you updated until you or family arrive.', m.id, 3000, 'per hour', null, 'coming_soon', true, false, 'P2, WA', 'Spreadsheet task #8: Family emergency coordination', 8
  from public.task_groups g, public.pricing_methods m where g.slug = 'urgent-help' and m.code = 'rate';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Fast response', 1 from public.tasks where slug = 'family-emergency-coordination';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'On-the-ground coordination', 2 from public.tasks where slug = 'family-emergency-coordination';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Essentials bought (item budget)', 3 from public.tasks where slug = 'family-emergency-coordination';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Constant updates to you', 4 from public.tasks where slug = 'family-emergency-coordination';
insert into public.tasks (group_id, slug, name_en, summary, description, default_pricing_method_id, sample_price, price_unit, price_note, status, needs_receiving_party, needs_place, source, team_notes, sort_order)
  select g.id, 'funeral-coordination', 'Funeral coordination', 'Arrangements handled on your family''s behalf.', 'At a difficult time, an experienced agent helps handle funeral arrangements on your family''s behalf, with clear prices and a cap you set.', m.id, null, null, null, 'coming_soon', false, false, 'P2', 'Spreadsheet task #7: Funeral coordination', 7
  from public.task_groups g, public.pricing_methods m where g.slug = 'urgent-help' and m.code = 'quotes';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Coordination with funeral services', 1 from public.tasks where slug = 'funeral-coordination';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Practical arrangements', 2 from public.tasks where slug = 'funeral-coordination';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Price cap you set', 3 from public.tasks where slug = 'funeral-coordination';
insert into public.task_highlights (task_id, text_en, sort_order) select id, 'Receipts for every cost', 4 from public.tasks where slug = 'funeral-coordination';

-- Each task's main pricing method, as the first tick in the Task x Pricing matrix.
-- The team ticks the rest (add-ons etc.) in the Table Editor.
insert into public.task_pricing_options (task_id, pricing_method_id, is_default)
select id, default_pricing_method_id, true from public.tasks where default_pricing_method_id is not null;

-- Errand-type tasks also take an item budget.
insert into public.task_pricing_options (task_id, pricing_method_id)
select t.id, m.id from public.tasks t, public.pricing_methods m
where m.code = 'item_budget'
  and t.slug in ('almsgiving-support', 'buy-and-deliver', 'market-bulk-buy', 'shopping-run',
                 'buy-and-send-abroad', 'land-registry-search', 'funeral-coordination',
                 'family-emergency-coordination', 'minor-repairs', 'technician-visit')
on conflict do nothing;
