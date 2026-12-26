/**
 * ============================================================================
 *  EMERME INDIA – E-Commerce Website Setup & Configuration Form
 *  Google Apps Script – automatic Google Form + response spreadsheet builder
 * ============================================================================
 *
 *  MAIN FUNCTION ............ createEmermeIndiaForm()
 *  UTILITY FUNCTIONS ........ showEmermeIndiaFormLinks()      – print the saved links again
 *                             testEmermeIndiaFormStructure()  – automated structure check
 *                             resetEmermeIndiaFormSetup()     – forget saved IDs (deletes nothing)
 *
 *  WHAT IT DOES
 *   1. Creates the Google Form with 20 main sections (+ 9 conditional sub-sections).
 *   2. Creates the response spreadsheet and links it to the form.
 *   3. Formats the response sheet and adds a "Form Info" sheet with all links.
 *   4. (Optional) Puts the form + sheet into a Drive project folder and creates a
 *      "Client Logo & Brand Assets" folder you can share with the client.
 *   5. Saves the form / sheet IDs so running it again does NOT create duplicates.
 *
 *  NOTE ON LOGO FILE UPLOAD
 *   The Apps Script FormApp service cannot CREATE "File upload" questions (there is
 *   no addFileUploadItem method). File upload questions also force respondents to
 *   sign in to Google. This script therefore collects a Google Drive / download link
 *   plus the client's preferred sharing method. See the README for how to add a
 *   native File-upload question manually if you want one.
 *
 *  SECURITY
 *   This form never asks for Razorpay Key Secret, bank passwords, OTPs or any
 *   other confidential credential.
 * ============================================================================
 */

/* ============================================================================
 *  1. CONFIGURATION – edit these values if needed
 * ========================================================================== */
const CONFIG = {
  FORM_TITLE: 'EMERME INDIA – E-Commerce Website Setup & Configuration Form',
  SPREADSHEET_NAME: 'EMERME INDIA – Client Requirements Responses',
  RESPONSE_SHEET_NAME: 'Client Responses',
  INFO_SHEET_NAME: 'Form Info',

  // Drive organisation (set CREATE_PROJECT_FOLDER to false to leave files in My Drive root)
  CREATE_PROJECT_FOLDER: true,
  PROJECT_FOLDER_NAME: 'EMERME INDIA – Website Setup',
  ASSETS_FOLDER_NAME: 'Client Logo & Brand Assets',

  // Duplicate protection: stop if a non-trashed form with the same title already exists
  // in your Drive and this script project does not know about it.
  BLOCK_DUPLICATE_TITLE: true,

  // Form behaviour
  ALLOW_RESPONSE_EDITS: true, // client gets a link to edit their answers after submitting
  SHOW_PROGRESS_BAR: true,

  // Response sheet styling (purple / lavender theme)
  HEADER_BG_COLOR: '#4B2E83',
  HEADER_FONT_COLOR: '#FFFFFF',
  BAND_COLOR_1: '#FFFFFF',
  BAND_COLOR_2: '#F3EEFB',

  CONFIRMATION_MESSAGE:
    'Thank you! 🙏 Your EMERME INDIA website requirements have been submitted successfully.\n\n' +
    'Our team will review your answers and contact you if anything needs clarification. ' +
    'Remember: products, product images, prices and stock quantities will be added later ' +
    'through your Super Admin Panel.',
};

// Script-property keys used to remember what was created (duplicate protection)
const PROP_KEYS = {
  FORM_ID: 'NSJR_FORM_ID',
  SHEET_ID: 'NSJR_SHEET_ID',
  FOLDER_URL: 'NSJR_FOLDER_URL',
  ASSETS_URL: 'NSJR_ASSETS_URL',
  CREATED_AT: 'NSJR_CREATED_AT',
};

// Used by testEmermeIndiaFormStructure()
const EXPECTED = {
  PAGE_BREAKS: 28, // Sections 2–20 (19) + 9 conditional sub-sections
  BRANCH_QUESTIONS: 8,
};

const YES_NO = ['Yes', 'No'];
const NOT_AVAILABLE_TEXT = 'Not Available – Assistance Required';

/* ============================================================================
 *  2. MAIN FUNCTION
 * ========================================================================== */
function createEmermeIndiaForm() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) {
    console.warn('⚠️ Another run of createEmermeIndiaForm() is in progress. Wait for it to finish and try again.');
    return;
  }

  const created = { formId: null, sheetId: null };
  const started = Date.now();

  try {
    logStep_('START', 'Building "' + CONFIG.FORM_TITLE + '"');

    // ---- 2.1 Duplicate protection -------------------------------------------
    const existing = getSavedSetup_();
    if (existing) {
      console.warn('⚠️ This script already created the form earlier. No new form was created.');
      console.warn('   To build a brand-new copy, run resetEmermeIndiaFormSetup() first (nothing is deleted).');
      printLinks_(existing.form, existing.sheetUrl, existing.folderUrl, existing.assetsUrl);
      return;
    }

    if (CONFIG.BLOCK_DUPLICATE_TITLE) {
      const sameTitle = findFormsByTitle_(CONFIG.FORM_TITLE);
      if (sameTitle.length > 0) {
        console.warn('⚠️ A form titled "' + CONFIG.FORM_TITLE + '" already exists in your Drive:');
        sameTitle.forEach(function (f) { console.warn('   • ' + f.getUrl()); });
        console.warn('   No new form was created. Either use the existing form, move it to Trash,');
        console.warn('   or set CONFIG.BLOCK_DUPLICATE_TITLE = false and run again.');
        return;
      }
    }

    // ---- 2.2 Create and configure the form ----------------------------------
    const form = FormApp.create(CONFIG.FORM_TITLE);
    created.formId = form.getId();
    logStep_('FORM', 'Created form ' + created.formId);
    configureFormSettings_(form);

    // ---- 2.3 Build all sections ---------------------------------------------
    const ctx = {
      form: form,
      pages: {},        // key -> PageBreakItem
      branches: [],     // Yes/No questions whose "No" answer skips a sub-section
      titles: {},       // duplicate-title guard
      currentSection: 'Section 1',
      counts: {},       // per-section question counts
      total: 0,
    };

    buildSection01_Business(ctx);
    buildSection02_Contact(ctx);
    buildSection03_Categories(ctx);
    buildSection04_Sizes(ctx);
    buildSection05_Colors(ctx);
    buildSection06_Variants(ctx);
    buildSection07_Pricing(ctx);
    buildSection08_Stock(ctx);
    buildSection09_ProductUpload(ctx);
    buildSection10_Banners(ctx);
    buildSection11_Coupons(ctx);
    buildSection12_Shipping(ctx);
    buildSection13_Returns(ctx);
    buildSection14_Policies(ctx);
    buildSection15_CustomerFeatures(ctx);
    buildSection16_AdminFeatures(ctx);
    buildSection17_Reports(ctx);
    buildSection18_Payment(ctx);
    buildSection19_Additional(ctx);
    buildSection20_Confirmation(ctx);

    // ---- 2.4 Conditional navigation (must run after all sections exist) -----
    resolveBranches_(ctx);

    // ---- 2.5 Response spreadsheet -------------------------------------------
    const ss = createResponseSpreadsheet_(form);
    created.sheetId = ss.getId();

    // ---- 2.6 Drive organisation (optional, non-fatal) -----------------------
    const folders = organizeInDrive_(form, ss);

    // ---- 2.7 Publish, info sheet, save IDs ----------------------------------
    publishForm_(form);
    writeInfoSheet_(ss, form, folders);
    saveSetup_(form, ss, folders);

    // ---- 2.8 Summary --------------------------------------------------------
    logStep_('SUMMARY', ctx.total + ' questions, ' + Object.keys(ctx.pages).length +
      ' page breaks, ' + ctx.branches.length + ' conditional branches');
    Object.keys(ctx.counts).forEach(function (k) {
      console.log('   ' + k + ': ' + ctx.counts[k] + ' question(s)');
    });
    logStep_('DONE', 'Completed in ' + Math.round((Date.now() - started) / 1000) + ' seconds');
    printLinks_(form, ss.getUrl(), folders && folders.folderUrl, folders && folders.assetsUrl);
  } catch (err) {
    console.error('❌ Form creation FAILED: ' + err.message);
    if (err.stack) console.error(err.stack);
    rollback_(created);
    throw err;
  } finally {
    lock.releaseLock();
  }
}

