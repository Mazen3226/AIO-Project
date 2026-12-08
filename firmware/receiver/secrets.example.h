// Network settings for the receiver (same Wi-Fi, broker and MQTT login as the glove). Copy to secrets.h and fill in.
// A template without secrets is in secrets.example.h.

// Wi-Fi networks the receiver may join (2.4 GHz only - the ESP32 has no 5 GHz radio).
// It joins the strongest one it can see and connects to that network's broker IP.
struct KnownNetwork {
  const char *ssid;
  const char *password;
  const char *mqttHost;
};

static const KnownNetwork KNOWN_NETWORKS[] = {
  { "your-wifi-name", "PUT-YOUR-WIFI-PASSWORD-HERE", "192.168.x.x" },
};

// Fallback Wi-Fi / broker if no known network matched in scan
#define WIFI_SSID     "your-wifi-name"
#define WIFI_PASSWORD "PUT-YOUR-WIFI-PASSWORD-HERE"

// Mosquitto broker on the laptop (its Wi-Fi IP address).
#define MQTT_HOST     "192.168.x.x"
#define MQTT_PORT     1883
#define MQTT_USER     "glove"
#define MQTT_PASSWORD "see mqtt/credentials.env"