insert into public.site_settings (
  id, business_name, tagline, hero_headline, hero_subheadline, about_short, about_long,
  owner_whatsapp, admin_whatsapp, owner_name, admin_name, discord_url,
  whatsapp_channel_url, shop_open, order_expiry_minutes, payment_instructions,
  terms_text, privacy_text
) values (
  1,
  'Sewalow Garage',
  'SA-MP skins, built in the garage',
  'Skins and tools for people who still play SA-MP.',
  'Two admins, one workshop. Character skins, modding tools, and custom commissions built to order for servers that care how things look.',
  'Sewalow Garage is a two-person workshop selling SA-MP character skins, modding tools, and custom commissions. Every product is built in-house and delivered with setup notes.',
  'Sewalow Garage started as a shared folder of skins between two friends who kept getting asked where the files came from.

Today the garage sells character skins, modding tools, and custom commissions to SA-MP server owners and players. The catalog is small on purpose. Each skin is checked on a live server before it goes on sale, each tool is documented, and every order is handled by one of two admins rather than a support queue.

Custom work runs the same way. You describe the change, we price the components, and you get a fixed quote and a delivery date before any files move. If a skin needs three revisions to sit right on a bike, that is included.

The garage is not a marketplace for other people''s work. Anything sold here is built or rebuilt by us.',
  '6282130262618',
  '628984918520',
  'Owner',
  'Admin',
  'https://discord.gg/sewalowgarage',
  'https://whatsapp.com/channel/sewalowgarage',
  true,
  120,
  'Transfer the exact total to the account shown on your order page, then upload the receipt. An admin confirms payment manually, usually within one to three hours during duty hours. Your order keeps its reserved slots until the countdown ends.',
  'Sewalow Garage sells digital files. Once an order is delivered, the files cannot be returned, so refunds are limited to orders that were never delivered or files that do not match the listing. If a file is broken on arrival, report it within 48 hours and we replace it.

Do not resell, reupload, or redistribute purchased files. A license covers one server unless the listing says otherwise. Prices are in Indonesian rupiah and may change without notice on future orders.

Custom commissions are quoted before work starts. A quote holds for seven days. Work begins after payment, and the delivery date is the one written in the quote.',
  'We store the name, WhatsApp number, and order details you submit so an admin can process the order. Payment receipts are stored privately and are visible only to the two admins. Product files and receipts are not shared with third parties.

You can ask an admin to delete your order history by contacting the WhatsApp number in the footer. Deleting an order does not undo a completed delivery.'
)
on conflict (id) do nothing;

