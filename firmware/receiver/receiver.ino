// SignSpeaker - Receiver ESP32
// MAC: D4:E9:F4:ED:B9:A4
//
// Receives GyroData from the glove over ESP-NOW and:
//   - takes commands from the laptop (Node-RED) wirelessly over MQTT (Wi-Fi -> Mosquitto),
//     or over USB serial when it is plugged in (115200 baud) - both work at the same time
//   - shows words sent back by the laptop on the 16x2 I2C LCD
//   - falls back to the built-in rule-based classifier when no laptop is connected
//
// LCD wiring: VCC -> 5V, GND -> GND, SDA -> GPIO 21, SCL -> GPIO 22
//
// Commands (laptop -> ESP32), the same over MQTT and serial:
//   H                   heartbeat (host connected)
//   W,<text>            show "Detected: <text>" for 2 s
//   L,<line1>|<line2>   set the idle/status screen
//
// MQTT topics (Wi-Fi and MQTT settings are in secrets.h, same login as the glove):
//   signspeaker/receiver/cmd     laptop -> ESP32, one command per message
//   signspeaker/receiver/status  online / offline (retained, offline is the last will)
//   signspeaker/receiver/info    info messages
// The glove publishes its own data over MQTT, so the receiver does not forward packets there.
//
// Serial (ESP32 -> laptop, one line each, '\n' terminated):
//   D,<ms>,<gyroX>,<gyroY>,<gyroZ>[,<thumb>,<index>,<middle>,<ring>,<pinky>]
//                                                     one glove packet (flex = raw ADC)
//   I,<text>                                          info message

#include <WiFi.h>
#include <WiFiUdp.h>
#include <esp_now.h>
#include <esp_wifi.h>
#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <PubSubClient.h>

#include "secrets.h"

// ESP-NOW must be on the same channel as the sender. When the receiver is on Wi-Fi it
// follows the router's channel automatically (the sender is on the same router).
// This channel is only used when Wi-Fi is unavailable: "SignSpeaker" is on channel 1.
// If the router changes channel, change this too (the sender prints its channel at boot).
#define ESPNOW_CHANNEL 1

#define WIFI_CONNECT_TIMEOUT_MS 6000
#define MQTT_RETRY_MS 2000
#define UDP_CMD_PORT 4210

#define MQTT_TOPIC_CMD "signspeaker/receiver/cmd"
#define MQTT_TOPIC_STATUS "signspeaker/receiver/status"
#define MQTT_TOPIC_INFO "signspeaker/receiver/info"

typedef struct {

  float gyroX;
  float gyroY;
  float gyroZ;

} GyroData;

// Flex-sensor glove packet (must match sender.ino). Gyro-only senders send GyroData.
typedef struct {

  float gyroX;
  float gyroY;
  float gyroZ;

  int thumb;
  int index;
  int middle;
  int ring;
  int pinky;

} GestureData;

LiquidCrystal_I2C lcd(0x27, 16, 2);

// ---------- packet queue (ESP-NOW callback runs on the Wi-Fi task) ----------

struct Packet {
  uint32_t ms;
  GyroData d;
  bool hasFlex;
  int flex[5];
};

const int QUEUE_SIZE = 32;
Packet queue[QUEUE_SIZE];
volatile int qHead = 0;
volatile int qTail = 0;
portMUX_TYPE qMux = portMUX_INITIALIZER_UNLOCKED;

// Only accept packets from known glove senders. Add a new board's MAC here
// (the sender prints "Sender MAC: ..." on the serial monitor at boot).
const uint8_t senderMACs[][6] = {
  { 0x5C, 0x01, 0x3B, 0x95, 0x6E, 0xDC },  // ESP32 glove sender (current board)
  { 0x78, 0x1C, 0x3C, 0xCB, 0x31, 0x00 },  // ESP32 sender (original board)
  { 0x84, 0xF3, 0xEB, 0xB6, 0x00, 0xB0 },  // ESP8266 NodeMCU sender
};

bool knownSender(const uint8_t *mac) {
  for (const auto &m : senderMACs) {
    if (memcmp(mac, m, 6) == 0) return true;
  }
  return false;
}

