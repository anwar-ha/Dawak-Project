# DAWAK — Smart IoT Medication Dispenser

**Design and Implementation of a Cloud-Integrated, Voice-Recognition Four-Compartment Medication Dispenser**  
*Course: ECE 315 — Seminar and Project-Based Learning on ECE*  
*Egypt-Japan University of Science and Technology (E-JUST), Academic Year 2026/2027*

---

## System Overview

**DAWAK** is an integrated IoT medication dispenser designed to simplify daily medication scheduling and caregiver monitoring. The system connects an Android mobile application, a cloud synchronization layer, and an ESP32-based electromechanical dispenser:

1. **Patient Mobile Interface (`Mobile-App/`):** Captures spoken or typed medication instructions (e.g., *"Take Panadol at 8 AM and 8 PM"*), extracts medicine names and 24-hour dose times using an offline rule-based parser, and enforces a two-stage confirmation workflow before saving or publishing schedules.
2. **Cloud Synchronization (Firebase RTDB):** Stores versioned schedule snapshots (`version`, `doses`, `compartment`, `enabled`) with role-separated security rules for patient write access and read-only family monitoring.
3. **Embedded Controller & Hardware (`Arduino-ESP32/`):** Synchronizes the latest verified schedule to non-volatile storage (NVS) on an ESP32, tracks local time via a Real-Time Clock (RTC) module, triggers a five-minute pre-alert, and indexes a four-sector rotating lid (`0°`, `90°`, `180°`, `270°`) to expose the scheduled compartment.

---

## Repository Structure

```text
Dawak-Project/
├── Mobile-App/
│   ├── versions/          # Incremental app milestones (0.1.0 – 1.0.0), .aia projects, and web/parser assets
│   ├── DAWAK-final.apk    # Installable Android application release
│   └── README.md          # Detailed documentation for the mobile application and parser
├── Arduino-ESP32/         # Embedded ESP32 firmware, RTC scheduling logic, and Firebase sync code
├── CHANGELOG.md           # Chronological summary of changes across development milestones
└── README.md              # Main system documentation (this file)
```

---

## Quick Start

### 1. Mobile Application Setup
- **Android Installation:** Download `Mobile-App/DAWAK-final.apk` onto an Android device and install it to test voice/text schedule entry, local timeline tracking, and cloud synchronization.
- **Source & Parser Inspection:** Refer to [Mobile-App/README.md](Mobile-App/README.md) for instructions on importing `.aia` source files into MIT App Inventor or running the local web interface and schedule parser.

### 2. Embedded Firmware Setup (`Arduino-ESP32/`)
- Open the firmware sketch inside `Arduino-ESP32/` using the **Arduino IDE** (with the **ESP32 board package** installed).
- Install the required libraries: `RTClib`, `ArduinoJson`, and the Firebase ESP32 client library.
- Configure your Wi-Fi SSID/password and Firebase Realtime Database credentials before flashing the ESP32.

### 3. Firebase Configuration
Live project credentials and user UIDs have been replaced with placeholders for public repository safety. To connect a live Firebase instance:
1. Create a **Firebase Realtime Database** project and enable **Email/Password** or **Anonymous** authentication.
2. Update the Firebase URL, API key, and device path (`devices/dispenser1`) in both the mobile app settings and ESP32 firmware.
3. Apply RTDB security rules that enforce 24-hour `HH:MM` time formats, valid compartment indices (`1–4`), and read-only access for caregiver accounts.

---

## Project Team (Section ECE-3)

- **Students:** Marwan Bahy, Anwar Hassan Anwar, Yousef Mejahid, Omar Ashraf Farouk, Ahmad Mahmoud Ghannam, Yaseen Mohamed Sharaf
- **Project Advisor:** Prof. Adel B. Abdel-Rahman
- **Teaching Assistants:** Eng. Eyad Ossman, Eng. Raafat Mohammed

---

## Safety Disclaimer

DAWAK is developed as an academic engineering prototype for ECE 315 at E-JUST and is intended for demonstration and inert-load testing only. It must not be loaded with real medications for unsupervised clinical or personal use.