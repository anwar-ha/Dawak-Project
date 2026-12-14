# DAWAK Mobile Application & Schedule Parser

This directory contains the Android application package, development milestones, rule-based schedule parser, and offline medicine catalogue for the **DAWAK** medication dispenser.

---

## Folder Contents

```text
Mobile-App/
├── versions/              # Development milestones from v0.1.0 to v1.0.0
│   ├── v0.1.0 – v0.5.0/   # Native MIT App Inventor prototypes (.aia)
│   ├── v0.6.0 – v0.7.3/   # Hybrid App Inventor + WebViewer milestones (.aia + web assets)
│   └── v1.0.0/            # Final web/UI build, 1,783-label medicine catalogue, and parser scripts
├── DAWAK-final.apk        # Final installable Android application package
└── README.md              # Mobile application documentation (this file)
```

---

## Core Features

1. **Voice & Text Input:** Uses the Android speech recognition bridge (with manual text fallback) to capture medication instructions.
2. **Two-Stage Confirmation Workflow:**
   - **Stage 1 (Transcript Review):** Allows the patient to inspect and edit the recognized text before parsing.
   - **Stage 2 (Schedule Review):** Displays extracted medicine names, normalized 24-hour times (`HH:MM`), and available dispenser compartments (`1–4`) for explicit confirmation prior to saving.
3. **Rule-Based Schedule Extraction:**
   - Matches medicine names against a bundled offline dictionary of **1,783 labels** with fuzzy spelling suggestions and custom package-verified label registration.
   - Extracts explicit daily clock times (`8 AM` → `08:00`, `8 PM` → `20:00`) and flags ambiguous phrases (e.g., *"twice a day"*, *"after meals"*) for manual user review.
4. **Daily Timeline & Family Monitor:**
   - Tracks upcoming daily doses locally on the phone with consent-gated snapshot sharing.
   - Provides a separate read-only **Family Monitor** view bound to Firebase RTDB with stale-heartbeat detection (`> 180 s`).

---

## Version History

| Milestone | Description |
| :--- | :--- |
| `0.1.0` | Initial speech-recognition screen and basic microphone controls |
| `0.2.0` | Separate recognized-text display label |
| `0.3.0` | Early medication-entry form prototype |
| `0.4.0` | Expanded native interface with compartment visual assets |
| `0.5.0` | Enhanced native dispenser interface |
| `0.6.0` | WebViewer-based interface connected to a native Android speech bridge |
| `0.7.0` | Separated transcript verification from extracted-schedule confirmation |
| `0.7.1` | Editable medicine/time review cards, spelling suggestions, and unified JSON contract |
| `0.7.2` | Error recovery for malformed local schedule JSON |
| `0.7.3` | Stacked review cards, 24-hour time editing, and Android WebViewer storage fallback |
| `1.0.0` | Full release build with 1,783-label offline catalogue, custom name registration, daily timeline, and Firebase family monitor |

---

## How to Use & Run

### Option A: Install on an Android Phone
1. Download **`DAWAK-final.apk`** from this folder onto your Android phone.
2. Tap the file to install it (enable **Install from unknown sources** in your phone settings if requested).
3. Launch **DAWAK** to test voice/text entry, schedule review, and local compartment tracking.

### Option B: Edit Source Milestones in MIT App Inventor (`v0.1.0` – `v0.7.3`)
1. Go to [MIT App Inventor](https://appinventor.mit.edu/) and sign in.
2. Click **Projects → Import project (.aia) from my computer**.
3. Select the `.aia` file from the desired milestone folder inside `versions/`.
4. For milestones `0.6.0` through `0.7.3`, keep the associated HTML, JavaScript parser, and medicine list files bundled in the App Inventor **Assets** panel.

### Option C: Preview the Web UI & Parser Locally (`v1.0.0`)
1. Open the `versions/v1.0.0/` folder on your computer.
2. Open the main HTML interface file in any modern web browser (Chrome, Edge, or Firefox) to test typed instructions, dictionary matching, and schedule preview cards locally without an Android device.