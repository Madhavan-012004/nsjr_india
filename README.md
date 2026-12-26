# EMERME INDIA – E-Commerce Website Setup & Configuration Form

This guide covers the Google Apps Script in [Code.gs](Code.gs). Running it builds the client requirement form and its linked response spreadsheet automatically.

## What gets created

| Item | Name |
|---|---|
| Google Form | EMERME INDIA – E-Commerce Website Setup & Configuration Form |
| Response spreadsheet | EMERME INDIA – Client Requirements Responses (sheets: `Client Responses`, `Form Info`) |
| Drive folder (optional) | EMERME INDIA – Website Setup → contains the form, the sheet and a `Client Logo & Brand Assets` subfolder |

The form has 20 main sections, 9 conditional sub-sections and 108 questions (33 required).

## Deployment steps

1. Open https://script.google.com/ while signed in to the Google account that should own the form.
2. Click **New project**. Rename it to something like `EMERME INDIA Form Builder`.
3. Delete the sample code in `Code.gs` and paste the entire contents of [Code.gs](Code.gs).
4. Click **Save** (💾 or Ctrl/Cmd + S).
5. In the function dropdown on the toolbar, select **createEmermeIndiaForm**.
6. Click **Run**.
7. Authorize: **Review permissions** → choose your account → **Advanced** → **Go to EMERME INDIA Form Builder (unsafe)** → **Allow**. This warning appears for every personal script you write; the script only gets access to Forms, Sheets and Drive in your own account.
8. Open **Execution log** (it opens automatically at the bottom). The run takes about 1–3 minutes.
9. Copy the links printed at the end:
   ```
   FORM PUBLIC URL: ...
   FORM EDIT URL: ...
   RESPONSE SPREADSHEET URL: ...
   ```
   Send the client **only the FORM PUBLIC URL**. Keep the Edit URL internal.

Then run **testEmermeIndiaFormStructure** from the same dropdown. It should finish with `RESULT: N passed, 0 failed`.

### Utility functions

| Function | Purpose |
|---|---|
| `showEmermeIndiaFormLinks()` | Prints the saved links again. |
| `testEmermeIndiaFormStructure()` | Automated check of sections, branches, required fields and sheet link. |
| `resetEmermeIndiaFormSetup()` | Clears the saved IDs so the next run builds a new form. **It deletes nothing.** |

### Duplicate protection
- Running `createEmermeIndiaForm()` a second time creates nothing new. It just prints the existing links.
- If a form with the same title already exists in your Drive (for example, one created from a different script project), the script stops and lists it. To build a new copy anyway, move the old one to Trash or set `CONFIG.BLOCK_DUPLICATE_TITLE = false`.
- If a run fails partway through, the incomplete form and sheet are moved to Trash (recoverable for 30 days), so the next run starts clean.
- A script lock blocks two runs from going at the same time.

## Conditional navigation

Each sub-section only appears for a "Yes" answer, and each holds only questions that make no sense after a "No". A client can't skip a question that applies to them.

| Question (required) | Yes → | No → jumps to |
|---|---|---|
| Do you require Subcategories? (S3) | 3A Subcategory Details | Section 4 |
| Should Super Admin be able to add custom colors? (S5) | 5A Custom Color Details | Section 6 |
| Do you require Festival & Promotional Banners? (S10) | 10A Campaign & Hero Banner Configuration | Section 11 |
| Do you require a Coupon System? (S11) | 11A Coupon Configuration | Section 12 |
| Do you already use a Courier Partner? (S12) | 12A Courier Partner Details | Section 13 |
| Do you accept Returns? (S13) | 13A Return Details → 13B | 13B Exchange & Refund |
| Do you require automatic report generation? (S17) | 17A Automatic Report Settings | Section 18 |
| Do you already have a Razorpay Business Account? (S18) | 18A Razorpay Account Readiness | Section 19 |

## Logo upload: what is and isn't possible

**Apps Script cannot create File-upload questions.** `FormApp` has no `addFileUploadItem()` method. File-upload questions also force every respondent to sign in with a Google account. So the script does this instead:

1. **"How will you share your Company Logo?"** (required): Google Drive link / email / WhatsApp / design assistance needed.
2. **"Company Logo – Google Drive / Download Link"** (URL-validated, with step-by-step help text).
3. A **`Client Logo & Brand Assets`** Drive folder. You can share it with the client with Editor access (Drive → right-click → Share) so they can drop files in directly.

**Optional: add a native File-upload question by hand** (only if the client has a Google account):
1. Open the **FORM EDIT URL**.
2. Click the "Company Logo – Google Drive / Download Link" question → **⊕ Add question**. Change the type to **File upload** → **Continue**.
3. Allow specific types: **Image**. Set max files to 1 and size to 10 MB. Mark it required if you want.
4. Uploaded files go to a Drive folder that Google creates automatically.

## Recommended manual touches (optional)
- **Theme**: Apps Script can't set form themes. In the form editor, click 🎨 **Customize theme**, choose a purple/lavender color, and add a header image.
- **Response notifications**: in the form editor, go to **Responses** → ⋮ → **Get email notifications for new responses**.
- **Sign-in**: personal Gmail forms are open to anyone with the link by default. Leave it that way so the client doesn't need a Google account.

## Testing checklist

**Automated**
- [ ] `testEmermeIndiaFormStructure()` reports `0 failed`

**Structure (open the FORM EDIT URL)**
- [ ] Title and description match the brief
- [ ] Sections 1–20 are present with emojis; sub-sections 3A, 5A, 10A, 11A, 12A, 13A, 13B, 17A, 18A exist
- [ ] Every "Other" option shows a text box where expected (categories, colors, fabrics, patterns, campaigns, return period, gateway, features)
- [ ] Policy fields in Section 14 are optional and mention "Not Available – Assistance Required"
- [ ] There is no question asking for Razorpay Key Secret, passwords or OTPs

**Validation (open the FORM PUBLIC URL in an incognito window)**
- [ ] Phone field rejects `abc` and accepts `+91 98765 43210`
- [ ] Email field rejects `test@` and accepts `support@example.com`
- [ ] Instagram/Facebook/logo link fields reject `instagram` and accept `https://www.instagram.com/test`
- [ ] Low-stock field rejects `five` and accepts `5`; free-shipping field accepts `999`
- [ ] You can't submit without the Declaration checkbox

**Branching (submit 2 test responses)**
- [ ] Test A: answer **Yes** to all 8 branch questions → every sub-section appears
- [ ] Test B: answer **No** to all 8 → no sub-section appears, and Section 13B still appears
- [ ] The **Back** button returns to earlier sections without losing answers

**Spreadsheet**
- [ ] Both test responses appear in `Client Responses` with a timestamp and one column per question
- [ ] The header row is frozen, purple and wrapped; the `Form Info` sheet lists all links
- [ ] After testing, delete the two test rows from the sheet (or, in the form, go to **Responses** → ⋮ → **Delete all responses**) **before** sending the link to the client

**Hand-off**
- [ ] The form is accepting responses
- [ ] The client receives only the FORM PUBLIC URL
