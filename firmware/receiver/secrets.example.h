// Network settings for the receiver (same Wi-Fi, broker and MQTT login as the glove). Copy to secrets.h and fill in.
// A template without secrets is in secrets.example.h.

// Wi-Fi the glove joins (2.4 GHz only - the ESP32 has no 5 GHz radio).
#define WIFI_SSID     "your-wifi-name"
#define WIFI_PASSWORD "PUT-YOUR-WIFI-PASSWORD-HERE"

// Mosquitto broker on the laptop (its Wi-Fi IP address).
#define MQTT_HOST     "192.168.x.x"
#define MQTT_PORT     1883
#define MQTT_USER     "glove"
#define MQTT_PASSWORD "see mqtt/credentials.env"