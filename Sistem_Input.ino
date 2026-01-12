#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <WiFi.h>
#include <FirebaseESP32.h>
#include <SPI.h>
#include <MFRC522.h>

#define WIFI_SSID "CHYLLL"
#define WIFI_PASSWORD "00000000"

#define FIREBASE_HOST "https://pintu-otomatis-c7f52-default-rtdb.asia-southeast1.firebasedatabase.app/"
#define FIREBASE_AUTH "uYRBHf8JyczasW05f0RV6g3DIgqcfn382MlbGKPf"

FirebaseConfig config;
FirebaseAuth auth;
FirebaseData firebaseData;
FirebaseJson json;

LiquidCrystal_I2C lcd(0x27, 16, 2);

#define LED_BUILTIN 2
#define SS_PIN 21
#define RST_PIN 22
MFRC522 rfid(SS_PIN, RST_PIN);

void printCentered(int row, String text) {
  int len = text.length();
  int pos = (16 - len) / 2;
  lcd.setCursor(pos, row);
  lcd.print(text);
}

void connectToWiFi() {
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("[INFO] Menghubungkan ke WiFi...");
  lcd.clear();
  printCentered(0, "Menghubungkan");
  printCentered(1, "Ke WiFi");

  int retry = 0;
  while (WiFi.status() != WL_CONNECTED) {
    Serial.print(".");
    delay(1000);
    retry++;
    if (retry > 20) {
      Serial.println("\n[ERROR] Gagal menghubungkan ke WiFi!");
      lcd.clear();
      printCentered(0, "WiFi Gagal!");
      printCentered(1, "Cek Koneksi!");
      delay(3000);
      return;
    }
  }

  Serial.println("\n[SUKSES] Terhubung ke WiFi!");
  Serial.print("[INFO] Alamat IP: ");
  Serial.println(WiFi.localIP());

  lcd.clear();
  printCentered(0, "WiFi Terhubung!");
  delay(2000);
}

void setup() {
  Serial.begin(115200);
  Serial.println("[INFO] Memulai sistem...");

  SPI.begin();
  rfid.PCD_Init();
  Wire.begin(26, 27);
  lcd.init();
  lcd.backlight();
  lcd.clear();
  
  pinMode(LED_BUILTIN, OUTPUT);
  digitalWrite(LED_BUILTIN, LOW);

  connectToWiFi();
  config.host = FIREBASE_HOST;
  config.signer.tokens.legacy_token = FIREBASE_AUTH;
  Firebase.begin(&config, &auth);
  Firebase.reconnectWiFi(true);

  if (Firebase.ready()) {
    Serial.println("[SUKSES] Firebase terhubung!");
  } else {
    Serial.println("[ERROR] Gagal menghubungkan ke Firebase!");
  }

  lcd.clear();
  printCentered(0, "Letakkan kartu");
  printCentered(1, "Pada Sensor");
}

void loop() {
  if (!rfid.PICC_IsNewCardPresent() || !rfid.PICC_ReadCardSerial()) {
    return;
  }

  String uid = "";
  for (byte i = 0; i < rfid.uid.size; i++) {
    if (rfid.uid.uidByte[i] < 0x10) uid += "0";
    uid += String(rfid.uid.uidByte[i], HEX);
  }
  uid.toUpperCase();
  Serial.println(uid);

  lcd.clear();
  printCentered(0, "UID: " + uid);

  String path = "/DaftarPengguna/" + uid;
  Serial.println("[INFO] Mengecek UID di database...");

  if (!Firebase.get(firebaseData, path)) {
    Serial.println("[INFO] UID belum ada di database, menambahkan...");
    printCentered(1, "Menyimpan UID...");

    json.set("NamaPengguna", " Input Pengguna Baru");
    json.set("Nim", "Input Nim Baru");
    json.set("Angkatan","Input Tahun Angkatan");

    if (Firebase.set(firebaseData, path, json)) {
      Serial.println("[SUKSES] UID baru ditambahkan ke database!");
      lcd.clear();
      printCentered(0, "UID Tersimpan");

      digitalWrite(LED_BUILTIN, HIGH);
      delay(1000);
      digitalWrite(LED_BUILTIN, LOW);
    } else {
      Serial.println("[ERROR] Gagal menambahkan UID ke database!");
      lcd.clear();
      printCentered(0, "Gagal Menambahkan");
      printCentered(1, "Coba lagi!");
      delay(2000);
    }
  } else {
    Serial.println("[INFO] UID sudah ada di database.");
    lcd.clear();
    printCentered(0, "UID");
    printCentered(1, "Sudah Terdaftar");
  }

  delay(2000);
  lcd.clear();
  printCentered(0, "Letakkan kartu");
  printCentered(1, "Pada Sensor");
}