void onDataRecv(const esp_now_recv_info_t *info, const uint8_t *incoming, int len) {
  if (len != sizeof(GyroData) && len != sizeof(GestureData)) return;
  if (!knownSender(info->src_addr)) return;

  Packet p;
  p.ms = millis();
  memcpy(&p.d, incoming, sizeof(GyroData));
  p.hasFlex = len == sizeof(GestureData);
  if (p.hasFlex) {
    GestureData g;
    memcpy(&g, incoming, sizeof(GestureData));
    p.flex[0] = g.thumb;
    p.flex[1] = g.index;
    p.flex[2] = g.middle;
    p.flex[3] = g.ring;
    p.flex[4] = g.pinky;
  }

  portENTER_CRITICAL(&qMux);
  int next = (qHead + 1) % QUEUE_SIZE;
  if (next != qTail) {
    queue[qHead] = p;
    qHead = next;
  }
  portEXIT_CRITICAL(&qMux);
}

bool popPacket(Packet &p) {
  bool ok = false;
  portENTER_CRITICAL(&qMux);
  if (qTail != qHead) {
    p = queue[qTail];
    qTail = (qTail + 1) % QUEUE_SIZE;
    ok = true;
  }
  portEXIT_CRITICAL(&qMux);
  return ok;
}

// ---------- LCD ----------

String statusLine1 = "SignSpeaker";
String statusLine2 = "Waiting...";
unsigned long resultUntil = 0;
const unsigned long RESULT_TIME = 4500;

void lcdLines(String l1, String l2) {
  l1 = l1.substring(0, 16);
  l2 = l2.substring(0, 16);
  while (l1.length() < 16) l1 += ' ';
  while (l2.length() < 16) l2 += ' ';
  lcd.setCursor(0, 0);
  lcd.print(l1);
  lcd.setCursor(0, 1);
  lcd.print(l2);
}

void showResult(const String &word) {
  if (word == "Unknown") {
    lcdLines("Unknown", "Gesture");
  } else {
    int bar = word.indexOf('|');
    if (bar >= 0) {
      lcdLines(word.substring(0, bar), word.substring(bar + 1));
    } else if (word.length() > 16) {
      int splitIdx = 16;
      int spaceIdx = word.lastIndexOf(' ', 16);
      if (spaceIdx > 0) splitIdx = spaceIdx;
      lcdLines(word.substring(0, splitIdx), word.substring(splitIdx + 1));
    } else {
      lcdLines("Detected:", word);
    }
  }
  resultUntil = millis() + RESULT_TIME;
}

// ---------- Wi-Fi + MQTT ----------

WiFiClient net;
WiFiUDP udp;
bool udpStarted = false;
IPAddress learnedBrokerIp;
bool hasLearnedBroker = false;
PubSubClient mqtt(net);
String mqttClientId;
unsigned long lastMqttTry = 0;
unsigned long lastWifiTry = 0;
#define WIFI_RETRY_MS 60000
const char *currentMqttHost = MQTT_HOST;

void info(const String &text) {
  Serial.println("I," + text);
  if (mqtt.connected()) mqtt.publish(MQTT_TOPIC_INFO, text.c_str());
}

// Idle screen line 2 when no laptop is talking to us: shows why.
String linkLine() {
  if (WiFi.status() != WL_CONNECTED) return "No Wi-Fi";
  if (!mqtt.connected()) return "No MQTT broker";
  return "Waiting...";
}

