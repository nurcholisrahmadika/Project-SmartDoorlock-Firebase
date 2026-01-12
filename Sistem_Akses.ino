#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <WiFi.h>
#include <SPI.h>
#include <MFRC522.h>
#include <FirebaseESP32.h>
#include <NTPClient.h>
#include <WiFiUdp.h>

#define WIFI_SSID "CHYLLL"
#define WIFI_PASSWORD "00000000"
#define FIREBASE_HOST "pintu-otomatis-c7f52-default-rtdb.asia-southeast1.firebasedatabase.app/"
#define FIREBASE_AUTH "uYRBHf8JyczasW05f0RV6g3DIgqcfn382MlbGKPf"
FirebaseData fbdo;
FirebaseAuth auth;
FirebaseConfig config;
WiFiUDP ntpUDP;
NTPClient timeClient(ntpUDP, "pool.ntp.org", 25200, 60000);

LiquidCrystal_I2C lcd(0x27, 16, 2);

#define RELAY_PIN 27
#define LED_HIJAU 12
#define LED_MERAH 14
#define BUZZER 25
#define BUTTON_PIN 34
#define SS_PIN 21
#define RST_PIN 22
MFRC522 rfid(SS_PIN, RST_PIN);

int buttonState = 1;
WiFiClient client;

void setup() {
  Serial.begin(115200);
  Serial.println("Memulai sistem...");

  Wire.begin(17, 16);
  lcd.init();
  lcd.backlight();
  lcd.setCursor(0, 0);
  lcd.print("Sistem Mulai...");
  delay(1000);

  SPI.begin();
  rfid.PCD_Init();
  pinMode(RELAY_PIN, OUTPUT);
  digitalWrite(RELAY_PIN, LOW);

  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("RFID Siap");

  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("Menghubungkan");
  lcd.setCursor(0, 1);
  lcd.print("ke WiFi...");
  while (WiFi.status() != WL_CONNECTED) {
    delay(1000);
    Serial.print(".");
  }

  Serial.println("\nWiFi Terhubung!");
  Serial.print("IP: ");
  Serial.println(WiFi.localIP());
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("WiFi Terhubung!");

  lcd.setCursor(0, 1);
  lcd.print("Firebase...");
  config.host = FIREBASE_HOST;
  config.signer.tokens.legacy_token = FIREBASE_AUTH;
  Firebase.begin(&config, &auth);
  Firebase.reconnectWiFi(true);

  if (Firebase.ready()) {
    Serial.println("Firebase siap digunakan.");
    lcd.clear();
    lcd.setCursor(0, 0);
    lcd.print("Firebase OK!");
  } else {
    Serial.println("Firebase gagal!");
    lcd.clear();
    lcd.setCursor(0, 0);
    lcd.print("Firebase Error!");
  }

  timeClient.begin();
  timeClient.update();

  pinMode(LED_HIJAU, OUTPUT);
  pinMode(LED_MERAH, OUTPUT);
  pinMode(BUZZER, OUTPUT);
  pinMode(BUTTON_PIN, INPUT_PULLUP);

  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("Scan Kartu...");
}