/* ============================================================================
 *  3. SECTION BUILDERS
 * ========================================================================== */

// ---------------------------------------------------------------- SECTION 1 --
function buildSection01_Business(ctx) {
  // Section 1 lives on the first page (directly below the form description),
  // so it uses a section header instead of a page break.
  ctx.currentSection = '01 Business & Brand';
  addHeader_(ctx, '🏢 Section 1 of 20 — Business & Brand Details',
    'Tell us about your brand. This information will appear on your website header, footer and "About Us" page.');

  addShortText_(ctx, 'Business / Company Name', {
    required: true,
    help: 'Your registered or trading name exactly as it should appear on the website. Example: EMERME INDIA',
  });
  addShortText_(ctx, 'Business Tagline', {
    help: 'A short line shown under your logo or on the homepage. Example: "Comfort You Can Wear Every Day"',
  });
  addParagraph_(ctx, 'About Your Business', {
    help: 'A short introduction: what you sell, since when, where you are based and what makes you different. ' +
      'This may be used on the "About Us" page.',
  });

  // Logo – reliable alternative to a File Upload question (see header notes)
  addMultipleChoice_(ctx, 'How will you share your Company Logo?', [
    'Google Drive link (I will paste it in the next question)',
    'I will email the logo file',
    'I will send the logo file on WhatsApp',
    'Logo not ready yet – design assistance required',
  ], {
    required: true,
    help: 'This form cannot accept file uploads directly. Please share your logo using one of these options.\n' +
      'Best format: PNG with transparent background or SVG, at least 1000 × 1000 pixels.',
  });
  addShortText_(ctx, 'Company Logo – Google Drive / Download Link', {
    validation: validationUrl_(),
    help: 'How to get the link: upload the logo to Google Drive → right-click → Share → set "General access" to ' +
      '"Anyone with the link" (Viewer) → Copy link → paste here. Leave blank if you chose email or WhatsApp.',
  });

  addCheckbox_(ctx, 'Preferred Brand Colors', [
    'Purple / Lavender', 'Blue', 'Black', 'Green', 'Red', 'Custom',
  ], { help: 'Select all that apply. These colors will be used for buttons, headers and highlights on the website.' });
  addShortText_(ctx, 'If Custom, specify your preferred brand colors', {
    help: 'Example: "Maroon and Gold" or color codes such as #6A0DAD.',
  });
  addShortText_(ctx, 'Website Domain', {
    help: 'Example: www.emermeindia.com. If you have not purchased a domain yet, type "Not Purchased".',
  });
}

// ---------------------------------------------------------------- SECTION 2 --
function buildSection02_Contact(ctx) {
  addSection_(ctx, 'S2', '📞 Section 2 of 20 — Business Contact Details',
    'These details will be shown to customers on the Contact Us page, footer and invoices.');

  addShortText_(ctx, 'Official Business Phone Number', {
    required: true,
    validation: validationPhone_(),
    help: 'Include country code if possible. Example: +91 98765 43210',
  });
  addShortText_(ctx, 'WhatsApp Business Number', {
    validation: validationPhone_(),
    help: 'Used for the WhatsApp chat button on the website. Example: +91 98765 43210',
  });
  addShortText_(ctx, 'Official Email Address', {
    required: true,
    validation: validationEmail_(),
    help: 'Customer support / order email. Example: support@yourbrand.com',
  });
  addParagraph_(ctx, 'Complete Business Address', {
    required: true,
    help: 'Door number, street, area, city, district, state and PIN code. Shown on invoices and the Contact page.',
  });
  addShortText_(ctx, 'Customer Support Working Hours', {
    help: 'Example: Monday – Saturday, 10:00 AM – 7:00 PM',
  });
  addShortText_(ctx, 'Instagram URL', {
    validation: validationUrl_(),
    help: 'Full link. Example: https://www.instagram.com/yourbrand',
  });
  addShortText_(ctx, 'Facebook URL', {
    validation: validationUrl_(),
    help: 'Full link. Example: https://www.facebook.com/yourbrand',
  });
  addParagraph_(ctx, 'Other Social Media Links', {
    help: 'YouTube, X (Twitter), Pinterest, LinkedIn, etc. One link per line.',
  });
}

// ---------------------------------------------------------------- SECTION 3 --
function buildSection03_Categories(ctx) {
  addSection_(ctx, 'S3', '👕 Section 3 of 20 — Product Categories',
    'Choose the categories your website menu should show. Actual products will be added later in the Super Admin Panel.');

  addCheckbox_(ctx, 'Main Product Categories', [
    "Men's Wear", "Women's Wear", 'Kids Wear', 'Cotton Wear', 'Traditional Wear',
    'Casual Wear', 'Innerwear', 'Accessories',
  ], {
    required: true,
    other: true,
    help: 'Select all that apply. Use "Other" to type a category not listed.',
  });
  addParagraph_(ctx, 'Add Custom Categories', {
    help: 'Any extra categories you need, one per line. Example: Nightwear, Sportswear, Ethnic Sets',
  });
  addParagraph_(ctx, 'Preferred Homepage Category Display Order', {
    help: "The order in which categories should appear on the homepage. Example: 1. Women's Wear  2. Men's Wear  3. Kids Wear",
  });
  addBranchQuestion_(ctx, 'Do you require Subcategories?', 'S4', {
    required: true,
    help: "Subcategories are smaller groups inside a category. Example: Men's Wear → Shirts, T-Shirts, Jeans, Pants.\n" +
      'If you choose "Yes", the next page will ask for the subcategory list.',
  });

  // ---- 3A (shown only when "Yes") ----
  addSection_(ctx, 'S3A', '👕 3A — Subcategory Details',
    'List the subcategories for each main category.');
  addParagraph_(ctx, 'Enter Subcategories', {
    help: "Format: Category → Subcategory, Subcategory, ...\n" +
      "Example:\nMen's Wear → Shirts, T-Shirts, Jeans, Pants\n" +
      "Women's Wear → Sarees, Kurtis, Leggings, Tops\nKids Wear → Frocks, Shorts, Sets\n" +
      'If not finalised yet, type "Will decide later".',
  });
}

// ---------------------------------------------------------------- SECTION 4 --
function buildSection04_Sizes(ctx) {
  addSection_(ctx, 'S4', '📏 Section 4 of 20 — Size Configuration',
    'Select the sizes that should be available when adding products.');

  addCheckbox_(ctx, 'Available Sizes', [
    'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', 'Free Size', 'Custom Size',
  ], { required: true, help: 'Select all sizes you sell.' });
  addYesNo_(ctx, 'Do Men, Women, and Kids use different size systems?', {
    help: 'Example: Kids sizes by age (2-3Y, 4-5Y) and Men\'s trousers by waist (30, 32, 34).',
  });
  addYesNo_(ctx, 'Do you require a Size Chart?', {
    help: 'A size chart helps customers choose the right size and reduces returns.',
  });
  addParagraph_(ctx, 'Additional / Custom Sizes', {
    help: 'Example: Kids 0-6M, 6-12M, 1-2Y, 3-4Y | Waist 28, 30, 32, 34, 36 | Blouse 32, 34, 36, 38',
  });
}

