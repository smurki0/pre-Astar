-- Mohammed-approved categories improvement (2026-12-27): real images for the
-- two visible categories that had placeholders, plus an intended display order
-- (abayas first). Images are static files shipped in public/categories/.
-- Admin can replace them later from the category editor as usual.

UPDATE "Category" SET "image" = '/categories/abayas.jpg', "order" = 1, "updatedAt" = NOW() WHERE "slug" = 'abayas';
UPDATE "Category" SET "order" = 2, "updatedAt" = NOW() WHERE "slug" = 'Ednaa';
UPDATE "Category" SET "order" = 3, "updatedAt" = NOW() WHERE "slug" = 'niqab';
UPDATE "Category" SET "order" = 4, "updatedAt" = NOW() WHERE "slug" = 'dresses';
UPDATE "Category" SET "image" = '/categories/new-arrivals.jpg', "order" = 5, "updatedAt" = NOW() WHERE "slug" = 'new-arrivals';
UPDATE "Category" SET "order" = 6, "updatedAt" = NOW() WHERE "slug" = 'hijabs';
UPDATE "Category" SET "order" = 7, "updatedAt" = NOW() WHERE "slug" = 'winter';
UPDATE "Category" SET "order" = 8, "updatedAt" = NOW() WHERE "slug" = 'accessories';
