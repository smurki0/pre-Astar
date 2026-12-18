-- Replace old template/placeholder identity settings with Mohammed's real
-- ASTAR data so Google snippets show real data, never demo data.
UPDATE "Setting" SET "value" = 'ASTAR | أبو أنس - عبايات وملابس محتشمة في الإسكندرية', "updatedAt" = NOW()
  WHERE "key" = 'seo_title' AND "value" LIKE '%أزياء محتشمة عصرية%';
UPDATE "Setting" SET "value" = 'عبايات وإدناء ونقاب وملابس محجبات من محل أبو أنس في الإسكندرية. الدفع عند الاستلام، التوصيل داخل الإسكندرية 50 جنيه، وشحن باقي المحافظات يُحدد عند تأكيد الطلب.', "updatedAt" = NOW()
  WHERE "key" = 'seo_description' AND "value" LIKE '%أحدث تشكيلة%';
UPDATE "Setting" SET "value" = 'استار', "updatedAt" = NOW() WHERE "key" = 'site_name_ar' AND "value" = 'استآر';
UPDATE "Setting" SET "value" = 'ASTAR', "updatedAt" = NOW() WHERE "key" = 'site_name_en' AND "value" = 'Astar';
UPDATE "Setting" SET "value" = '+20 122 361 8815', "updatedAt" = NOW()
  WHERE "key" = 'site_phone' AND REPLACE(REPLACE("value", ' ', ''), '+', '') IN ('012236188815', '201000000000', '10000000000');
UPDATE "Setting" SET "value" = 'astaar.hijab@gmail.com', "updatedAt" = NOW()
  WHERE "key" = 'site_email' AND ("value" ILIKE '%estar.com%' OR "value" = '');
