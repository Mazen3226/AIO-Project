// Network settings for the receiver ESP32. Keep this file private (it contains passwords).
// A template without secrets is in secrets.example.h.

struct KnownNetwork {
  const char *ssid;
  const char *password;
  const char *mqttHost;
};

// Wi-Fi networks the receiver may join (matches sender.ino):
static const KnownNetwork KNOWN_NETWORKS[] = {
  { "SignSpeaker", "12444666666", "192.168.1.103" },
};

// Fallback defaults if multi-network scan is not used:
#define WIFI_SSID     "SignSpeaker"
#define WIFI_PASSWORD "12444666666"
#define MQTT_HOST     "192.168.1.103"

#define MQTT_PORT     1883
#define MQTT_USER     "glove"
#define MQTT_PASSWORD "FtX3BrufeC3DtUxi9mcz"