# 🦾 STA × AIO SignSpeaker – Smart Glove Gesture Recognition & Speech System

An advanced, edge-computing smart glove and real-time operational cockpit that translates sign language gestures into natural synthesized speech, LCD text displays, and digital sentences.

Developed under the strategic partnership of **STA (Smart Technology Academy)** × **AIO (Arab International Optronics)**.

---

## 📌 System Architecture

```text
 ┌──────────────────────────┐             ┌──────────────────────────┐
 │       Smart Glove        │             │      Wireless LCD        │
 │  ESP32 + MPU6050 (Gyro)  │             │   ESP32 + I2C 16x2 LCD   │
 │   + 5 Flex Sensors       │             │   (MQTT over Wi-Fi /     │
 └────────────┬─────────────┘             │    USB Serial fallback)  │
              │                           └─────────────▲────────────┘
              │ ESP-NOW or Wi-Fi (MQTT)                 │
              ▼                                         │
 ┌──────────────────────────────────────────────────────┴────────────┐
 │                Local Gateway & Processing Host                    │
 │                                                                   │
 │  • Aedes / Mosquitto MQTT Broker (port 1883)                     │
 │  • Node-RED Flow Engine (http://127.0.0.1:1880)                  │
 │      - Gesture Segmentation & Calibration                         │
 │      - Feature Extraction (Gyro 42, Flex 71, Dual 112 features)  │
 │      - k-NN Machine Learning Classifier                          │
 │      - Dual Speech Engine (Windows OneCore / Web Speech API)     │
 │                                                                   │
 │  • Operational Cockpit (http://127.0.0.1:1880/glove)              │
 │      - Live 3D Hand Model & Sensor Visualizers                    │
 │      - Hero Sentence Builder (Sentence Mode & Word Mode)          │
 │      - AI Model Training & Dataset Management                     │
 │      - Bilingual (Arabic RTL & English LTR) + Dark/Light Theme   │
 └───────────────────────────────────────────────────────────────────┘
```

---

## ✨ Key Features & Enhancements

### 1. 🌐 Modern UI & Bilingual Localization
- **STA × AIO Branding**: Official high-resolution logos integrated directly into a responsive single-line header.
- **Dark & Light Mode**: Complete theme toggle with smooth CSS transitions, glassmorphic styling, and persistent local storage.
- **Bilingual Interface (English & Arabic)**: Instant one-click toggle between English (`LTR`) and Arabic (`RTL`) across all dashboard cards, hints, badges, and status tables.

### 2. 💬 Hero Sentence Builder (Sentence Mode vs. Word Mode)
- **Sentence Mode**: Seamlessly chains multiple gestures (e.g. `Hi` → `I am` → `Mohamed`) into a complete sentence (`Hi I am Mohamed`).
- **Smart Pause Detection**: An animated progress bar tracks quiet duration; when you pause signing, the entire sentence is automatically spoken in one fluent statement.
- **Word Mode**: Traditional word-by-word instant speech and LCD feedback.
- **Mode Persistence**: Active mode (word/sentence) is persisted in output.json and re-applied on dashboard reconnect.
- **Manual Overrides**: Instant **"Speak Now"** and **"Clear"** controls.

### 3. 🎙️ Natural Youthful / Teenager Voice
- **Youthful Voice Formant**: Configured voice pitch (`1.35x`) and energetic speech pacing (`1.08x`) providing a modern teenager vocal tone.
- **Arabic Translation Engine**: Bi-directional gesture translation dictionary mapping English labels to proper Arabic speech (e.g. `Hi` → `مرحباً`, `I am` → `أنا`, `Thanks` → `شكراً`).
- **Resilient Dual-Layer TTS**: In-browser Web Speech synthesis with automatic fallback to Windows OneCore / SAPI via Node-RED.

### 4. 🗑️ Permanent Word & Model Deletion
- **Delete Words from Dashboard**: Select any word chip and click the inline delete badge (`×`) or the dedicated **"🗑️ Delete Word"** button.
- **Safe Two-Click Confirmation**: Inline buttons switch to an armed pulsing red confirmation state before permanent execution.
- **Full Backend Purge**: Deleting a word permanently removes its label, deletes all corresponding raw samples from `dataset.json`, and **automatically retrains the AI model without the deleted word** (eliminating ghost predictions).

### 7. Smart LCD Two-Line Sentence Display
- **formatLcdSentence()** in output.js: splits phrases longer than 16 chars at word boundary, sends as Line1|Line2 to firmware.
- **receiver.ino showResult()**: parses the pipe delimiter and calls lcdLines(l1, l2) for clean 2-row display.
- **lcdSent flag** now correctly reflects optLcd checkbox state.
- **testOutput** now passes confidence: 1.0.