bool connectWiFi(bool showOnLcd) {
  WiFi.mode(WIFI_STA);
  WiFi.setTxPower(WIFI_POWER_15dBm);  // avoid brownout reboot when Wi-Fi + LCD backlight start together
  WiFi.setSleep(false);               // modem sleep drops ESP-NOW packets
  WiFi.setAutoReconnect(true);
  WiFi.disconnect(false);
  delay(100);

  if (showOnLcd) lcdLines("SignSpeaker", "Scanning Wi-Fi..");
  int found = WiFi.scanNetworks();
  const KnownNetwork *best = nullptr;
  int bestRssi = -1000;
  for (int i = 0; i < found; i++) {
    for (const KnownNetwork &k : KNOWN_NETWORKS) {
      if (WiFi.SSID(i) == k.ssid && WiFi.RSSI(i) > bestRssi) {
        best = &k;
        bestRssi = WiFi.RSSI(i);
      }
    }
  }
  WiFi.scanDelete();

  if (best) {
    if (showOnLcd) lcdLines("Wi-Fi Connecting", best->ssid);
    Serial.printf("Wi-Fi: connecting to %s (%d dBm)\n", best->ssid, bestRssi);
    WiFi.begin(best->ssid, best->password);
    unsigned long start = millis();
    while (WiFi.status() != WL_CONNECTED && millis() - start < WIFI_CONNECT_TIMEOUT_MS) {
      delay(200);
    }
  } else {
    // Known network not in range — don't waste 10s blocking! Stay on ESP-NOW immediately.
    Serial.println("I,Wi-Fi network not in range - staying on USB + ESP-NOW");
  }

  // Record retry timestamp AFTER scan/connect finishes (not before!) so we don't spin in a loop.
  lastWifiTry = millis();

  if (WiFi.status() == WL_CONNECTED) {
    if (best) currentMqttHost = best->mqttHost;
    net.setNoDelay(true);
    if (hasLearnedBroker) mqtt.setServer(learnedBrokerIp, MQTT_PORT);
    else mqtt.setServer(currentMqttHost, MQTT_PORT);
    if (!udpStarted) {
      udp.begin(UDP_CMD_PORT);
      udpStarted = true;
    }
    Serial.printf("I,Wi-Fi connected, IP %s, channel %d, broker %s\n",
                  WiFi.localIP().toString().c_str(), WiFi.channel(), currentMqttHost);
    if (showOnLcd) {
      lcdLines("Wi-Fi OK", WiFi.localIP().toString());
      delay(500);
    }
    return true;
  } else {
    // Keep ESP-NOW working on the fallback channel while Wi-Fi is unavailable.
    WiFi.disconnect(false);
    Serial.println("I,Wi-Fi not connected (check secrets.h) - USB + ESP-NOW active");
    esp_wifi_set_promiscuous(true);
    esp_wifi_set_channel(ESPNOW_CHANNEL, WIFI_SECOND_CHAN_NONE);
    esp_wifi_set_promiscuous(false);
    return false;
  }
}

void handleCommand(const String &line);

void onMqttMessage(char *topic, byte *payload, unsigned int len) {
  if (strcmp(topic, MQTT_TOPIC_CMD) != 0 || len == 0 || len > 64) return;
  String line;
  line.reserve(len);
  for (unsigned int i = 0; i < len; i++) line += (char)payload[i];
  line.trim();
  if (line.length() > 0) handleCommand(line);
}

// Non-blocking: tries at most every MQTT_RETRY_MS so ESP-NOW handling never stalls for long.
void ensureMqtt() {
  if (mqtt.connected() || WiFi.status() != WL_CONNECTED) return;
  if (millis() - lastMqttTry < MQTT_RETRY_MS) return;
  lastMqttTry = millis();

  net.setNoDelay(true);
  bool ok = mqtt.connect(mqttClientId.c_str(), MQTT_USER, MQTT_PASSWORD,
                         MQTT_TOPIC_STATUS, 1, true, "offline");
  if (ok) {
    mqtt.subscribe(MQTT_TOPIC_CMD, 0);
    mqtt.publish(MQTT_TOPIC_STATUS, "online", true);
    info("SignSpeaker receiver online over Wi-Fi, IP " + WiFi.localIP().toString() + ", MAC " + WiFi.macAddress());
  } else {
    Serial.printf("I,MQTT connect to %s:%d failed, state %d\n", currentMqttHost, MQTT_PORT, mqtt.state());
  }
}

// ---------- host (laptop) link ----------

unsigned long lastHostMs = 0;
const unsigned long HOST_TIMEOUT = 3000;
String serialBuf;

bool hostConnected() {
  return lastHostMs != 0 && millis() - lastHostMs < HOST_TIMEOUT;
}

void handleCommand(const String &line) {
  lastHostMs = millis();

  if (line == "H") return;

  if (line.startsWith("W,")) {
    showResult(line.substring(2));
  } else if (line.startsWith("L,")) {
    String rest = line.substring(2);
    int bar = rest.indexOf('|');
    statusLine1 = bar >= 0 ? rest.substring(0, bar) : rest;
    statusLine2 = bar >= 0 ? rest.substring(bar + 1) : "";
    if (millis() >= resultUntil) lcdLines(statusLine1, statusLine2);
  }
}

void readUdpCommands() {
  if (!udpStarted || WiFi.status() != WL_CONNECTED) return;
  int packetSize = udp.parsePacket();
  if (packetSize <= 0) return;
  char buf[96];
  int len = udp.read(buf, sizeof(buf) - 1);
  if (len <= 0) return;
  buf[len] = '\0';
  String line(buf);
  line.trim();
  if (line.length() == 0) return;

  // Auto-learn the laptop's real IP from UDP packets so MQTT connects even if DHCP changed the IP
  IPAddress senderIp = udp.remoteIP();
  if (senderIp != IPAddress(0, 0, 0, 0) && (!hasLearnedBroker || learnedBrokerIp != senderIp)) {
    learnedBrokerIp = senderIp;
    hasLearnedBroker = true;
    if (!mqtt.connected()) mqtt.setServer(learnedBrokerIp, MQTT_PORT);
  }
  handleCommand(line);
}

