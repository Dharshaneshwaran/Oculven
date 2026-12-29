// Adapted from Will Cogley's EyeMechEpsilon3.py, EyeMech epsilon 3.2.
// Original: https://willcogley.notion.site/?p=1af24779b64d80b19edfdd795d4b90e5&pm=c
// Changes: ported from Pico MicroPython to Arduino C++, PCA9685 output, serial control, EEPROM calibration.
// Uno/PCA9685 port, automatic gaze, lid tracking and blinking.
// CC BY-NC-SA 4.0 https://creativecommons.org/licenses/by-nc-sa/4.0/
#include <Wire.h>
#include <EEPROM.h>
#include <Adafruit_PWMServoDriver.h>

enum Axis { LR, UD, TL, BL, TR, BR, COUNT };
// PCA9685: front gaze, rear gaze, left upper/lower, right upper/lower.
constexpr int8_t channel[COUNT] = {0, 5, 3, 4, 1, 2};
static_assert(channel[LR]==0 && channel[UD]==5 && channel[TR]==1 &&
              channel[BR]==2 && channel[TL]==3 && channel[BL]==4, "Check wiring");
// No automatic startup motion during calibration.
Adafruit_PWMServoDriver pwm(0x40);
float openAngle[COUNT] = {140, 140, 170, 10, 10, 160};
int lastPulse[COUNT] = {};
// Physical channels. Gaze rows are low, center, high. Lid rows are closed, unused, open.
struct Limits { int us[6][3]; };
const Limits defaults={{{1222,1500,1778},{1410,0,2000},{2000,0,1000},{2000,0,1159},{1000,0,1814},{1222,1500,1778}}};
Limits limits;
int aperture=80;
bool valid(int ch,int a,int b,int c){
 if(a<700||a>2300||c<700||c>2300)return false;
 if(ch==0||ch==5)return a+30<=b && b+30<=c && b>=1200 && b<=1800;
 if(ch==1||ch==4)return a>=1000 && c<=2000 && c-a>=30;
 if(ch==2||ch==3)return c>=1000 && a<=2000 && a-c>=30;
 return false;
}
void loadLimits(){
 limits=defaults;
 if(EEPROM.read(900)!=0xA6||EEPROM.read(901)!=0x53)return;
 Limits saved; EEPROM.get(902,saved);
 for(byte i=0;i<sizeof(saved);i++)if((byte)(EEPROM.read(902+i)^EEPROM.read(940+i))!=255)return;
 for(int i=0;i<6;i++){
   if((i>=1&&i<=4) && EEPROM.read(899)!=0x37)continue;
   if(valid(i,saved.us[i][0],saved.us[i][1],saved.us[i][2]))
     for(int j=0;j<3;j++)limits.us[i][j]=saved.us[i][j];
 }
}
void saveLimits(){
 EEPROM.update(900,0); EEPROM.put(902,limits);
 for(byte i=0;i<sizeof(limits);i++)EEPROM.update(940+i,(byte)~EEPROM.read(902+i));
 EEPROM.update(899,0x37);EEPROM.update(901,0x53);EEPROM.update(900,0xA6);
}
void reportLimits(){
 for(int i=0;i<6;i++){
 Serial.print(F("R "));Serial.print(i);
 for(int j=0;j<3;j++){Serial.print(' ');Serial.print(limits.us[i][j]);}
 Serial.println();}
}
void fault() {
  Serial.println(F("PCA9685 error: check 0x40, VCC, GND, SDA, SCL. Reset after repair."));
  digitalWrite(LED_BUILTIN, HIGH);
  while (true) {}
}

