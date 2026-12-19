# SignSpeaker: Comprehensive System Architecture & Codebase Technical Reference

---

## 1. Executive Summary & System Objectives

**SignSpeaker** is an integrated cyber-physical assistive technology platform designed to bridge the communication gap between sign language users and non-signers in real time. The system captures fine-grained hand kinematic telemetry (3-axis angular velocity and 5-finger flexure) from a sensor-instrumented smart glove, transmits this data via low-latency wireless protocols, executes dynamic gesture segmentation and machine learning classification, and synthesizes the detected vocabulary into both visual text (on a local 1602 LCD display) and synthesized speech (via laptop Text-to-Speech).

The platform is designed around dual operating paradigms:
1. **Edge-to-Cloud/Laptop Connected Mode**: Sensor telemetry streams via ESP-NOW to a receiver gateway or directly over Wi-Fi/MQTT to a Node-RED engine running on a local host. A k-Nearest Neighbors (k-NN) machine learning model classifies arbitrary multi-frame gestures and outputs real-time speech and UI analytics.
2. **Autonomous Standalone Edge Mode**: In the absence of an active host connection or heartbeat signal, the receiver ESP32 seamlessly falls back to local heuristic rule evaluation, rendering vocabulary directly on the 1602 LCD without requiring an external computer.

---

## 2. End-to-End System Architecture & Topologies

The system supports two primary physical network topologies and one autonomous fallback mode:

### 2.1 Topology A: ESP-NOW to USB-Serial Gateway (Default Low-Latency Mode)

```
+-----------------------------------------------------------------------------------+
|                              SMART GLOVE (SENDER ESP32)                           |
|  [MPU6050 (I2C)] + [5x Flex Sensors (ADC)] -> 40ms Sample Loop (25 Hz)             |
+-----------------------------------------------------------------------------------+
                                         |
                                         | ESP-NOW (2.4 GHz, Channel 1, Peer-to-Peer)
                                         v
+-----------------------------------------------------------------------------------+
|                             RECEIVER GATEWAY (ESP32)                              |
|  - Receives binary GestureData struct via OnDataRecv callback                     |
|  - Translates packet into ASCII Serial Stream: "D,time,gx,gy,gz,f1,f2,f3,f4,f5\n"|
|  - Manages I2C 1602 LCD display                                                   |
+-----------------------------------------------------------------------------------+
                                         |
                                         | USB Serial (115200 Baud, COM Port)
                                         v
+-----------------------------------------------------------------------------------+
|                            HOST LAPTOP (Node-RED Engine)                          |
|  - Serial Manager: Parses frames, emits 1Hz Heartbeat ("H\n")                     |
|  - Gesture Engine: Calibrates flex, computes motion energy, segments gestures     |
|  - Dataset & Model: k-NN Classifier, Leave-One-Out validation, Confusion Matrix   |
|  - Output Manager: Routes result word to LCD ("W,<word>\n") and Speaker           |
|  - Raw Logger: Continuously logs all incoming telemetry to daily CSV files        |
|  - UI Router & WebSocket Server: Feeds live telemetry to Web Dashboard            |
+-----------------------------------------------------------------------------------+
                     |                                         |
                     v                                         v
      +-----------------------------+           +------------------------------+
      |      HOST AUDIO SUBSYSTEM   |           |        WEB DASHBOARD         |
      | Windows SAPI / PowerShell   |           | http://127.0.0.1:1880/glove  |
      | Text-to-Speech Synthesizer  |           | Real-time charts, 3D hand,   |
      +-----------------------------+           | Training studio & Analytics  |
+------------------------------------------------------------------------------+
```

### 2.2 Topology B: Wireless Wi-Fi / MQTT Topology

