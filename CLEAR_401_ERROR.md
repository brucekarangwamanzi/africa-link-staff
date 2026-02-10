# Fix the 401 Error in Console

## Quick Fix (30 seconds):

### Option 1: Clear from Browser Console
1. Open your browser at http://localhost:3000
2. Press `F12` or `Ctrl+Shift+I` (or `Cmd+Option+I` on Mac) to open Developer Tools
3. Go to the **Console** tab
4. Type this command and press Enter:
   ```javascript
   localStorage.clear(); location.reload();
   ```
5. Done! The page will reload and the 401 error won't appear anymore.

### Option 2: Use the Clear Storage Page
1. Go to: http://localhost:3000/clear-storage.html
2. Click the "Clear Storage & Reload" button
3. Done!

### Option 3: Manual Browser Settings
**Chrome/Edge:**
1. Press `F12` to open DevTools
2. Go to **Application** tab
3. Click **Local Storage** → http://localhost:3000
4. Right-click → Clear
5. Reload the page

**Firefox:**
1. Press `F12` to open DevTools
2. Go to **Storage** tab
3. Click **Local Storage** → http://localhost:3000
4. Right-click → "Delete All"
5. Reload the page

---

## Why This Happens:

The 401 error appears when there's an old/invalid authentication token stored in your browser from previous testing. Once cleared, it won't happen again unless you manually put an invalid token in localStorage.

## After Clearing:

Just login normally with:
- Email: admin@greenroadmotors.com
- Password: admin123

You won't see the 401 error anymore! ✅
