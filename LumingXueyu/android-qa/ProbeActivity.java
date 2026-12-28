package cn.lumingxueyu.preview;

import android.app.AlertDialog;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.webkit.WebView;
import org.json.JSONTokener;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

/** Standalone QA application. Never compiled into the learner APK. */
public final class ProbeActivity extends IslandActivity {
    private final Handler handler=new Handler(Looper.getMainLooper());
    private final Runnable tick=this::check;
    private long until;
    private boolean finished, active, verifying, reloaded;
    private String script;
    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        if (!"cn.lumingxueyu.localcheck".equals(getPackageName())) { finish(); return; }
        try (InputStream input=getAssets().open("probe.js"); ByteArrayOutputStream bytes=new ByteArrayOutputStream()) {
            int n;
            byte[] block=new byte[4096];
            while((n=input.read(block))!=-1) bytes.write(block,0,n);
            script=new String(bytes.toByteArray(),StandardCharsets.UTF_8);
        } catch (Exception e) { show(false,"找不到本机验收脚本"); }
    }
    @Override public void onResume() {
        super.onResume();
        if (finished) return;
        active=true;
        until=SystemClock.elapsedRealtime()+45000;
        handler.postDelayed(tick,300);
    }
    @Override public void onPause() {
        active=false;
        handler.removeCallbacks(tick);
        super.onPause();
        if (!finished) finish();
    }
    private void check() {
        if (!active || finished || isFinishing()) return;
        if (SystemClock.elapsedRealtime()>until) { show(false,"加载超时，请检查系统 WebView 版本");return; }
        if (!"file:///android_asset/index.html".equals(w.getUrl()) || w.getProgress()<100) {
            handler.postDelayed(tick,250);return;
        }
        if (!verifying) {
            // The scripted probe has no first touch. Give the WebView the same native
            // focus a learner's first tap supplies before checking keyboard navigation.
            if (!w.hasWindowFocus()) { handler.postDelayed(tick,100);return; }
            if (!w.hasFocus() && !w.requestFocus()) { show(false,"验收页面无法获得输入焦点");return; }
            verifying=true;
            // Remove only this QA application's test flag, never access learning app storage.
            w.evaluateJavascript("localStorage.removeItem('qaStage')",ignored->handler.postDelayed(tick,100));
            return;
        }
        w.evaluateJavascript(script,answer->{
            if(!active || finished)return;
            String status="loading";
            try { status=String.valueOf(new JSONTokener(answer).nextValue()); }
            catch(Exception ignored) {}
            if (status.startsWith("passed ") && reloaded) {
                show(true,"窗口 "+status.substring(7));return;
            }
            if (status.startsWith("fail ")) { show(false,status.substring(5));return; }
            if (status.equals("reload") && !reloaded) {
                reloaded=true;
                w.reload();
                handler.postDelayed(tick,700);return;
            }
            handler.postDelayed(tick,300);
        });
    }
    private void show(boolean ok,String detail) {
        finished=true;
        handler.removeCallbacks(tick);
        if (isFinishing() || isDestroyed())return;
        String web=WebView.getCurrentWebViewPackage()==null?"未知":WebView.getCurrentWebViewPackage().versionName;
        String result="Android "+Build.VERSION.SDK_INT+" · WebView "+web+"\n"+detail;
        android.util.Log.i("LumingCheck",(ok?"PASS ":"FAIL ")+result.replace('\n',' '));
        String summary=ok?"内置页面、听后拼句、重载续学、会话听读与听辨、学习足迹、校对、自评讲题、题组订正、返回和视频慢放续看均通过。":"请记下下面的信息并重新打开验收包。";
        new AlertDialog.Builder(this).setTitle(ok?"本机基础检查通过":"本机基础检查未通过")
            .setMessage(summary+"\n\n"+result+"\n\n此检查未使用真实账号、麦克风、网络或支付功能。")
            .setPositiveButton("关闭",(d,i)->finish()).setCancelable(false).show();
    }
}
