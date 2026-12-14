# Development history

Milestones are ordered by the contents and supplied file metadata, not by trusting filenames alone. The `.aia` archives were compared by their screen definitions, blocks, assets, and checksums. Duplicate copies with unchanged application code were not treated as separate releases.

## `0.1.0` — Initial voice UI

The smallest supplied App Inventor prototype includes a microphone button, text box, and speech-recognition component. This is the initial interaction shell; it does not yet present a medication schedule.

## `0.2.0` — Recognized-text display

The screen shifts toward showing recognized speech with a dedicated label. This makes the transcript visible, but does not yet provide the later schedule parsing and review workflow.

## `0.3.0` — Early medication-form prototype

An intermediate native App Inventor screen adds more labels, a text input, and action controls. It is an early form/layout iteration, not the later connected HTML application.

## `0.4.0` — Expanded native UI

The larger October prototype adds a substantially fuller screen and image assets. A later archive with the same screen/block code and assets was treated as a duplicate snapshot rather than a new functional version.

## `0.5.0` — Refined native interface

The next native project retains its block logic while updating the screen definition and adding seven interface images, including buttons, a header, and a logo. This is the most complete selected native-only layout before the WebViewer transition.

## `0.6.0` — WebViewer interface

The connected project moves the primary interface into bundled `dose-ui.html`, hosted by an App Inventor WebViewer, while retaining the native SpeechRecognizer bridge. This establishes the HTML-based UI architecture. The selected connected2 project is the later archive; the earlier connected archive has a different project identity but no later HTML implementation.

## `0.7.0` — Two-stage patient confirmation

The interface separates confirmation of recognized/typed text from confirmation of the extracted medicine schedule. The local rule-based parser and bundled catalogue support schedule review; local confirmation does not send the schedule to Firebase or an ESP32.

## `0.7.1` — Editable schedule review

This revision makes parsed medicines and times editable in separate review tabs, offers explicit catalogue suggestions for possible spelling errors, and creates a local versioned device-contract JSON after the second confirmation. Suggested spellings are not silently applied.

## `0.7.2` — Stored-contract recovery

This revision adds recovery when a previously saved schedule contract is malformed or has an unsupported version. It preserves the separate medicine list and replaces the invalid contract only after a valid schedule is confirmed.

## `0.7.3` — Android WebViewer storage and review refinements

The review becomes a stacked card per medicine, with editable 24-hour dose times and compartment selection. Digit normalization and localStorage/cookie/memory fallbacks address Android WebViewer storage differences. Validation blocks invalid or conflicting schedules. The included documentation explicitly limits the feature to local preparation; it does not verify physical dispensing.

## `1.0.0` — Dawak final test package

The December package expands the local catalogue to 1,783 labels, adds an explicit custom-name flow, a local daily schedule view, and optional Firebase family-monitor UI. The test notes describe a modified-asset APK and report parser/browser-harness checks, not a fresh App Inventor build or a physical-device/ESP32 test. The supplied final ZIP has no `.aia` project.

Firebase project identifiers and the writer UID have been replaced with placeholders in this archive. The APK and private signing material were not copied into this source tree.