// ---------------------------------------------------------------- SECTION 5 --
function buildSection05_Colors(ctx) {
  addSection_(ctx, 'S5', '🎨 Section 5 of 20 — Color Configuration',
    'Tell us how colors should work for your products.');

  addYesNo_(ctx, 'Do products have Color Variants?', {
    required: true,
    help: 'Example: the same T-shirt is sold in Black, White and Navy Blue.',
  });
  addCheckbox_(ctx, 'Available Colors', [
    'Black', 'White', 'Red', 'Blue', 'Navy Blue', 'Green', 'Yellow', 'Purple', 'Pink',
    'Brown', 'Grey', 'Beige', 'Maroon', 'Orange', 'Multi-color',
  ], { other: true, help: 'Select all that apply. Use "Other" to type a color not listed.' });
  addBranchQuestion_(ctx, 'Should Super Admin be able to add custom colors?', 'S6', {
    required: true,
    help: 'If "Yes", the admin can create new colors at any time without developer help. ' +
      'The next page lets you list extra colors now.',
  });

  // ---- 5A ----
  addSection_(ctx, 'S5A', '🎨 5A — Custom Color Details',
    'List any extra colors that should be available from day one.');
  addParagraph_(ctx, 'Additional Colors', {
    help: 'One per line. Example: Mustard, Teal, Peach, Olive Green, Wine',
  });
}

// ---------------------------------------------------------------- SECTION 6 --
function buildSection06_Variants(ctx) {
  addSection_(ctx, 'S6', '🧵 Section 6 of 20 — Product Variants & Details',
    'Choose the product details the Super Admin Product Form should include, and the options for each.');

  addCheckbox_(ctx, 'Which product details should be available in the Super Admin Product Form?', [
    'Size', 'Color', 'Fabric Type', 'Material', 'Pattern', 'Fit Type', 'Sleeve Type',
    'Neck Type', 'Occasion', 'Gender', 'Brand', 'Custom Variant',
  ], { required: true, help: 'Select all that apply.' });
  addShortText_(ctx, 'If you selected Custom Variant, describe it', {
    help: 'Example: "Length – Short / Knee / Ankle" or "Pack Size – Single / Pack of 3".',
  });
  addCheckbox_(ctx, 'Fabric Types', [
    'Cotton', 'Polyester', 'Silk', 'Linen', 'Denim', 'Rayon', 'Wool', 'Blended Fabric',
  ], { other: true, help: 'Select all fabrics you sell.' });
  addCheckbox_(ctx, 'Fit Types', [
    'Regular Fit', 'Slim Fit', 'Oversized', 'Loose Fit', 'Skinny Fit', 'Custom',
  ], { help: 'Select all that apply.' });
  addCheckbox_(ctx, 'Pattern Types', [
    'Solid', 'Printed', 'Striped', 'Checked', 'Floral', 'Embroidered', 'Self Design',
  ], { other: true, help: 'Select all that apply.' });
}

// ---------------------------------------------------------------- SECTION 7 --
function buildSection07_Pricing(ctx) {
  addSection_(ctx, 'S7', '💰 Section 7 of 20 — Product Pricing Configuration',
    'Choose which price fields the admin will fill in for each product. You will enter actual prices later in the Super Admin Panel.');

  addCheckbox_(ctx, 'Which price fields should be available?', [
    'Cost Price', 'MRP', 'Selling Price', 'Offer Price', 'Discount Percentage',
  ], {
    required: true,
    help: 'Cost Price = your purchase / manufacturing cost. MRP = maximum retail price. ' +
      'Selling Price = normal website price. Offer Price = temporary discounted price.',
  });
  addYesNo_(ctx, 'Automatically calculate discount percentage?', {
    help: 'Example: MRP ₹1,000 and Selling Price ₹800 → shows "20% OFF" automatically.',
  });
  addYesNo_(ctx, 'Automatically calculate profit?', {
    help: 'Profit = Selling Price − Cost Price. Visible only in the Super Admin Panel.',
  });
  addYesNo_(ctx, 'Should Cost Price be visible to customers?', {
    help: '✅ Recommended: No. Cost Price should remain visible only to the Super Admin.',
  });
}

// ---------------------------------------------------------------- SECTION 8 --
function buildSection08_Stock(ctx) {
  addSection_(ctx, 'S8', '📦 Section 8 of 20 — Stock & Inventory',
    'Tell us how stock should be tracked. Actual quantities will be entered later in the Super Admin Panel.');

  addCheckbox_(ctx, 'Stock Management Method', [
    'Total Product Stock', 'Stock by Size', 'Stock by Color', 'Stock by Size + Color Combination',
  ], {
    required: true,
    help: 'Example of Size + Color: "Black T-Shirt, Size M = 12 pieces". This is the most accurate method for clothing.',
  });
  addYesNo_(ctx, 'Automatically reduce stock after successful order?', {
    help: '✅ Recommended: Yes.',
  });
  addShortText_(ctx, 'Default Low Stock Alert Quantity', {
    validation: validationWholeNumber_(),
    help: 'The admin is alerted when stock falls to this number. Numbers only. Example: 5',
  });
  addMultipleChoice_(ctx, 'What should happen when a product is out of stock?', [
    'Show Out of Stock', 'Hide Product', 'Allow Pre-Order',
  ], { help: '✅ Recommended: Show Out of Stock.' });
  addYesNo_(ctx, 'Should the admin be able to import stock using Excel/CSV?');
  addYesNo_(ctx, 'Should the admin be able to export stock reports?');
}

// ---------------------------------------------------------------- SECTION 9 --
function buildSection09_ProductUpload(ctx) {
  addSection_(ctx, 'S9', '🖼️ Section 9 of 20 — Product Upload Settings',
    'Actual products, product images, product prices, and quantities will be uploaded later by the Super Admin ' +
    'through the application.\n\nHere you only choose which fields the product upload form should have.');

  addCheckbox_(ctx, 'Product Image Fields', [
    'Main Product Image', 'Front View', 'Back View', 'Side View', 'Additional Images', 'Close-up / Detail Images',
  ], { required: true, help: 'Select all image types the admin should be able to upload for each product.' });
  addDropdown_(ctx, 'Maximum Images per Product', ['3', '5', '8', '10', 'Unlimited'], {
    help: '✅ Recommended: 5 or 8 (more images can slow down the website on mobile).',
  });
  addCheckbox_(ctx, 'Product Information Fields', [
    'Product Name', 'Product SKU / Code', 'Category', 'Subcategory', 'Short Description',
    'Full Description', 'Features', 'Fabric Details', 'Care Instructions',
  ], { required: true, help: 'Select all fields the admin should fill in for each product.' });
  addYesNo_(ctx, 'Should product images support multiple uploads?', {
    help: 'Yes = the admin can select several images at once.',
  });
  addYesNo_(ctx, 'Should products support multiple size/color combinations?', {
    help: 'Example: one product page with sizes S–XXL and colors Black / White.',
  });
}