void readSerialCommands() {
  while (Serial.available()) {
    char c = Serial.read();
    if (c == '\n') {
      serialBuf.trim();
      if (serialBuf.length() > 0) handleCommand(serialBuf);
      serialBuf = "";
    } else if (serialBuf.length() < 64) {
      serialBuf += c;
    }
  }
}

// ---------- standalone rule-based classifier (used when no laptop) ----------

const float MOVEMENT_START = 0.20;
const float MOVEMENT_END = 0.12;
const unsigned long QUIET_TIME = 250;
const unsigned long MIN_GESTURE_TIME = 120;
const unsigned long MAX_GESTURE_TIME = 1500;
const unsigned long COOLDOWN_TIME = 700;

bool gestureActive = false;
unsigned long gestureStart = 0;
unsigned long quietSince = 0;
unsigned long cooldownUntil = 0;
float minX, maxX, minY, maxY, minZ, maxZ;
float peakX, peakY, peakZ;
bool hasPrevFlex = false;
int prevFlex[5] = { 0, 0, 0, 0, 0 };
int minFlex[5], maxFlex[5];
const int FLEX_START_DELTA = 140;
const int FLEX_END_DELTA = 60;

void resetGesture(const Packet &p) {
  const GyroData &d = p.d;
  minX = maxX = d.gyroX;
  minY = maxY = d.gyroY;
  minZ = maxZ = d.gyroZ;
  peakX = fabs(d.gyroX);
  peakY = fabs(d.gyroY);
  peakZ = fabs(d.gyroZ);
  for (int i = 0; i < 5; i++) {
    minFlex[i] = maxFlex[i] = p.hasFlex ? p.flex[i] : 0;
  }
}

void trackGesture(const Packet &p) {
  const GyroData &d = p.d;
  minX = min(minX, d.gyroX);
  maxX = max(maxX, d.gyroX);
  minY = min(minY, d.gyroY);
  maxY = max(maxY, d.gyroY);
  minZ = min(minZ, d.gyroZ);
  maxZ = max(maxZ, d.gyroZ);
  peakX = max(peakX, (float)fabs(d.gyroX));
  peakY = max(peakY, (float)fabs(d.gyroY));
  peakZ = max(peakZ, (float)fabs(d.gyroZ));
  if (p.hasFlex) {
    for (int i = 0; i < 5; i++) {
      minFlex[i] = min(minFlex[i], p.flex[i]);
      maxFlex[i] = max(maxFlex[i], p.flex[i]);
    }
  }
}

String classifyRules() {
  float rangeX = maxX - minX;
  float rangeY = maxY - minY;
  float rangeZ = maxZ - minZ;

  int maxFlexSpan = 0;
  for (int i = 0; i < 5; i++) {
    int span = maxFlex[i] - minFlex[i];
    if (span > maxFlexSpan) maxFlexSpan = span;
  }

  if (rangeX > 0.70 && rangeY > 0.40 && rangeZ > 0.50) return "Hello";
  if (rangeY > 0.65 && rangeY > rangeX * 1.15 && rangeY > rangeZ * 1.15) return "I am";
  if (rangeZ > 0.70 && rangeX > 0.25 && rangeZ > rangeY) return "Thanks";
  if (maxFlexSpan > 220 && rangeX < 0.40 && rangeY < 0.40) return "Mohamed";
  if (rangeX < 0.30 && rangeY < 0.30 && rangeZ < 0.30) return "Reem";
  return "Unknown";
}