uint16_t target[6]; bool dirty=false;
float ticksPerUs;
void setUs(byte ch,int pulse){
 pulse=(ch>=1&&ch<=4)?constrain(pulse,1000,2000):constrain(pulse,700,2300);
 lastPulse[ch]=pulse;
 uint16_t ticks=(uint16_t)(pulse*ticksPerUs+0.5f);
 if(target[ch]!=ticks){target[ch]=ticks;dirty=true;}
}
void position(byte axis,float angle){
 byte ch=channel[axis];int *p=limits.us[ch];
 float delta=angle-90.0f;
 int start=axis>=TL?p[0]:p[1];
 int end=axis>=TL||delta>=0?p[2]:p[0];
 float fraction=abs(delta)/(axis>=TL?80.0f:50.0f);
 setUs(ch,round(start+(end-start)*min(1.0f,fraction)));
}
void readPose(uint16_t *actual){
  // MODE1 auto-increment enabled by setPWMFreq. Six channels fit the Uno Wire buffer.
  if(dirty){
    Wire.beginTransmission(0x40);
    Wire.write(0x06);
    for(byte i=0;i<6;i++){
      Wire.write((byte)0);Wire.write((byte)0);
      Wire.write(lowByte(target[i]));Wire.write(highByte(target[i]));
    }
    if(Wire.endTransmission()!=0)fault();
    dirty=false;
  }
  Wire.beginTransmission(0x40); Wire.write(0x06);
  if(Wire.endTransmission(false)!=0)fault();
  if(Wire.requestFrom((uint8_t)0x40,(uint8_t)24)!=24)fault();
  for(byte i=0;i<6;i++){
    if(Wire.read()!=0 || Wire.read()!=0)fault();
    actual[i]=Wire.read();
    actual[i]|=(uint16_t)Wire.read()<<8;
    if(actual[i]!=target[i])fault();
  }
}
void centerAll() {
  for (byte i = LR; i < COUNT; ++i) position(i, 90);
}

void blink() {
  for (byte i = TL; i < COUNT; ++i) position(i, 90);
}

void look(float vertical, float horizontal) {
  float progress = (vertical - 40) / 100;
  position(UD, vertical);
  for (byte i = TL; i < COUNT; ++i) {
    float follow = (i == TL || i == TR) ? 0.8f * (1 - progress) : 0.4f * progress;
    position(i, openAngle[i] + (90 - openAngle[i]) * follow);
  }
  position(LR, horizontal);
}

void logPose(const char *label) {
  uint16_t actual[6];readPose(actual);
  Serial.print(millis()); Serial.print(" ms "); Serial.print(label);
  for (byte i=0; i<COUNT; ++i) {
    Serial.print(' '); Serial.print(actual[i]);
  }
  Serial.println();
}



