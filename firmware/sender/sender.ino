// SignSpeaker - Glove / Sender ESP32
// MAC: 78:1C:3C:CB:31:00
//
// Reads the MPU6050 gyroscope and the 5 flex sensors every ~40 ms (~25 samples/s) and:
//   - publishes them over Wi-Fi to the Mosquitto broker on the laptop (MQTT)
//   - sends them to the receiver ESP32 over ESP-NOW (for the LCD)
//   - prints them on the USB serial port
//
// MPU6050 wiring: VCC -> 3.3V, GND -> GND, SDA -> GPIO 21, SCL -> GPIO 22
//
// Flex sensors (voltage divider, ADC1 pins so they work while Wi-Fi is on):
//   thumb  -> GPIO 32
//   index  -> GPIO 33
//   middle -> GPIO 34
//   ring   -> GPIO 35
//   pinky  -> GPIO 36
// Raw ADC values (0-4095) are sent. Straight/bent calibration is done in Node-RED.
//
// MQTT topics:
//   signspeaker/glove/data    D,<ms>,<gx>,<gy>,<gz>,<thumb>,<index>,<middle>,<ring>,<pinky>
//   signspeaker/glove/status  online / offline (retained, offline is the last will)
//
// Wi-Fi networks (each with its broker IP) and the MQTT login are in secrets.h.

#include <WiFi.h>
#include <esp_now.h>
#include <esp_wifi.h>
#include <PubSubClient.h>
#include <Wire.h>
#include <Adafruit_MPU6050.h>
#include <Adafruit_Sensor.h>
#include "secrets.h"

// ESP-NOW has to use the Wi-Fi router's channel while connected to it. This channel
// is only used when Wi-Fi is unavailable. The receiver must be on the same channel.
#define ESPNOW_FALLBACK_CHANNEL 1

#define SEND_INTERVAL_MS 40
#define WIFI_CONNECT_TIMEOUT_MS 6000
#define MQTT_RETRY_MS 2000
#define WIFI_RETRY_MS 60000  // rescan every 60s if Wi-Fi is down so ESP-NOW stays smooth

// Readings averaged per flex sensor per packet, to reduce ADC noise.
#define FLEX_OVERSAMPLE 4

#define MQTT_TOPIC_DATA "signspeaker/glove/data"
#define MQTT_TOPIC_STATUS "signspeaker/glove/status"

// Receiver ESP32 MAC: D4:E9:F4:ED:B9:A4
uint8_t receiverMAC[] = {
  0xD4,
  0xE9,
  0xF4,
  0xED,
  0xB9,
  0xA4
};

// thumb, index, middle, ring, pinky
const int FLEX_PINS[5] = { 32, 33, 34, 35, 36 };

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

Adafruit_MPU6050 mpu;
GestureData data;

WiFiClient net;
PubSubClient mqtt(net);
String mqttClientId;
unsigned long lastMqttTry = 0;
unsigned long lastWifiTry = 0;
const KnownNetwork *currentNet = nullptr;

int readFlex(int pin) {
  long sum = 0;
  for (int i = 0; i < FLEX_OVERSAMPLE; i++) sum += analogRead(pin);
  return sum / FLEX_OVERSAMPLE;
}

// Why the last Wi-Fi attempt failed (from the Wi-Fi driver), printed after a failed connect.
volatile int lastWifiReason = 0;

const char *wifiReasonText(int r) {
  switch (r) {
    case 2: case 202: return "authentication failed (wrong password?)";
    case 15: case 204: return "handshake timeout (wrong password?)";
    case 201: return "network not found";
    case 203: return "association failed";
    case 200: return "beacon timeout (signal too weak?)";
    case 0: return "no reason reported";
    default: return "see ESP32 wifi_err_reason_t";
  }
}

// Scans for the networks listed in secrets.h, joins the strongest one and remembers
// that network's broker IP. Returns true when connected.
bool connectWiFi() {
  WiFi.mode(WIFI_STA);
  WiFi.setTxPower(WIFI_POWER_15dBm);  // avoid brownout dips on battery/USB power
  WiFi.setSleep(false);               // lower, steadier latency for 25 messages/s
  WiFi.setAutoReconnect(true);
  WiFi.disconnect(false);
  delay(100);

  Serial.println("Wi-Fi: scanning...");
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
    Serial.printf("Wi-Fi: connecting to %s (%d dBm)", best->ssid, bestRssi);
    WiFi.begin(best->ssid, best->password);
    unsigned long start = millis();
    while (WiFi.status() != WL_CONNECTED && millis() - start < WIFI_CONNECT_TIMEOUT_MS) {
      delay(250);
      Serial.print('.');
    }
    Serial.println();
  } else {
    Serial.printf("Wi-Fi: none of the %d known networks found (saw %d networks)\n",
                  (int)(sizeof(KNOWN_NETWORKS) / sizeof(KNOWN_NETWORKS[0])), found);
  }

  // Set retry timestamp AFTER scan/connect finishes so ESP-NOW never stalls in a loop.
  lastWifiTry = millis();

  if (best && WiFi.status() == WL_CONNECTED) {
    currentNet = best;
    net.setNoDelay(true);  // disable Nagle's algorithm for instant telemetry delivery
    mqtt.setServer(currentNet->mqttHost, MQTT_PORT);
    Serial.printf("Wi-Fi: connected to %s, IP %s, channel %d, broker %s\n", currentNet->ssid,
                  WiFi.localIP().toString().c_str(), WiFi.channel(), currentNet->mqttHost);
    return true;
  }

  // Keep ESP-NOW working without the router.
  currentNet = nullptr;
  if (best) Serial.printf("Wi-Fi: failed, reason %d: %s\n", lastWifiReason, wifiReasonText(lastWifiReason));
  WiFi.disconnect();
  Serial.println("Wi-Fi: not connected (check secrets.h) - ESP-NOW only, retrying later");
  esp_wifi_set_promiscuous(true);
  esp_wifi_set_channel(ESPNOW_FALLBACK_CHANNEL, WIFI_SECOND_CHAN_NONE);
  esp_wifi_set_promiscuous(false);
  return false;
}
void setupEspNow() {
  if (esp_now_init() != ESP_OK) {
    Serial.println("ESP-NOW init failed");
    return;
  }

  esp_now_peer_info_t peerInfo = {};
  memcpy(peerInfo.peer_addr, receiverMAC, 6);
  peerInfo.channel = 0;  // 0 = current Wi-Fi channel
  peerInfo.encrypt = false;

  if (esp_now_add_peer(&peerInfo) != ESP_OK) {
    Serial.println("Failed to add receiver peer");
  }
}