### 5. 🎯 Selective Sensor Training Modes (Dual, Gyro Only, Flex Only)
Choose which physical sensors train the AI model:
- **Dual (Gyro + Flex)** *(Default)*: 112 features (wrist motion trajectory + 5 finger bend shapes). Best for full vocabulary with distinct hand shapes and motions.
- **Gyro Only**: 42 features (3-axis angular velocity, magnitudes, and movement shapes). Ideal for wrist-motion-driven signs or hardware without flex sensors.
- **Flex Only**: 71 features (per-finger start/end/min/max/mean/range + trajectory interpolation). Designed for static hand shapes, finger spelling, or gestures where wrist motion is minimal.
- **Dynamic Training Feedback**: The dashboard Train button and model badge dynamically adapt to the active mode with contextual hints in both languages.

### 6. 🖐️ Auto-Baseline Flex Calibration & Motion Triggering
- **Default Baseline Calibration**: Built-in fallback bounds (`DEF_STRAIGHT = [2890, 3760, ...]`, `DEF_BENT = [1500, 2300, ...]`) allow flex sensors to immediately calculate bend shapes without requiring prior manual calibration.
- **Sensitive Motion Segmentation**: Lowered movement thresholds (`flexStart: 0.08`, `flexEnd: 0.035`) ensure natural finger bending reliably triggers gestures.
- **Robust Forward-Fill Packaging**: Multi-frame gesture packaging guarantees 100% of recorded gestures preserve all 5 flex sensor columns.

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+)
- Node-RED (`npm install -g node-red`)
- Mosquitto or Aedes MQTT Broker (`npx aedes-cli` or local broker)

### 1. Launch MQTT Broker
```cmd
mqtt\start-broker.cmd
```
*Broker runs on `0.0.0.0:1883` with credentials defined in `mqtt/credentials.env`.*

### 2. Start Node-RED
```cmd
node-red
```
*Node-RED dashboard will be live at **http://127.0.0.1:1880/glove**.*

### 3. Connect Hardware or Simulator
Open the dashboard and select your data source in the **Connection** panel:
- **Wi-Fi glove (MQTT)**: Glove ESP32 streaming over Wi-Fi.
- **Receiver ESP32 (COMx)**: Plugged in via USB serial.
- **Simulator**: Synthetic gyro and flex gesture simulator for hardware-free testing.

---

## 🏋️ Training & Recognition Workflow

1. **Select / Add Words**:
   - Pick an existing word chip or enter a new label in **"Record training samples"**.
2. **Select Training Sensors Mode**:
   - In the **Model** panel, select **Dual (Gyro + Flex)**, **Gyro Only**, or **Flex Only**.
3. **Record Samples**:
   - Press **Start recording** (or tap **Space**).
   - Perform the sign, then pause briefly. Each gesture is saved automatically. Aim for 10–20 samples per word.
4. **Train Model**:
   - Click **Train model**. The backend extracts features, evaluates leave-one-out cross-validation accuracy, and generates a confusion matrix.
5. **Recognize**:
   - Switch to **Recognize Mode**. Perform signs and watch them appear on the LCD and speak aloud via the speaker.

---

## 📂 Project Directory Structure

```text
├── dashboard/
│   ├── index.html            # Main cockpit UI (Bilingual, Dark/Light, Sentence Mode)
│   ├── landing.html          # Product landing page
│   └── Images/               # Dashboard assets and banners
├── firmware/
│   ├── sender/               # ESP32 Glove firmware (MPU6050 + 5 Flex sensors -> ESP-NOW / MQTT)
│   ├── receiver/             # ESP32 Receiver firmware (I2C LCD display + USB serial / MQTT)
│   └── sender_esp8266/       # ESP8266 gyro-only version
├── node-red/
│   ├── flows.json            # Node-RED flow definitions (auto-generated)
│   ├── build-flows.js        # Flow compiler & auto-deploy script
│   └── functions/            # Modular flow scripts
│       ├── dataset-model.js  # k-NN AI classifier, training modes, and dataset management
│       ├── gesture-engine.js # Segmentation, flex motion thresholds & calibration
│       ├── output.js         # Prediction routing (word/sentence mode, smart 2-line LCD wrap)
│       ├── speaker.js        # Backend Windows OneCore / SAPI voice synthesizer
│       ├── serial-manager.js # Serial / Simulator / MQTT connection manager
│       ├── ui-router.js      # WebSocket dashboard command dispatcher
│       └── to-ui.js          # Event serializer for UI WebSockets
├── data/
│   ├── dataset.json          # Recorded gesture samples
│   ├── model.json            # Trained k-NN model vectors & normalization parameters
│   └── raw/                  # Raw per-session CSV glove sensor logs
│   └── settings.json         # Engine segmentation thresholds & calibration
├── Logos/                    # High-res STA and AIO partnership logos
├── mqtt/                     # Local broker configurations and launch scripts
├── GITHUB_CREDENTIALS.md     # Git remotes, SSH/HTTPS authentication guide
└── README.md                 # Complete project documentation
```

---

## 🔗 Repository Information

- **GitHub Repository:** [STA-AIO-SignSpeaker-project](https://github.com/mo7amedmaher28-byte/STA-AIO-SignSpeaker-project)
- **HTTPS Clone URL:** `https://github.com/mo7amedmaher28-byte/STA-AIO-SignSpeaker-project.git`
- **SSH Clone URL:** `git@github.com:mo7amedmaher28-byte/STA-AIO-SignSpeaker-project.git`
