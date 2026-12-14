# Medical Dispenser - Student 1 editable source (Android storage and review update)

## Project files

- `medical_reminder_v4_connected2_S1_confirmation_v4.aia` is the editable MIT App Inventor project.
- `dose-ui.html` is the WebViewer interface.
- `student2-parser.js` is the bundled offline parser.
- `medicine_catalog.json` is the local medicine vocabulary.
- `Student1_V4_Stacked_Review.png` shows the editable patient-review screen.
- `Student1_V4_Confirmed_Schedule.png` shows the confirmed schedule in the app interface; the JSON preview is hidden.

Import the `.aia` project into MIT App Inventor to edit its native screen, blocks, and assets. Keep the three app assets together in the project's `assets` folder. Parsing and vocabulary lookup are local; no API, server, Firebase, or ESP32 connection is used.

## Patient workflow

1. The patient speaks or types an instruction, edits the transcript if needed, and confirms it.
2. Student 2's offline parser extracts supported medicine names and explicit daily times. If a name may be misspelled, the patient can select a catalogue suggestion; nothing is silently corrected.
3. One vertically stacked review card per medicine presents its editable name, every editable dose time, and compartment choice together. The time fields use left-to-right text inputs in 24-hour `HH:MM` format. Arabic-Indic and Persian digits are converted to Western digits, and four-digit entries such as `2030` are formatted as `20:30`.
4. The patient reviews the fields and confirms again. Validation blocks missing/invalid times, duplicate names, duplicate compartments, and schedules outside the supported limits.

The generated versioned JSON is an integration artifact only. The current app does not transmit it to an ESP32, Firebase, or a server, and it does not validate prescriptions or dispense medicine.

## Android WebViewer storage

The app tests whether `localStorage` is usable before reading it. When it is unavailable, the WebViewer uses URL-encoded cookies scoped to the app's local `http://localhost` origin. These values are not sent to an external server. If both browser storage options are unavailable, the app still allows the current session to proceed using memory and explicitly warns that the schedule will not survive closing the app.

Malformed saved device JSON is recoverable: the app keeps the separate medicine list, reports the invalid contract, and replaces it after the patient confirms a new schedule.

## Parser and contract

The parser implementation identifies itself as `student2_rule_based_offline_v5`. It accepts supported request wording such as “please give me,” “add,” and “take,” but does not guess missing times or interpret doses, meal instructions, conditional doses, intervals, durations, or non-daily schedules. Catalogue suggestions require the patient's explicit selection and re-confirmation. Editing a parsed name or time is a patient action, not clinical validation.

The local JSON contract has this shape:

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

## Build and verification limits

The editable project can be imported and rebuilt with MIT App Inventor. `MedicalDispenser_Student1_OfflineParser_v4.apk` was produced by updating the WebViewer assets in the prior APK and re-signing it; it was not freshly compiled from MIT App Inventor. It retains the inherited native SpeechRecognizer bridge and has no new native TinyDB component.

Browser regression checks simulated `localStorage === null`, verified local-cookie persistence across reloads, exercised malformed-contract recovery, converted Arabic/Persian digits to Western `HH:MM`, and confirmed that the stacked review values are used to generate the local contract. A forced no-cookie/no-localStorage test also verified the explicit memory-only warning. These checks do not verify installation or runtime behavior on a physical Android phone, microphone recognition, ESP32/Firebase transport, device acknowledgement, or dispensing.