void loop() {
  buttonState = digitalRead(BUTTON_PIN);
  if (buttonState == LOW) {
    lcd.clear();
    lcd.setCursor(0, 0);
    lcd.print("Tombol Manual!");

    digitalWrite(LED_HIJAU, HIGH);
    digitalWrite(RELAY_PIN, HIGH);
    delay(5000);
    digitalWrite(RELAY_PIN, LOW);
    digitalWrite(LED_HIJAU, LOW);

    lcd.clear();
    lcd.setCursor(0, 0);
    lcd.print("Pintu Terkunci");
    delay(2000);
  }

  timeClient.update();
  lcd.setCursor(0, 0);
  lcd.print("Scan Kartu...  ");

  if (!rfid.PICC_IsNewCardPresent() || !rfid.PICC_ReadCardSerial()) {
    delay(500);
    return;
  }

  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("Kartu Terdeteksi!");

  String uid = "";
  for (byte i = 0; i < rfid.uid.size; i++) {
    if (rfid.uid.uidByte[i] < 0x10) uid += "0";
    uid += String(rfid.uid.uidByte[i], HEX);
  }
  uid.toUpperCase();

  Serial.println("UID: " + uid);
  lcd.setCursor(0, 1);
  lcd.print("UID: " + uid);

  String pathNama = "/DaftarPengguna/" + uid + "/NamaPengguna";
  String pathNIM = "/DaftarPengguna/" + uid + "/Nim";
  String pathAngkatan = "/DaftarPengguna/" + uid + "/Angkatan";
  String namaPengguna = "";
  String nim = "";
  String angkatan = "";

  Serial.println("Cek UID: " + uid);
  Serial.println("Cek path Nama: " + pathNama);
  Serial.println("Cek path NIM : " + pathNIM);
  Serial.println("Cek path Angkatan : " + pathAngkatan);

  bool aksesDiberikan = false;

  if (Firebase.getString(fbdo, pathNama)) {
    Serial.println("Berhasil ambil Nama.");
    Serial.print("Tipe data Nama: ");
    Serial.println(fbdo.dataType());

    if (fbdo.dataType() == "string") {
      namaPengguna = fbdo.stringData();
      Serial.println("Nama Pengguna: " + namaPengguna);
      aksesDiberikan = true;
    } else {
      Serial.println("Tipe data Nama bukan string!");
    }
  } else {
    Serial.println("Gagal ambil Nama! Alasan: " + fbdo.errorReason());
  }

  if (aksesDiberikan) {
    if (Firebase.getString(fbdo, pathNIM)) {
      if (fbdo.dataType() == "string") {
        nim = fbdo.stringData();
        Serial.println("NIM: " + nim);
      } else {
        Serial.println("Tipe data NIM bukan string!");
      }
    } else {
      Serial.println("Gagal ambil NIM! Alasan: " + fbdo.errorReason());
    }
    if (Firebase.getString(fbdo, pathAngkatan)) {
      if (fbdo.dataType() == "string") {
        angkatan = fbdo.stringData();
        Serial.println("Angkatan: " + angkatan);
      } else {
        Serial.println("Tipe data Angkatan bukan string!");
      }
    } else {
      Serial.println("Gagal ambil Angkatan! Alasan: " + fbdo.errorReason());
    }

    lcd.clear();
    lcd.setCursor(0, 0);
    lcd.print("Akses Diberikan!");
    lcd.setCursor(0, 1);
    lcd.print(namaPengguna);

    digitalWrite(BUZZER, HIGH);
    delay(500);
    digitalWrite(BUZZER, LOW);
    delay(100);
    digitalWrite(BUZZER, HIGH);
    delay(500);
    digitalWrite(BUZZER, LOW);

    digitalWrite(LED_HIJAU, HIGH);
    digitalWrite(RELAY_PIN, HIGH);
    delay(5000);
    digitalWrite(RELAY_PIN, LOW);
    digitalWrite(LED_HIJAU, LOW);

    time_t now = timeClient.getEpochTime();
    struct tm *timeinfo = localtime(&now);
    char buffer[20];
    strftime(buffer, sizeof(buffer), "%Y-%m-%d_%H-%M-%S", timeinfo);
    String waktuStr = String(buffer);
    String riwayatPath = "/RiwayatAkses/" + waktuStr;

    FirebaseJson json;
    json.set("NamaPengguna", namaPengguna);
    json.set("UID", uid);
    json.set("Nim", nim);
    json.set("Angkatan", angkatan);
    json.set("Waktu", waktuStr);

    Serial.println("Menyimpan ke Firebase: " + riwayatPath);
    Firebase.setJSON(fbdo, riwayatPath, json);

    lcd.clear();
    lcd.setCursor(0, 0);
    lcd.print("Pintu Terkunci");
    delay(2000);
  } else {
    lcd.clear();
    lcd.setCursor(0, 0);
    lcd.print("Akses Ditolak!");

    digitalWrite(LED_MERAH, HIGH);
    digitalWrite(BUZZER, HIGH);
    delay(2000);
    digitalWrite(LED_MERAH, LOW);
    digitalWrite(BUZZER, LOW);
  }

  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("Scan Kartu...");
  rfid.PICC_HaltA();
}