void standaloneStep(const Packet &p) {
  const GyroData &d = p.d;
  unsigned long now = p.ms;
  float movement = sqrt(d.gyroX * d.gyroX + d.gyroY * d.gyroY + d.gyroZ * d.gyroZ);

  int flexMotion = 0;
  if (p.hasFlex) {
    if (hasPrevFlex) {
      for (int i = 0; i < 5; i++) {
        int delta = abs(p.flex[i] - prevFlex[i]);
        if (delta > flexMotion) flexMotion = delta;
      }
    }
    for (int i = 0; i < 5; i++) prevFlex[i] = p.flex[i];
    hasPrevFlex = true;
  }

  bool moving = (movement > MOVEMENT_START) || (flexMotion > FLEX_START_DELTA);
  bool still = (movement < MOVEMENT_END) && (flexMotion < FLEX_END_DELTA);

  if (!gestureActive) {
    if (now >= cooldownUntil && moving) {
      gestureActive = true;
      gestureStart = now;
      quietSince = 0;
      resetGesture(p);
    }
    return;
  }

  trackGesture(p);

  if (still) {
    if (quietSince == 0) quietSince = now;
  } else {
    quietSince = 0;
  }

  unsigned long duration = now - gestureStart;
  bool quietDone = quietSince != 0 && now - quietSince >= QUIET_TIME;

  if (quietDone || duration >= MAX_GESTURE_TIME) {
    gestureActive = false;
    cooldownUntil = now + COOLDOWN_TIME;
    if (duration >= MIN_GESTURE_TIME) {
      showResult(classifyRules());
    }
  }
}

// ---------- main ----------

void setup() {
  Serial.begin(115200);
  delay(200);

  Wire.begin(21, 22);
  lcd.init();
  lcd.backlight();
  lcdLines("SignSpeaker", "Starting...");

  connectWiFi(true);

  if (esp_now_init() != ESP_OK) {
    lcdLines("ESP-NOW", "init failed");
    Serial.println("I,ESP-NOW init failed");
    delay(2000);
    ESP.restart();
  }

  esp_now_register_recv_cb(onDataRecv);

  // Immediately leave "Starting..." screen once ESP-NOW is ready
  statusLine2 = linkLine();
  lcdLines(statusLine1, statusLine2);

  mqttClientId = "signspeaker-receiver-" + WiFi.macAddress();
  mqttClientId.replace(":", "");
  net.setNoDelay(true);
  mqtt.setServer(currentMqttHost, MQTT_PORT);
  mqtt.setCallback(onMqttMessage);
  mqtt.setKeepAlive(30);
  mqtt.setSocketTimeout(2);
  ensureMqtt();

  Serial.print("I,SignSpeaker receiver ready, MAC ");
  Serial.println(WiFi.macAddress());
  statusLine2 = linkLine();
  lcdLines(statusLine1, statusLine2);
}

void loop() {
  // Retry Wi-Fi quietly in background ONLY when idle, no USB host is connected,
  // and no gesture/LCD result is active — never overwrite the LCD with "Connecting..."!
  if (!hostConnected() && !gestureActive && resultUntil == 0 &&
      WiFi.status() != WL_CONNECTED && millis() - lastWifiTry > WIFI_RETRY_MS) {
    connectWiFi(false);
  }

  ensureMqtt();
  mqtt.loop();
  readUdpCommands();
  readSerialCommands();

  // Active status heartbeat to broker every 3s: ensures keepalive never expires
  // and re-asserts online status so the dashboard never shows spurious offline
  static unsigned long lastStatusPub = 0;
  if (mqtt.connected() && millis() - lastStatusPub >= 3000) {
    lastStatusPub = millis();
    mqtt.publish(MQTT_TOPIC_STATUS, "online", true);
  }

  Packet p;
  while (popPacket(p)) {
    if (p.hasFlex) {
      Serial.printf("D,%lu,%.3f,%.3f,%.3f,%d,%d,%d,%d,%d\n",
                    (unsigned long)p.ms, p.d.gyroX, p.d.gyroY, p.d.gyroZ,
                    p.flex[0], p.flex[1], p.flex[2], p.flex[3], p.flex[4]);
    } else {
      Serial.printf("D,%lu,%.3f,%.3f,%.3f\n",
                    (unsigned long)p.ms, p.d.gyroX, p.d.gyroY, p.d.gyroZ);
    }

    if (!hostConnected()) standaloneStep(p);
  }

  static bool wasHost = false;
  bool host = hostConnected();
  if (host != wasHost) {
    wasHost = host;
    if (!host) {
      statusLine1 = "SignSpeaker";
      statusLine2 = linkLine();
    }
    gestureActive = false;
    if (millis() >= resultUntil) lcdLines(statusLine1, statusLine2);
  }

  // No laptop: keep the idle screen showing the Wi-Fi / broker state as it changes.
  if (!host) {
    String l2 = linkLine();
    if (l2 != statusLine2) {
      statusLine2 = l2;
      if (millis() >= resultUntil) lcdLines(statusLine1, statusLine2);
    }
  }

  if (resultUntil != 0 && millis() >= resultUntil) {
    resultUntil = 0;
    lcdLines(statusLine1, statusLine2);
  }
}
