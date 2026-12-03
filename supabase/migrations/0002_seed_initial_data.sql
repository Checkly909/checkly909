-- ============================================================================
-- Checkly — Migration 0002: Seed Initial Products, Form Fields,
-- Delivery Options, Default Exchange Rate & Admin Settings
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Seed Products (4 required categories)
-- ----------------------------------------------------------------------------
INSERT INTO public.products (
  slug, category, name, short_description, description, instructions,
  price_usd, preview_layout, quantity_options, quantity_locked, is_active, sort_order
) VALUES
(
  'personal-single',
  'personal_single',
  'Personal Single Checks',
  'Standard personal single-sheet checks prepared with your details for everyday personal use.',
  'Personal single checks prepared cleanly to your submitted information and delivered directly to addresses in the USA, Canada, or the UK.',
  'Enter the personal check details below. Your informational preview updates instantly as you type.',
  18.00,
  'personal-single',
  ARRAY[2, 3, 4, 5, 6],
  TRUE,
  TRUE,
  1
),
(
  'business-checks',
  'business_checks',
  'Business Checks',
  'Professional business voucher checks structured for vendor payments, payroll, and accounting.',
  'Dedicated business checks with voucher record formatting tailored to your company information and payment references.',
  'Enter your company and payment reference information below. Review the live informational preview before adding to cart.',
  28.00,
  'business-voucher',
  ARRAY[2, 3, 4, 5, 6],
  TRUE,
  TRUE,
  2
),
(
  'cashiers-checks',
  'cashiers_checks',
  'Cashier''s Checks',
  'Dedicated cashier''s check preparation with structured remitter and payee details.',
  'Structured cashier''s check ordering with configurable quantity options, clear remitter and payee documentation, and tracked delivery.',
  'Provide the remitter, payee, and payment details below. Quantity rules and pricing remain configurable by the Checkly administrator.',
  35.00,
  'cashiers-check',
  ARRAY[1, 2, 3, 5],
  FALSE,
  TRUE,
  3
),
(
  'bill-pay-checks',
  'bill_pay_checks',
  'Bill Pay Checks',
  'Convenient bill payment checks with clear biller details and remittance reference stubs.',
  'Prepared bill pay checks designed to include payer information, biller company name, and customer account reference for smooth posting.',
  'Enter payer and biller details below so your remittance reference is accurately captured.',
  22.00,
  'bill-pay',
  ARRAY[1, 2, 3, 5, 10],
  FALSE,
  TRUE,
  4
)
ON CONFLICT (slug) DO NOTHING;

-- ----------------------------------------------------------------------------
-- Seed Form Fields for Personal Single Checks
-- ----------------------------------------------------------------------------
WITH p AS (SELECT id FROM public.products WHERE slug = 'personal-single')
INSERT INTO public.product_form_fields (
  product_id, field_key, label, field_type, section, placeholder, helper_text, is_required, preview_slot, sort_order
)
SELECT p.id, v.field_key, v.label, v.field_type::public.field_type, v.section, v.placeholder, v.helper_text, v.is_required, v.preview_slot, v.sort_order
FROM p,
(VALUES
  ('account_holder_name', 'Account Holder Full Name', 'text', 'Account Holder', 'e.g. Jordan Taylor', 'Name printed at the top-left of the check.', TRUE, 'holder_name', 1),
  ('street_address', 'Street Address', 'text', 'Account Holder', 'e.g. 420 Maple Avenue', 'Mailing address for the account holder block.', TRUE, 'holder_address', 2),
  ('city_state_postal', 'City, State / Province & Postal Code', 'text', 'Account Holder', 'e.g. Austin, TX 78701', 'City, region, and ZIP/postal code.', TRUE, 'holder_city_region', 3),
  ('institution_name', 'Financial Institution Name', 'text', 'Check Details', 'e.g. First Horizon Credit Union', 'Informational institution label only.', FALSE, 'institution', 4),
  ('starting_check_number', 'Starting Check Number', 'number', 'Check Details', 'e.g. 1001', 'Optional sequence starting number.', FALSE, 'check_number', 5),
  ('payee_name', 'Payee Name', 'text', 'Payment Information (Optional)', 'e.g. Riverside Property Management', 'Leave blank if you prefer to fill the payee later.', FALSE, 'payee', 6),
  ('amount_usd', 'Amount (USD)', 'currency', 'Payment Information (Optional)', 'e.g. 450.00', 'Optional pre-filled payment amount.', FALSE, 'amount', 7),
  ('check_date', 'Check Date', 'date', 'Payment Information (Optional)', '', 'Optional date on the check.', FALSE, 'date', 8),
  ('memo', 'Memo / Reference', 'text', 'Payment Information (Optional)', 'e.g. Monthly rent reference', 'Optional note printed on the memo line.', FALSE, 'memo', 9)
) AS v(field_key, label, field_type, section, placeholder, helper_text, is_required, preview_slot, sort_order)
ON CONFLICT (product_id, field_key) DO NOTHING;

