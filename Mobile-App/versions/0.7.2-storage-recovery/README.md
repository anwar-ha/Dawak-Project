# Medical Dispenser - Student 1 editable source (confirmation recovery)

## Project files

- `medical_reminder_v4_connected2_S1_confirmation_v3.aia` is the editable MIT App Inventor project.
- `dose-ui.html` is the WebViewer interface source.
- `student2-parser.js` is the browser-compatible local port of Student 2's conservative v5 parser.
- `medicine_catalog.json` is the bundled 1,200-name medicine vocabulary used by the parser.

Import the `.aia` into MIT App Inventor to edit the native screen, blocks, and assets. Keep the three WebViewer assets together under the project's `assets` folder. The parser loads the JSON vocabulary as a local bundled file; it does not call an API.

## App behavior

The interface retains the two patient-confirmation steps:

1. The patient reviews and confirms the recognized or typed instruction.
2. The patient reviews parsed medicine names and dose times in separate tabs, edits either field if needed, assigns an unused compartment to each medicine, and confirms the schedule.

The parser accepts common request wording before the medicine name (for example, "please give me", "add", and "take") without interpreting dose amounts. If a medicine spelling may be wrong, the app offers clickable catalogue suggestions; a suggestion is inserted into the editable instruction only after the patient selects it, and the corrected instruction must be confirmed and parsed again. No spelling or dose is silently changed.

The parser uses explicit daily clock times only, produces a versioned ESP32 device-contract JSON object, and stores the schedule and contract locally. Instructions needing clinical interpretation or containing unsupported dosing details are rejected or marked for review rather than guessed. Local confirmation does not transmit data to an ESP32, Firebase, or a server.

If a previous device-contract value is malformed or has an unsupported version, the app keeps the separately saved medicine list and lets the patient continue. After a valid second confirmation, it replaces the unreadable contract with a new valid JSON contract and reports whether the replacement was saved. It does not ask the patient to clear all saved medicines.

The App Inventor blocks bridge the native SpeechRecognizer result into the WebViewer. The device JSON preview can be copied for later firmware integration. Actual ESP32 transport, firmware acknowledgement, Firebase synchronization, and physical dispensing are not implemented or verified.

## Parser and contract

The parser implementation identifies itself as `student2_rule_based_offline_v5`. It expects a patient-confirmed instruction and returns a schedule only when it can safely parse supported daily clock times. It does not infer a missing AM/PM value or auto-correct a suspected medicine typo. Suggestions come from the bundled catalogue and require explicit selection. The parser does not interpret dosage amounts, meal instructions, conditional doses, intervals, durations, or non-daily schedules. Fields changed in the second review remain patient-entered values and are not clinically validated.

The device contract has this shape:

```json
{
  "version": 1,
  "doses": {
    "d1": {
      "medicine": "Panadol",
      "time": "20:00",
      "compartment": 1,
      "enabled": true
    }
  }
}
```

The JSON is a local integration artifact, not proof of ESP32 receipt. Confirm the final contract and the device communication protocol with the firmware team before implementing a transport.

## Build and update

1. Import `medical_reminder_v4_connected2_S1_confirmation_v3.aia` into MIT App Inventor.
2. Make changes to the screen, blocks, or bundled assets as required.
3. Keep `dose-ui.html`, `student2-parser.js`, and `medicine_catalog.json` synchronized with the project assets.
4. Build an APK from MIT App Inventor for a fresh native build.

`MedicalDispenser_Student1_OfflineParser_v3.apk` is updated by replacing the original APK's WebViewer HTML and bundled parser/catalog assets, then aligning and signing it; it was not freshly compiled from MIT App Inventor. It therefore retains the native blocks and Android resources from the original APK. It uses a different local development signing key from earlier releases, so Android may require uninstalling the previous build before installing. Never include a signing keystore in the source ZIP.

## Verification limits

Parser behavior was checked against the supplied Student 2 regression cases. Browser checks cover common request prefixes, explicit spelling suggestions and selection, separate editable medicine/time tabs, rejection of missing times, compartment validation, local JSON creation after the second confirmation, and recovery from malformed stored JSON while preserving existing medicine entries. These checks do not verify Android microphone capture on a physical phone, APK installation, ESP32 communication, Firebase writes, device acknowledgement, or physical medication dispensing. This app is a project prototype, not a medical decision system.