// --------------------------------------------------------------- SECTION 10 --
function buildSection10_Banners(ctx) {
  addSection_(ctx, 'S10', '🎉 Section 10 of 20 — Festival Offers & Hero Banners',
    'Your homepage will have a dynamic Hero Banner (the large image at the top of the homepage).\n\n' +
    'For every festival or sale campaign, the Super Admin uploads ONE main promotional image. ' +
    'When the campaign is active, that image automatically appears on the customer homepage – ' +
    'no developer help is needed to change it.');

  addBranchQuestion_(ctx, 'Do you require Festival & Promotional Banners?', 'S11', {
    required: true,
    help: 'If "Yes", the next page collects your campaign and banner settings.',
  });

  // ---- 10A ----
  addSection_(ctx, 'S10A', '🎉 10A — Festival Campaign & Hero Banner Configuration',
    'Each campaign can have its own festival-specific visuals. Examples:\n' +
    '• Diwali – fireworks, diyas, festive decorations with clothing promotions\n' +
    '• Pongal – traditional Pongal pot, sugarcane, cattle and kolam decorations\n' +
    '• Aayudha Pooja – traditional lamps and festival decorations\n\n' +
    'The Super Admin will be able to upload and change the campaign image at any time without developer assistance.');

  addCheckbox_(ctx, 'Which festival / promotional campaigns do you plan to run?', [
    'Pongal', 'Tamil New Year', 'Aayudha Pooja', 'Diwali', 'Christmas', 'New Year',
    'Independence Day', 'Republic Day', 'Summer Sale', 'End of Season Sale',
  ], { required: true, other: true, help: 'Select all that apply.' });
  addMultipleChoice_(ctx, 'Who will upload and manage banners?', ['Super Admin', 'Developer'], {
    required: true,
    help: '✅ Recommended: Super Admin – you can change banners any time without waiting for a developer.',
  });
  addCheckbox_(ctx, 'Banner Configuration Fields', [
    'Campaign Name', 'Banner Image', 'Offer Title', 'Offer Description', 'Start Date', 'End Date',
    'CTA Button Text', 'CTA Link', 'Active / Inactive Status',
  ], {
    help: 'Fields the admin fills when creating a campaign. CTA = "Call To Action" button, e.g. "Shop Now".',
  });
  addYesNo_(ctx, 'Should only one festival campaign be active on the homepage at a time?', {
    help: '✅ Recommended: Yes – keeps the homepage clean and focused.',
  });
  addYesNo_(ctx, 'Should the active banner automatically appear in the homepage Hero Section?', {
    help: 'Yes = the banner appears on its Start Date and disappears after its End Date automatically.',
  });
  addYesNo_(ctx, 'Do you need separate Desktop and Mobile Banner Images?', {
    help: 'Recommended sizes: Desktop 1920 × 700 px, Mobile 1080 × 1350 px. Separate images look sharper on phones.',
  });
  addMultipleChoice_(ctx, 'Who will design the festival banner images?', [
    'We will provide our own banner designs',
    'Design assistance required from the developer',
    'Not decided yet',
  ]);
  addParagraph_(ctx, 'Festival Banner Design Notes', {
    help: 'Any ideas or references for festival visuals. Example: "Diwali – gold and maroon theme with diyas, ' +
      'show our silk sarees collection".',
  });
}

// --------------------------------------------------------------- SECTION 11 --
function buildSection11_Coupons(ctx) {
  addSection_(ctx, 'S11', '🏷️ Section 11 of 20 — Offers & Coupons',
    'Choose the types of offers your store should support.');

  addCheckbox_(ctx, 'Offer Types Required', [
    'Percentage Discount', 'Flat Amount Discount', 'Product-specific Offer', 'Category Offer',
    'Festival Offer', 'Coupon Code', 'Buy One Get One', 'Free Shipping Offer', 'Minimum Purchase Offer',
  ], {
    help: 'Examples: Percentage = "20% OFF"; Flat = "₹200 OFF"; Minimum Purchase = "₹300 OFF on orders above ₹2,000".',
  });
  addBranchQuestion_(ctx, 'Do you require a Coupon System?', 'S12', {
    required: true,
    help: 'Coupons are codes customers type at checkout, e.g. DIWALI20. If "Yes", the next page asks for coupon rules.',
  });

  // ---- 11A ----
  addSection_(ctx, 'S11A', '🏷️ 11A — Coupon Configuration', 'Choose the rules for your coupon codes.');
  addYesNo_(ctx, 'Should coupons have usage limits?', {
    help: 'Example: "First 100 customers only" or "Once per customer".',
  });
  addYesNo_(ctx, 'Should coupons have start and end dates?', {
    help: 'Example: valid from 20 Oct to 5 Nov for Diwali.',
  });
  addYesNo_(ctx, 'Should coupons support a minimum order value?', {
    help: 'Example: coupon works only when the cart total is above ₹999.',
  });
}

// --------------------------------------------------------------- SECTION 12 --
function buildSection12_Shipping(ctx) {
  addSection_(ctx, 'S12', '🚚 Section 12 of 20 — Shipping & Delivery',
    'Tell us where you deliver and how shipping should be charged.');

  addCheckbox_(ctx, 'Delivery Coverage', [
    'Tamil Nadu Only', 'South India', 'All India', 'International',
  ], { required: true, help: 'Select all that apply.' });
  addCheckbox_(ctx, 'Shipping Charge Methods', [
    'Free Shipping', 'Fixed Shipping Charge', 'Based on Order Amount', 'Based on Location', 'Based on Product Weight',
  ], { help: 'Select all methods you want to use.' });
  addShortText_(ctx, 'Free Shipping Minimum Order Amount (₹)', {
    validation: validationAmount_(),
    help: 'Numbers only. Example: 999. Enter 0 if all orders get free shipping. Leave blank if not applicable.',
  });
  addShortText_(ctx, 'Expected Delivery Time', {
    help: 'Example: Tamil Nadu 2–3 days, Rest of India 5–7 days.',
  });
  addBranchQuestion_(ctx, 'Do you already use a Courier Partner?', 'S13', {
    required: true,
    help: 'If "Yes", the next page asks for the courier name.',
  });

  // ---- 12A ----
  addSection_(ctx, 'S12A', '🚚 12A — Courier Partner Details', '');
  addShortText_(ctx, 'Courier Partner Name', {
    help: 'Examples: Shiprocket, DTDC, Delhivery, Blue Dart, India Post. Mention more than one if needed.',
  });
}

// --------------------------------------------------------------- SECTION 13 --
function buildSection13_Returns(ctx) {
  addSection_(ctx, 'S13', '🔄 Section 13 of 20 — Return, Refund & Exchange',
    'These answers will be used to configure returns and to draft your Return & Refund Policy page.');

  addBranchQuestion_(ctx, 'Do you accept Returns?', 'S13B', {
    required: true,
    help: 'If "Yes", the next page asks for the return period and conditions.',
  });

  // ---- 13A (only when returns = Yes) ----
  addSection_(ctx, 'S13A', '🔄 13A — Return Details', 'Tell us your return rules.');
  addMultipleChoice_(ctx, 'Return Period', ['3 Days', '5 Days', '7 Days', '10 Days'], {
    required: true,
    other: true,
    help: 'Number of days after delivery within which a customer can request a return.',
  });
  addParagraph_(ctx, 'Products Not Eligible for Return', {
    help: 'Example: Innerwear, sale / clearance items, customised or altered products.',
  });
  addParagraph_(ctx, 'Additional Return Conditions', {
    help: 'Example: product must be unused, unwashed, with original tags and packaging; unboxing video required.',
  });

  // ---- 13B (always shown) ----
  addSection_(ctx, 'S13B', '🔄 13B — Exchange & Refund Preferences', '');
  addYesNo_(ctx, 'Do you offer Exchanges?', {
    help: 'Example: size exchange if the product does not fit.',
  });
  addCheckbox_(ctx, 'Refund Method', [
    'Original Payment Method', 'Bank Transfer', 'Store Credit', 'Exchange Only',
  ], { help: 'Select all that apply.' });
}

