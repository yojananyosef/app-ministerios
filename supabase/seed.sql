insert into ministries (id, name, username, shared_password, leader_pin, leader_detailed_enabled)
values
  ('aproas', 'Aproas', 'aproas', 'aproas123', '9090', false),
  ('manos-obra', 'Manos a la Obra', 'manosalaobra', 'manos123', '8080', false),
  ('mapu', 'Mapu', 'mapu', 'mapu123', '7070', false),
  ('aromos', 'Aromos', 'aromos', 'aromos123', '6060', false),
  ('consultorio-biblico', 'Consultorio Biblico', 'consultoriobiblico', 'cb123', '5050', false),
  ('puma', 'Puma', 'puma', 'puma123', '4040', false)
on conflict (id) do update
set name = excluded.name,
    username = excluded.username,
    shared_password = excluded.shared_password,
    leader_pin = excluded.leader_pin,
    leader_detailed_enabled = excluded.leader_detailed_enabled;
