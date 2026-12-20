package cn.yufadao.study;
import android.app.Activity;
import android.os.Bundle;
import android.webkit.*;
import android.view.*;
public class IslandActivity extends Activity {
 WebView w;
 ShadowBridge shadow;
 PortfolioBridge portfolio;
 android.speech.tts.TextToSpeech tts;
 boolean ready;
 private int requestedMinute = -1;
 private void applyReminder(int minute) {
  if (minute >= 0 && !StudyReminder.allowed(this)) {
   w.evaluateJavascript("notice('通知未获允许，请在系统设置中开启语法岛通知')",null);
   return;
  }
  StudyReminder.configure(this,minute);
  w.evaluateJavascript(minute < 0 ? "notice('已关闭学习提醒')" : "notice('已保存本机学习提醒')",null);
 }
 @Override public void onRequestPermissionsResult(int request,String[] permissions,int[] grants){
  super.onRequestPermissionsResult(request,permissions,grants);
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
  @JavascriptInterface public void record(){
   runOnUiThread(()->{
    android.content.Intent i=new android.content.Intent(android.speech.RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
    i.putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE_MODEL,"free_form");
    i.putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE,"en-US");
    try{startActivityForResult(i,12);}catch(android.content.ActivityNotFoundException e){
     w.evaluateJavascript("notice('请安装系统语音识别服务，或使用文字输入')",null);
    }
   });
  }
  @JavascriptInterface public void speak(String s){
   runOnUiThread(()->{
    if(ready)tts.speak(s,android.speech.tts.TextToSpeech.QUEUE_FLUSH,null,"tutor");
    else w.evaluateJavascript("notice('当前系统无法朗读，请查看文字反馈')",null);
   });
  }
 }
 @Override protected void onActivityResult(int request,int result,android.content.Intent data){
  super.onActivityResult(request,result,data);
  if(request==PortfolioBridge.SAVE){portfolio.result(result,data);return;}
  if(request==12&&result==RESULT_OK&&data!=null){
   java.util.List<String> t=data.getStringArrayListExtra(android.speech.RecognizerIntent.EXTRA_RESULTS);
   if(t!=null&&!t.isEmpty())w.evaluateJavascript("transcript("+org.json.JSONObject.quote(t.get(0))+")",null);
  }
 }
 @Override public void onDestroy(){portfolio.close();shadow.close();if(tts!=null)tts.shutdown();w.destroy();super.onDestroy();}

 @Override public void onCreate(Bundle b){
  super.onCreate(b);
  w=new WebView(this);
  portfolio=new PortfolioBridge(this,w);
  w.addJavascriptInterface(portfolio,"IslandPortfolio");
  shadow=new ShadowBridge(this,w);
  w.addJavascriptInterface(shadow,"IslandShadow");
  tts=new android.speech.tts.TextToSpeech(this,status->{ready=status==android.speech.tts.TextToSpeech.SUCCESS;});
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
  setContentView(frame);w.loadUrl("file:///android_asset/index.html");
 }
 @Override public void onBackPressed(){
  w.evaluateJavascript("window.islandBack && window.islandBack()",x->{if(!"true".equals(x))finish();});
 }
 @Override public void onPause(){shadow.pause();w.onPause();super.onPause();}
 @Override public void onResume(){super.onResume();shadow.resume();w.onResume();}
}
