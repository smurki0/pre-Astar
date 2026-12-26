-- Mohammed-approved niqab category description fix at the source (2026-12-26).
-- Replaces the broken stored admin text (started «جموعة», no brand/COD/delivery)
-- with the approved wording, so admin edits take effect normally again.
-- Only Category.descriptionAr for slug 'niqab' changes.

UPDATE "Category"
SET "descriptionAr" = 'تسوقي نقاب للمحجبات (1 منتج متاح) من ASTAR | أبو أنس في الإسكندرية. مجموعة نقابات بخامات مريحة وتصاميم عملية تجمع بين الاحتشام والأناقة. الدفع عند الاستلام، والتوصيل داخل الإسكندرية 50 جنيهًا.',
    "updatedAt" = NOW()
WHERE "slug" = 'niqab';
