// SignSpeaker - Glove / Sender, ESP8266 version (NodeMCU / Wemos D1 mini)
//
// Same job as firmware/sender (ESP32): reads the MPU6050 gyroscope and sends
// gyroX/Y/Z to the ESP32 receiver over ESP-NOW every ~40 ms. Only gyro data is sent,
// using the same GyroData packet, so the receiver doesn't need a different format.
//
// MPU6050 wiring (NodeMCU labels):
//   VCC -> 3V3, GND -> GND, SDA -> D2 (GPIO4), SCL -> D1 (GPIO5)
//
// Board in Arduino IDE: "NodeMCU 1.0 (ESP-12E Module)" (esp8266 core)

#include <ESP8266WiFi.h>
#include <espnow.h>
#include <Wire.h>
#include <Adafruit_MPU6050.h>
#include <Adafruit_Sensor.h>

// Both boards must use the same channel. Must match receiver.ino.
#define ESPNOW_CHANNEL 1

#define SEND_INTERVAL_MS 40

#define SDA_PIN 4  // D2
#define SCL_PIN 5  // D1

// Receiver ESP32 MAC: D4:E9:F4:ED:B9:A4
uint8_t receiverMAC[] = {
  0xD4,
  0xE9,
  0xF4,
  0xED,
  0xB9,
  0xA4
};

typedef struct {

  float gyroX;
  float gyroY;
  float gyroZ;

} GyroData;

Adafruit_MPU6050 mpu;
GyroData data;

void setup() {
  Serial.begin(115200);
  delay(200);
  Serial.println();

  Wire.begin(SDA_PIN, SCL_PIN);

  while (!mpu.begin()) {
    Serial.println("MPU6050 not found - check wiring (SDA D2, SCL D1)");
    delay(1000);
  }

  mpu.setGyroRange(MPU6050_RANGE_500_DEG);
  mpu.setFilterBandwidth(MPU6050_BAND_21_HZ);
  Serial.println("MPU6050 ready");

  WiFi.mode(WIFI_STA);
  WiFi.disconnect();
  wifi_set_channel(ESPNOW_CHANNEL);

  if (esp_now_init() != 0) {
    Serial.println("ESP-NOW init failed - restarting");
    delay(1000);
    ESP.restart();
  }

  esp_now_set_self_role(ESP_NOW_ROLE_CONTROLLER);

  if (esp_now_add_peer(receiverMAC, ESP_NOW_ROLE_SLAVE, ESPNOW_CHANNEL, NULL, 0) != 0) {
    Serial.println("Failed to add receiver peer");
  }

  // The receiver only accepts packets from known glove MACs - add this one there.
  Serial.print("Sender MAC: ");
  Serial.println(WiFi.macAddress());
}

void loop() {
  sensors_event_t a, g, temp;
  mpu.getEvent(&a, &g, &temp);

  data.gyroX = g.gyro.x;
  data.gyroY = g.gyro.y;
  data.gyroZ = g.gyro.z;

  esp_now_send(receiverMAC, (uint8_t *)&data, sizeof(data));

  Serial.printf("GYRO X: %.2f  Y: %.2f  Z: %.2f\n", data.gyroX, data.gyroY, data.gyroZ);

  delay(SEND_INTERVAL_MS);
}