insert into public.products (
  sku, slug, name, category, price, description, specs, compatibility, thumbnail_path, images,
  total_slots, low_stock_threshold, is_best_seller, is_featured, is_published, sort_order
) values
(
  'SG-SKN-001', 'garage-mechanic-v2', 'Garage Mechanic v2', 'samp_skins', 45000,
  'A workshop mechanic with rolled sleeves, a grease-stained apron, and a tool belt that actually reads at distance. Built for roleplay servers where characters stand around talking, so the silhouette holds up when the camera pulls back.',
  '{"polygons": "2 seeds, 3.4k tris", "texture": "512x512, 2 variants", "rig": "Native SA-MP skeleton", "files": "skin.dff, skin.txd, readme"}',
  'SA-MP 0.3.7 and 0.3.DL. Tested on Windows servers. ArtworkTools not required.',
  'product-images/garage-mechanic-v2.jpg', array['product-images/garage-mechanic-v2.jpg'],
  20, 4, true, true, true, 10
),
(
  'SG-SKN-002', 'night-shift-courier', 'Night Shift Courier', 'samp_skins', 55000,
  'A courier in a reflective jacket with a satchel and a helmet tucked under one arm. Jacket stripes use emissive pixels so the character stays visible in unlit alleys without glowing like a lamp.',
  '{"polygons": "1 seed, 3.1k tris", "texture": "512x512", "rig": "Native SA-MP skeleton", "files": "skin.dff, skin.txd, readme"}',
  'SA-MP 0.3.7 and 0.3.DL. Emissive stripes need the included texture settings.',
  'product-images/night-shift-courier.jpg', array['product-images/night-shift-courier.jpg'],
  12, 3, true, true, true, 20
),
(
  'SG-SKN-003', 'dock-worker-pack', 'Dock Worker Pack', 'samp_skins', 90000,
  'Four dock workers: two in hi-vis vests, one in a hooded rain jacket, one in a plain tee. Shared texture atlas, so the whole pack adds less server download weight than three separate skins.',
  '{"polygons": "4 seeds, 2.8k tris each", "texture": "1024x1024 shared atlas", "rig": "Native SA-MP skeleton", "files": "4 dff, 2 txd, readme"}',
  'SA-MP 0.3.7 and 0.3.DL. ArtworkTools recommended for seed swapping.',
  'product-images/dock-worker-pack.jpg', array['product-images/dock-worker-pack.jpg'],
  8, 2, false, true, true, 30
),
(
  'SG-TLS-001', 'txd-batch-compiler', 'TXD Batch Compiler', 'tools', 75000,
  'Drop a folder of PNGs in, get packed TXD archives out. Handles mipmap generation, alpha, and per-file compression, then writes a log you can diff when a texture breaks.',
  '{"platform": "Windows 10 and 11", "input": "PNG, BMP, JPG", "output": "TXD, 8-bit and 32-bit", "license": "2 machines per purchase"}',
  'Requires .NET 8 runtime. Works alongside ArtworkTools but does not replace it.',
  'product-images/txd-batch-compiler.jpg', array['product-images/txd-batch-compiler.jpg'],
  30, 6, true, false, true, 40
),
(
  'SG-TLS-002', 'skin-prep-script', 'Skin Prep Script', 'tools', 35000,
  'A Pawn include that validates skin IDs, logs missing textures on server start, and prevents the classic invisible-player bug from a bad TXD reference.',
  '{"platform": "Pawn include", "lines": "under 400", "license": "1 server per purchase"}',
  'SA-MP 0.3.7 and 0.3.DL. Requires the standard Pawn compiler.',
  'product-images/skin-prep-script.jpg', array['product-images/skin-prep-script.jpg'],
  50, 10, false, false, true, 50
),
(
  'SG-OTH-001', 'server-branding-kit', 'Server Branding Kit', 'other', 120000,
  'A logo set, loading screen, and Discord banner template built to match your server colors. Delivered as layered source files so you can swap the name later without redrawing anything.',
  '{"deliverables": "SVG, PSD, PNG exports", "formats": "Logo, banner, loading screen", "revisions": "2 included"}',
  'Any server version. Branding files are not game assets.',
  'product-images/server-branding-kit.jpg', array['product-images/server-branding-kit.jpg'],
  5, 1, false, true, true, 60
),
(
  'SG-SKN-004', 'junkyard-collection', 'Junkyard Collection', 'samp_skins', 140000,
  'Six skins pulled from the scrapyard: a welder, a tow driver, a parts runner, two scavengers, and a lot owner. Faces and hands are rebuilt from scratch to avoid the mannequin look that stock edits suffer from.',
  '{"polygons": "6 seeds, 3.2k tris each", "texture": "2 atlases at 1024x1024", "rig": "Native SA-MP skeleton", "files": "6 dff, 4 txd, readme"}',
  'SA-MP 0.3.7 and 0.3.DL. Tested with 200 players online.',
  'product-images/junkyard-collection.jpg', array['product-images/junkyard-collection.jpg'],
  10, 2, false, false, true, 70
),
(
  'SG-OTH-002', 'server-audit-service', 'Server Asset Audit', 'other', 200000,
  'An admin reviews your server download and reports which textures are oversized, which models break the streaming budget, and what to cut first. Includes a written report and a fixed-price plan for the fixes.',
  '{"deliverables": "PDF report, priority list", "turnaround": "5 working days", "format": "Remote review"}',
  'Any SA-MP server. Requires read access to your client download package.',
  'product-images/server-asset-audit.jpg', array['product-images/server-asset-audit.jpg'],
  4, 1, false, false, true, 80
),
(
  'SG-TLS-003', 'dff-optimizer', 'DFF Optimizer', 'tools', 65000,
  'Strips unused vertices, merges duplicate materials, and reports the before and after triangle count. The report alone usually tells you which model is dragging your download time.',
  '{"platform": "Windows 10 and 11", "input": "DFF", "output": "DFF plus CSV report", "license": "2 machines per purchase"}',
  'SA-MP 0.3.7 and 0.3.DL. Keep a backup of the original model before running.',
  'product-images/dff-optimizer.jpg', array['product-images/dff-optimizer.jpg'],
  25, 5, false, false, true, 90
),
(
  'SG-SKN-005', 'harbor-patrol-set', 'Harbor Patrol Set', 'samp_skins', 85000,
  'Three patrol officers with duty belts, radios, and a jacket that reads correctly under street lights. A retired listing kept for reference: the last of this set sold out and will not be restocked.',
  '{"polygons": "3 seeds, 3.0k tris each", "texture": "1024x1024", "rig": "Native SA-MP skeleton", "files": "3 dff, 2 txd, readme"}',
  'SA-MP 0.3.7 and 0.3.DL.',
  'product-images/harbor-patrol-set.jpg', array['product-images/harbor-patrol-set.jpg'],
  6, 2, false, false, true, 100
);