// --------------------------------------------------------------- SECTION 14 --
function buildSection14_Policies(ctx) {
  addSection_(ctx, 'S14', '📜 Section 14 of 20 — Terms & Policies',
    'Paste your policy text below if you already have it. None of these fields are mandatory.\n\n' +
    'If you have NOT prepared a document, simply type: "' + NOT_AVAILABLE_TEXT + '" and we will help you.');

  const policyHelp = 'Paste the full text, or type "' + NOT_AVAILABLE_TEXT + '".';
  addParagraph_(ctx, 'Terms & Conditions', { help: policyHelp });
  addParagraph_(ctx, 'Privacy Policy', { help: policyHelp });
  addParagraph_(ctx, 'Shipping Policy', { help: policyHelp });
  addParagraph_(ctx, 'Cancellation Policy', { help: policyHelp });
  addParagraph_(ctx, 'Return & Refund Policy', { help: policyHelp });
  addCheckbox_(ctx, 'Which policies do you need help drafting?', [
    'Terms & Conditions', 'Privacy Policy', 'Shipping Policy', 'Cancellation Policy',
    'Return & Refund Policy', 'None – all documents are ready',
  ], { help: 'Optional. Select all that apply.' });
}

// --------------------------------------------------------------- SECTION 15 --
function buildSection15_CustomerFeatures(ctx) {
  addSection_(ctx, 'S15', '🛍️ Section 15 of 20 — Customer Website Features',
    'Choose the features your customers should see on the website.');

  addCheckbox_(ctx, 'Customer Website Features Required', [
    'Customer Login', 'Customer Signup', 'Product Search', 'Product Filters', 'Wishlist', 'Shopping Cart',
    'Online Payment', 'Order Tracking', 'My Orders', 'Download Invoice', 'Customer Notifications',
    'Festival Offers', 'Customer Reviews',
  ], { required: true, other: true, help: 'Select all that apply.' });
}

// --------------------------------------------------------------- SECTION 16 --
function buildSection16_AdminFeatures(ctx) {
  addSection_(ctx, 'S16', '👑 Section 16 of 20 — Super Admin Features',
    'Choose the modules your Super Admin Management Panel should include.');

  addCheckbox_(ctx, 'Super Admin Modules Required', [
    'Dashboard', 'Products', 'Categories', 'Inventory / Stock', 'Orders', 'Customers',
    'Offers & Banners', 'Analytics', 'Reports', 'Invoices', 'Notifications', 'Settings',
  ], { required: true, other: true, help: 'Select all that apply.' });
  addYesNo_(ctx, 'Do you require additional staff accounts in the future?', {
    help: 'Example: separate logins for an order-packing staff member or a store manager.',
  });
  addYesNo_(ctx, 'Should admin be able to manage customer information?');
  addYesNo_(ctx, 'Should admin be able to export customer records?');
}

// --------------------------------------------------------------- SECTION 17 --
function buildSection17_Reports(ctx) {
  addSection_(ctx, 'S17', '📊 Section 17 of 20 — Reports & Analytics',
    'Choose the reports you want in the Super Admin Panel.');

  addCheckbox_(ctx, 'Required Reports', [
    'Daily Sales Report', 'Weekly Sales Report', 'Monthly Sales Report', 'Profit Report',
    'Product Sales Report', 'Stock Report', 'Low Stock Report', 'Customer Report', 'Order Report',
  ], { help: 'Select all that apply.' });
  addCheckbox_(ctx, 'Report Export Formats', ['PDF', 'Excel'], { help: 'Select all that apply.' });
  addBranchQuestion_(ctx, 'Do you require automatic report generation?', 'S18', {
    required: true,
    help: 'Automatic = reports are generated on a schedule without clicking anything. ' +
      'If "Yes", the next page asks for the schedule.',
  });

  // ---- 17A ----
  addSection_(ctx, 'S17A', '📊 17A — Automatic Report Settings', '');
  addCheckbox_(ctx, 'Report Frequency', ['Daily', 'Weekly', 'Monthly'], { help: 'Select all that apply.' });
  addYesNo_(ctx, 'Do you want reports shared through email?');
  addShortText_(ctx, 'Email Address to Receive Reports', {
    validation: validationEmail_(),
    help: 'Leave blank to use the Official Email Address from Section 2.',
  });
}

// --------------------------------------------------------------- SECTION 18 --
function buildSection18_Payment(ctx) {
  addSection_(ctx, 'S18', '💳 Section 18 of 20 — Payment Settings',
    'Choose how customers will pay on your website.');

  addHeader_(ctx, '🔒 Important Security Notice',
    'Please DO NOT enter your Razorpay Key Secret, API keys, bank passwords, OTPs, UPI PINs or any other ' +
    'confidential credentials anywhere in this form.\n' +
    'Payment credentials will be configured securely during deployment.');

  addMultipleChoice_(ctx, 'Preferred Payment Gateway', ['Razorpay', 'Not Decided'], {
    required: true,
    other: true,
    help: 'Use "Other" to type a different gateway (e.g. PhonePe, Cashfree, PayU).',
  });
  addCheckbox_(ctx, 'Payment Methods to Accept', [
    'UPI', 'Credit Card', 'Debit Card', 'Net Banking', 'Wallets', 'Cash on Delivery (COD)',
  ], { required: true, help: 'Select all that apply.' });
  addYesNo_(ctx, 'Will you provide payment gateway configuration during deployment?', {
    help: 'You will NOT be asked to type any keys in this form. Configuration happens securely at deployment time.',
  });
  addBranchQuestion_(ctx, 'Do you already have a Razorpay Business Account?', 'S19', {
    required: true,
    help: 'If "Yes", the next page asks a few account-readiness questions (no passwords or keys).',
  });

  // ---- 18A ----
  addSection_(ctx, 'S18A', '💳 18A — Razorpay Account Readiness',
    '🔒 Reminder: do not share Key Secret, passwords or OTPs here.');
  addMultipleChoice_(ctx, 'Razorpay Account Activation / KYC Status', [
    'Fully activated (KYC completed)', 'KYC submitted – approval pending', 'KYC not started', 'Not sure',
  ], { required: true });
  addYesNo_(ctx, 'Is the Razorpay account registered under the same business name entered in Section 1?', {
    extraChoices: ['Not sure'],
  });
  addMultipleChoice_(ctx, 'How should the Razorpay keys be configured during deployment?', [
    'I will enter the keys myself in the Super Admin Panel',
    'I will configure them together with the developer during a live/secure session',
    'Need guidance',
  ], { help: 'Never send keys by email, WhatsApp or this form.' });
}

// --------------------------------------------------------------- SECTION 19 --
function buildSection19_Additional(ctx) {
  addSection_(ctx, 'S19', '➕ Section 19 of 20 — Additional Requirements',
    'Anything else we should know before we start building your website?');

  addParagraph_(ctx, 'Additional Features', {
    help: 'Example: gift wrapping option, bulk / wholesale order enquiry, size recommendation, blog.',
  });
  addParagraph_(ctx, 'Special Instructions', {});
  addShortText_(ctx, 'Reference Websites', {
    help: 'Websites whose look or features you like. Separate multiple links with commas.',
  });
  addDate_(ctx, 'Preferred Website Launch Date', {
    help: 'Optional. Your target date for the website to go live.',
  });
  addParagraph_(ctx, 'Any other information', {});
}

