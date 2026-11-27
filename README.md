# Thiranex LinkedIn Promoter Program — Campus Ambassador Registration

A mobile-friendly, single-folder web form for Campus Ambassador registration and rules acceptance, backed by Google Sheets, Google Drive, and Google Apps Script.

## Folder Contents

- `index.html` — Registration form & success screen
- `style.css` — Corporate responsive styling
- `script.js` — Client-side validation, signature pad, PDF download, and API call
- `Code.gs` — Google Apps Script backend (ID generation, Sheet logging, PDF generation, Drive storage)
- `logo.png` — Place your Thiranex logo image in this same folder
- `README.md` — Setup instructions

---

## Step-by-Step Setup

### 1. Create the Google Apps Script Project
1. Go to [script.google.com](https://script.google.com) and click **New project**.
2. Delete any default code in `Code.gs` and paste the entire contents of `Code.gs` from this folder.
3. *(Optional)* If you already have a Google Sheet and Drive folder, paste their IDs into `SPREADSHEET_ID` and `DRIVE_FOLDER_ID` at the top of `Code.gs`. Otherwise, leave them as `""` and `setup()` will create them automatically.
4. Click **Save** (`Ctrl+S`).

### 2. Run `setup()` Once to Grant Permissions
1. In the Apps Script toolbar, select `setup` from the function dropdown and click **Run**.
2. Click **Review permissions** → choose your Google account → click **Advanced** → **Go to ... (unsafe)** → **Allow**.
3. Open **Execution log** to see the created Spreadsheet URL and Drive Folder URL.

### 3. Deploy as a Web App
1. Click **Deploy** → **New deployment**.
2. Click the gear icon next to **Select type** and choose **Web app**.
3. Set:
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
4. Click **Deploy** and copy the **Web app URL** (ends in `/exec`).

### 4. Connect the Frontend
1. Open `script.js` in this folder.
2. Replace `PASTE_YOUR_WEB_APP_URL_HERE` on line 9 with your copied Web App URL:
   ```js
   const WEB_APP_URL = "https://script.google.com/macros/s/YOUR_ID/exec";
   ```
3. Place your `logo.png` file in this same folder.

### 5. Test Locally & Host for Free
- **Local test:** Double-click `index.html` to open it in your browser, fill out the form, sign, and submit. Verify that a row appears in the `Ambassadors` tab of your Google Sheet, a PDF is saved to your Google Drive folder, and the PDF downloads automatically.
- **Free hosting:**
  - **Netlify Drop:** Drag and drop this entire folder onto [app.netlify.com/drop](https://app.netlify.com/drop).
  - **GitHub Pages:** Push the contents of this single folder to a GitHub repository and enable **Settings → Pages**.

### 6. Redeploying After Editing `Code.gs`
Whenever you edit `Code.gs`, you must publish a **new version** for changes to take effect on the live Web App URL:
1. Click **Deploy** → **Manage deployments**.
2. Click the **Edit (pencil)** icon on your active deployment.
3. Under **Version**, select **New version**.
4. Click **Deploy**.