```
+-----------------------------------------------------------------------------------+
|                              SMART GLOVE (SENDER ESP32)                           |
|  - Connects to Wi-Fi AP                                                           |
|  - Connects to Mosquitto MQTT Broker on Laptop:1883                               |
|  - Publishes: "D,time,gx,gy,gz,f1,f2,f3,f4,f5" -> signspeaker/glove/data         |
|  - Publishes LWT / Status -> signspeaker/glove/status                             |
+-----------------------------------------------------------------------------------+
                                         |
                                         | Wi-Fi (TCP / MQTT port 1883)
                                         v
+-----------------------------------------------------------------------------------+
|                        LOCAL MOSQUITTO MQTT BROKER (Host Laptop)                  |
|  - Authenticates clients via encrypted credentials (mqtt/passwd)                  |
|  - Manages persistence & message distribution                                     |
+-----------------------------------------------------------------------------------+
             |                                                  |
             | MQTT subscribe: signspeaker/glove/#              | MQTT publish:
             v                                                  | signspeaker/receiver/cmd
+---------------------------------------+                       v
|      HOST LAPTOP (Node-RED Engine)    |       +-----------------------------------+
|  - Subscribes to glove telemetry      |       |      RECEIVER LCD (ESP32)         |
|  - Executes gesture recognition       |       |  - Subscribes to receiver/cmd     |
|  - Publishes commands to LCD          |       |  - Renders "W,<word>" on LCD      |
+---------------------------------------+       +-----------------------------------+
```

### 2.3 Topology C: Standalone Autonomous Mode (Host Offline)

```
[ Glove ESP32 ] ---ESP-NOW---> [ Receiver ESP32 ] ---> [ I2C 1602 LCD ]
                                     |
                                     +-- Heartbeat Watchdog checks laptop "H"
                                     +-- If no "H" for > 3.0 seconds:
                                           Activates internal hardcoded rule engine:
                                           - Checks finger bend thresholds
                                           - Checks MPU6050 tilt/gyro levels
                                           - Renders recognized words directly on LCD!
```

---

## 3. Hardware Architecture & Circuit Pinout

### 3.1 Sender Glove (ESP32 NodeMCU / DevKit V1)

| Peripheral / Sensor | Signal / Function | ESP32 GPIO | Electrical Characteristic |
|---|---|---|---|
| **MPU-6050 IMU** | I2C SDA (Data) | **GPIO 21** | 3.3V, internal/external pull-up |
| **MPU-6050 IMU** | I2C SCL (Clock) | **GPIO 22** | 3.3V, 400 kHz I2C Fast Mode |
| **MPU-6050 IMU** | VCC / GND | 3.3V / GND | Power supply |
| **Thumb Flex Sensor** | Analog Voltage Divider | **GPIO 36 (ADC1_CH0 / VP)** | Input-only ADC, 10k-47k pull-down |
| **Index Flex Sensor** | Analog Voltage Divider | **GPIO 35 (ADC1_CH7)** | Input-only ADC, 10k-47k pull-down |
| **Middle Flex Sensor**| Analog Voltage Divider | **GPIO 34 (ADC1_CH6)** | Input-only ADC, 10k-47k pull-down |
| **Ring Flex Sensor**  | Analog Voltage Divider | **GPIO 33 (ADC1_CH5)** | ADC1 pin, 10k-47k pull-down |
| **Pinky Flex Sensor** | Analog Voltage Divider | **GPIO 32 (ADC1_CH4)** | ADC1 pin, 10k-47k pull-down |

> **Critical Design Note on ADC Selection**: All 5 flex sensors are deliberately mapped to **ADC1** pins (GPIO 32-36). This is required because **ADC2** pins cannot be read while the ESP32 Wi-Fi or ESP-NOW subsystem is active.

### 3.2 Receiver Gateway (ESP32)

| Peripheral / Interface | Signal / Function | ESP32 GPIO | Details |
|---|---|---|---|
| **1602 LCD with I2C Backpack** | I2C SDA | **GPIO 21** | Address typically `0x27` or `0x3F` |
| **1602 LCD with I2C Backpack** | I2C SCL | **GPIO 22** | 5V / 3.3V compatible bus |
| **USB-to-UART Bridge** | TXD (to Host RXD) | **GPIO 1 (TX0)** | 115200 Baud, 8-N-1 |
| **USB-to-UART Bridge** | RXD (from Host TXD) | **GPIO 3 (RX0)** | Receives host heartbeats and LCD commands |

### 3.3 ESP8266 Fallback Sender (`firmware/sender_esp8266`)

| Peripheral | Signal | ESP8266 Pin | Notes |
|---|---|---|---|
| **MPU-6050 IMU** | I2C SDA | **GPIO 4 (D2)** | 3.3V I2C bus |
| **MPU-6050 IMU** | I2C SCL | **GPIO 5 (D1)** | 3.3V I2C bus |
| **Flex Sensors** | N/A | Not supported | Gyro-only fallback configuration |