// --------------------------------------------------------------- SECTION 20 --
function buildSection20_Confirmation(ctx) {
  addSection_(ctx, 'S20', '✅ Section 20 of 20 — Final Confirmation',
    'Please review your answers using the "Back" button if needed, then confirm and submit.');

  addShortText_(ctx, 'Name of the Person Submitting this Form', { required: true });
  addShortText_(ctx, 'Designation / Role', { help: 'Example: Owner, Managing Director, Manager' });
  addDate_(ctx, 'Submission Date', { required: true });
  addCheckbox_(ctx, 'Declaration', [
    'I confirm that the information provided is correct and can be used for configuring the EMERME INDIA ' +
    'E-Commerce Website and Super Admin Panel.',
  ], { required: true });
}

/* ============================================================================
 *  4. FORM SETTINGS, PUBLISHING
 * ========================================================================== */
function configureFormSettings_(form) {
  form.setDescription(
    'Welcome to EMERME INDIA Website Setup!\n\n' +
    'Please complete this form to help us understand your business requirements and configure your ' +
    'Clothing & Garments E-Commerce Website and Super Admin Management Panel.\n\n' +
    'This form collects your business information, product categories, size and color configurations, ' +
    'pricing rules, stock management preferences, promotional requirements, shipping details, and website features.\n\n' +
    'IMPORTANT: Individual products, product images, prices, and stock quantities will be added later through ' +
    'the Super Admin Panel.\n\n' +
    '⏱️ Estimated time: 15–20 minutes. Questions marked * are required.'
  );
  form.setConfirmationMessage(CONFIG.CONFIRMATION_MESSAGE);
  form.setProgressBar(CONFIG.SHOW_PROGRESS_BAR);
  form.setAllowResponseEdits(CONFIG.ALLOW_RESPONSE_EDITS);
  form.setShuffleQuestions(false);
  form.setShowLinkToRespondAgain(false);
  form.setPublishingSummary(false);
  logStep_('SETTINGS', 'Description, confirmation message and behaviour configured');
}

function publishForm_(form) {
  // Newer Google Forms builds expose setPublished(); older ones publish automatically.
  try {
    if (typeof form.setPublished === 'function') {
      form.setPublished(true);
      logStep_('PUBLISH', 'Form published');
    }
  } catch (e) {
    console.warn('⚠️ Could not call setPublished(): ' + e.message + ' – publish manually from the form editor if needed.');
  }
  try {
    form.setAcceptingResponses(true);
  } catch (e) {
    console.warn('⚠️ Could not enable "Accepting responses": ' + e.message);
  }
}

/* ============================================================================
 *  5. QUESTION HELPERS (reusable)
 * ========================================================================== */
function registerTitle_(ctx, title) {
  if (ctx.titles[title]) {
    throw new Error('Duplicate question title detected: "' + title + '"');
  }
  ctx.titles[title] = true;
  ctx.counts[ctx.currentSection] = (ctx.counts[ctx.currentSection] || 0) + 1;
  ctx.total++;
}

function applyCommon_(item, opts) {
  opts = opts || {};
  if (opts.help) item.setHelpText(opts.help);
  item.setRequired(!!opts.required);
  return item;
}

function addShortText_(ctx, title, opts) {
  opts = opts || {};
  registerTitle_(ctx, title);
  const item = ctx.form.addTextItem().setTitle(title);
  applyCommon_(item, opts);
  if (opts.validation) item.setValidation(opts.validation);
  return item;
}

function addParagraph_(ctx, title, opts) {
  registerTitle_(ctx, title);
  const item = ctx.form.addParagraphTextItem().setTitle(title);
  return applyCommon_(item, opts);
}

function addMultipleChoice_(ctx, title, choices, opts) {
  opts = opts || {};
  registerTitle_(ctx, title);
  const item = ctx.form.addMultipleChoiceItem().setTitle(title).setChoiceValues(choices);
  if (opts.other) item.showOtherOption(true);
  return applyCommon_(item, opts);
}

function addYesNo_(ctx, title, opts) {
  opts = opts || {};
  const choices = YES_NO.concat(opts.extraChoices || []);
  return addMultipleChoice_(ctx, title, choices, opts);
}

function addCheckbox_(ctx, title, choices, opts) {
  opts = opts || {};
  registerTitle_(ctx, title);
  const item = ctx.form.addCheckboxItem().setTitle(title).setChoiceValues(choices);
  if (opts.other) item.showOtherOption(true);
  return applyCommon_(item, opts);
}

function addDropdown_(ctx, title, choices, opts) {
  registerTitle_(ctx, title);
  const item = ctx.form.addListItem().setTitle(title).setChoiceValues(choices);
  return applyCommon_(item, opts);
}

function addDate_(ctx, title, opts) {
  registerTitle_(ctx, title);
  const item = ctx.form.addDateItem().setTitle(title).setIncludesYear(true);
  return applyCommon_(item, opts);
}

function addHeader_(ctx, title, help) {
  const item = ctx.form.addSectionHeaderItem().setTitle(title);
  if (help) item.setHelpText(help);
  return item;
}

/**
 * Adds a page break (Google Forms "section") and registers it under `key`
 * so branch questions can jump to it.
 */
function addSection_(ctx, key, title, help) {
  if (ctx.pages[key]) throw new Error('Duplicate section key: ' + key);
  const page = ctx.form.addPageBreakItem().setTitle(title);
  if (help) page.setHelpText(help);
  ctx.pages[key] = page;
  // Log label, e.g. "02 Business Contact Details" or "3A Subcategory Details"
  ctx.currentSection = key.replace(/^S/, '').padStart(2, '0') + ' ' + title.split('— ').pop();
  return page;
}

/**
 * Yes/No question that controls navigation:
 *   Yes → continue to the next section (the conditional sub-section)
 *   No  → jump to the section registered as `noTargetKey`
 * Navigation is attached later by resolveBranches_() because the target page
 * does not exist yet when the question is created.
 * Conditional sub-sections only contain questions that are irrelevant when
 * the answer is "No", so no required question can be skipped by mistake.
 */
function addBranchQuestion_(ctx, title, noTargetKey, opts) {
  const item = addMultipleChoice_(ctx, title, YES_NO, opts);
  ctx.branches.push({ item: item, title: title, noTargetKey: noTargetKey });
  return item;
}

function resolveBranches_(ctx) {
  ctx.branches.forEach(function (b) {
    const target = ctx.pages[b.noTargetKey];
    if (!target) throw new Error('Branch target "' + b.noTargetKey + '" not found for "' + b.title + '"');
    b.item.setChoices([
      b.item.createChoice('Yes', FormApp.PageNavigationType.CONTINUE),
      b.item.createChoice('No', target),
    ]);
    console.log('   ↪ "' + b.title + '"  Yes → next section | No → ' + target.getTitle());
  });
  logStep_('BRANCHING', ctx.branches.length + ' conditional branches configured');
}

/* ============================================================================
 *  6. VALIDATION HELPERS
 * ========================================================================== */
function validationEmail_() {
  return FormApp.createTextValidation()
    .setHelpText('Please enter a valid email address, e.g. support@yourbrand.com')
    .requireTextIsEmail()
    .build();
}

function validationUrl_() {
  return FormApp.createTextValidation()
    .setHelpText('Please enter a full link starting with https://')
    .requireTextIsUrl()
    .build();
}

function validationPhone_() {
  // Accepts digits, spaces, hyphens and an optional leading "+" (10–18 characters).
  return FormApp.createTextValidation()
    .setHelpText('Please enter a valid phone number, e.g. +91 98765 43210')
    .requireTextMatchesPattern('^\\+?[0-9][0-9 \\-]{8,16}[0-9]$')
    .build();
}

