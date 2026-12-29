using System;
using System.IO;
using System.Drawing;
using System.Windows.Forms;
using System.Threading.Tasks;
using Microsoft.Web.WebView2.WinForms;
using Microsoft.Web.WebView2.Core;
[assembly:System.Reflection.AssemblyVersion("1.5.0.0")]
[assembly:System.Reflection.AssemblyTitle("Havva Simulator")]
[assembly:System.Reflection.AssemblyProduct("Havva Simulator")]
[assembly:System.Reflection.AssemblyCompany("FeWare Games")]

sealed class HavvaWindow : Form {
 readonly WebView2 game = new WebView2();
 readonly bool smoke;
 readonly string root = AppDomain.CurrentDomain.BaseDirectory;
 const string entry="https://havva.local/HavvaSimulator.html";
 [STAThread] static void Main(string[] args) {
  Application.EnableVisualStyles();
  Application.SetCompatibleTextRenderingDefault(false);
  Application.Run(new HavvaWindow(Array.IndexOf(args,"--smoke")>=0));
 }
 public HavvaWindow(bool check) {
  smoke=check;
  Text="Havva Simulator";
  Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
  StartPosition=FormStartPosition.CenterScreen;
  BackColor=Color.FromArgb(10,16,23);
  ClientSize=new Size(960,540);
  MinimumSize=new Size(860,520);
  game.Dock=DockStyle.Fill;
  game.DefaultBackgroundColor=BackColor;
  Controls.Add(game);
  if(check){Opacity=0; ShowInTaskbar=false;}
  else Toggle();
 }
 void Toggle(){
  bool full=FormBorderStyle!=FormBorderStyle.None;
  WindowState=FormWindowState.Normal;
  FormBorderStyle=full?FormBorderStyle.None:FormBorderStyle.Sizable;
  if(full)WindowState=FormWindowState.Maximized;
 }
 void Finish(string msg){
  if(IsDisposed)return;
  Environment.ExitCode=msg=="PASS"?0:1;
  if(smoke)File.WriteAllText(Path.Combine(root,"..","qa","host.txt"),msg);
  else MessageBox.Show("Oyun yüklenemedi. WebView2 Runtime ve game klasörünü kontrol et.\n"+msg,Text);
  Close();
 }
 async Task Check(){
  for(int i=0;i<90 && !IsDisposed;i++){
   await Task.Delay(500);
   if(await game.ExecuteScriptAsync("!!document.querySelector('#menu:not([hidden]) #quitBtn:not([hidden])')")== "true"){
    await game.ExecuteScriptAsync("document.querySelector('#freeBtn').click()");
    await Task.Delay(1600);
    if(await game.ExecuteScriptAsync("!!document.querySelector('#hud:not([hidden])') && document.querySelector('#hour').textContent.includes(':') && !!document.getElementById('world').getContext('webgl2')")=="true"){
     Finish("PASS");return;
    }
   }
  }
  Finish("Timeout");
 }
 protected override async void OnShown(EventArgs e){
  base.OnShown(e);
  try{
   string profile=smoke?Path.Combine(Path.GetTempPath(),"HavvaSmoke",Guid.NewGuid().ToString()):Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"FeWare","HavvaSimulator");
   var env=await CoreWebView2Environment.CreateAsync(null,profile,null);
   await game.EnsureCoreWebView2Async(env);
   var core=game.CoreWebView2;
   core.Settings.AreBrowserAcceleratorKeysEnabled=false;
   core.Settings.AreDefaultContextMenusEnabled=false;
   core.Settings.IsStatusBarEnabled=false;
   core.Settings.IsZoomControlEnabled=false;
   core.SetVirtualHostNameToFolderMapping("havva.local",Path.Combine(root,"game"),CoreWebView2HostResourceAccessKind.DenyCors);
   core.NavigationStarting+=(s,n)=>{n.Cancel=n.Uri!=entry;};
   core.NewWindowRequested+=(s,n)=>{n.Handled=true;};
   core.WebMessageReceived+=(s,m)=>{
    if(m.Source!=entry||smoke)return;
    string a=m.TryGetWebMessageAsString();
    if(a=="fullscreen")Toggle();
    if(a=="quit")BeginInvoke(new Action(Close));
   };
   core.Navigate(entry);
   game.Focus();
   if(smoke) await Check();
  }catch(Exception ex){Finish(ex.ToString());}
 }
}