void setup() {
  pinMode(LED_BUILTIN, OUTPUT);
  Serial.begin(115200);
  if (!pwm.begin()) fault();
  pwm.setPWMFreq(50);
  delay(20);
  Wire.setClock(400000UL);
  ticksPerUs=pwm.getOscillatorFrequency()/1000000.0f/(pwm.readPrescale()+1);
  randomSeed(analogRead(A3)+micros());
  loadLimits();
  centerAll();

  Serial.println(F("Ticks: 0 LR, 1 TR, 2 BR, 3 TL, 4 BL, 5 UD"));
  logPose("Center");


  Serial.println(F("GAZE6 READY"));
}
char mode='C',line[32];
byte used=0;
int h=90,v=90;
unsigned long lastPC=0,due=10000;
bool afterBlink=false,closed=true;
void manualLook(){
  openAngle[TL]=openAngle[BR]=90+aperture;
  openAngle[TR]=openAngle[BL]=90-aperture;
  look(v,h);closed=false;logPose("Stick");
}
void shut(){blink();closed=true;logPose("Blink");}
void hold(){mode='C';h=v=90;closed=true;centerAll();logPose("Center");}
void commandPC(){
  int x,y,z;
  if(!strcmp(line,"?")){Serial.println(F("GAZE6 READY"));return;}
  if(!strcmp(line,"K")){logPose("Live");}
  else if(!strcmp(line,"C"))hold();
  else if(!strcmp(line,"FRONT")){
    h=v=90;manualLook();mode='P';
    Serial.print(F("P 0 "));Serial.println(lastPulse[0]);
  }
  else if(!strcmp(line,"A")){
    mode='A';due=millis();afterBlink=false;
    openAngle[TL]=170;openAngle[TR]=openAngle[BL]=10;openAngle[BR]=160;
    Serial.println(F("Auto"));
  }
  else if(!strcmp(line,"B")){mode='J';shut();}
  else if(!strcmp(line,"O")){mode='J';manualLook();}
  else if(sscanf(line,"D %d %d",&x,&y)==2 && x>=0 && x<=4 && y>=1000 && y<=2000 && (mode=='C'||mode=='P')){
    mode='P'; setUs(x,y); logPose("Probe");
    Serial.print(F("P "));Serial.print(x);Serial.print(' ');Serial.println(lastPulse[x]);
  }
  else if(sscanf(line,"MARK %d %d %d",&x,&y,&z)==3){
    if(mode!='P'||x<0||x>4||y<0||y>2||(x!=0&&y==1)||lastPulse[x]!=z){Serial.println(F("INVALID"));return;}
    int *p=limits.us[x];int old=p[y];p[y]=z;
    if(!valid(x,p[0],p[1],p[2])){p[y]=old;Serial.println(F("INVALID"));return;}
    saveLimits();loadLimits();reportLimits();
    if(limits.us[x][y]!=z)Serial.println(F("INVALID"));
    else {Serial.print(F("MARKED "));Serial.print(x);Serial.print(' ');Serial.print(y);Serial.print(' ');Serial.println(z);}
  }
  else if(!strcmp(line,"R"))reportLimits();
  else if(!strcmp(line,"SAVE") && mode=='C'){saveLimits();Serial.println(F("SAVED"));reportLimits();}
  else if(sscanf(line,"N %d %d",&x,&y)==2 && x>=0 && x<6 && (y==0||abs(y)==5||abs(y)==20) && (mode=='C'||mode=='P')){
    mode='P'; setUs(x,lastPulse[x]+y); logPose("Probe");
    Serial.print(F("P "));Serial.print(x);Serial.print(' ');Serial.println(lastPulse[x]);
  }
  else if(sscanf(line,"E %d %d",&x,&y)==2 && x>=0 && x<6 && y>=0 && y<=2 && (y!=1||x==0||x==5) && mode=='P'){
    int *p=limits.us[x];int old=p[y];p[y]=lastPulse[x];
    if(!valid(x,p[0],p[1],p[2])){p[y]=old;Serial.println(F("INVALID"));}
    else{reportLimits();Serial.println(F("SET"));}
  }
  else if(sscanf(line,"L %d",&x)==1 && x>=40 && x<=80){
    aperture=x;if(mode=='J' && !closed)manualLook();
  }
  else if(sscanf(line,"J %d %d",&x,&y)==2 && x>=40 && x<=140 && y>=40 && y<=140){
    mode='J';h=x;v=y;manualLook();
  }else return;
  lastPC=millis();
}
void loop(){
  while(Serial.available()){
    char c=Serial.read();
    if(c=='\n'){line[used]=0;commandPC();used=0;}
    else if(c!='\r' && used<sizeof(line)-1)line[used++]=c;
  }
  unsigned long now=millis();
  if(mode=='P'||mode=='J'){if(now-lastPC>1500)hold();return;}
  if(mode=='C'||(long)(now-due)<0)return;
  if(mode=='S'){mode='A';Serial.println(F("Auto"));}
  if(!afterBlink){
    byte action=random(3);
    if(action!=2){shut();afterBlink=action==1;due=millis()+100;return;}
  }
  v=random(40,141);h=random(40,141);look(v,h);closed=false;
  due=millis()+(afterBlink?random(300,1001):random(200,401));
  afterBlink=false;logPose("Gaze");
}
