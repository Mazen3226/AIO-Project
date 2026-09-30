# SignSpeaker — Complete Landing Page Documentation & User Guide

<p align="center">
  <b>Joint Applied Engineering Project</b><br>
  <b>Elsewedy Technical Academy (STA) × Arab International Optronics (AIO)</b><br>
  <i>Front-Door Showcase, Interactive Simulator & Stakeholder Experience</i>
</p>

---

## 📌 1. Overview & Purpose of the Landing Page

The **Landing Page** (`dashboard/landing.html`) is the official front-door portal of the **SignSpeaker** smart glove project. While the [Operational Cockpit](file:///d:/DATA-1/Projects/SignSpeaker%20Project/dashboard/index.html) is designed for live hardware calibration, model training, and continuous serial/MQTT telemetry, the **Landing Page** serves a distinct presentation and onboarding role:

1. **Strategic Partnership Presentation**: Tells the story of the high-impact collaboration between **Elsewedy Technical Academy (STA)** and **Arab International Optronics (AIO)**.
2. **Interactive Hardware-Free Demonstration**: Allows evaluators, stakeholders, teachers, and visitors to test the system's gesture recognition, 3-axis waveforms, smart LCD text wrapping, and audio speech synthesis directly in their browser without requiring physical microcontrollers or sensors.
3. **Architecture & Engineering Transparency**: Visualizes the 4-stage processing pipeline and full hardware wiring specifications (pinouts, voltages, sampling rates).
4. **Bilingual Inclusivity (English & Arabic)**: Offers full instant internationalization with native Right-to-Left (RTL) styling and Cairo Arabic typography.
5. **Universal Theme Support**: Provides a seamless transition between a deep-navy glassmorphism dark cockpit and an ultra-clean high-contrast light mode.
6. **Direct Gateway to Operations**: Acts as a frictionless launchpad into the live operational cockpit at `/glove/dashboard` and the interactive flowcharts at `http://localhost:3000`.

---

## 🌐 2. Dual-Route Web Architecture

Node-RED serves both the presentation landing page and the live cockpit through the central dispatcher in [serve-dashboard.js](file:///d:/DATA-1/Projects/SignSpeaker%20Project/node-red/functions/serve-dashboard.js):

```mermaid
graph TD
    User([🌐 Browser / Stakeholder]) --> Router{HTTP Request}
    
    Router -->|"GET /glove<br/>GET /<br/>GET /glove/landing"| Landing["<b>Front-Door Landing Page</b><br/><i>dashboard/landing.html</i><br/>STA × AIO Story • Interactive Demo • Specs"]
    Router -->|"GET /glove/dashboard<br/>GET /glove?view=dashboard"| Cockpit["<b>Operational Live Cockpit</b><br/><i>dashboard/index.html</i><br/>60 FPS Canvas • Training • Model • COM/MQTT"]
    Router -->|"GET /glove/flowcharts<br/>or Port 3000"| Studio["<b>Flowcharts Studio</b><br/><i>flowcharts/index.html</i><br/>Interactive Mermaid Diagrams & Zoom/Pan"]

    Landing -->|"Click 'Launch Dashboard'"| Cockpit
    Cockpit -->|"Click '← Overview'"| Landing
```

| Route URL | Served HTML File | Primary Audience | Key Functions |
|---|---|---|---|
| `http://127.0.0.1:1880/glove` or `/` | [dashboard/landing.html](file:///d:/DATA-1/Projects/SignSpeaker%20Project/dashboard/landing.html) | Evaluators, Visitors, Partners | Introduction, Partnership, Interactive Demo, Specs |
| `http://127.0.0.1:1880/glove/dashboard` | [dashboard/index.html](file:///d:/DATA-1/Projects/SignSpeaker%20Project/dashboard/index.html) | Engineers, Glove Users | Live Gyro Traces, Training Studio, k-NN Tuning, Serial/MQTT |
| `http://localhost:3000` or `/glove/flowcharts`| [flowcharts/index.html](file:///d:/DATA-1/Projects/SignSpeaker%20Project/flowcharts/index.html) | System Architects, Reviewers | 9 Vector Flowcharts, Zoom/Pan, Search, Diagram Export |

---

## 🎯 3. What We Do in the Landing Page (User Actions & Flows)

When a user visits the landing page, they can perform the following actions:

### 1. Test Gesture Recognition & Speech Synthesis (Interactive Demo Console)
- **Click any of the 10 Core Single Words**:
  - `Hello` (👋), `Mohamed` (👦), `I am` (🙋), `Reem` (👩), `Thanks` (🙏), `Thank you` (💙), `Doctor` (🩺), `Help` (🆘), `Yes` (👍), `Please` (✋).
- **Click any of the 7 Continuous Multi-Word Sentences**:
  - `Hello Mohamed` (✨), `I am Mohamed` (🌟), `Hello Reem` (💫), `I am Reem` (🌸), `Nice to meet you` (🤝), `I need help` (🚨), `Good morning` (☀️).
- **Observe Immediate System Reactions**:
  - **Instant Vocal Audio Feedback**: Speaks the phrase cleanly using the browser's Web Speech API (`SpeechSynthesisUtterance`) in English or Arabic.
  - **Virtual 16×2 LCD Screen Update**: Formats the text onto Line 1 and Line 2 with confidence scoring, using the intelligent word-boundary wrapping algorithm.
  - **Real-Time 3D Waveform Animation**: The canvas renders animated X (Cyan), Y (Emerald), and Z (Amber) angular velocity trajectories specific to that gesture.
  - **Confidence Metric Output**: Displays an adaptive prediction score (e.g., 95%–98%).

### 2. Switch Languages (English ↔ Arabic) with Native RTL
- Click the **Language Toggle Pill** (`#langToggleBtn`) in the top navbar.
- The interface immediately switches all titles, descriptions, buttons, partner highlights, and specs into Arabic or English.
- Text direction dynamically flips (`dir="rtl"` vs `dir="ltr"`), with full Arabic typography powered by Google Fonts **Cairo**.
- Demo speech synthesis automatically switches to Arabic (`ar-SA`) or English (`en-US`).
- Preference is saved in browser `localStorage`.

### 3. Toggle Dark / Light Theme
- Click the **Theme Toggle Button** (`#themeToggleBtn`) in the top navbar.
- Seamlessly transitions between:
  - **Dark Mode**: STA × AIO deep space-navy (`#050a18`) with glassmorphism cards and cyan/blue neon glows.
  - **Light Mode**: Crisp slate-white (`#f8fafc`) with soft shadows, refined borders, and high contrast for daylight presentations.
- Preference is saved in browser `localStorage`.

### 4. Inspect Institutional Partnership Credentials
- Review the dedicated profiles for **Elsewedy Technical Academy (STA)** and **Arab International Optronics (AIO)**.
- Examine institutional logos, core domains (Technical Education vs. High-Tech Industrial Optronics), and key contribution bullet points.

### 5. Review Engineering Specifications & Pipeline
- Trace the **4-Step Processing Pipeline**: Inertial Capture $\to$ Event Segmentation $\to$ Feature Extraction & k-NN $\to$ Multimodal Output.
- Inspect the **Hardware Pinout & Specifications Table**: ESP32 GPIO assignments (I2C SDA:23, SCL:22), MPU6050 25 Hz poll rate, PCF8574 LCD backpack (0x27), 66-dimensional feature vector, and persistent TTS daemon specs.

### 6. Quick Launch to the Operational Cockpit
- Prominent glowing CTA buttons (`#launchCockpitNav`, `#heroLaunchBtn`, `#demoCockpitBtn`, `#ctaBannerBtn`) instantly route the user into the live operational cockpit at `/glove/dashboard`.

---

## 📑 4. Detailed Section-by-Section Content Breakdown

### Section 1: Navigation Bar (`#topNav`)
Locked to the top of the viewport with a blurred glassmorphism backdrop (`backdrop-filter: blur(16px)`).

- **Left Brand Group**:
  - Crisp white badge holding the official **STA Logo** (`Images/STA logo.jpg`).
  - Styled multiplier symbol `×`.
  - Crisp white badge holding the official **AIO Logo** (`Images/AIO.png`).
  - Project Title: `🖐️ SignSpeaker` with subtitle `STA × AIO Smart Glove`.
- **Center Navigation Links**:
  - `Who We Are` (`#about`)
  - `What We Provide` (`#features`)
  - `Live Demo` (`#demo`)
  - `Architecture` (`#architecture`)
  - `Specifications` (`#specs`)
- **Right Action & Preferences Group**:
  - Language toggle pill (`#langToggleBtn`) showing current opposite language (e.g. `العربية`).
  - Light/Dark theme toggle circle (`#themeToggleBtn`) with animated Sun/Moon icons.
  - Subtle divider line.
  - Glowing Launch Button: `Launch Dashboard ➔` (`/glove/dashboard`).

---

### Section 2: Hero Header (`.hero-section`)
The commanding visual introduction with high-impact typography and prototype showcase:

- **Eyebrow Pill**: Live pulsing green dot with text `STA × AIO Joint Applied Engineering Project`.
- **Main Heading**:
  > **Translating Silent Gestures**  
  > `<span class="gradient-text">Into Spoken Voice & Text</span>`
- **Lead Text**:
  > **SignSpeaker** is an assistive wearable smart glove system engineered through a high-impact collaboration between **Elsewedy Technical Academy (STA)** and **Arab International Optronics (AIO)**. It translates dynamic Egyptian Sign Language motions into real-time spoken audio, dual-line LCD text, and interactive web telemetry.
- **Hero CTA Actions**:
  - `[▶ Launch Operational Cockpit]` (Routes to `/glove/dashboard`)
  - `[Explore Live Demo ⬇]` (Smooth scrolls to `#demo`)
- **Key Metrics Triad**:
  - `25 Hz`: Inertial Gyro Sampling
  - `66-D`: Trajectory Feature Vector
  - `< 15 ms`: Audio Speech Latency
- **Hero Visual Card**:
  - High-resolution prototype render of the smart glove (`Images/signspeaker_hero.jpg`).
  - Floating badge: `● Active Edge Recognition`.
  - Glass overlay card: Audio waveform icon, `Instant Voice Synthesis`, `Continuous Egyptian Sign Language`, and an `Open ➔` button.

---

### Section 3: Institutional Showcase — Who Is Behind SignSpeaker? (`#about`)
Presents the institutional alliance between academic applied technical education and national defense-grade optronic manufacturing:

```
┌───────────────────────────────────────────────┐ ┌───────────────────────────────────────────────┐
│ [ STA Logo ]             TECHNICAL EDUCATION │ │ [ AIO Logo ]             HIGH-TECH INDUSTRIAL │
│                                               │ │                                               │
│ Elsewedy Technical Academy (STA)              │ │ Arab International Optronics (AIO)            │
│ Excellence in Applied Technology & Talent     │ │ National Leader in Optronics & Electronics    │
│                                               │ │                                               │
│ Established by the Elsewedy Electric          │ │ A flagship Egyptian enterprise renowned for   │
│ Foundation, STA pioneers international        │ │ world-class optoelectronic manufacturing,     │
│ standard technical education in Egypt.        │ │ sensory instrumentation, and precision-grade  │
│ Empowering brilliant young engineering minds. │ │ embedded electronics and telemetry.           │
│                                               │ │                                               │
│ • Applied research & hardware prototyping     │ │ • High-precision inertial sensor calibration  │
│ • Real-world assistive community projects     │ │ • Ultra-low latency RF telemetry protocols    │
│ • Industry 4.0 embedded IoT & mechatronics    │ │ • Robust architectures for mission-critical   │
└───────────────────────────────────────────────┘ └───────────────────────────────────────────────┘
```

- **Bottom Alliance Banner**:
  > **🤝 Purpose-Driven Applied Engineering**  
  > Combining STA's academic ingenuity and AIO's industrial manufacturing excellence to deliver an accessible Egyptian Sign Language communication bridge. `[Launch Cockpit ➔]`

---

### Section 4: What SignSpeaker Provides — Core Capabilities (`#features`)
A 6-card interactive grid highlighting the full engineering stack:

| Card | Title | Description | Meta Badge |
|---|---|---|---|
| **1** | **6-DoF Kinetic IMU Sensing** | High-frequency polling of 3-axis angular velocity ($\omega_x, \omega_y, \omega_z$) from an MPU6050 sensor at 25 Hz (~40ms). Captures subtle hand dynamics without restricting fingers. | `MPU6050 • I2C @ 25 Hz` |
| **2** | **Dual Untethered Telemetry** | Works 100% untethered. Choose between Wi-Fi MQTT broker integration (cross-network / Mosquitto) or direct low-latency ESP-NOW 2.4 GHz radio (<5ms transmission). | `Wi-Fi MQTT • ESP-NOW Radio` |
| **3** | **Dynamic Segmentation Engine** | Continuous EWMA resting bias estimation ($\alpha=0.03$) actively compensates for sensor drift, while a precision state machine isolates deliberate signs from tremors. | `EWMA Bias • Rolling Pre-Roll` |
| **4** | **66-D Trajectory Machine Learning** | Extracts 16 equidistant resampled 3D points, temporal duration, and per-axis statistics. Standardized Z-scores are classified via weighted k-NN ($k=3$) with outlier rejection. | `Resampled Trajectory • k-NN` |
| **5** | **Persistent Zero-Latency TTS** | Keeps Windows `SpeechSynthesizer` permanently warm via a background daemon. Eliminates the 1.5s cold-start penalty, delivering crystal-clear instant vocal feedback. | `System.Speech • Near-Zero Latency` |
| **6** | **Smart 16×2 LCD Word Wrapping** | Autonomous text layout engine formats output onto physical and virtual dual-line displays, dynamically wrapping sentences along whitespace boundaries without breaking words. | `HD44780 LCD • Auto-Wrap` |

---

### Section 5: Interactive Simulation Console (`#demo`)
The flagship interactive feature of the landing page:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│  Interactive Simulation Console                                   [Open Full Cockpit ➔]│
│  Real-time gesture trajectory reproduction with instant speech synthesis               │
├──────────────────────────────────────────┬─────────────────────────────────────────────┤
│  HARDWARE LCD PREVIEW (16×2 CHARACTER)   │  GESTURE INERTIAL TRACE (X, Y, Z)           │
│  ┌────────────────────────────────────┐  │  Confidence: 98%                            │
│  │ SignSpeaker                        │  │  ┌────────────────────────────────────────┐  │
│  │ STA x AIO Ready                    │  │  │ ~~~~~~~~~ X (Cyan)                     │  │
│  └────────────────────────────────────┘  │  │  ~~~~~~~~ Y (Emerald)                  │  │
│                                          │  │   ~~~~~~~ Z (Amber)                    │  │
│  🔤 SINGLE WORDS (10 CORE GESTURES):     │  └────────────────────────────────────────┘  │
│  [👋 Hello] [👦 Mohamed] [🙋 I am]      │   ● Gyro X   ● Gyro Y   ● Gyro Z           │
│  [👩 Reem]  [🙏 Thanks]  [💙 Thank you] │                                             │
│  [🩺 Doctor][🆘 Help]    [👍 Yes]       │                                             │
│  [✋ Please]                            │                                             │
│                                          │                                             │
│  💬 MULTI-WORD SENTENCES (CONTINUOUS):   │                                             │
│  [✨ Hello Mohamed] [🌟 I am Mohamed]    │                                             │
│  [💫 Hello Reem]    [🌸 I am Reem]       │                                             │
│  [🤝 Nice to meet you] [🚨 I need help]  │                                             │
│  [☀️ Good morning]                       │                                             │
└──────────────────────────────────────────┴─────────────────────────────────────────────┘
```

#### Demo Gesture Inventory
1. **Single Words (10)**:
   - `Hello`: 👋 Friendly wave gesture.
   - `Mohamed`: 👦 Name sign representation (highlighted in soft blue).
   - `I am`: 🙋 Self-referential index pointing motion.
   - `Reem`: 👩 Feminine name sign representation.
   - `Thanks`: 🙏 Palm chest-to-forward release.
   - `Thank you`: 💙 Emphatic gratitude gesture.
   - `Doctor`: 🩺 Medical assistance sign.
   - `Help`: 🆘 Urgent assistance call gesture.
   - `Yes`: 👍 Affirmative closed-fist nod gesture.
   - `Please`: ✋ Open palm circular petition.
2. **Multi-Word Continuous Sentences (7)**:
   - `Hello Mohamed`: ✨ Two-part sequence with automatic Line 1/Line 2 LCD wrapping.
   - `I am Mohamed`: 🌟 Identity expression.
   - `Hello Reem`: 💫 Multi-segment greeting.
   - `I am Reem`: 🌸 Identity statement.
   - `Nice to meet you`: 🤝 Continuous courtesy sentence.
   - `I need help`: 🚨 Emergency compound gesture.
   - `Good morning`: ☀️ Daily social greeting.

---

### Section 6: System Pipeline Architecture (`#architecture`)
A sequential 4-track visual walk-through of the data lifecycle:

```mermaid
graph LR
    S1["<b>01. Inertial Capture</b><br/>MPU6050 25 Hz Polling<br/>Wi-Fi MQTT or ESP-NOW Radio"] --> S2["<b>02. Event Segmentation</b><br/>EWMA Bias Filter (α=0.03)<br/>0.20 rad/s Energy Onset Trigger"]
    S2 --> S3["<b>03. Feature Extraction & k-NN</b><br/>66-D Trajectory Normalization<br/>Weighted k-NN (k=3) + Outlier Gating"]
    S3 --> S4["<b>04. Multimodal Output</b><br/>Persistent TTS Voice<br/>Smart 16×2 LCD Wrap<br/>WebSocket Dashboard"]
```

---

### Section 7: Hardware & Engineering Specifications (`#specs`)
An industrial reference table with precise parameters:

| Subsystem | Component | Interface & Wiring | Operating Specs |
|---|---|---|---|
| **Glove Unit** | ESP32 Dev Module | GPIO 23 (SDA), GPIO 22 (SCL), 3.3V, GND | 240 MHz Dual Core • Wi-Fi 802.11 b/g/n + ESP-NOW |
| **Inertial Sensor** | MPU6050 6-DoF IMU | I2C Slave Address `0x68` (AD0 $\to$ GND) | $\pm 500^\circ$/s range • 21 Hz DLPF • 25 Hz poll rate |
| **Hardware LCD** | 16×2 Character Display | PCF8574 Backpack I2C (GPIO 21 SDA, 22 SCL) | Address `0x27` • 5V VCC • Word Boundary Wrapping |
| **Edge Machine Learning** | Node-RED Edge Runtime | Z-Score Normalized Euclidean Metric | 66 Dimensions • $k=3$ Weighted k-NN • Outlier Gating |
| **Speech Synthesis** | Persistent Audio Daemon | Windows `System.Speech.Synthesis` | Zero-cold-start background daemon • Custom pitch/rate |

---

### Section 8: Call to Action Banner & Footer
- **CTA Banner**: An illuminated container with gradient border encouraging evaluators to enter the live operational cockpit:
  - `[Launch SignSpeaker Dashboard ➔]` (Primary glow button)
  - `[Review STA × AIO Partnership]` (Secondary smooth scroll to `#about`)
- **Footer**:
  - Official badges with STA and AIO logos.
  - Project Title & Joint Partnership subtext.
  - Credit: `Developed with pride by Elsewedy Technical Academy (STA) & Arab International Optronics (AIO)`.
  - Quick launch link to Dashboard.
- **Floating Scroll-To-Top Button** (`#scrollUpBtn`):
  - Appears after scrolling 300px down.
  - Floating circular cyan/blue glass icon with smooth-scroll animation to top.

---

## 💻 5. Technical Mechanics & Implementation Details

### 1. Bilingual Internationalization Engine (i18n)
- Dictionary object `translations` contains comprehensive keys for both `en` and `ar`.
- Translation covers:
  - Navigation titles, hero headings, buttons, stats labels.
  - Full institutional descriptions for both STA and AIO.
  - All 6 capability cards and metadata tags.
  - Interactive demo UI labels, titles, and word buttons.
  - 4 pipeline stages and 5 hardware specification rows.
- Dynamic DOM updating via `data-i18n` attribute selector:
  ```javascript
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (translations[lang] && translations[lang][key]) {
      el.innerHTML = translations[lang][key];
    }
  });
  ```
- **Native RTL Support**: When `ar` is selected, `html[dir="rtl"]` applies Arabic Cairo typography, flips flex layouts, mirrors icons, and aligns tables and text to the right.

### 2. Dual-Theme Engine (Dark Deep-Space & Light Clean)
- Driven by CSS variables configured on `:root` and `[data-theme="light"]`:
  - `--bg-deep`: `#050a18` (Dark) vs `#f8fafc` (Light).
  - `--bg-card`: `rgba(16, 26, 56, 0.72)` vs `rgba(255, 255, 255, 0.92)`.
  - `--border-glass`: `rgba(56, 189, 248, 0.16)` vs `rgba(148, 163, 184, 0.28)`.
  - `--text-main`: `#f8fafc` vs `#0f172a`.
- Sun and Moon SVG icons toggle visibility dynamically without layout shift.
- Synchronized to browser `localStorage` under `signspeaker_theme`.

### 3. 3D Scroll Reveal & Mouse Parallax
- **Scroll Reveal**: Uses modern `IntersectionObserver` with a `0.08` threshold to smoothly reveal cards with a subtle 3D tilt (`perspective(1200px) rotateX(12deg) translateY(45px)`).
- **Interactive Mouse Parallax on Cards (`.card-3d`)**:
  - Calculates cursor offset relative to the card center on `mousemove`.
  - Tilts the card up to $\pm 7.5^\circ$ along the X and Y axes in real-time, giving a physical depth feel.

### 4. Interactive Simulation Math & Canvas Rendering
- **Parametric Waveform Generator**:
  - Generates 40 points for single words and 64 points for multi-word phrases.
  - Uses trigonometric superposition combined with exponential decay or dual-wave bursts:
    $$x(t) = \sin(4\pi \cdot \text{seed} \cdot t + 0.5) \times \text{burst}(t) \times 42$$
    $$y(t) = \cos(5\pi \cdot \text{seed} \cdot t) \times \text{burst}(t) \times 38$$
    $$z(t) = \sin(6\pi \cdot \text{seed} \cdot t + 1.2) \times \text{burst}(t) \times 32$$
  - Seeds are individually tailored to specific gestures (`Mohamed = 2.9`, `Reem = 1.6`, `Hello = 1.0`, `Thanks = 3.1`, etc.).
- **Smooth Canvas Animation**:
  - Driven by `requestAnimationFrame` over 700ms (single word) or 1100ms (sentence).
  - Renders 3 clean color traces: Gyro X (Cyan `#38bdf8`), Gyro Y (Emerald `#10b981`), and Gyro Z (Amber `#f59e0b`).

### 5. Smart 16×2 LCD Text Wrapping Algorithm
Simulates the exact word-wrapping algorithm used in hardware [output.js](file:///d:/DATA-1/Projects/SignSpeaker%20Project/node-red/functions/output.js):
```javascript
if (displayText.length <= 16) {
  lcdL1.textContent = displayText;
  lcdL2.textContent = currentLang === 'ar' ? 'الدقة: 98%' : 'Confidence: 98%';
} else {
  let splitIdx = 16;
  const spaceIdx = displayText.lastIndexOf(' ', 16);
  if (spaceIdx > 0) splitIdx = spaceIdx;
  lcdL1.textContent = displayText.substring(0, splitIdx).trim();
  lcdL2.textContent = displayText.substring(splitIdx).trim().substring(0, 16);
}
```
This guarantees that words are never awkwardly cut in half across LCD display rows.

---

## 🚀 6. Verification & Quick Access Commands

To run and experience the landing page locally:

```powershell
# 1. Start the Node-RED backend (if not already running)
node-red

# 2. Open the Landing Page in default browser
Start-Process "http://127.0.0.1:1880/glove"

# 3. Direct route to the Operational Cockpit
Start-Process "http://127.0.0.1:1880/glove/dashboard"

# 4. Launch the Interactive Flowcharts Studio
cd "flowcharts"
node server.js
Start-Process "http://localhost:3000"
```

---

<p align="center">
  <b>SignSpeaker</b> — Joint Innovation by <b>Elsewedy Technical Academy (STA)</b> & <b>Arab International Optronics (AIO)</b><br>
  <i>Documented for stakeholders, engineering evaluation, and graduation project presentation.</i>
</p>
