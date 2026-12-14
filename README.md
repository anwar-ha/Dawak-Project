# Dawak Project

This repository organizes the supplied Dawak mobile-app files into a chronological, content-checked development history. The milestone numbers are editorial labels for this archive; they are not claims about version numbers embedded in the original app.

## Project layout

- `Mobile-App/versions/` contains the selected, non-duplicate source milestones, their editable MIT App Inventor `.aia` projects where available, web assets, and per-version source records.
- `Arduino-ESP32/` is reserved for the firmware and hardware work. It intentionally contains no firmware until those files are provided.
- `CHANGELOG.md` summarizes the verified changes between milestones.

## Version history

| Archive milestone | Main change |
| --- | --- |
| `0.1.0` | Initial speech-recognition screen and controls |
| `0.2.0` | Separate recognized-text display |
| `0.3.0` | Early medication-form prototype |
| `0.4.0` | Expanded native interface with image assets |
| `0.5.0` | Further-developed native dispenser interface |
| `0.6.0` | WebViewer-based interface with a native speech bridge |
| `0.7.0` | Separate transcript and extracted-schedule confirmations |
| `0.7.1` | Editable medicine/time review, suggestions, and local schedule contract |
| `0.7.2` | Recovery for malformed saved schedule JSON |
| `0.7.3` | Stacked review cards, 24-hour editing, and Android WebViewer storage fallback |
| `1.0.0` | December Dawak test package with expanded catalogue, local schedule views, and optional Firebase UI |

See [CHANGELOG.md](CHANGELOG.md) for the details and limitations of each stage.

## Important implementation boundaries

- The December package contains web assets and test files, not a final importable `.aia` project. The latest supplied editable App Inventor project is the `0.7.3` milestone.
- The December APK was supplied separately and is not included in this source archive. APKs are generated release artifacts, not editable source. The supplied APK was produced by replacing assets in an existing APK rather than compiling the December package as a new App Inventor project.
- Firebase project values and the writer UID found in the December source package have been replaced with placeholders in this public-ready copy. Configure and review access rules separately before enabling a real connection.
- Parser/UI checks and local schedule creation do not establish clinical correctness, physical Android microphone behavior, Firebase authorization, ESP32 communication, or dispensing. See the version notes for the original test scope.
- No signing keystore, APK, `.env`, or Firebase credential is included in this tree.

## Importing an App Inventor milestone

Import a milestone's `.aia` file into MIT App Inventor. For the WebViewer milestones, keep the corresponding HTML, parser, and catalogue assets together with the project assets as described by that milestone's README.

