DAWAK — UPDATED TEST BUILD

Original base.apk unchanged. Modified asset files only; AndroidManifest.xml,
classes.dex, classes2.dex, dawak-schedule.js and dawak-cloud-ui.js unchanged.

Features:
- 1,783 recognized catalog labels (1,200 original + 583 manually curated additions).
  Names only. This list is NOT a validated formulary or clinical prescribing database;
  additions require verification against an approved local medicine catalogue before use.
- Unknown medicine: explicit exact name and package confirmation, then persistent local
  save and manual re-parse. This does not add a schedule or send a dispenser command.
- Daily schedule: chronological local draft, next planned time and consent-based copy.
- Family monitor: separate in-memory Firebase auth session, read-only schedule listener.
  No real dispensing/taken status is available. An offline family snapshot is possible
  through consent-based Copy schedule (not a live update).

Family setup (Firebase administrator, NOT done by this patch):
1. Create a separate email/password user in the existing Firebase Auth project.
2. Record its UID and grant read-only access to devices/dispenser1/schedule for that UID.
3. Preserve existing writer and ESP32 access/validation rules; never allow a public read
   or grant family users writes at any ancestor or child. Review inherited .read/.write
   permissions, since a parent grant cannot be revoked by a child rule.
4. For example, append a specific UID condition to the EXISTING schedule .read expression:
   || (auth != null && auth.uid === 'AUTHORIZED_FAMILY_UID')
   Do not replace the rest of your rules with this fragment. Use rules simulator/emulator
   to verify the authorized caregiver can read but cannot write, an unrelated account
   cannot read or write, and the existing writer and device still work.
5. Sign in in the Family tab using the new account. Revoke its authorization when needed.

Installation:
The test APK has a newly generated APK Signature Scheme v2 certificate (Android 7+).
It cannot update an installation signed by the original certificate. Use a spare test
phone/emulator, or rebuild and sign these assets with the original developer's keystore.
Do NOT uninstall a production app with stored medication schedules without backup.
The private test signing key is not distributed; use your own original key for releases.

Validation:
Node parser tests passed for original known names, multiple schedules, invalid ambiguous
commands, duplicate times, unsupported relative dates, new names and exact JSON format.
Chromium UI harness with MOCK storage and Firebase passed custom save, reloading the
custom list, reviewed schedule, daily timeline, share, family sign-in/sign-out and no
JavaScript exceptions. This is not an Android WebView or physical ESP32 test.
APK ZIP CRCs, alignment, unchanged entry bytes and v2 cryptographic digest/signature
were checked programmatically. No Android installation, live Firebase access, or physical
dispensing was tested. Bench-test with inert dummy items, never patient medication, before
clinical use. This build is for prototype testing only.
