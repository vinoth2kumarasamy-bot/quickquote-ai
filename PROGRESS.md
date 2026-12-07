# Progress

Stack decision: offline-first installable web app (plain JavaScript, no framework), later wrapped as an Android APK. Not Flutter (the build environment cannot download it).

## Done (Milestone 1)
- Exact-decimal calculation engine: quantity, rate, discount before tax, GST 0/5/12/18/28, CGST/SGST/IGST, tax-inclusive prices, round-off, Indian number format, amount in words. 14 automated tests pass.
- App shell: bottom navigation, brand colours, installable (manifest), offline cache (service worker).
- Create screen: working multi-item calculator with live totals and input validation (checked in headless Chrome).

## Pending
- M2: save quotations on the phone (IndexedDB), edit, duplicate, delete, status.
- M3: customers and item catalogue. M4: business profile. M5: PDF templates + WhatsApp share.
- M6: dashboard, reports, backup/restore. M7: Android APK build. M8+: optional AI, voice, photo.

## Not yet verified
- GitHub Pages workflow and service-worker offline behaviour have not been run on a real phone.
- Dark mode, app lock, multi-currency, payment tracker: not started.
