// Network settings for the glove sender. Keep this file private (it contains passwords).
// A template without secrets is in secrets.example.h.

// Wi-Fi networks the glove may join (2.4 GHz only - the ESP32 has no 5 GHz radio).
// It joins the strongest one it can see and connects to that network's broker IP,
// which is the laptop's Wi-Fi address on that network.
struct KnownNetwork {
  const char *ssid;
  const char *password;
  const char *mqttHost;
};

static const KnownNetwork KNOWN_NETWORKS[] = {
  { "SignSpeaker", "12444666666", "192.168.1.103" },
};

// Mosquitto login (see mqtt/credentials.env)
#define MQTT_PORT     1883
#define MQTT_USER     "glove"
#define MQTT_PASSWORD "FtX3BrufeC3DtUxi9mcz"