-- Storefront now shows every active category, even with 0 products, so a
-- category created in admin appears immediately. Deactivate the old seed
-- categories that never had products so they do not leak as empty cards.
-- Mohammed can reactivate any of them in admin (ظاهرة) when he wants it.
UPDATE "Category" SET "active" = false, "updatedAt" = NOW()
WHERE "slug" IN ('hijabs', 'winter', 'accessories')
  AND NOT EXISTS (SELECT 1 FROM "Product" p WHERE p."categoryId" = "Category"."id");

-- redeploy after Prisma advisory lock P1002
