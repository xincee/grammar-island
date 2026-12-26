package cn.lumingxueyu.preview;

import android.Manifest;
import android.annotation.TargetApi;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import java.util.ArrayList;
import org.json.JSONObject;

/** Never fall back to an external recognition activity or an online recognizer. */
public final class DictationBridge {
    static final int PERMISSION = 25;
    private final Activity host;
    private final WebView view;
    private SpeechRecognizer engine;
    private String current, requested;
    private boolean foreground, closed;

    DictationBridge(Activity host, WebView view) { this.host=host; this.view=view; }
    void resume() { foreground=true; }
    void pause() {
        foreground=false;
        if (current!=null) finish(current,"interrupted","");
    }
    void close() {
        closed=true;
        requested=null;
        pause();
    }

    private void deliver(String token,String state,String text) {
        if (closed || host.isFinishing() || host.isDestroyed()) return;
        String safe=JSONObject.quote(text).replace("\u2028","\\u2028").replace("\u2029","\\u2029");
        view.evaluateJavascript("window.transcript && window.transcript('" + token + "','" +
                state + "'," + safe + ")", null);
    }
    private void finish(String token,String state,String text) {
        if (!token.equals(current)) return;
        current=null;
        SpeechRecognizer previous=engine;
        engine=null;
        if (previous!=null) {
            try { previous.cancel(); } catch (RuntimeException ignored) {}
            try { previous.destroy(); } catch (RuntimeException ignored) {}
        }
        if (state!=null) deliver(token,state,text);
    }
    void onPermission(boolean granted) {
        String token=requested;
        requested=null;
        // A permission dialog cannot be treated as a new recording gesture.
        if (token!=null) deliver(token,granted?"allowed":"denied","");
    }
    @JavascriptInterface public void cancel(String token) {
        if (token==null) return;
        host.runOnUiThread(()->{
            if (token.equals(requested)) requested=null;
            finish(token,null,"");
        });
    }
    @JavascriptInterface public void begin(String token,String lang) {
        if (token==null || !token.matches("[0-9]{1,10}(-[0-9]{1,10}){3}") ||
            !("en-US".equals(lang)||"es-ES".equals(lang))) return;
        host.runOnUiThread(()->{
            if (closed || !foreground || current!=null || requested!=null) {
                deliver(token,"interrupted","");
                return;
            }
            try {
                if (Build.VERSION.SDK_INT<31 || !SpeechRecognizer.isOnDeviceRecognitionAvailable(host)) {
                    deliver(token,"unavailable","");
                } else if (host.checkSelfPermission(Manifest.permission.RECORD_AUDIO)!=PackageManager.PERMISSION_GRANTED) {
                    requested=token;
                    try { host.requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO},PERMISSION); }
                    catch (RuntimeException denied) { onPermission(false); }
                } else {
                    current=token;
                    recognize(token,lang);
                }
            } catch (RuntimeException failure) {
                if (token.equals(current)) finish(token,"unavailable","");
                else deliver(token,"unavailable","");
            }
        });
    }
    @TargetApi(31)
    private void recognize(String token,String lang) {
        engine=SpeechRecognizer.createOnDeviceSpeechRecognizer(host);
        engine.setRecognitionListener(new RecognitionListener(){
            @Override public void onResults(Bundle bundle) {
                ArrayList<String> choices=bundle==null?null:bundle.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                String line=choices==null||choices.isEmpty()?null:choices.get(0);
                if (line==null || line.isEmpty() || line.length()>3000) finish(token,"empty","");
                else finish(token,"result",line);
            }
            @Override public void onError(int code) {
                String state=code==SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS?"denied":
                    (code==SpeechRecognizer.ERROR_NO_MATCH || code==SpeechRecognizer.ERROR_SPEECH_TIMEOUT)?"empty":"unavailable";
                finish(token,state,"");
            }
            @Override public void onReadyForSpeech(Bundle params) {}
            @Override public void onBeginningOfSpeech() {}
            @Override public void onRmsChanged(float rmsdB) {}
            @Override public void onBufferReceived(byte[] buffer) {}
            @Override public void onEndOfSpeech() {}
            @Override public void onPartialResults(Bundle partialResults) {}
            @Override public void onEvent(int eventType,Bundle params) {}
        });
        Intent i=new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL,RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE,lang);
        i.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS,false);
        i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS,1);
        i.putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE,true);
        engine.startListening(i);
    }
}