---

## 4. Embedded Firmware Implementation

### 4.1 Glove Firmware: `firmware/sender/sender.ino`

- **Sampling Loop**: Driven by a drift-free `millis()` timer running every `SEND_INTERVAL_MS = 40` (25 Hz) with `FLEX_OVERSAMPLE = 4` ADC averaging per packet.
- **MPU-6050 Acquisition**: Reads raw 16-bit angular velocity vectors via I2C register burst `0x43..0x48`, converting to integer angular velocity values $(gx, gy, gz)$.
- **ADC Filtering**: Reads 12-bit values $(0..4095)$ from all 5 analog flex channels.
- **ESP-NOW Transmission**:
  - Broadcasts to MAC address `FF:FF:FF:FF:FF:FF` on fixed Wi-Fi channel `ESPNOW_CHANNEL = 1`.
  - Serializes data into packed binary struct `GestureData`.
- **Wi-Fi / MQTT Dual-Stack Mode**:
  - Scans `KNOWN_NETWORKS` from `secrets.h`, connects to the strongest available SSID with its mapped `mqttHost`, and retries every `WIFI_RETRY_MS = 20000` (20s) if disconnected.
  - Uses `net.setNoDelay(true)` (disabling Nagle's algorithm) and `mqtt.setKeepAlive(30)` for low-latency, resilient telemetry streaming.
  - Publishes string packets to `signspeaker/glove/data` in format:
    `D,<timestamp>,<gx>,<gy>,<gz>,<thumb>,<index>,<middle>,<ring>,<pinky>`
  - Maintains MQTT keepalive and publishes Last Will and Testament (LWT) to `signspeaker/glove/status` (`online` / `offline`).

### 4.2 Receiver Gateway Firmware: `firmware/receiver/receiver.ino`

- **ESP-NOW Reception**: Implements `OnDataRecv` callback. Upon receiving a `GestureData` packet from the glove, it formats the reading as a standardized ASCII line and pushes it immediately out through `Serial.println(...)`.
- **Multi-Network Wi-Fi & Active MQTT Heartbeat**:
  - Scans `KNOWN_NETWORKS` from `secrets.h` for the strongest RSSI match, sets `currentMqttHost`, and auto-retries every `WIFI_RETRY_MS = 15000` (15s).
  - Enables `net.setNoDelay(true)` and `mqtt.setKeepAlive(30)`, and actively publishes `"online"` to `signspeaker/receiver/status` every 3 seconds.
- **Bidirectional Serial & MQTT Parser**:
  - Monitors `Serial.available()` and `signspeaker/receiver/cmd` every tick.
  - Recognizes inbound commands:
    - `H`: Heartbeat packet from Node-RED. Resets `lastHeartbeat` timer.
    - `W,<word>`: Recognized word event (supports `Line1|Line2` pipe-delimited two-line wrapping from `output.js`).
    - `L,<line1>|<line2>`: Full screen formatting command.
- **Watchdog & Autonomous Fallback State Machine**:
  - `HEARTBEAT_TIMEOUT_MS = 3000` (3.0 seconds).
  - While host heartbeat is received: Receiver operates in **Slave Mode** (Node-RED controls all LCD output).
  - When host heartbeat lapses (> 3s): Receiver transitions to **Autonomous Mode**. It executes a local heuristic classification function `evaluateStandaloneRules()` on the incoming `GestureData` stream, classifying basic gestures directly on the LCD.

---

## 5. Communication Protocols & Wire Formats

### 5.1 ESP-NOW Binary Packet Structure (`GestureData`)

```cpp
typedef struct struct_message {
    int16_t  gx;      // Gyroscope X rate (-32768 to 32767)
    int16_t  gy;      // Gyroscope Y rate (-32768 to 32767)
    int16_t  gz;      // Gyroscope Z rate (-32768 to 32767)
    uint16_t flex[5]; // Raw ADC readings (0 to 4095) for Thumb, Index, Middle, Ring, Pinky
    uint32_t ms;      // Glove local millisecond timestamp
} GestureData;        // Total size: 20 bytes
```

### 5.2 Serial Wire Protocol (115200 Baud, 8-N-1)

| Direction | Packet Prefix | Schema / Format | Description |
|---|---|---|---|
| **ESP32 -> Laptop** | `D,` | `D,<ms>,<gx>,<gy>,<gz>,<f1>,<f2>,<f3>,<f4>,<f5>` | Sensor Telemetry Sample (25 Hz) |
| **ESP32 -> Laptop** | `I,` | `I,<status message>` | Hardware status / connection event |
| **Laptop -> ESP32** | `H` | `H\n` | Heartbeat pulse (sent every 1.0 second) |
| **Laptop -> ESP32** | `W,` | `W,<recognized_word>\n` | Display classification result on LCD Line 1 |
| **Laptop -> ESP32** | `L,` | `L,<line1>\|<line2>\n` | Set both LCD text lines directly |

### 5.3 MQTT Topic Space & Wire Formats

| Topic Name | QoS | Retain | Payload Format | Purpose |
|---|---|---|---|---|
| `signspeaker/glove/data` | 0 | False | `D,<ms>,<gx>,<gy>,<gz>,<f1>,<f2>,<f3>,<f4>,<f5>` | Glove real-time telemetry stream |
| `signspeaker/glove/status` | 1 | True | `online` \| `offline` | Glove connection status (with LWT) |
| `signspeaker/receiver/cmd` | 0 | False | `W,<word>` or `L,<line1>\|<line2>` or `H` | Host commands routed to wireless LCD |
| `signspeaker/receiver/status` | 1 | True | `online` \| `offline` | Receiver LCD connection status (with LWT) |
| `signspeaker/receiver/info` | 0 | False | ASCII diagnostic message | Firmware boot and network event logging |

---

## 6. Node-RED Core Architecture & Pipeline

The Node-RED pipeline is dynamically built and maintained via `node-red/build-flows.js`. All business logic lives in discrete JavaScript files in `node-red/functions/`, allowing code version control, linting, and editing outside the Node-RED UI editor.

```
                                          +-------------------------+
                                          |     ss_tick (1 Hz)      |
                                          +-------------------------+
                                             |                   |
                                             v                   v
+-----------------------+              +-------------+     +-------------+
| ss_mqtt_in / Serial   | ------------>|  ss_serial  |     |  ss_logger  | ---> Daily CSV
+-----------------------+              |   Manager   |     +-------------+
                                       +-------------+
                                         |         |
                                         |         +---------------------------+
                                         v                                     v
                                  +-------------+                       +-------------+
                                  |  ss_engine  |                       |  ss_toui    |
                                  |   Gesture   |                       +-------------+
                                  +-------------+                              |
                                         |                                     v
                                         v                              +-------------+
                                  +-------------+                       |  ss_wsout   |
                                  | ss_dataset  |                       |  WebSocket  |
                                  |   & Model   |                       +-------------+
                                  +-------------+
                                         |
                                         v
                                  +-------------+
                                  |  ss_output  |
                                  +-------------+
                                   |           |
                                   v           v
                            +-------------+  +-------------+
                            |  ss_speaker |  |  ss_serial  | ---> "W,<word>" (to LCD)
                            +-------------+  +-------------+
```

### Flow Node Directory

1. **`ss_serial` (`node-red/functions/serial-manager.js`)**:
   - Manages physical USB Serial connection via Node.js `serialport`.
   - Ingests incoming lines from USB or MQTT topics (`signspeaker/glove/#`, `signspeaker/receiver/#`).
   - Generates synthetic gesture readings when running in **Simulator Mode**.
   - Sends the periodic `H` heartbeat to the ESP32.
   - Routes parsed sensor telemetry objects to `ss_engine`, `ss_logger`, and `ss_toui`.
2. **`ss_engine` (`node-red/functions/gesture-engine.js`)**:
   - Manages flex sensor calibration state (open hand vs closed fist voltage ranges).
   - Normalizes raw ADC finger readings into percentage bend $[0\% .. 100\%]$.
   - Performs motion energy calculation and dynamic gesture segmentation.
   - Emits segmented gesture sample buffers to `ss_dataset`.
3. **`ss_dataset` (`node-red/functions/dataset-model.js`)**:
   - In-memory gesture database with file persistence (`data/dataset.json`).
   - Manages gesture training sessions (capturing $N$ repetitions per vocabulary word).
   - Trains the k-NN model, resamples variable-length gesture time-series into fixed dimensions.
   - Evaluates model using Leave-One-Out (LOO) cross-validation and computes the confusion matrix.
   - Persists trained model to `data/model.json`.
   - In recognition mode: classifies incoming gesture segments and passes predictions to `ss_output`.
4. **`ss_output` (`node-red/functions/output.js`)**:
   - Implements anti-jitter output cooldown logic.
   - Formats recognized words into LCD commands (`W,<word>`).
   - Forwards spoken phrases to `ss_speaker`.
   - Sends notification events to the dashboard UI.
5. **`ss_speaker` (`node-red/functions/speaker.js`)**:
   - Synthesizes speech locally on the host laptop.
   - Utilizes Windows SAPI Text-to-Speech via non-blocking PowerShell child process:
     `powershell -Command "Add-Type -AssemblyName System.Speech; (New-Object System.Speech.Synthesis.SpeechSynthesizer).Speak('<word>')"`
6. **`ss_logger` (`node-red/functions/logger.js`)**:
   - Appends raw telemetry lines directly into daily rotating CSV files (`data/raw/glove-YYYY-MM-DD.csv`).
7. **`ss_router` (`node-red/functions/ui-router.js`)**:
   - WebSocket command demultiplexer. Parses client JSON messages from `/ws/glove` and dispatches commands to the respective target nodes.
8. **`ss_serve` (`node-red/functions/serve-dashboard.js`)**:
   - Serves the Single-Page Web Dashboard (`dashboard/index.html`) on HTTP GET `/glove`.
   - Serves downloadable data assets (`/glove/data/dataset.csv`, `dataset.json`, `model.json`).
9. **`ss_toui` (`node-red/functions/to-ui.js`)**:
   - Serializes flow state and sensor frames into JSON format for broadcast through WebSocket `/ws/glove`.

---

## 7. Mathematical & Algorithmic Foundation

### 7.1 Flex Sensor Calibration & Normalization

Raw flex sensor voltage readings vary across individual users, glove sizes, and ADC resistor tolerances. The engine uses a dynamic two-point calibration system:

For each finger $i \in \{0..4\}$ (Thumb, Index, Middle, Ring, Pinky):
- Calibration Point 1: **Open Hand** captures raw baseline $V_{open}[i]$.
- Calibration Point 2: **Closed Fist** captures raw flexed baseline $V_{fist}[i]$.

Normalized bend percentage $B[i]$ is calculated as:

$$B[i] = \text{clamp}\left( \frac{V_{raw}[i] - V_{open}[i]}{V_{fist}[i] - V_{open}[i]} \times 100,\; 0,\; 100 \right)$$

If $V_{fist}[i] < V_{open}[i]$ (inverted divider polarity), the formula automatically preserves directionality:

$$B[i] = \text{clamp}\left( \frac{V_{open}[i] - V_{raw}[i]}{V_{open}[i] - V_{fist}[i]} \times 100,\; 0,\; 100 \right)$$

### 7.2 Motion Energy & Dynamic Gesture Segmentation

A continuous gesture stream must be partitioned into discrete start/stop gestures without requiring manual triggers during recognition.

1. **Instantaneous Angular Velocity Energy**:
   $$E(t) = \sqrt{gx(t)^2 + gy(t)^2 + gz(t)^2}$$

2. **Segmentation State Machine**:
   - **State 0: IDLE / REST**
     - Telemetry is buffered in a circular pre-trigger buffer (window size = 5 frames / 200 ms).
     - Transition to **GESTURE_ACTIVE** when $E(t) > E_{threshold}$ (default: $800$ deg/s equivalent).
   - **State 1: GESTURE_ACTIVE**
     - Collects consecutive frames $(gx, gy, gz, B_0, B_1, B_2, B_3, B_4)$.
     - Monitors stillness counter: if $E(t) < E_{still}$ for $T_{still}$ consecutive frames (typically 6 frames / 240 ms), gesture completion is detected.
     - Enforces constraints: $T_{min} \le \text{Duration} \le T_{max}$ (e.g. $300\text{ ms} \le \text{Duration} \le 2500\text{ ms}$).
   - **State 2: COOLDOWN**
     - Suppresses re-triggering for $500\text{ ms}$ to allow user hand to return to neutral rest pose.

### 7.3 Feature Extraction & Selective Sensor Modes

Gestures vary naturally in speed and frame count. `dataset-model.js` resamples each gesture into a fixed temporal trajectory (`TRAJ_POINTS = 8`) and supports three selectable training modes:
- **Dual (Gyro + Flex)** *(Default)*: **112 features** combining 3-axis wrist angular velocity trajectory/statistics and 5-finger flex bend shapes.
- **Gyro Only**: **42 features** (3-axis angular velocity, magnitudes, and movement shapes).
- **Flex Only**: **71 features** (per-finger start/end/min/max/mean/range + trajectory interpolation).

### 7.4 Classification: k-Nearest Neighbors (k-NN)

Given an unknown gesture feature vector $\mathbf{X}^*$ and training dataset $\{(\mathbf{X}_j, y_j)\}_{j=1}^N$:

1. **Normalized Euclidean Distance**:
   $$d(\mathbf{X}^*, \mathbf{X}_j) = \sqrt{\sum_{d=1}^{D} \left(\frac{X^*_d - X_{j,d}}{\sigma_d}\right)^2}$$
   Where $D \in \{42, 71, 112\}$ depending on the active sensor mode and $\sigma_d$ normalizes feature scales across channels.

2. **Neighbor Voting**:
   - Select the $k$ nearest training samples ($K = 3$).
   - Compute vote confidence $C(w) = \frac{\sum_{j \in N_k, y_j = w} \frac{1}{d_j}}{\sum_{j \in N_k} \frac{1}{d_j}}$.
   - Predict word $y^* = \arg\max_w C(w)$.
   - Reject prediction if minimum distance exceeds confidence rejection threshold $D_{max}$.

### 7.5 Model Validation: Leave-One-Out (LOO) & Confusion Matrix

During training in `dataset-model.js`:
- For each sample $i \in \{1..N\}$:
  - Train model on remaining $N-1$ samples.
  - Predict class of excluded sample $i$.
- Calculate overall LOO accuracy:
  $$\text{Accuracy} = \frac{\sum_{i=1}^N \mathbb{I}(\hat{y}_i = y_i)}{N} \times 100\%$$
- Generate complete $C \times C$ Confusion Matrix:
  $$M_{r, c} = \text{Count of gestures of true class } r \text{ predicted as class } c$$

---

## 8. Data Storage Schemas

All runtime data and persistent settings are stored under the project `data/` directory:

### 8.1 `data/settings.json`
Contains user calibration thresholds, chosen serial port, motion thresholds, and speech synthesizer preferences:
```json
{
  "port": "COM7",
  "baud": 115200,
  "motionThreshold": 850,
  "stillThreshold": 300,
  "minGestureMs": 350,
  "maxGestureMs": 2500,
  "calibration": {
    "open": [1850, 1920, 1880, 1950, 1800],
    "fist": [3100, 3250, 3180, 3300, 3050]
  },
  "speechEnabled": true,
  "speechRate": 0,
  "speechVolume": 100
}
```

### 8.2 `data/dataset.json`
Stores user-recorded gesture samples organized by target vocabulary word:
```json
{
  "words": ["HELLO", "THANK_YOU", "YES", "NO", "PLEASE"],
  "samples": [
    {
      "id": "s_1717148000_1",
      "word": "HELLO",
      "duration": 840,
      "frameCount": 21,
      "features": [ /* 160 resampled floats */ ],
      "timestamp": "2026-09-30T08:00:00.000Z"
    }
  ]
}
```

### 8.3 `data/model.json`
Stores the compiled k-NN model parameters, feature normalization statistics, class label indices, and training accuracy report:
```json
{
  "k": 3,
  "classes": ["HELLO", "THANK_YOU", "YES", "NO", "PLEASE"],
  "sampleCount": 45,
  "accuracy": 97.8,
  "confusionMatrix": { ... },
  "trainedAt": "2026-09-30T08:15:00.000Z"
}
```

### 8.4 `data/raw/glove-YYYY-MM-DD.csv`
Continuous raw sensor telemetry log:
```csv
timestamp_ms,gx,gy,gz,thumb,index,middle,ring,pinky
124010,-12,4,88,1852,1924,1881,1953,1804
124050,-15,8,92,1850,1920,1880,1950,1800
```

---

## 9. Web Dashboard & UI Mechanics (`dashboard/index.html` & `dashboard/landing.html`)

The web interfaces are served directly by Node-RED via `serve-dashboard.js`:
- **Operational Cockpit**: `http://127.0.0.1:1880/glove/dashboard` (or `/glove?view=dashboard`)
- **Product Landing Page**: `http://127.0.0.1:1880/glove` and `http://127.0.0.1:1880/glove/landing`

Key Cockpit Capabilities:
- **Real-Time Telemetry Stream**: Connects via HTML5 WebSocket to `ws://127.0.0.1:1880/ws/glove`.
- **Bilingual & Theme Support**: Instant English (`LTR`) / Arabic (`RTL` with Cairo font) toggle and Dark / Light theme persistence.
- **Hero Sentence Builder**: Supports **Sentence Mode** (chains gestures with transition filtering, hold-lock deduplication, two-stage EoS pause detection via `interWordPauseMs` / `signStableMs` / `sentencePauseMs`, and immediate `updateLcd` sync) and **Word Mode**, persisted in `data/output.json`.
- **Live Waveform Charts**: Rendered using Canvas/Chart.js, visualizing 3-axis angular velocity and 5 flex sensor channels.
- **Interactive Hand Posture Visualization**: SVG/Canvas hand skeleton articulating 5 finger joints based on bend percentages $(0\% - 100\%)$.
- **Calibration Wizard**: Two-step visual guide ("1. Open Hand", "2. Fist") with built-in default fallback bounds (`DEF_STRAIGHT`, `DEF_BENT`).
- **Training Studio**: Create, rename, and permanently delete vocabulary words (purging samples and auto-retraining), select sensor mode (Dual / Gyro Only / Flex Only), view LOO accuracy and confusion matrix, and save/load training snapshots (`data/saved/`).
- **Hardware Controller**: Port picker (COM ports, Simulator, and Wi-Fi/MQTT Glove) with live link status indicators (`lastRx` timeout tracking for wireless receiver).

---

## 10. Security & MQTT Configuration

- **Mosquitto / Aedes Broker Config** (`mqtt/mosquitto.conf` & `mqtt/start-broker.cmd`):
  - Listens on `0.0.0.0:1883` to allow local LAN connections from glove/receiver ESP32s.
  - `mqtt/start-broker.cmd` launches Mosquitto if installed at `C:\Program Files\mosquitto\mosquitto.exe`, or automatically falls back to Node.js Aedes (`npx aedes-cli start --host 0.0.0.0 --port 1883 --credentials mqtt/credentials.json -v`).
  - Disallows anonymous connections (`allow_anonymous false`); enforces password authentication (`mqtt/passwd` for Mosquitto, `mqtt/credentials.json` for Aedes).
  - Persistent storage enabled (`mqtt/data/`).
- **Credentials** (`mqtt/credentials.env`):
  - User: `glove`
  - Credentials are automatically injected into Node-RED during `node build-flows.js`.

---

## 11. Complete Step-by-Step System Launch Guide

### Quick One-Click Launch
From the project root, run:
```cmd
start-system.cmd
```
This 4-step launcher automatically starts the MQTT broker, launches Node-RED, waits for Node-RED to become ready and auto-deploys `node-red/build-flows.js`, and opens `http://127.0.0.1:1880/glove/dashboard` in your default browser.

### Manual Launch
#### Step 1: Start the MQTT Broker
Open a terminal in the project root and run:
```cmd
mqtt\start-broker.cmd
```

#### Step 2: Start Node-RED
Open a second terminal and start the Node-RED server:
```cmd
node-red
```
Node-RED will start its HTTP and WebSocket server on `http://127.0.0.1:1880`.

#### Step 3: Build & Deploy Flows (when code or workspace path changes)
Deploy the SignSpeaker pipeline and MQTT credentials to the running Node-RED server:
```cmd
node node-red\build-flows.js
```
Expected output:
```
Wrote .../node-red/flows.json (34 nodes)
Deployed to http://127.0.0.1:1880  ->  dashboard: http://127.0.0.1:1880/glove
```

#### Step 4: Open the Web Dashboard
Launch your web browser and navigate to:
```
http://127.0.0.1:1880/glove/dashboard
```

#### Step 5: Select Data Source
In the **Connection** panel:
- For testing without hardware: Select **Simulator** and click **Connect**.
- For hardware over USB: Select the COM port corresponding to your Receiver ESP32 (e.g. `COM7`) and click **Connect**.
- For wireless glove: Select **Wi-Fi glove (MQTT)** and click **Connect**.

---

## 12. Complete Codebase Repository Map

```
SignSpeaker Project/
├── CODEBASE.md                     <-- (This Document) Complete architectural reference
├── README.md                       <-- Quick-start guide and system overview
├── LANDING_PAGE_GUIDE.md           <-- Web landing page & marketing documentation
├── GITHUB_CREDENTIALS.md           <-- Git remotes, SSH/HTTPS authentication guide
├── start-system.cmd                <-- One-click 4-step launcher (MQTT + Node-RED + auto-deploy + browser)
├── Sentence_Mode_Demo.mp4          <-- Sentence Mode demonstration video
├── build_landing.js                <-- Landing page generator script
│
├── dashboard/
│   ├── index.html                  <-- Operational Cockpit UI (Bilingual, Dark/Light, Sentence Mode)
│   ├── landing.html                <-- Product Landing Page & interactive demo
│   └── Images/                     <-- Dashboard visual assets and banners
│
├── Logos/                          <-- High-res STA and AIO partnership logos
│
├── firmware/
│   ├── sender/
│   │   ├── sender.ino              <-- Glove ESP32 firmware (ESP-NOW + multi-Wi-Fi MQTT)
│   │   ├── secrets.h               <-- Private Wi-Fi & MQTT credentials (gitignored)
│   │   └── secrets.example.h       <-- Template for network credentials
│   ├── receiver/
│   │   ├── receiver.ino            <-- Receiver ESP32 firmware (LCD + USB Serial / MQTT)
│   │   ├── secrets.h               <-- Private Wi-Fi & MQTT credentials (gitignored)
│   │   └── secrets.example.h       <-- Template for receiver credentials
│   └── sender_esp8266/
│       └── sender_esp8266.ino      <-- Fallback ESP8266 glove firmware (MPU6050 only)
│
├── mqtt/
│   ├── mosquitto.conf              <-- Mosquitto broker configuration file
│   ├── credentials.env             <-- Plaintext credentials for Node-RED deployment
│   ├── credentials.json            <-- Aedes CLI credentials file
│   ├── passwd                      <-- Mosquitto encrypted password hash database
│   ├── start-broker.cmd            <-- Batch script to launch Mosquitto or Aedes fallback
│   └── data/                       <-- Persistent storage for retained MQTT messages
│
├── node-red/
│   ├── build-flows.js              <-- Flow compiler: compiles functions/ into flows.json (34 nodes)
│   ├── flows.json                  <-- Full deployed Node-RED flow definition
│   └── functions/
│       ├── serial-manager.js       <-- Ingests USB serial / MQTT / Simulator telemetry
│       ├── serial-manager.final.js <-- Cleanup on Node-RED stop
│       ├── gesture-engine.js       <-- Flex calibration, energy, dynamic segmentation
│       ├── dataset-model.js        <-- Training data store, k-NN model, LOO validation
│       ├── output.js               <-- Output formatting, sentence mode, 2-line LCD builder
│       ├── speaker.js              <-- Host Windows OneCore / SAPI Text-to-Speech synthesizer
│       ├── speaker.final.js        <-- Speaker cleanup on Node-RED stop
│       ├── logger.js               <-- Continuous daily raw CSV telemetry logging
│       ├── ui-router.js            <-- WebSocket command router for dashboard actions
│       ├── to-ui.js                <-- Prepares telemetry frames for dashboard WebSocket
│       └── serve-dashboard.js      <-- Serves landing.html, index.html, images, and data assets
│
└── data/
    ├── settings.json               <-- Active application settings and calibration ranges
    ├── dataset.json                <-- Recorded gesture training database
    ├── model.json                  <-- Compiled k-NN weights and confusion matrix
    ├── output.json                 <-- Persisted output mode (word/sentence)
    ├── serial.json                 <-- Persisted serial port preference
    ├── saved/                      <-- Saved dataset + model training snapshots
    └── raw/                        <-- Historical raw sensor telemetry
        └── glove-YYYY-MM-DD.csv    <-- Daily telemetry CSV logs
```
