-- 8J.1 — Creative & Gaming Hub release switches
-- Safe to run repeatedly. Requires the existing 9A feature registry migration.
-- Arcade access remains manager-only in the page's independent Supabase role check.

insert into public.orlong_site_features
(feature_id,group_id,parent_id,label,description,route_prefixes,enabled,sort_order,is_core)
values
('creative-arcade','creative-arcade',null,'Creative & Gaming Hub','Private Orlong Arcade development area and future playable experiences.',array['/arcade/'],false,100,false),
('arcade.story-mode','creative-arcade','creative-arcade','The Trials of Eden — Story Mode','Chapter-based playable story and visual level editor.',array[]::text[],false,101,false),
('arcade.machines','creative-arcade','creative-arcade','Original arcade machines','Standalone original arcade games, cabinets and score systems.',array[]::text[],false,102,false),
('arcade.character-creator','creative-arcade','creative-arcade','Character Creator','Reader character creation and customisation.',array[]::text[],false,103,false),
('arcade.creature-creator','creative-arcade','creative-arcade','Creature Creator','Official and reader-created creature library.',array[]::text[],false,104,false),
('arcade.simulator','creative-arcade','creative-arcade','Trials Simulator','Custom simulations, scenarios and randomised challenges.',array[]::text[],false,105,false),
('arcade.card-games','creative-arcade','creative-arcade','Collectible Card Games','Games using existing Orlong card attributes, abilities and rewards.',array[]::text[],false,106,false),
('arcade.multiplayer','creative-arcade','creative-arcade','Online Multiplayer','Competitive games against other readers and bot opponents.',array[]::text[],false,107,false),
('arcade.music','creative-arcade','creative-arcade','Arcade Music & Sound','Custom arcade soundtracks, cabinet music and audio controls.',array[]::text[],false,108,false)
on conflict (feature_id) do update set
 group_id=excluded.group_id,
 parent_id=excluded.parent_id,
 label=excluded.label,
 description=excluded.description,
 route_prefixes=excluded.route_prefixes,
 sort_order=excluded.sort_order,
 is_core=excluded.is_core,
 updated_at=now();

-- Do not overwrite enabled values on conflict: existing moderator release choices are preserved.