insert into public.orders (
  order_code, product_id, product_name, product_sku, quantity, unit_price, total_price,
  buyer_name, buyer_whatsapp, status, route_target, expires_at, paid_at, delivered_at, created_at
)
select 'SG-SEED-001', id, name, sku, 3, price, price * 3, 'Rafi', '6281234500001',
  'delivered', 'owner', now() - interval '36 days', now() - interval '40 days', now() - interval '39 days', now() - interval '41 days'
from public.products where sku = 'SG-SKN-005';

insert into public.orders (
  order_code, product_id, product_name, product_sku, quantity, unit_price, total_price,
  buyer_name, buyer_whatsapp, status, route_target, expires_at, paid_at, delivered_at, created_at
)
select 'SG-SEED-002', id, name, sku, 3, price, price * 3, 'Bagas', '6281234500002',
  'delivered', 'admin', now() - interval '30 days', now() - interval '34 days', now() - interval '33 days', now() - interval '35 days'
from public.products where sku = 'SG-SKN-005';

insert into public.orders (
  order_code, product_id, product_name, product_sku, quantity, unit_price, total_price,
  buyer_name, buyer_whatsapp, status, route_target, expires_at, paid_at, delivered_at, created_at
)
select 'SG-SEED-003', id, name, sku, 12, price, price * 12, 'Yoga', '6281234500003',
  'delivered', 'owner', now() - interval '6 days', now() - interval '10 days', now() - interval '9 days', now() - interval '11 days'
from public.products where sku = 'SG-SKN-001';

insert into public.orders (
  order_code, product_id, product_name, product_sku, quantity, unit_price, total_price,
  buyer_name, buyer_whatsapp, status, route_target, expires_at, paid_at, delivered_at, created_at
)
select 'SG-SEED-004', id, name, sku, 5, price, price * 5, 'Nadia', '6281234500004',
  'delivered', 'owner', now() - interval '3 days', now() - interval '5 days', now() - interval '4 days', now() - interval '6 days'
from public.products where sku = 'SG-SKN-001';

insert into public.orders (
  order_code, product_id, product_name, product_sku, quantity, unit_price, total_price,
  buyer_name, buyer_whatsapp, status, route_target, expires_at, paid_at, delivered_at, created_at
)
select 'SG-SEED-005', id, name, sku, 9, price, price * 9, 'Dimas', '6281234500005',
  'delivered', 'admin', now() - interval '2 days', now() - interval '4 days', now() - interval '3 days', now() - interval '5 days'
from public.products where sku = 'SG-SKN-002';

insert into public.orders (
  order_code, product_id, product_name, product_sku, quantity, unit_price, total_price,
  buyer_name, buyer_whatsapp, status, route_target, expires_at, paid_at, delivered_at, created_at
)
select 'SG-SEED-006', id, name, sku, 2, price, price * 2, 'Fajar', '6281234500006',
  'delivered', 'owner', now() - interval '8 days', now() - interval '9 days', now() - interval '8 days', now() - interval '10 days'
from public.products where sku = 'SG-TLS-001';

with seed_orders as (
  select o.id, o.product_id, o.quantity,
         coalesce(o.delivered_at, o.paid_at, now()) as stamp,
         coalesce(sum(o.quantity) over (
           partition by o.product_id order by o.created_at, o.order_code
           rows between unbounded preceding and 1 preceding
         ), 0) as prior
  from public.orders o
  where o.order_code like 'SG-SEED-%'
),
pairs as (
  select so.id as order_id, so.product_id, so.stamp, so.prior + g as slot_rank
  from seed_orders so
  cross join lateral generate_series(1, so.quantity) as g
),
ranked as (
  select s.id, s.product_id,
         row_number() over (partition by s.product_id order by s.slot_number) as rn
  from public.product_slots s
  where s.state = 'available'
)
update public.product_slots s
set state = 'sold', order_id = p.order_id, sold_at = p.stamp
from pairs p
join ranked r on r.product_id = p.product_id and r.rn = p.slot_rank
where s.id = r.id;