function validationWholeNumber_() {
  return FormApp.createTextValidation()
    .setHelpText('Please enter a whole number, e.g. 5')
    .requireTextMatchesPattern('^[0-9]{1,6}$')
    .build();
}

function validationAmount_() {
  return FormApp.createTextValidation()
    .setHelpText('Please enter an amount in numbers only, e.g. 999')
    .requireTextMatchesPattern('^[0-9]{1,8}(\\.[0-9]{1,2})?$')
    .build();
}

/* ============================================================================
 *  7. RESPONSE SPREADSHEET
 * ========================================================================== */
function createResponseSpreadsheet_(form) {
  const ss = SpreadsheetApp.create(CONFIG.SPREADSHEET_NAME);
  const defaultSheetId = ss.getSheets()[0].getSheetId();
  logStep_('SHEET', 'Created spreadsheet ' + ss.getId());

  form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());
  logStep_('SHEET', 'Form linked to spreadsheet');

  const fresh = SpreadsheetApp.openById(ss.getId());
  const responseSheet = waitForResponseSheet_(fresh);

  // Re-use the empty default sheet as the "Form Info" sheet
  const infoSheet = fresh.getSheets().filter(function (s) { return s.getSheetId() === defaultSheetId; })[0];
  if (infoSheet) infoSheet.setName(CONFIG.INFO_SHEET_NAME);

  if (responseSheet) {
    formatResponseSheet_(fresh, responseSheet);
  } else {
    console.warn('⚠️ Response sheet not visible yet – it will appear automatically. Formatting skipped.');
  }
  return fresh;
}

function waitForResponseSheet_(ss) {
  for (let attempt = 1; attempt <= 6; attempt++) {
    SpreadsheetApp.flush();
    const sheet = SpreadsheetApp.openById(ss.getId()).getSheets().filter(function (s) {
      return !!s.getFormUrl();
    })[0];
    if (sheet && sheet.getLastColumn() > 0) return sheet;
    Utilities.sleep(2000);
  }
  return null;
}

function formatResponseSheet_(ss, sheet) {
  // Cosmetic only – never touches response rows. Failures are logged, not fatal.
  try {
    sheet.setName(CONFIG.RESPONSE_SHEET_NAME); // renaming keeps the form link intact
    const lastCol = sheet.getLastColumn();
    sheet.setFrozenRows(1);
    sheet.setFrozenColumns(1);
    sheet.getRange(1, 1, 1, lastCol)
      .setFontWeight('bold')
      .setWrap(true)
      .setVerticalAlignment('middle')
      .setHorizontalAlignment('center');
    sheet.setRowHeight(1, 80);
    sheet.setColumnWidth(1, 170);
    if (lastCol > 1) sheet.setColumnWidths(2, lastCol - 1, 240);
    sheet.getRange(2, 1, Math.max(sheet.getMaxRows() - 1, 1), lastCol)
      .setWrap(true)
      .setVerticalAlignment('top');

    const banding = sheet.getRange(1, 1, sheet.getMaxRows(), lastCol)
      .applyRowBanding(SpreadsheetApp.BandingTheme.LIGHT_GREY, true, false);
    banding.setHeaderRowColor(CONFIG.HEADER_BG_COLOR)
      .setFirstRowColor(CONFIG.BAND_COLOR_1)
      .setSecondRowColor(CONFIG.BAND_COLOR_2);
    sheet.getRange(1, 1, 1, lastCol).setFontColor(CONFIG.HEADER_FONT_COLOR);

    ss.setActiveSheet(sheet);
    ss.moveActiveSheet(1);
    logStep_('SHEET', 'Response sheet formatted (' + lastCol + ' columns)');
  } catch (e) {
    console.warn('⚠️ Response sheet formatting skipped: ' + e.message);
  }
}