// Non-blocking: tries at most every MQTT_RETRY_MS so sensor reading never stalls for long.
void ensureMqtt() {
  if (mqtt.connected() || WiFi.status() != WL_CONNECTED || !currentNet) return;
  if (millis() - lastMqttTry < MQTT_RETRY_MS) return;
  lastMqttTry = millis();

  Serial.printf("MQTT: connecting to %s:%d ... ", currentNet->mqttHost, MQTT_PORT);
  bool ok = mqtt.connect(mqttClientId.c_str(), MQTT_USER, MQTT_PASSWORD,
                         MQTT_TOPIC_STATUS, 1, true, "offline");
  if (ok) {
    mqtt.publish(MQTT_TOPIC_STATUS, "online", true);
    Serial.println("connected");
  } else {
    // -4 timeout, -2 network failed (broker unreachable / firewall), 4 bad credentials, 5 not authorised
    Serial.printf("failed, state %d\n", mqtt.state());
  }
}

void setup() {
  Serial.begin(115200);
  delay(200);

  analogReadResolution(12);
  analogSetAttenuation(ADC_11db);  // full 0-3.3 V range
  for (int i = 0; i < 5; i++) pinMode(FLEX_PINS[i], INPUT);

  Wire.begin(21, 22);

  while (!mpu.begin()) {
    Serial.println("MPU6050 not found - check wiring (SDA 21, SCL 22)");
    delay(1000);
  }

  mpu.setGyroRange(MPU6050_RANGE_500_DEG);
  mpu.setFilterBandwidth(MPU6050_BAND_21_HZ);
  Serial.println("MPU6050 ready");

  WiFi.onEvent([](WiFiEvent_t, WiFiEventInfo_t info) {
    lastWifiReason = info.wifi_sta_disconnected.reason;
  }, ARDUINO_EVENT_WIFI_STA_DISCONNECTED);

  connectWiFi();
  setupEspNow();

  mqttClientId = "signspeaker-glove-" + WiFi.macAddress();
  mqttClientId.replace(":", "");
  net.setNoDelay(true);   // disable TCP delay
  mqtt.setKeepAlive(30);  // resilient keepalive so temporary latency does not trigger timeout
  mqtt.setSocketTimeout(2);

  Serial.print("Sender MAC: ");
  Serial.println(WiFi.macAddress());
}

void loop() {
  // Lost the network (or never had one): rescan now and then. Blocks up to ~13 s.
  if (WiFi.status() != WL_CONNECTED && millis() - lastWifiTry > WIFI_RETRY_MS) connectWiFi();
  ensureMqtt();
  mqtt.loop();

  sensors_event_t a, g, temp;
  mpu.getEvent(&a, &g, &temp);

  data.gyroX = g.gyro.x;
  data.gyroY = g.gyro.y;
  data.gyroZ = g.gyro.z;

  data.thumb = readFlex(FLEX_PINS[0]);
  data.index = readFlex(FLEX_PINS[1]);
  data.middle = readFlex(FLEX_PINS[2]);
  data.ring = readFlex(FLEX_PINS[3]);
  data.pinky = readFlex(FLEX_PINS[4]);

  esp_now_send(
    receiverMAC,
    (uint8_t *)&data,
    sizeof(data)
  );

  if (mqtt.connected()) {
    char line[96];
    snprintf(line, sizeof(line), "D,%lu,%.3f,%.3f,%.3f,%d,%d,%d,%d,%d",
             (unsigned long)millis(), data.gyroX, data.gyroY, data.gyroZ,
             data.thumb, data.index, data.middle, data.ring, data.pinky);
    mqtt.publish(MQTT_TOPIC_DATA, line);
  }

  Serial.printf("GYRO X: %.2f  Y: %.2f  Z: %.2f  FLEX: %d %d %d %d %d\n",
                data.gyroX, data.gyroY, data.gyroZ,
                data.thumb, data.index, data.middle, data.ring, data.pinky);

  // Maintain steady 25 Hz cadence without drift
  static unsigned long lastLoop = 0;
  while (millis() - lastLoop < SEND_INTERVAL_MS) {
    delay(1);
  }
  lastLoop = millis();
}
