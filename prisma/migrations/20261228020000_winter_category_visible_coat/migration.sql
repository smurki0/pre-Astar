-- Additional categories (many-to-many): a product keeps its primary
-- categoryId and may also appear in extra categories.
CREATE TABLE "_ProductAdditionalCategories" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL
);
CREATE UNIQUE INDEX "_ProductAdditionalCategories_AB_unique" ON "_ProductAdditionalCategories"("A", "B");
CREATE INDEX "_ProductAdditionalCategories_B_index" ON "_ProductAdditionalCategories"("B");
ALTER TABLE "_ProductAdditionalCategories" ADD CONSTRAINT "_ProductAdditionalCategories_A_fkey" FOREIGN KEY ("A") REFERENCES "Category"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "_ProductAdditionalCategories" ADD CONSTRAINT "_ProductAdditionalCategories_B_fkey" FOREIGN KEY ("B") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Show winter category, prominent in season: after outfits (5), before
-- new-arrivals (moved to 7).
UPDATE "Category" SET "active" = true, "order" = 6, "updatedAt" = NOW() WHERE "slug" = 'winter';
UPDATE "Category" SET "order" = 7, "updatedAt" = NOW() WHERE "slug" = 'new-arrivals' AND "order" <= 6;

-- Winter coat also appears under winter (primary stays new-arrivals).
INSERT INTO "_ProductAdditionalCategories" ("A", "B")
SELECT c."id", p."id" FROM "Category" c, "Product" p
WHERE c."slug" = 'winter'
  AND p."slug" = 'long-winter-coat-for-hijabis-with-a-hood-and-front-buttons'
ON CONFLICT DO NOTHING;