function writeInfoSheet_(ss, form, folders) {
  try {
    const sheet = ss.getSheetByName(CONFIG.INFO_SHEET_NAME) || ss.insertSheet(CONFIG.INFO_SHEET_NAME);
    sheet.clear();
    const rows = [
      ['EMERME INDIA – Website Setup Form: Key Links', ''],
      ['Form Title', form.getTitle()],
      ['Form Public URL (share with client)', form.getPublishedUrl()],
      ['Form Short URL', safeShortUrl_(form)],
      ['Form Edit URL (internal only)', form.getEditUrl()],
      ['Response Spreadsheet URL', ss.getUrl()],
      ['Project Folder URL', (folders && folders.folderUrl) || 'Not created'],
      ['Logo & Brand Assets Folder URL', (folders && folders.assetsUrl) || 'Not created'],
      ['Created On', Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd MMM yyyy, hh:mm a')],
      ['', ''],
      ['Notes', ''],
      ['•', 'Every submission is added automatically as a new row in the "' + CONFIG.RESPONSE_SHEET_NAME + '" sheet.'],
      ['•', 'Do not delete or rename columns in the response sheet – the form writes to them.'],
      ['•', 'Logo files are shared by the client via Drive link, email or WhatsApp (see Section 1 answers).'],
      ['•', 'Never collect payment credentials (Razorpay Key Secret, passwords, OTPs) through the form.'],
    ];
    sheet.getRange(1, 1, rows.length, 2).setValues(rows);
    sheet.getRange(1, 1, 1, 2).merge()
      .setFontWeight('bold').setFontSize(14)
      .setBackground(CONFIG.HEADER_BG_COLOR).setFontColor(CONFIG.HEADER_FONT_COLOR);
    sheet.getRange(2, 1, 8, 1).setFontWeight('bold');
    sheet.getRange(11, 1).setFontWeight('bold');
    sheet.setColumnWidth(1, 280);
    sheet.setColumnWidth(2, 700);
    sheet.getRange(1, 1, rows.length, 2).setWrap(true).setVerticalAlignment('middle');
    logStep_('SHEET', '"' + CONFIG.INFO_SHEET_NAME + '" sheet written');
  } catch (e) {
    console.warn('⚠️ Could not write the Form Info sheet: ' + e.message);
  }
}

/* ============================================================================
 *  8. DRIVE, PERSISTENCE, ROLLBACK
 * ========================================================================== */
function organizeInDrive_(form, ss) {
  if (!CONFIG.CREATE_PROJECT_FOLDER) return null;
  try {
    const folder = getOrCreateFolder_(DriveApp.getRootFolder(), CONFIG.PROJECT_FOLDER_NAME);
    DriveApp.getFileById(form.getId()).moveTo(folder);
    DriveApp.getFileById(ss.getId()).moveTo(folder);
    const assets = getOrCreateFolder_(folder, CONFIG.ASSETS_FOLDER_NAME);
    logStep_('DRIVE', 'Form and spreadsheet moved to "' + CONFIG.PROJECT_FOLDER_NAME + '"');
    return { folderUrl: folder.getUrl(), assetsUrl: assets.getUrl() };
  } catch (e) {
    console.warn('⚠️ Drive organisation skipped (files remain in My Drive): ' + e.message);
    return null;
  }
}

function getOrCreateFolder_(parent, name) {
  const it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}

function findFormsByTitle_(title) {
  const result = [];
  const files = DriveApp.getFilesByName(title);
  while (files.hasNext()) {
    const f = files.next();
    if (f.getMimeType() === MimeType.GOOGLE_FORMS && !f.isTrashed()) result.push(f);
  }
  return result;
}

function saveSetup_(form, ss, folders) {
  const props = PropertiesService.getScriptProperties();
  props.setProperties({
    [PROP_KEYS.FORM_ID]: form.getId(),
    [PROP_KEYS.SHEET_ID]: ss.getId(),
    [PROP_KEYS.FOLDER_URL]: (folders && folders.folderUrl) || '',
    [PROP_KEYS.ASSETS_URL]: (folders && folders.assetsUrl) || '',
    [PROP_KEYS.CREATED_AT]: new Date().toISOString(),
  });
  logStep_('SAVE', 'Form and spreadsheet IDs saved to Script Properties (duplicate protection)');
}

/** Returns the saved setup if the form still exists and is not in Trash, else null. */
function getSavedSetup_() {
  const props = PropertiesService.getScriptProperties();
  const formId = props.getProperty(PROP_KEYS.FORM_ID);
  if (!formId) return null;
  try {
    if (DriveApp.getFileById(formId).isTrashed()) return null;
    const form = FormApp.openById(formId);
    const sheetId = props.getProperty(PROP_KEYS.SHEET_ID);
    return {
      form: form,
      sheetUrl: sheetId ? SpreadsheetApp.openById(sheetId).getUrl() : '(not found)',
      folderUrl: props.getProperty(PROP_KEYS.FOLDER_URL),
      assetsUrl: props.getProperty(PROP_KEYS.ASSETS_URL),
    };
  } catch (e) {
    console.warn('Saved form ID found but the form could not be opened (' + e.message + '). A new one will be created.');
    return null;
  }
}

/** Moves files created during a FAILED run to Trash (recoverable for 30 days). */
function rollback_(created) {
  [created.formId, created.sheetId].forEach(function (id) {
    if (!id) return;
    try {
      DriveApp.getFileById(id).setTrashed(true);
      console.warn('   Rolled back: moved incomplete file ' + id + ' to Trash.');
    } catch (e) {
      console.warn('   Could not move ' + id + ' to Trash: ' + e.message);
    }
  });
}

/* ============================================================================
 *  9. LOGGING
 * ========================================================================== */
function logStep_(tag, message) {
  console.log('[' + tag + '] ' + message);
}

function safeShortUrl_(form) {
  try {
    return form.shortenFormUrl(form.getPublishedUrl());
  } catch (e) {
    return form.getPublishedUrl();
  }
}

function printLinks_(form, sheetUrl, folderUrl, assetsUrl) {
  console.log('==================================================================');
  console.log('FORM PUBLIC URL: ' + form.getPublishedUrl());
  console.log('FORM SHORT URL: ' + safeShortUrl_(form));
  console.log('FORM EDIT URL: ' + form.getEditUrl());
  console.log('RESPONSE SPREADSHEET URL: ' + sheetUrl);
  if (folderUrl) console.log('PROJECT FOLDER URL: ' + folderUrl);
  if (assetsUrl) console.log('LOGO & BRAND ASSETS FOLDER URL: ' + assetsUrl);
  console.log('==================================================================');
}

/* ============================================================================
 *  10. UTILITY FUNCTIONS (run manually from the editor)
 * ========================================================================== */

/** Prints the links of the form created earlier. */
function showEmermeIndiaFormLinks() {
  const setup = getSavedSetup_();
  if (!setup) {
    console.warn('No saved form found. Run createEmermeIndiaForm() first.');
    return;
  }
  printLinks_(setup.form, setup.sheetUrl, setup.folderUrl, setup.assetsUrl);
}

/**
 * Forgets the saved form/sheet IDs so the next createEmermeIndiaForm() run builds a
 * new form. It does NOT delete the form, the spreadsheet or any responses.
 * (If BLOCK_DUPLICATE_TITLE is true you must also trash/rename the old form.)
 */
function resetEmermeIndiaFormSetup() {
  const props = PropertiesService.getScriptProperties();
  Object.keys(PROP_KEYS).forEach(function (k) { props.deleteProperty(PROP_KEYS[k]); });
  console.log('Saved IDs cleared. Existing files and responses were NOT deleted.');
}

/** Automated structure check – run after createEmermeIndiaForm(). */
function testEmermeIndiaFormStructure() {
  const setup = getSavedSetup_();
  if (!setup) {
    console.error('FAIL: no saved form. Run createEmermeIndiaForm() first.');
    return;
  }
  const form = setup.form;
  const items = form.getItems();
  const typeCounts = {};
  const required = [];
  const branches = [];
  const pageTitles = [];
  let passed = 0;
  let failed = 0;

  items.forEach(function (item) {
    const type = String(item.getType());
    typeCounts[type] = (typeCounts[type] || 0) + 1;
    const typed = asTypedItem_(item);
    if (typed && typeof typed.isRequired === 'function' && typed.isRequired()) required.push(item.getTitle());
    if (item.getType() === FormApp.ItemType.PAGE_BREAK) pageTitles.push(item.getTitle());
    if (item.getType() === FormApp.ItemType.MULTIPLE_CHOICE) {
      const jumps = [];
      item.asMultipleChoiceItem().getChoices().forEach(function (c) {
        let page = null;
        try { page = c.getGotoPage(); } catch (e) { page = null; }
        if (page) jumps.push(c.getValue() + ' → ' + page.getTitle());
      });
      if (jumps.length) branches.push(item.getTitle() + '  [' + jumps.join(', ') + ']');
    }
  });

  function check(label, ok, detail) {
    if (ok) { passed++; console.log('✅ PASS  ' + label); }
    else { failed++; console.error('❌ FAIL  ' + label + (detail ? '  → ' + detail : '')); }
  }

  check('Form title', form.getTitle() === CONFIG.FORM_TITLE, form.getTitle());
  check('Page breaks = ' + EXPECTED.PAGE_BREAKS, pageTitles.length === EXPECTED.PAGE_BREAKS, 'found ' + pageTitles.length);
  check('Branch questions = ' + EXPECTED.BRANCH_QUESTIONS, branches.length === EXPECTED.BRANCH_QUESTIONS, 'found ' + branches.length);
  for (let n = 2; n <= 20; n++) {
    const tag = 'Section ' + n + ' of 20';
    check(tag + ' exists', pageTitles.some(function (t) { return t.indexOf(tag) !== -1; }));
  }
  ['Business / Company Name', 'Official Business Phone Number', 'Official Email Address',
    'Complete Business Address', 'Declaration'].forEach(function (t) {
    check('"' + t + '" is required', required.indexOf(t) !== -1);
  });
  ['Terms & Conditions', 'Privacy Policy', 'Shipping Policy', 'Cancellation Policy', 'Return & Refund Policy']
    .forEach(function (t) { check('"' + t + '" is optional', required.indexOf(t) === -1); });

  let destOk = false;
  try { destOk = form.getDestinationType() === FormApp.DestinationType.SPREADSHEET && !!form.getDestinationId(); } catch (e) { /* ignore */ }
  check('Responses linked to spreadsheet', destOk);
  check('Accepting responses', form.isAcceptingResponses());

  console.log('------------------------------------------------------------------');
  console.log('Item types: ' + JSON.stringify(typeCounts));
  console.log('Required questions (' + required.length + '): ' + required.join(' | '));
  console.log('Branches:\n   ' + branches.join('\n   '));
  console.log('------------------------------------------------------------------');
  console.log('RESULT: ' + passed + ' passed, ' + failed + ' failed');
}

function asTypedItem_(item) {
  const T = FormApp.ItemType;
  switch (item.getType()) {
    case T.TEXT: return item.asTextItem();
    case T.PARAGRAPH_TEXT: return item.asParagraphTextItem();
    case T.MULTIPLE_CHOICE: return item.asMultipleChoiceItem();
    case T.CHECKBOX: return item.asCheckboxItem();
    case T.LIST: return item.asListItem();
    case T.DATE: return item.asDateItem();
    default: return null;
  }
}
