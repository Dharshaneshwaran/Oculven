using System;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Media.Media3D;
using System.Windows.Threading;
using System.IO;
using System.IO.Ports;
using System.Windows.Media.Imaging;
using System.Globalization;
class EyeDesk:Window {
 const double PI=Math.PI;
 static Color Col(string hex){return (Color)ColorConverter.ConvertFromString("#"+hex);}
 static Brush B(string hex){return new SolidColorBrush(Col(hex));}
 const string accent="B64017",ink="171716",sub="65635F",bg="FCFBFA",card="FFFFFF";
 Canvas root=new Canvas(); SerialPort usb;ComboBox ports=new ComboBox();
 TextBlock state,readout,mode,values;Button connect;
 CheckBox flipX,flipY;Slider opening=new Slider();
 string buf="",next="";bool ready,drag,held,latch,space;
 int tx,rx,counter,hor=90,vert=90;

 string settings=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"EyeDesk.settings");
 AxisAngleRotation3D tilt=new AxisAngleRotation3D(new Vector3D(1,0,0),0);
 AxisAngleRotation3D[,] rot=new AxisAngleRotation3D[2,4];
 double[,] targets=new double[2,4];
 string capture; StreamWriter trace;
 T Put<T>(T e,double x,double y,double w,double h) where T:FrameworkElement{
  Canvas.SetLeft(e,x);Canvas.SetTop(e,y);e.Width=w;e.Height=h;root.Children.Add(e);return e;
 }
 void Card(double x,double y,double w,double h){Put(new Border{Background=B(card),CornerRadius=new CornerRadius(11),BorderBrush=B("E4E1DC"),BorderThickness=new Thickness(1)},x,y,w,h);}
 TextBlock TextAt(string t,double x,double y,double w,double size,string color=ink){
  return Put(new TextBlock{Text=t,Foreground=B(color),FontSize=size,FontWeight=size>=19?FontWeights.SemiBold:FontWeights.Normal},x,y,w,size+13);
 }
 Button Btn(string text,int x,int y,int w,Action fn,bool primary=false){
  Button b=Put(new Button{Content=text,Cursor=Cursors.Hand,Background=B(primary?"191918":"FFFFFF"),Foreground=B(primary?card:ink),FontSize=14,FontWeight=FontWeights.SemiBold,BorderThickness=new Thickness(0)},x,y,w,36);
  var border=new FrameworkElementFactory(typeof(Border));border.SetValue(Border.CornerRadiusProperty,new CornerRadius(6));border.SetValue(Border.BackgroundProperty,new TemplateBindingExtension(Control.BackgroundProperty));
  border.SetValue(Border.BorderBrushProperty,B(primary?ink:"DAD7D1"));border.SetValue(Border.BorderThicknessProperty,new Thickness(1));
  var cp=new FrameworkElementFactory(typeof(ContentPresenter));cp.SetValue(FrameworkElement.HorizontalAlignmentProperty,HorizontalAlignment.Center);cp.SetValue(FrameworkElement.VerticalAlignmentProperty,VerticalAlignment.Center);border.AppendChild(cp);b.Template=new ControlTemplate(typeof(Button)){VisualTree=border};
  var normal=b.Background;
  b.MouseEnter+=(s,e)=>b.Background=B(primary?accent:"F0EEE9");
  b.MouseLeave+=(s,e)=>b.Background=normal;
  b.IsEnabledChanged+=(s,e)=>b.Opacity=b.IsEnabled?1:.48;
  b.IsEnabledChanged+=(s,e)=>{if(!b.IsEnabled)b.Background=normal;};
  if(fn!=null)b.Click+=(s,e)=>fn();return b;
 }
 Viewport3D Scene(int x,int y,int w,int h,double width,Point3D eye){
  Viewport3D view=Put(new Viewport3D(),x,y,w,h);
  view.Camera=new OrthographicCamera(eye,new Point3D()-eye,new Vector3D(0,1,0),width);
  var light=new Model3DGroup();light.Children.Add(new AmbientLight(Col("727B88")));
  light.Children.Add(new DirectionalLight(Col("D6DEEC"),new Vector3D(.45,-.6,-1)));
  light.Children.Add(new DirectionalLight(Col("E5DED5"),new Vector3D(-1,-.2,.4)));
  view.Children.Add(new ModelVisual3D{Content=light});return view;
 }
 static GeometryModel3D Surface(int m,int n,Func<double,double,Point3D> pos,string color,int gloss=0){
  var mesh=new MeshGeometry3D();
  for(int j=0;j<=n;j++)for(int i=0;i<=m;i++){
   mesh.Positions.Add(pos((double)i/m,(double)j/n));int a=j*(m+1)+i;
   if(i<m&&j<n)foreach(int k in new int[]{a,a+1,a+m+1,a+1,a+m+2,a+m+1})mesh.TriangleIndices.Add(k);
  }
  mesh.Freeze();var mat=new MaterialGroup();mat.Children.Add(new DiffuseMaterial(B(color)));
  if(gloss>0)mat.Children.Add(new SpecularMaterial(B("8595A0"),gloss));
  mat.Freeze();return new GeometryModel3D(mesh,mat){BackMaterial=mat};
 }
 static GeometryModel3D Ball(double x,double y,double z,double r,string c,int shine){
  return Surface(48,28,(u,v)=>{double a=u*2*PI,b=(v-.5)*PI;return new Point3D(x+r*Math.Sin(a)*Math.Cos(b),y+r*Math.Sin(b),z+r*Math.Cos(a)*Math.Cos(b));},c,shine);
 }
 static GeometryModel3D Ring(double radius,double y,double tube,string color){
  return Surface(80,14,(u,v)=>{double a=u*2*PI,b=v*2*PI,r=radius+tube*Math.Cos(b);return new Point3D(r*Math.Sin(a),y+tube*Math.Sin(b),r*Math.Cos(a));},color,32);
 }
 static GeometryModel3D Cone(double r,double r2,double y,double y2,string c){
  return Surface(72,1,(u,v)=>new Point3D((r+(r2-r)*v)*Math.Sin(u*2*PI),y+(y2-y)*v,(r+(r2-r)*v)*Math.Cos(u*2*PI)),c,40);
 }
 void MakeStick(){
  var view=Scene(32,134,364,297,5.42,new Point3D(0,6,8));
  var parts=new Model3DGroup();
  // Stacked plates and graduated marks share the joystick camera.
  for(int i=0;i<3;i++){
   double y=-.94+i*.24;
   parts.Children.Add(Cone(1.98,1.98,y,y+.19,i==0?"D5D2CA":"F3F1EB"));
   parts.Children.Add(Cone(1.98,0,y+.19,y+.19,"FAF9F5"));
   parts.Children.Add(Ring(1.98,y,.009,"726F68"));
   parts.Children.Add(Ring(1.98,y+.19,.009,"716E68"));
  }
  for(int i=0;i<60;i++){
   double a=i*PI/30;
   parts.Children.Add(Surface(1,1,(u,v)=>{
    double r=1.84-u*(i%5==0?.19:.08),t=a+v*.009;
    return new Point3D(r*Math.Sin(t),-.26,r*Math.Cos(t));
   },i%5==0?"393734":"99958D"));
  }
  for(int i=0;i<5;i++){
   double r=1.37-i*.202,y=-.25+i*.115;
   parts.Children.Add(Cone(r,r-.13,y,y+.11,"E8E6DF"));
   parts.Children.Add(Cone(r-.13,0,y+.11,y+.11,"FAF9F6"));
   parts.Children.Add(Ring(r-.13,y+.11,.009,"65635F"));
  }
  var handle=new Model3DGroup();
  handle.Children.Add(Cone(.145,.145,.12,1.46,"494744"));
  handle.Children.Add(Ring(.15,.91,.025,"FBFAF7"));
  handle.Children.Add(Ball(0,1.44,0,.54,"F34E17",22));
  handle.Children.Add(Ring(.54,1.44,.009,"9E3111"));
  handle.Transform=new RotateTransform3D(tilt);
  parts.Children.Add(handle);view.Children.Add(new ModelVisual3D{Content=parts});
  var pad=Put(new Border{Background=Brushes.Transparent,Cursor=Cursors.Hand},32,134,364,297);
  pad.MouseLeftButtonDown+=(s,e)=>{if(!ready)return;latch=false;drag=true;pad.CaptureMouse();Stick(e.GetPosition(pad));};
  pad.MouseMove+=(s,e)=>{if(drag)Stick(e.GetPosition(pad));};
  pad.MouseLeftButtonUp+=(s,e)=>{pad.ReleaseMouseCapture();Rest();};pad.LostMouseCapture+=(s,e)=>Rest();
 }
 void MakeEyes(){
  var view=Scene(432,145,460,163,5.9,new Point3D(0,0,8));
  for(int i=0;i<2;i++){
   var head=new Model3DGroup();head.Transform=new TranslateTransform3D(i==0?-1.25:1.25,0,0);
   var globe=new Model3DGroup();globe.Children.Add(Ball(0,0,0,.945,"FFFFFC",65));
   foreach(var band in new[]{Tuple.Create(.55,"36281F"),Tuple.Create(.49,"61341E"),Tuple.Create(.39,"E9612A"),Tuple.Create(.26,"171615")}){
    double rad=band.Item1;double R=.95+(.55-rad)*.035;
    globe.Children.Add(Surface(64,12,(u,v)=>{double a=2*PI*u,t=rad*(1-v);return new Point3D(Math.Sin(a)*Math.Sin(t)*R,Math.Cos(a)*Math.Sin(t)*R,Math.Cos(t)*R);},band.Item2,48));
   }
   globe.Children.Add(Ball(-.13,.155,.949,.064,"FFFFFF",10));
   var g=new Transform3DGroup();
   for(int k=0;k<4;k++){
    rot[i,k]=new AxisAngleRotation3D(k==0?new Vector3D(0,1,0):new Vector3D(1,0,0),0);
    var turn=new RotateTransform3D(rot[i,k]);if(k<2){g.Children.Add(turn);continue;}
    int dir=k==2?1:-1;
    var lid=Surface(64,18,(u,v)=>{double a=PI*(u-.5),b=dir*(.003+v*(PI/2-.003));return new Point3D(Math.Sin(a)*1.01,Math.Sin(b)*Math.Cos(a)*1.01,Math.Cos(b)*Math.Cos(a)*1.01);},dir==1?"C2BEB5":"97938C",38);
    lid.Transform=turn;head.Children.Add(lid);
   }
   globe.Transform=g;head.Children.Add(globe);
   view.Children.Add(new ModelVisual3D{Content=head});
  }
 }
 bool pendingEndpoint=false;
 double LidFraction(int ch,int ticks){
  double closed=Math.Round(limits[ch,0]/4.88),open=Math.Round(limits[ch,2]/4.88);
  return open==closed?0:Math.Max(0,Math.Min(1,(ticks-closed)/(open-closed)));
 }
 void Pose(int[] ticks){
  values.Text=String.Join("    ",ticks);
  for(int i=0;i<2;i++){
   int top=i==0?3:1,low=top+1;
   double offset=ticks[0]-Math.Round(limits[0,1]/4.88);
   targets[i,0]=Math.Max(-35,Math.Min(35,offset*4.88*27/Math.Abs(limits[0,offset<0?0:2]-limits[0,1])))*(flipX.IsChecked==true?-1:1);
   targets[i,1]=(ticks[5]-307)*-.46*(flipY.IsChecked==true?-1:1);
   targets[i,2]=-Math.Min(73,LidFraction(top,ticks[top])*73);
   targets[i,3]=Math.Min(68,LidFraction(low,ticks[low])*68);
  }
 }
 void Animate(){
  for(int i=0;i<2;i++)for(int j=0;j<4;j++){
   double d=targets[i,j]-rot[i,j].Angle;if(Math.Abs(d)>.03)rot[i,j].Angle+=d*.68;
  }
 }
 readonly System.Diagnostics.Stopwatch sinceInput=System.Diagnostics.Stopwatch.StartNew();
 void FlushStick(){
  if(next=="" || !ready || held || latch)return;
  string line=next;next="";Send(line);sinceInput.Restart();tx=counter;
 }
 void Stick(Point pt){
  double a=(pt.X-182)/135,b=(pt.Y-105)/105,m=Math.Max(1,Math.Sqrt(a*a+b*b));a/=m;b/=m;
  var axis=new Vector3D(b,0,-a);if(axis.Length>.001)tilt.Axis=axis;tilt.Angle=axis.Length*51;
  hor=90+(int)Math.Round(a*50)*(flipX.IsChecked==true?-1:1);
  vert=90-(int)Math.Round(b*50)*(flipY.IsChecked==true?-1:1);
  if(!held){next="J "+hor+" "+vert;mode.Text="Manual";if(!drag || sinceInput.ElapsedMilliseconds>=10)FlushStick();}
 }
 void Rest(){if(!drag)return;drag=false;Stick(new Point(182,105));}
 void Shut(){
  if(!ready||held)return;latch=false;
  held=true;next="";Send("B");mode.Text="Blink";
 }
 void Open(){
  if(!ready||latch)return;
  held=false;Send("J "+hor+" "+vert);mode.Text="Manual";
 }
 void EndBlink(){if(held)Open();}
 void Hold(){if(!ready)return;pendingEndpoint=false;held=false;latch=true;next="";hor=vert=90;tilt.Angle=0;Send("C");mode.Text="Closed";ResetPulse();}
 void ResetPulse(){for(int i=0;i<6;i++)pulse[i]=limits[i,i==0||i==5?1:0];ShowRange();}
 void Manual(){latch=false;Open();}
 void Auto(){if(!ready)return;held=latch=false;next="";Send("A");mode.Text="Auto";}
 ComboBox motor=new ComboBox();
 TextBlock current;
 Button lo,mid,hi;
 int[,] limits={{1222,1500,1778},{1410,0,2000},{2000,0,1000},{2000,0,1159},{1000,0,1814},{1222,1500,1778}};
 int[] pulse={1500,1472,1472,1472,1472,1500};
 void ShowRange(){
  int i=motor.SelectedIndex;if(i<0)return;
  bool gaze=i==0||i==5;
  lo.Content=(gaze?"Low ":"Closed ")+limits[i,0];hi.Content=(gaze?"High ":"Open ")+limits[i,2];
  mid.Visibility=gaze?lo.Visibility:Visibility.Hidden;mid.Content="Center "+limits[i,1];
  current.Text=ready&&latch?pulse[i]+" us":"—";
 }
 void Nudge(int step){
  if(!ready||!latch){readout.Text="First select Hold closed.";return;}
  pendingEndpoint=true;Send("N "+motor.SelectedIndex+" "+step);mode.Text="Adjust";
  readout.Text="Test only. Click an endpoint to keep this position.";
 }
 void Mark(int slot){
  if(!ready||!latch||mode.Text!="Adjust"){readout.Text="Use a step button before setting an endpoint.";return;}
  Send("E "+motor.SelectedIndex+" "+slot);
 }
 void Save(){
  if(!ready||!latch){readout.Text="Select Hold closed before saving.";return;}
  if(pendingEndpoint){readout.Text="Choose Closed, Open or a gaze endpoint before saving.";return;}
  Hold();Send("SAVE");
  try{File.WriteAllLines(settings,new[]{"0","0","0","0",opening.Value.ToString(CultureInfo.InvariantCulture),flipX.IsChecked.ToString(),flipY.IsChecked.ToString()});}catch{readout.Text="PC settings could not be saved.";}
 }
 void Load(){
  if(File.Exists(settings))try{var rows=File.ReadAllLines(settings);opening.Value=double.Parse(rows[4],CultureInfo.InvariantCulture);flipX.IsChecked=bool.Parse(rows[5]);flipY.IsChecked=bool.Parse(rows[6]);}catch{readout.Text="Check local settings.";}
  ShowRange();
 }
 void RefreshPorts(){
  string old=ports.Text;ports.Items.Clear();foreach(var p in SerialPort.GetPortNames())ports.Items.Add(p);
  ports.SelectedItem=old;if(ports.SelectedIndex<0)ports.SelectedItem="COM4";if(ports.SelectedIndex<0&&ports.Items.Count==1)ports.SelectedIndex=0;
 }
 void Connect(){
  if(usb!=null){DisconnectPort("Disconnected");return;}
  if(ports.Text==""){RefreshPorts();state.Text=ports.Items.Count==0?"No USB serial ports found":ports.SelectedIndex<0?"Select a USB port":"Port found. Click Connect.";return;}
  try{usb=new SerialPort(ports.Text,115200);usb.WriteTimeout=180;usb.DtrEnable=true;usb.Open();ports.IsEnabled=false;connect.Content="Disconnect";state.Text="Connecting...";rx=tx=counter=0;buf="";}
  catch{DisconnectPort("Port unavailable");}
 }
 void DisconnectPort(string reason){
  try{if(usb!=null && ready)usb.WriteLine("C");}catch{}
  try{if(usb!=null)usb.Dispose();}catch{}
  usb=null;ready=drag=held=latch=false;if(panel!=null)panel.Close();next="";tilt.Angle=0;state.Text=reason;ports.IsEnabled=true;connect.Content="Connect";mode.Text="Offline";Title="Oculven | "+reason;
 }
 void Send(string s){try{if(usb!=null)usb.WriteLine(s);}catch{DisconnectPort("USB lost");}}
 void Parse(string row){
  if(trace!=null)trace.WriteLine(row); if(row.Contains("PCA9685 error")){DisconnectPort("Driver error");return;}
  if(row.Contains("GAZE6 READY")){
   ready=true;state.Text="Connected   /   "+ports.Text;Title="Oculven | Connected "+ports.Text;Hold();
   Send("R");
   Send("L "+(int)opening.Value);
  }
  if(!ready)return;
  rx=counter;
  string[] cells=row.Split(' ');
  if(cells.Length==5 && cells[0]=="R"){
    int id=int.Parse(cells[1]);for(int k=0;k<3;k++)limits[id,k]=int.Parse(cells[k+2]);
    if(mode.Text=="Closed")ResetPulse();ShowRange();
    if(id==5 && !launched && Environment.GetCommandLineArgs().Length>1 && Environment.GetCommandLineArgs()[1]=="--front"){launched=true;Dispatcher.BeginInvoke(new Action(Front));}
    if(id==5 && !launched && Environment.GetCommandLineArgs().Length>1 && Environment.GetCommandLineArgs()[1]=="--panel"){
     launched=true; Dispatcher.BeginInvoke(new Action(Calibration));
    }
  }
  if(cells.Length==3 && cells[0]=="P"){pulse[int.Parse(cells[1])]=int.Parse(cells[2]);ShowRange();}
  if(front)FrontReply(cells);else PanelReply(cells);
  if(row=="SET"){pendingEndpoint=false;readout.Text="Endpoint set. Save to Uno to keep it after reset.";}
  if(row=="INVALID")readout.Text="Rejected. Check motor direction and endpoint order.";
  if(row=="SAVED")readout.Text="All six ranges saved to Uno.";
  if(cells.Length==9 && cells[1]=="ms"){
   int[] t=new int[6];for(int i=0;i<6;i++)if(!int.TryParse(cells[i+3],out t[i]))return;
   Pose(t);
  }
 }
 void Poll(){
  if(front)StepFront();else PanelStep();Animate();if(!latch)current.Text="—";if(usb==null)return;counter++;
  try{
   buf+=usb.ReadExisting();int i;
   while((i=buf.IndexOf('\n'))>=0){var line=buf.Substring(0,i).Trim();buf=buf.Substring(i+1);Parse(line);if(usb==null)return;}
   if(!ready){if(counter>240)DisconnectPort("No firmware reply");else if(counter%40==0)Send("?");return;}
   if(counter-rx>90){DisconnectPort("No USB response");return;}
   if(next!=""){if(sinceInput.ElapsedMilliseconds>=10)FlushStick();}
   else if(counter-tx>=15){Send("K");tx=counter;}
  }catch{DisconnectPort("USB lost");}
 }
 Window panel;
 Slider[] adjust=new Slider[5];
 TextBlock[] us=new TextBlock[5];
 Button[,] marks=new Button[5,3];
 TextBlock feedback;
 int waitCh,saveCh,saveSide,saveValue,stamp,turn;
 long lastStep;
 bool launched;
 void RefreshPanel(){
  if(panel==null)return;
  for(int i=1;i<=4;i++){
   int goal=(int)adjust[i].Value;
   us[i].Text=goal+" µs"+(goal!=pulse[i]?"  …":"");
   for(int k=0;k<3;k+=2){
    var b=marks[i,k];b.Content=(k==0?"Mark closed   ":"Mark open   ")+limits[i,k];
    b.IsEnabled=ready && saveCh==0 && waitCh==0 && goal==pulse[i];
    b.Opacity=b.IsEnabled?1:.5;
   }
  }
 }
 void PanelStep(){
  if(panel==null || !ready)return;
  if(saveCh!=0||waitCh!=0){
   if(counter-stamp>110){panel.Close();readout.Text="No acknowledgement. Reopen to check values.";}
   return;
  }
  if(sincePanel.ElapsedMilliseconds-lastStep<20)return;
  for(int j=0;j<4;j++){
   turn=turn%4+1;
   int diff=(int)adjust[turn].Value-pulse[turn];if(diff==0)continue;
   waitCh=turn;stamp=counter;lastStep=sincePanel.ElapsedMilliseconds;
   Send("D "+turn+" "+(pulse[turn]+Math.Max(-10,Math.Min(10,diff))));
   RefreshPanel();return;
  }
 }
 System.Diagnostics.Stopwatch sincePanel=System.Diagnostics.Stopwatch.StartNew();
 void PanelMark(int i,int side){
  if(!ready||saveCh!=0||waitCh!=0||pulse[i]!=(int)adjust[i].Value)return;
  saveCh=i;saveSide=side;saveValue=pulse[i];stamp=counter;
  feedback.Text="Checking channel "+i+" with the Uno…";RefreshPanel();
  Send("D "+i+" "+saveValue);Send("MARK "+i+" "+side+" "+saveValue);
 }
 void PanelReply(string[] a){
  if(panel==null)return;
  if(a[0]=="P" && int.Parse(a[1])==waitCh)waitCh=0;
  if(a[0]=="MARKED" && saveCh!=0){
   bool ok=int.Parse(a[1])==saveCh && int.Parse(a[2])==saveSide && int.Parse(a[3])==saveValue && limits[saveCh,saveSide]==saveValue;
   feedback.Text=ok?"Saved to Uno   •   Channel "+saveCh+(saveSide==0?" closed":" open")+" at "+saveValue+" µs":"Check values. Mark was not confirmed.";
   saveCh=0;
  }
  if(a[0]=="INVALID"){feedback.Text="Not saved. Keep open and closed at least 30 µs apart in the original direction.";saveCh=0;}
  if(a[0]=="R"||a[0]=="P"||a[0]=="MARKED"||a[0]=="INVALID")RefreshPanel();
 }
 void AllLids(int slot){
  if(saveCh!=0)return;
  for(int i=1;i<=4;i++)adjust[i].Value=limits[i,slot];
  feedback.Text=slot==0?"Testing all four closed marks.":"Testing all four open marks.";
 }
 void Calibration(){
  if(!ready){readout.Text="Connect the Uno first.";return;}
  if(panel!=null)return;
  Hold();mode.Text="Calibrate";waitCh=saveCh=0;
  panel=new Window{Owner=this,Title="Oculven  /  Eyelid calibration",Width=760,Height=Math.Min(755,SystemParameters.WorkArea.Height-15),MinWidth=510,MinHeight=500,WindowStartupLocation=WindowStartupLocation.CenterOwner,Background=B(bg),FontFamily=FontFamily};
  Canvas old=root;root=new Canvas{Width=720,Height=692};panel.Content=new Viewbox{Child=root,Stretch=Stretch.Uniform};
  TextAt("Eyelid calibration",20,10,445,26);TextAt("Connected   /   "+ports.Text,536,19,170,15,accent);
  TextAt("Move one lid at a time. Mark its position to update the Uno immediately.",22,52,686,15,sub);
  string[] names={"","Right upper","Right lower","Left upper","Left lower"};
  for(int i=1;i<=4;i++){
   int id=i,y=84+(i-1)*123;
   Card(16,y,688,114);
   TextAt("0"+i+"    "+names[i],32,y+10,210,17);
   us[i]=TextAt("",243,y+10,140,17,accent);
   marks[i,2]=Btn("",369,y+8,150,()=>PanelMark(id,2));
   marks[i,0]=Btn("",528,y+8,160,()=>PanelMark(id,0));
   var s=adjust[i]=Put(new Slider{Minimum=1000,Maximum=2000,Value=limits[i,0],SmallChange=5,LargeChange=10,TickFrequency=1,IsSnapToTickEnabled=true},103,y+65,514,32);
   s.ValueChanged+=(sender,args)=>{feedback.Text="Preview only. Mark open or closed to save this position.";RefreshPanel();};
   Btn("−5",32,y+56,58,()=>s.Value=Math.Max(1000,s.Value-5));
   Btn("+5",630,y+56,58,()=>s.Value=Math.Min(2000,s.Value+5));
  }
  feedback=TextAt("Unmarked slider changes are discarded when you return to the joystick.",24,580,682,15,accent);
  Btn("Test open",18,626,145,()=>AllLids(2));
  Btn("Test closed",173,626,145,()=>AllLids(0));
  Btn("Stop & hold closed",328,626,176,()=>panel.Close());
  Btn("Back to joystick",514,626,187,()=>panel.Close(),true);
  TextAt("Esc returns to hold closed. Switch off motor power if a linkage binds.",24,668,670,13,sub);
  root=old;RefreshPanel();
  panel.PreviewKeyDown+=(sender,e)=>{if(e.Key==Key.Escape)panel.Close();};
  panel.Closed+=(sender,e)=>{panel=null;saveCh=waitCh=0;if(ready){Hold();Send("R");}};
  panel.ShowDialog();
 }

 bool front,waitingFront;
 Slider frontSlider;
 TextBlock frontMessage,frontValue;
 Button[] frontMarks=new Button[3];
 string[] namesX={"left","center","right"};
 int markX=-1,expectedX;
 int Side(int i){return flipX.IsChecked==true?2-i:i;}
 void DrawFront(){
  if(!front)return;
  frontValue.Text=pulse[0]+" µs";
  for(int i=0;i<3;i++){
   var b=frontMarks[i];b.Content="Mark "+namesX[i]+"   "+limits[0,Side(i)];
   b.IsEnabled=ready&&!waitingFront&&markX<0&&pulse[0]==(int)frontSlider.Value;
   b.Opacity=b.IsEnabled?1:.52;
  }
 }
 void StepFront(){
  if(!ready)return;
  if(waitingFront||markX>=0){
   if(counter-stamp>110){panel.Close();readout.Text="No reply. Reopen to verify saved values.";}
   return;
  }
  int delta=(int)frontSlider.Value-pulse[0];
  if(delta==0 || sincePanel.ElapsedMilliseconds-lastStep<20)return;
  waitingFront=true;stamp=counter;lastStep=sincePanel.ElapsedMilliseconds;
  Send("D 0 "+(pulse[0]+Math.Max(-10,Math.Min(10,delta))));DrawFront();
 }
 void MarkFront(int id){
  int k=Side(id),val=pulse[0];
  if(!ready||waitingFront||markX>=0||val!=(int)frontSlider.Value)return;
  if((k==0 && val>limits[0,1]-30)||(k==2 && val<limits[0,1]+30)){
   frontMessage.Text="Choose a position at least 30 µs from center. Check Reverse X.";return;
  }
  if(k==1&&(val<1200||val>1800||val<limits[0,0]+30||val>limits[0,2]-30)){
   frontMessage.Text="Center must be 1200–1800 µs and at least 30 µs inside both limits.";return;
  }
  markX=id;expectedX=val;stamp=counter;frontMessage.Text="Saving to the Uno…";
  Send("MARK 0 "+k+" "+val);DrawFront();
 }
 void FrontReply(string[] a){
  if(a[0]=="P"&&a[1]=="0")waitingFront=false;
  if(a[0]=="MARKED"&&markX>=0){
   int k=Side(markX);
   bool ok=a[1]=="0"&&a[2]==k.ToString()&&a[3]==expectedX.ToString()&&limits[0,k]==expectedX;
   frontMessage.Text=ok?"Saved to Uno   •   "+namesX[markX]+"   "+expectedX+" µs":"Check the current marks. Save did not match.";
   markX=-1;
  }
  if(a[0]=="INVALID"){frontMessage.Text="Mark rejected. Check endpoint order.";markX=-1;}
  DrawFront();
 }
 void Front(){
  if(!ready||panel!=null){readout.Text="Connect the Uno first.";return;}
  Hold();mode.Text="Calibrate";front=true;waitingFront=true;markX=-1;stamp=counter;
  panel=new Window{Owner=this,Title="Oculven  /  Front motor calibration",Width=750,Height=500,MinWidth=550,MinHeight=395,WindowStartupLocation=WindowStartupLocation.CenterOwner,Background=B(bg),FontFamily=FontFamily};
  Canvas old=root;root=new Canvas{Width=720,Height=440};panel.Content=new Viewbox{Child=root,Stretch=Stretch.Uniform};
  TextAt("Horizontal gaze",24,15,360,27);TextAt("CH 0    /    Front motor",503,22,205,16,accent);
  TextAt("Move slowly. Mark the position you see on the physical eyes.",26,61,670,16,sub);
  Card(18,101,684,136);
  TextAt("1000 µs",40,120,100,14,sub);frontValue=TextAt("",303,110,155,25,accent);TextAt("2000 µs",605,120,90,14,sub);
  frontSlider=Put(new Slider{Minimum=1000,Maximum=2000,Value=limits[0,1],SmallChange=5,LargeChange=10,TickFrequency=1,IsSnapToTickEnabled=true},111,175,498,34);
  frontSlider.ValueChanged+=(o,e)=>{frontMessage.Text="Preview only. Use a Mark button to save.";DrawFront();};
  Btn("−5",37,165,58,()=>frontSlider.Value=Math.Max(1000,frontSlider.Value-5));
  Btn("+5",625,165,58,()=>frontSlider.Value=Math.Min(2000,frontSlider.Value+5));
  for(int k=0;k<3;k++){
   int i=k;frontMarks[k]=Btn("",21+230*k,252,217,()=>MarkFront(i),true);
   Btn("Test "+namesX[i],21+230*k,299,217,()=>frontSlider.Value=limits[0,Side(i)]);
  }
  frontMessage=TextAt("Adjust in small steps. Stop if the linkage binds.",24,349,680,15,accent);
  var reverse=Put(new CheckBox{Content="Reverse X   /   swap left and right",IsChecked=flipX.IsChecked,Foreground=B(ink),FontSize=14},26,399,305,33);
  reverse.Click+=(o,e)=>{
   if(markX>=0){reverse.IsChecked=flipX.IsChecked;return;}
   flipX.IsChecked=reverse.IsChecked;frontSlider.IsDirectionReversed=flipX.IsChecked==true;
   DrawFront();
   try{File.WriteAllLines(settings,new[]{"0","0","0","0",opening.Value.ToString(CultureInfo.InvariantCulture),flipX.IsChecked.ToString(),flipY.IsChecked.ToString()});frontMessage.Text="Direction saved on PC. No motor command sent.";}catch{frontMessage.Text="Direction changed for this session only.";}
  };
  frontSlider.IsDirectionReversed=flipX.IsChecked==true;
  Btn("Center now",356,389,135,()=>{if(markX<0){frontSlider.Value=limits[0,1];waitingFront=true;stamp=counter;Send("FRONT");}});
  Btn("Back to joystick",503,389,194,()=>panel.Close());
  root=old;DrawFront();
  panel.PreviewKeyDown+=(o,e)=>{if(e.Key==Key.Escape)panel.Close();};
  panel.Closed+=(o,e)=>{panel=null;front=false;if(ready){Hold();Send("R");}};
  Send("FRONT");panel.ShowDialog();
 }
 void Rule(int x,int y,int w){Put(new Border{Background=B("DEDBD6")},x,y,w,1);}
 void Figure(string id,string name,int x,int y){
  TextAt(id,x,y,75,14,accent).FontFamily=new FontFamily("Consolas");
  TextAt(name,x+76,y-2,188,15,ink);
 }
 EyeDesk(){
  Title="Oculven";Width=954;Height=785;MinWidth=665;MinHeight=550;WindowStartupLocation=WindowStartupLocation.CenterScreen;
  Background=B(bg);FontFamily=new FontFamily("Segoe UI");root.Width=922;root.Height=726;Content=new Viewbox{Child=root,Stretch=Stretch.Uniform};
  Put(new System.Windows.Shapes.Path{Data=Geometry.Parse("M1,14 Q21,-10 41,14 Q21,38 1,14 Z"),Stroke=B(ink),StrokeThickness=1.7,Fill=B(card)},24,25,44,30);
  var pupil=Put(new System.Windows.Shapes.Ellipse{Fill=B("FA5921"),Stroke=B(ink),StrokeThickness=1.2},38,32,14,14);
  var glance=new TranslateTransform();pupil.RenderTransform=glance;
  root.MouseMove+=(s,e)=>{
   Point p=e.GetPosition(root);
   glance.X=6*(p.X/461-1);glance.Y=3*(p.Y/363-1);
  };
  root.MouseLeave+=(s,e)=>{glance.X=glance.Y=0;};
  TextAt("Oculven",79,17,140,29);TextAt(" /   Uno R3",201,28,140,15,sub);
  state=TextAt("Offline",365,28,210,15,sub);TextAt("USB port",584,29,70,14,sub);
  Put(ports,657,22,104,34);ports.FontSize=15;ports.VerticalContentAlignment=VerticalAlignment.Center;ports.DropDownOpened+=(s,e)=>RefreshPorts();RefreshPorts();
  connect=Btn("Connect",773,21,125,Connect,true);
  Rule(25,77,872);
  Figure("Fig. 01", "Joystick",28,100);
  mode=TextAt("Offline",312,99,99,14,sub);mode.TextAlignment=TextAlignment.Right;
  MakeStick();
  TextAt("Drag to look. Release to center.",109,432,310,15,sub);
  Rule(27,482,377);
  Btn("Manual",27,505,108,Manual);Btn("Auto",145,505,94,Auto);Btn("Hold closed",249,505,155,Hold);
  flipX=Put(new CheckBox{Content="Reverse X",Foreground=B(ink),FontSize=14},44,564,130,26);
  flipY=Put(new CheckBox{Content="Reverse Y",Foreground=B(ink),FontSize=14},234,564,130,26);
  Figure("Fig. 02","Eye movement",447,100);
  TextAt("PCA9685  /  50 Hz",744,100,151,14,sub).TextAlignment=TextAlignment.Right;
  MakeEyes();
  TextAt("PWM  0–5",448,321,108,14,sub).FontFamily=new FontFamily("Consolas");
  values=TextAt("—",552,320,344,15,ink);values.FontFamily=new FontFamily("Consolas");values.TextAlignment=TextAlignment.Right;
  Rule(447,363,449);
  var toggle=Btn("Gaze limits  →",752,382,144,null);
  int start=root.Children.Count;
  TextAt("Motor",445,378,165,42).FontWeight=FontWeights.Normal;
  var italic=TextAt("setup",575,380,165,44);italic.FontFamily=new FontFamily("Georgia");italic.FontStyle=FontStyles.Italic;italic.FontWeight=FontWeights.Normal;
  TextAt("Set the travel for each eyelid or adjust the front motor.",448,458,451,16,sub);
  TextAt("Use small steps and stop if a linkage binds.",448,484,451,16,sub);
  Btn("Calibrate eyelids",448,541,199,Calibration,true);
  Btn("Front motor",658,541,152,Front);
  int split=root.Children.Count;
  TextAt("Gaze limits",448,385,214,21);
  Btn("Save gaze",610,382,133,Save,true);
  Put(motor,448,431,247,31);motor.FontSize=15;motor.VerticalContentAlignment=VerticalAlignment.Center;
  foreach(string n in new[]{"0   Horizontal gaze","1   Right upper lid","2   Right lower lid","3   Left upper lid","4   Left lower lid","5   Vertical gaze"})motor.Items.Add(n);
  current=TextAt("—",742,433,140,19,accent);
  Btn("−20",448,477,104,()=>Nudge(-20));Btn("−5",562,477,104,()=>Nudge(-5));Btn("+5",676,477,104,()=>Nudge(5));Btn("+20",790,477,104,()=>Nudge(20));
  TextAt("Set current position as",448,526,400,14,sub);
  lo=Btn("Closed",448,555,142,()=>Mark(0));mid=Btn("Center",600,555,142,()=>Mark(1));hi=Btn("Open",752,555,142,()=>Mark(2));
  int end=root.Children.Count;
  bool detailed=false;
  Action show=()=>{
   for(int i=start;i<end;i++)root.Children[i].Visibility=(i>=split)==detailed?Visibility.Visible:Visibility.Collapsed;
   toggle.Content=detailed?"←  Motor setup":"Gaze limits  →";
  };
  toggle.Click+=(s,e)=>{detailed=!detailed;show();};show();
  readout=TextAt("Select Hold closed before adjusting gaze limits.",448,613,450,14,sub);
  readout.TextWrapping=TextWrapping.Wrap;readout.Height=48;
  motor.SelectionChanged+=(s,e)=>{ShowRange();if(ready&&latch){if(pendingEndpoint){Hold();readout.Text="Unmarked step cleared. Saved endpoints unchanged.";}mode.Text="Closed";}};motor.SelectedIndex=0;for(int i=1;i<=4;i++)motor.Items[i]=new ComboBoxItem{Content="Lid",Visibility=Visibility.Collapsed,IsEnabled=false};
  TextAt("Lid opening",28,604,105,15);
  Put(opening,138,606,262,26);opening.Minimum=40;opening.Maximum=80;opening.Value=80;opening.IsSnapToTickEnabled=true;opening.TickFrequency=1;
  opening.ValueChanged+=(s,e)=>{if(ready)Send("L "+(int)opening.Value);};
  var blink=Btn("Hold to blink   /   Space",27,657,377,null,true);
  blink.PreviewMouseLeftButtonDown+=(s,e)=>{blink.CaptureMouse();Shut();e.Handled=true;};
  blink.PreviewMouseLeftButtonUp+=(s,e)=>{blink.ReleaseMouseCapture();EndBlink();e.Handled=true;};
  blink.LostMouseCapture+=(s,e)=>EndBlink();
  PreviewKeyDown+=(s,e)=>{if(e.Key==Key.Space){if(!e.IsRepeat){space=true;Shut();}e.Handled=true;}};
  PreviewKeyUp+=(s,e)=>{if(e.Key==Key.Space){space=false;EndBlink();e.Handled=true;}};
  Rule(447,657,449);TextAt("Preview shows driver output. Check actual travel on the rig.",448,673,450,14,sub);
  Deactivated+=(s,e)=>{Rest();if(space){space=false;EndBlink();}};
  Closing+=(s,e)=>DisconnectPort("Closed");
  Load();
  var timer=new DispatcherTimer{Interval=TimeSpan.FromMilliseconds(10)};timer.Tick+=(s,e)=>Poll();timer.Start();
  var args=Environment.GetCommandLineArgs();
  Loaded+=(s,e)=>{
   if(args.Length>2 && args[1]=="--check" && ports.Text=="COM4"){
    trace=new StreamWriter(args[2]);trace.AutoFlush=true;Connect();
    int step=0; var probe=new DispatcherTimer{Interval=TimeSpan.FromMilliseconds(360)};
    probe.Tick+=(sender,ev)=>{
     if(!ready)return;
     switch(++step){
      case 1:Manual();break;
      case 2:Stick(new Point(242,52));break;
      case 3:Shut();break;
      case 5:EndBlink();break;
      case 6:Hold();break;
      case 7:Nudge(5);break;
      case 8:Nudge(-5);break;
      case 9:Hold();break;case 10:probe.Stop();trace.Close();trace=null;break;
     }
    };probe.Start();
   }
   if(args.Length>1 && (args[1]=="--connect"||args[1]=="--front"||args[1]=="--panel") && ports.Text=="COM4")Connect();
   if(args.Length>1 && args[1]=="--selftest"){
    for(int i=1;i<=4;i++){
     int sign=limits[i,2]>limits[i,0]?1:-1;
     int c=(int)Math.Round(limits[i,0]/4.88);if(LidFraction(i,c)!=0 || LidFraction(i,c-sign*8)!=0 || LidFraction(i,c+sign*8)<=0)Environment.Exit(2);
    }
    ready=latch=true;pendingEndpoint=true;Save();if(!readout.Text.StartsWith("Choose"))Environment.Exit(3);
    Environment.Exit(0);
   }
   if(args.Length>2 && args[1]=="--preview"){
    if(args.Length>3 && args[3]=="limits"){detailed=true;show();}ShowRange();if((mid.Visibility==Visibility.Visible)!=detailed)throw new InvalidOperationException("Incorrect view");
    capture=args[2];Pose(new int[]{320,393,251,244,341,330});
    var delay=new DispatcherTimer{Interval=TimeSpan.FromSeconds(1)};
    delay.Tick+=(s2,e2)=>{delay.Stop();var img=new RenderTargetBitmap(922,726,96,96,PixelFormats.Pbgra32);root.Background=B(bg);root.UpdateLayout();img.Render(root);var enc=new PngBitmapEncoder();enc.Frames.Add(BitmapFrame.Create(img));using(var st=File.Create(capture))enc.Save(st);Close();};delay.Start();
   }
  };
 }
 [STAThread]public static void Main(){new Application().Run(new EyeDesk());}
}
