insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('product-images', 'product-images', true, 5242880, array['image/png', 'image/jpeg', 'image/webp']),
  ('payment-proofs', 'payment-proofs', false, 4194304, array['image/png', 'image/jpeg', 'image/webp', 'application/pdf']),
  ('request-references', 'request-references', false, 8388608, array['image/png', 'image/jpeg', 'image/webp', 'application/pdf', 'application/zip']),
  ('monthly-reports', 'monthly-reports', false, 20971520, array['text/csv', 'application/pdf', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'])
on conflict (id) do nothing;

create policy product_images_public_read on storage.objects
for select to anon, authenticated
using (bucket_id = 'product-images');

create policy product_images_staff_write on storage.objects
for insert to authenticated
with check (bucket_id = 'product-images' and public.is_staff());

create policy product_images_staff_update on storage.objects
for update to authenticated
using (bucket_id = 'product-images' and public.is_staff())
with check (bucket_id = 'product-images' and public.is_staff());

create policy product_images_staff_delete on storage.objects
for delete to authenticated
using (bucket_id = 'product-images' and public.is_staff());

create policy payment_proofs_staff_read on storage.objects
for select to authenticated
using (bucket_id = 'payment-proofs' and public.is_staff());

create policy payment_proofs_public_upload on storage.objects
for insert to anon, authenticated
with check (bucket_id = 'payment-proofs');

create policy request_refs_staff_read on storage.objects
for select to authenticated
using (bucket_id = 'request-references' and public.is_staff());

create policy request_refs_public_upload on storage.objects
for insert to anon, authenticated
with check (bucket_id = 'request-references');

create policy monthly_reports_staff on storage.objects
for all to authenticated
using (bucket_id = 'monthly-reports' and public.is_staff())
with check (bucket_id = 'monthly-reports' and public.is_staff());