-- ----------------------------------------------------------------------------
-- Seed Form Fields for Business Checks
-- ----------------------------------------------------------------------------
WITH p AS (SELECT id FROM public.products WHERE slug = 'business-checks')
INSERT INTO public.product_form_fields (
  product_id, field_key, label, field_type, section, placeholder, helper_text, is_required, preview_slot, sort_order
)
SELECT p.id, v.field_key, v.label, v.field_type::public.field_type, v.section, v.placeholder, v.helper_text, v.is_required, v.preview_slot, v.sort_order
FROM p,
(VALUES
  ('company_name', 'Business / Company Name', 'text', 'Company Information', 'e.g. Northstar Logistics LLC', 'Registered business name displayed on the check.', TRUE, 'holder_name', 1),
  ('department_dba', 'Department or DBA', 'text', 'Company Information', 'e.g. Accounts Payable', 'Optional division or trading name.', FALSE, 'holder_subline', 2),
  ('business_address', 'Business Street Address', 'text', 'Company Information', 'e.g. 850 Commerce Blvd, Suite 400', 'Primary company address.', TRUE, 'holder_address', 3),
  ('business_city_region', 'City, State / Province & Postal Code', 'text', 'Company Information', 'e.g. Toronto, ON M5V 2T6', 'City, region, and postal/ZIP code.', TRUE, 'holder_city_region', 4),
  ('authorized_contact', 'Authorized Contact Name', 'text', 'Company Information', 'e.g. Morgan Ellis', 'Person coordinating this business order.', TRUE, 'contact_name', 5),
  ('starting_check_number', 'Starting Check Number', 'number', 'Voucher & Sequence', 'e.g. 5001', 'Optional sequence starting number.', FALSE, 'check_number', 6),
  ('payee_name', 'Vendor / Payee Name', 'text', 'Payment & Voucher Details (Optional)', 'e.g. Apex Office Supply Co.', 'Optional vendor or payee name.', FALSE, 'payee', 7),
  ('invoice_reference', 'Invoice / Voucher Number', 'text', 'Payment & Voucher Details (Optional)', 'e.g. INV-2026-0419', 'Displayed in the detachable voucher summary.', FALSE, 'voucher_ref', 8),
  ('amount_usd', 'Amount (USD)', 'currency', 'Payment & Voucher Details (Optional)', 'e.g. 1250.00', 'Optional payment amount.', FALSE, 'amount', 9),
  ('check_date', 'Issue Date', 'date', 'Payment & Voucher Details (Optional)', '', 'Optional payment date.', FALSE, 'date', 10),
  ('memo', 'Memo / Cost Center', 'text', 'Payment & Voucher Details (Optional)', 'e.g. Q4 Supply Retainer', 'Optional reference memo.', FALSE, 'memo', 11)
) AS v(field_key, label, field_type, section, placeholder, helper_text, is_required, preview_slot, sort_order)
ON CONFLICT (product_id, field_key) DO NOTHING;

-- ----------------------------------------------------------------------------
-- Seed Form Fields for Cashier's Checks
-- ----------------------------------------------------------------------------
WITH p AS (SELECT id FROM public.products WHERE slug = 'cashiers-checks')
INSERT INTO public.product_form_fields (
  product_id, field_key, label, field_type, section, placeholder, helper_text, is_required, preview_slot, sort_order
)
SELECT p.id, v.field_key, v.label, v.field_type::public.field_type, v.section, v.placeholder, v.helper_text, v.is_required, v.preview_slot, v.sort_order
FROM p,
(VALUES
  ('remitter_name', 'Remitter Full Name', 'text', 'Remitter Details', 'e.g. Avery Mensah', 'Full name of the purchaser / remitter.', TRUE, 'remitter_name', 1),
  ('remitter_address', 'Remitter Mailing Address', 'text', 'Remitter Details', 'e.g. 14 Kensington High St, London W8 4PT', 'Address associated with the remitter.', TRUE, 'remitter_address', 2),
  ('payee_name', 'Payee Full Name or Organization', 'text', 'Payee & Amount', 'e.g. Crestview Escrow Services', 'Exact recipient name for the cashier''s check.', TRUE, 'payee', 3),
  ('amount_usd', 'Check Amount (USD)', 'currency', 'Payee & Amount', 'e.g. 2500.00', 'Required dollar value to record on the order.', TRUE, 'amount', 4),
  ('issue_date', 'Preferred Issue Date', 'date', 'Payee & Amount', '', 'Requested issue date.', TRUE, 'date', 5),
  ('purpose_memo', 'Purpose / Reference Note', 'text', 'Additional Reference', 'e.g. Security deposit reference', 'Optional purpose or escrow reference.', FALSE, 'memo', 6),
  ('branch_label', 'Issuing Reference Label', 'text', 'Additional Reference', 'e.g. Main Operations Desk', 'Optional internal reference label.', FALSE, 'institution', 7)
) AS v(field_key, label, field_type, section, placeholder, helper_text, is_required, preview_slot, sort_order)
ON CONFLICT (product_id, field_key) DO NOTHING;

