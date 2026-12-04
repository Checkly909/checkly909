-- 0004: Personal Single and Business checks can be ordered from 1 check (previously 2-6).
--
-- Data-only and conditional. The quantity list of every check type is owned by the
-- admin dashboard from now on (products.quantity_options), so only rows still carrying
-- the old seeded default are touched; anything an admin has already customised is left alone.
-- `quantity_locked` is no longer enforced anywhere and is cleared for consistency.

ALTER TABLE products
  ALTER COLUMN quantity_options SET DEFAULT ARRAY[1, 2, 3, 4, 5, 6];

UPDATE products
SET quantity_options = ARRAY[1, 2, 3, 4, 5, 6],
    quantity_locked = FALSE
WHERE slug IN ('personal-single', 'business-checks')
  AND quantity_options = ARRAY[2, 3, 4, 5, 6];
