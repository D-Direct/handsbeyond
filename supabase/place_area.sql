-- Places: fill in the town and district from the map pin.
--
-- The website saves a place with a map pin (lat/lng) but no town or
-- district, so the admin Jobs page showed every agent as "Outside their
-- area" and the agent app showed Area "—". This trigger sets them from the
-- pin whenever a place is added or its pin moves:
--   1. the nearest listed town within 15 km (town + its district), else
--   2. the nearest district centre within 60 km (district only).
-- District centres are the district capitals, so a pin near a district
-- border can land in the neighbouring district. Safe to run again.

-- District centres (district capital towns).
update public.districts d set lat = v.lat, lng = v.lng
from (values
  (1, 6.9271, 79.8612), (2, 7.0917, 79.9999), (3, 6.5854, 79.9607),
  (4, 7.2906, 80.6337), (5, 7.4675, 80.6234), (6, 6.9497, 80.7891),
  (7, 6.0535, 80.2210), (8, 5.9549, 80.5550), (9, 6.1241, 81.1185),
  (10, 9.6615, 80.0255), (11, 9.3803, 80.3770), (12, 8.9810, 79.9044),
  (13, 8.7514, 80.4971), (14, 9.2671, 80.8142), (15, 7.7310, 81.6747),
  (16, 7.2975, 81.6820), (17, 8.5874, 81.2152), (18, 7.4863, 80.3647),
  (19, 8.0362, 79.8283), (20, 8.3114, 80.4037), (21, 7.9403, 81.0188),
  (22, 6.9934, 81.0550), (23, 6.8728, 81.3507), (24, 6.6828, 80.3992),
  (25, 7.2513, 80.3464)
) as v(id, lat, lng)
where d.id = v.id and d.lat is null;

-- Rough distance in km (fine for "nearest" at Sri Lanka's size).
create or replace function public.hb_km(lat1 numeric, lng1 numeric, lat2 numeric, lng2 numeric)
returns numeric language sql immutable as $$
  select 111.2 * sqrt(power(lat2 - lat1, 2) + power((lng2 - lng1) * cos(radians((lat1 + lat2) / 2)), 2))
$$;

create or replace function public.place_set_area()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  t record;
  d record;
begin
  if new.lat is null or new.lng is null then
    return new;
  end if;
  -- Only when the place is new, the pin moved, or no area is set yet.
  if tg_op = 'UPDATE' and new.lat is not distinct from old.lat and new.lng is not distinct from old.lng
     and new.district_id is not null then
    return new;
  end if;
  new.town_id := null;
  new.district_id := null;

  select id, district_id, hb_km(new.lat, new.lng, lat, lng) as km into t
  from towns where lat is not null and lng is not null
  order by hb_km(new.lat, new.lng, lat, lng) limit 1;

  if t.id is not null and t.km <= 15 then
    new.town_id := t.id;
    new.district_id := t.district_id;
    return new;
  end if;

  select id, hb_km(new.lat, new.lng, lat, lng) as km into d
  from districts where lat is not null and lng is not null
  order by hb_km(new.lat, new.lng, lat, lng) limit 1;

  if d.id is not null and d.km <= 60 then
    new.town_id := null;
    new.district_id := d.id;
  end if;
  return new;
end $$;

drop trigger if exists place_set_area on public.places;
create trigger place_set_area before insert or update of lat, lng, town_id, district_id on public.places
for each row execute function public.place_set_area();

-- Fill in places saved before this change.
update public.places set lat = lat where district_id is null and lat is not null and lng is not null;