-- ----------------------------------------------------------------------------
-- Seed Form Fields for Bill Pay Checks
-- ----------------------------------------------------------------------------
WITH p AS (SELECT id FROM public.products WHERE slug = 'bill-pay-checks')
INSERT INTO public.product_form_fields (
  product_id, field_key, label, field_type, section, placeholder, helper_text, is_required, preview_slot, sort_order
)
SELECT p.id, v.field_key, v.label, v.field_type::public.field_type, v.section, v.placeholder, v.helper_text, v.is_required, v.preview_slot, v.sort_order
FROM p,
(VALUES
  ('payer_name', 'Payer Full Name', 'text', 'Payer Details', 'e.g. Cameron Brooks', 'Person or household making the bill payment.', TRUE, 'holder_name', 1),
  ('payer_address', 'Payer Mailing Address', 'text', 'Payer Details', 'e.g. 77 Cedar Lane, Chicago, IL 60611', 'Return address for the payer.', TRUE, 'holder_address', 2),
  ('biller_name', 'Biller / Payee Company Name', 'text', 'Biller Details', 'e.g. Metro Utility Services', 'Company or service provider receiving payment.', TRUE, 'payee', 3),
  ('biller_account_ref', 'Biller Account / Customer Number', 'text', 'Biller Details', 'e.g. ACCT-994821', 'Customer reference number from your bill statement.', TRUE, 'voucher_ref', 4),
  ('amount_usd', 'Payment Amount (USD)', 'currency', 'Payment Details', 'e.g. 185.50', 'Amount due for this bill.', TRUE, 'amount', 5),
  ('due_date', 'Statement Due Date', 'date', 'Payment Details', '', 'Target due date for the bill.', TRUE, 'date', 6),
  ('memo', 'Bill Reference / Invoice #', 'text', 'Payment Details', 'e.g. October statement', 'Optional note printed on the remittance stub.', FALSE, 'memo', 7)
) AS v(field_key, label, field_type, section, placeholder, helper_text, is_required, preview_slot, sort_order)
ON CONFLICT (product_id, field_key) DO NOTHING;

-- ----------------------------------------------------------------------------
-- Seed Default Active USD -> NGN Exchange Rate
-- ----------------------------------------------------------------------------
INSERT INTO public.exchange_rates (base_currency, target_currency, rate, is_active, note)
SELECT 'USD', 'NGN', 1500.0000, TRUE, 'Initial configurable USD to NGN rate'
WHERE NOT EXISTS (
  SELECT 1 FROM public.exchange_rates
  WHERE base_currency = 'USD' AND target_currency = 'NGN' AND is_active = TRUE
);

-- ----------------------------------------------------------------------------
-- Seed Default Delivery Options for USA, Canada, UK
-- ----------------------------------------------------------------------------
INSERT INTO public.delivery_options (name, description, price_usd, estimated_timeframe, countries, is_active, sort_order)
SELECT v.name, v.description, v.price_usd, v.estimated_timeframe, v.countries, TRUE, v.sort_order
FROM (VALUES
  ('Standard Postal Delivery', 'Reliable standard mail delivery with dispatch confirmation.', 6.00, '5–8 business days', ARRAY['US', 'CA', 'GB'], 1),
  ('Tracked Priority Courier', 'Tracked courier delivery with full milestone updates once dispatched.', 16.00, '3–5 business days', ARRAY['US', 'CA', 'GB'], 2),
  ('Express International Courier', 'Expedited priority delivery to major addresses in USA, Canada, and UK.', 32.00, '1–3 business days', ARRAY['US', 'CA', 'GB'], 3)
) AS v(name, description, price_usd, estimated_timeframe, countries, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM public.delivery_options LIMIT 1);

-- ----------------------------------------------------------------------------
-- Seed Default Admin Settings
-- ----------------------------------------------------------------------------
INSERT INTO public.admin_settings (key, value, description) VALUES
  ('platform_name', '"Checkly"'::jsonb, 'Customer-facing platform brand name'),
  ('support_email', '"support@checkly.app"'::jsonb, 'Customer support contact email'),
  ('supported_countries', '["US", "CA", "GB"]'::jsonb, 'Enabled delivery destination country codes')
ON CONFLICT (key) DO NOTHING;
