package cn.lumingxueyu.preview;
import android.app.Activity;
import android.os.Bundle;
import android.webkit.*;
import android.view.*;
public class IslandActivity extends Activity {
 WebView w;
 ShadowBridge shadow;
 DictationBridge dictation;
 PortfolioBridge portfolio;
 android.speech.tts.TextToSpeech tts;
 volatile boolean ready, spanishReady;
 private boolean foreground;
 private android.speech.tts.Voice spanishVoice,englishVoice;
 private android.speech.tts.Voice localVoice(String language){
  java.util.Set<android.speech.tts.Voice> voices=tts.getVoices();
  if(voices==null)return null;
  android.speech.tts.Voice best=null;
  for(android.speech.tts.Voice voice:voices){
   if(voice.isNetworkConnectionRequired() || !language.equals(voice.getLocale().getLanguage()))continue;
   if(voice.getFeatures()!=null && voice.getFeatures().contains(android.speech.tts.TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED))continue;
   if(best==null || voice.getQuality()>best.getQuality())best=voice;
  }
  return best;
 }
 private int requestedMinute = -1;
 private void applyReminder(int minute) {
  if (minute >= 0 && !StudyReminder.allowed(this)) {
   w.evaluateJavascript("notice('通知未获允许，请在系统设置中开启鹿鸣学语·体验通知')",null);
   return;
  }
  StudyReminder.configure(this,minute);
  w.evaluateJavascript(minute < 0 ? "notice('已关闭学习提醒')" : "notice('已保存本机学习提醒')",null);
 }
 @Override public void onRequestPermissionsResult(int request,String[] permissions,int[] grants){
  super.onRequestPermissionsResult(request,permissions,grants);
  if(request==DictationBridge.PERMISSION){
   dictation.onPermission(grants.length>0 && grants[0]==android.content.pm.PackageManager.PERMISSION_GRANTED);
   return;
  }
  if(request==ShadowBridge.PERMISSION){
   shadow.onPermission(grants.length>0 && grants[0]==android.content.pm.PackageManager.PERMISSION_GRANTED);
   return;
  }
  if(request==22 && requestedMinute>=0){
   int minute=requestedMinute;
   requestedMinute=-1;
   if(grants.length>0 && grants[0]==android.content.pm.PackageManager.PERMISSION_GRANTED)
    applyReminder(minute);
   else w.evaluateJavascript("notice('未开启通知，仍可正常学习')",null);
  }
 }
 public class Reminders {
  @JavascriptInterface public int getMinute(){return StudyReminder.minute(IslandActivity.this);}
  @JavascriptInterface public boolean allowed(){return StudyReminder.allowed(IslandActivity.this);}
  @JavascriptInterface public void setMinute(int value){
   if(value!=-1 && !ReminderTime.valid(value))return;
   runOnUiThread(()->{
    requestedMinute=-1;
    if(value>=0 && android.os.Build.VERSION.SDK_INT>=33 &&
      checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)!=android.content.pm.PackageManager.PERMISSION_GRANTED){
     requestedMinute=value;
     requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS},22);
    }else applyReminder(value);
   });
  }
 }
 public class Voice {
  @JavascriptInterface public boolean speaksSpanish(){return ready && spanishReady;}
  @JavascriptInterface public void hush(){runOnUiThread(()->{if(ready)tts.stop();});}
  @JavascriptInterface public void saySpanish(String text){readText(text,java.util.Locale.forLanguageTag("es-ES"));}
  @JavascriptInterface public void speakPractice(String text,String language,boolean slow){
   if(!"en".equals(language) && !"es".equals(language))return;
   readText(text,"es".equals(language)?java.util.Locale.forLanguageTag("es-ES"):java.util.Locale.US,slow?0.76f:1f);
  }
  @JavascriptInterface public void speak(String s){readText(s,java.util.Locale.US);}
  private void readText(String s,java.util.Locale locale){readText(s,locale,1f);}
  private void readText(String s,java.util.Locale locale,float rate){
   if(s==null || s.length()>4000)return;
   runOnUiThread(()->{
    if(!foreground || isDestroyed())return;
    android.speech.tts.Voice voice="es".equals(locale.getLanguage())?spanishVoice:englishVoice;
    boolean available=ready && voice!=null && tts.setVoice(voice)==android.speech.tts.TextToSpeech.SUCCESS;
    if(available)tts.setSpeechRate(rate);
    if(available && tts.speak(s,android.speech.tts.TextToSpeech.QUEUE_FLUSH,null,"tutor")==android.speech.tts.TextToSpeech.SUCCESS)return;
    else w.evaluateJavascript("notice('当前系统无法朗读，请查看文字反馈')",null);
   });
  }
 }
 @Override protected void onActivityResult(int request,int result,android.content.Intent data){
  super.onActivityResult(request,result,data);
  if(request==PortfolioBridge.OPEN_GUEST){portfolio.guestResult(result,data);return;}
  if(request==PortfolioBridge.SAVE){portfolio.result(result,data);return;}

 }
 @Override public void onDestroy(){ready=false;portfolio.close();dictation.close();shadow.close();if(tts!=null)tts.shutdown();w.destroy();super.onDestroy();}

 @Override public void onCreate(Bundle b){
  super.onCreate(b);
  w=new WebView(this);
  portfolio=new PortfolioBridge(this,w);
  w.addJavascriptInterface(portfolio,"IslandPortfolio");
  dictation=new DictationBridge(this,w);
  w.addJavascriptInterface(dictation,"IslandDictation");
  shadow=new ShadowBridge(this,w);
  w.addJavascriptInterface(shadow,"IslandShadow");
  tts=new android.speech.tts.TextToSpeech(this,status->w.post(()->{if(!isDestroyed() && status==android.speech.tts.TextToSpeech.SUCCESS){englishVoice=localVoice("en");spanishVoice=localVoice("es");spanishReady=spanishVoice!=null;ready=true;}}));
  w.addJavascriptInterface(new Reminders(),"IslandReminder");
  if(StudyReminder.minute(this)>=0)StudyReminder.schedule(this);
  w.addJavascriptInterface(new Voice(),"IslandVoice");
  w.setWebChromeClient(new WebChromeClient());
  w.setWebViewClient(new WebViewClient(){
   public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r){return true;}
  });
  WebSettings s=w.getSettings();
  s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true);
  s.setAllowFileAccess(false); s.setAllowContentAccess(false);
  s.setMediaPlaybackRequiresUserGesture(false);
  android.widget.FrameLayout frame=new android.widget.FrameLayout(this);frame.addView(w);
  frame.setOnApplyWindowInsetsListener((v,in)->{
   v.setPadding(in.getSystemWindowInsetLeft(),in.getSystemWindowInsetTop(),in.getSystemWindowInsetRight(),in.getSystemWindowInsetBottom());return in;
  });
  setContentView(frame);
  // Android 15 draws the status bar over the light inset above the WebView.
  // Leave older opaque system bars and device-specific navigation colours alone.
  if(android.os.Build.VERSION.SDK_INT>=35){
   frame.setBackgroundColor(0xfff5faf8);
   WindowInsetsController bars=getWindow().getInsetsController();
   if(bars!=null)bars.setSystemBarsAppearance(
     WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS,
     WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS);
  }
  w.loadUrl("file:///android_asset/index.html");
 }
 @Override public void onBackPressed(){
  w.evaluateJavascript("window.islandBack && window.islandBack()",x->{if(!"true".equals(x))finish();});
 }
 @Override public void onPause(){
  foreground=false;
  if(ready)tts.stop();
  dictation.pause();
  shadow.pause();
  w.evaluateJavascript("window.pauseIslandMedia && window.pauseIslandMedia()",null);
  w.onPause();
  super.onPause();
 }
 @Override public void onResume(){super.onResume();foreground=true;dictation.resume();shadow.resume();w.onResume();}
}