insert into public.component_catalog (code, label, description, kind, price, sort_order) values
('MOD_TEX', 'Texture rework', 'Repaint the existing model, keeping the original shape and rig.', 'modify', 35000, 10),
('MOD_HEAD', 'Head and face rebuild', 'New face, hair, and skin tone painted from scratch.', 'modify', 45000, 20),
('MOD_CLOTH', 'Clothing overhaul', 'Reshape the outfit: jacket, pants, shoes, accessories.', 'modify', 60000, 30),
('MOD_EXTRA', 'Extra prop', 'One additional object held or worn, such as a bag, weapon, or tool.', 'modify', 25000, 40),
('MOD_LOD', 'Low-poly LOD pass', 'Adds a distance model so the skin stays cheap on large servers.', 'modify', 30000, 50),
('ZERO_CONCEPT', 'Concept drafting', 'Two sketched directions with color keys before modelling starts.', 'from_zero', 50000, 60),
('ZERO_MODEL', 'Base model build', 'Full character model built from a reference, rigged to the SA-MP skeleton.', 'from_zero', 175000, 70),
('ZERO_TEX', 'Texture set', 'Hand-painted texture atlas for the new model.', 'from_zero', 85000, 80),
('ZERO_VARIANTS', 'Second variant', 'A recolor or outfit swap of the commissioned character.', 'from_zero', 40000, 90),
('ZERO_URGENT', 'Priority queue', 'Moves the job to the front of the queue, cutting the delivery time roughly in half.', 'from_zero', 90000, 100)
on conflict (code) do nothing;

insert into public.faqs (question, answer, sort_order) values
('How do I purchase a product?',
 'Open the product page, choose a quantity, and fill in your name and WhatsApp number. The site reserves the slots and gives you an order code with a payment countdown. Transfer the total, upload the receipt on the order page, and an admin confirms it. Delivery happens over WhatsApp once payment clears.', 10),
('How does custom skin ordering work?',
 'Pick custom request from the menu, choose whether you want a new character or a change to an existing skin, then describe what you need and attach references. Choose the components you want priced. The form shows an estimate immediately; the admin replies with a fixed quote and a delivery date.', 20),
('How long does custom skin development take?',
 'A modification usually takes three to seven working days. A character built from zero takes ten to twenty, depending on how many revisions the concept needs. The quote you receive states the exact date, and the priority queue option roughly halves it.', 30),
('What payment methods are accepted?',
 'Bank transfer and e-wallet transfer within Indonesia. The order page shows the account details after checkout. Payments are checked by hand, so keep the receipt until an admin confirms the order.', 40),
('What happens if my order expires?',
 'Reserved slots are released back to the store when the countdown ends. If you transferred after expiry, send the receipt on WhatsApp and an admin will either restore the order or refund it.', 50),
('Can I resell a skin I bought?',
 'No. A purchase covers one server unless the listing says otherwise. Reuploading or reselling files ends the license and the support that comes with it.', 60),
('Do the skins work on 0.3.DL?',
 'Yes. Every listing states which versions were tested. Skins that need custom IDs on 0.3.DL include the model ID range in the readme.', 70),
('What if a file is broken?',
 'Report it within 48 hours with a screenshot of the error. Broken files are replaced at no cost. Files that were modified after delivery are outside that window.', 80),
('Can I request changes after delivery?',
 'Small fixes are free within seven days. Changes that alter the design count as a new modification and get a separate quote.', 90),
('How do I know an admin is available?',
 'The homepage shows live duty status for both admins. It updates when an admin sets their status in the dashboard, and goes stale after fifteen minutes without activity.', 100)
on conflict do nothing;

insert into public.reviews (product_id, author_name, rating, body, status, is_featured) values
((select id from public.products where sku = 'SG-SKN-001'), 'Rafi', 5, 'Used it for a garage faction on a 120-player server. The apron reads from across the map and the tool belt does not clip when the character sits.', 'published', true),
((select id from public.products where sku = 'SG-TLS-001'), 'Dimas', 5, 'Cut my texture packing from an afternoon to about ten minutes. The log file is the part I did not know I needed.', 'published', true),
((select id from public.products where sku = 'SG-SKN-002'), 'Yoga', 4, 'Jacket stripes are visible at night without looking neon. Would like one more colorway, but the file itself is clean.', 'published', true),
((select id from public.products where sku = 'SG-SKN-003'), 'Bagas', 5, 'Four skins, one atlas, no download complaints from players on mobile data. Exactly what the listing promised.', 'published', false),
((select id from public.products where sku = 'SG-OTH-001'), 'Nadia', 5, 'Sent a rough logo and got back a set that matched the server colors. Layered files meant we changed the name ourselves without asking again.', 'published', false),
((select id from public.products where sku = 'SG-TLS-002'), 'Fajar', 4, 'Caught two bad texture references on my server the day I installed it. Documentation is short but complete.', 'published', false)
on conflict do nothing;

insert into public.announcements (title, body, level, is_published, published_at) values
('Slot restock for Garage Mechanic v2', 'Three slots were returned after an expired order. They are open again at the normal price.', 'info', true, now() - interval '2 days'),
('Custom queue open for January', 'The from-zero queue has room for four commissions. Priority pricing is available until the queue fills.', 'success', true, now() - interval '5 days')
on conflict do nothing;
