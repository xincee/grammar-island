package cn.lumingxueyu.preview;

import android.Manifest;
import android.app.Activity;
import android.content.pm.PackageManager;
import android.media.AudioAttributes;
import android.media.AudioFormat;
import android.media.AudioRecord;
import android.media.AudioTrack;
import android.media.MediaRecorder;
import android.os.SystemClock;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import java.util.Arrays;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Local listen-and-repeat. No file, network client, or speech recognizer. */
public final class ShadowBridge {
    static final int PERMISSION = 23;
    private final Activity host;
    private final WebView view;
    private final ExecutorService audio = Executors.newSingleThreadExecutor();
    private boolean foreground, closed;
    private String requested;
    private volatile Take current;

    private static final class Take {
        final String token;
        final ShadowPcm pcm = new ShadowPcm();
        volatile boolean stop, ready;
        boolean playing;
        Take(String token) { this.token = token; }
    }

    ShadowBridge(Activity host, WebView view) {
        this.host = host;
        this.view = view;
    }

    private void notifyPage(String token, String state, String levels) {
        if (closed || host.isFinishing()) return;
        // Token is validated before use. Only fixed states and hex levels cross the bridge.
        view.evaluateJavascript("window.shadowEvent && window.shadowEvent('" + token + "','" +
                state + "','" + levels + "')", null);
    }
    private void clearTake() {
        Take old = current;
        current = null;
        if (old != null) audio.execute(old.pcm::clear);
    }
    void resume() { foreground = true; }
    void pause() {
        foreground = false;
        Take old = current;
        if (old != null) {
            clearTake();
            notifyPage(old.token, "interrupted", "");
        }
    }
    void close() {
        closed = true;
        requested = null;
        pause();
        audio.shutdown();
    }
    void onPermission(boolean granted) {
        String token = requested;
        requested = null;
        // Permission is not a recording gesture. A fresh tap must start capture.
        if (token != null) notifyPage(token, granted ? "allowed" : "denied", "");
    }

    @JavascriptInterface public void begin(String token) {
        if (token == null || !token.matches("[0-9]{1,10}(-[0-9]{1,10}){3}")) return;
        host.runOnUiThread(() -> {
            if (closed || !foreground || requested != null) return;
            clearTake();
            if (host.checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                requested = token;
                try {
                    host.requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, PERMISSION);
                } catch (RuntimeException denied) { onPermission(false); }
                return;
            }
            Take take = new Take(token);
            current = take;
            audio.execute(() -> capture(take));
        });
    }
    @JavascriptInterface public void stop(String token) {
        Take take = current;
        if (take != null && take.token.equals(token)) take.stop = true;
    }
    @JavascriptInterface public void discard(String token) {
        host.runOnUiThread(() -> {
            if (closed) return;
            if (current != null && current.token.equals(token)) clearTake();
            if (token != null && token.equals(requested)) requested = null;
        });
    }
    @JavascriptInterface public void play(String token) {
        host.runOnUiThread(() -> {
            Take take = current;
            if (closed || !foreground || take == null || !take.ready ||
                    take.playing || !take.token.equals(token)) return;
            take.playing = true;
            take.stop = false;
            audio.execute(() -> playback(take));
        });
    }
    private void capture(Take take) {
        if (current != take) return;
        AudioRecord input = null;
        short[] chunk = new short[ShadowPcm.FRAME];
        String result = "failed";
        try {
            int min = AudioRecord.getMinBufferSize(ShadowPcm.RATE,
                    AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT);
            if (min <= 0) throw new IllegalStateException();
            input = new AudioRecord(MediaRecorder.AudioSource.MIC, ShadowPcm.RATE,
                    AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, Math.max(8192, min));
            if (current != take) return;
            input.startRecording();
            if (input.getRecordingState() != AudioRecord.RECORDSTATE_RECORDING) throw new IllegalStateException();
            final long end = SystemClock.elapsedRealtime() + 12000L;
            host.runOnUiThread(() -> {
                if (current == take) notifyPage(take.token, "recording", "");
            });
            while (current == take && !take.stop && take.pcm.free() > 0 && SystemClock.elapsedRealtime() < end) {
                int n = input.read(chunk, 0, chunk.length, AudioRecord.READ_NON_BLOCKING);
                if (n < 0) throw new IllegalStateException();
                if (n == 0) SystemClock.sleep(10);
                else take.pcm.append(chunk, n);
            }
            result = take.pcm.longEnough() ? "ready" : "short";
        } catch (RuntimeException unavailable) {
            result = "failed";
        } finally {
            Arrays.fill(chunk, (short) 0);
            if (input != null) {
                try { input.stop(); } catch (RuntimeException ignored) {}
                input.release();
            }
        }
        if (current != take) return;
        String event = result;
        String levels = "ready".equals(event) ? take.pcm.envelope() : "";
        host.runOnUiThread(() -> {
            if (current != take) return;
            take.ready = "ready".equals(event);
            if (!take.ready) clearTake();
            notifyPage(take.token, event, levels);
        });
    }
    private void playback(Take take) {
        AudioTrack player = null;
        boolean success = false;
        try {
            if (current != take) return;
            int min = AudioTrack.getMinBufferSize(ShadowPcm.RATE, AudioFormat.CHANNEL_OUT_MONO, AudioFormat.ENCODING_PCM_16BIT);
            if (min <= 0) throw new IllegalStateException();
            player = new AudioTrack.Builder()
                .setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
                .setAudioFormat(new AudioFormat.Builder().setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                    .setSampleRate(ShadowPcm.RATE).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build())
                .setBufferSizeInBytes(Math.max(8192, min)).setTransferMode(AudioTrack.MODE_STREAM).build();
            player.play();
            int offset = 0;
            long end = SystemClock.elapsedRealtime() + 15000L;
            while (current == take && !take.stop && SystemClock.elapsedRealtime() < end) {
                if (offset < take.pcm.size) {
                    int n = player.write(take.pcm.audio, offset,
                            Math.min(1024, take.pcm.size - offset), AudioTrack.WRITE_NON_BLOCKING);
                    if (n < 0) throw new IllegalStateException();
                    offset += n;
                    if (n == 0) SystemClock.sleep(10);
                } else if (player.getPlaybackHeadPosition() >= take.pcm.size) {
                    success = true;
                    break;
                } else SystemClock.sleep(10);
            }
        } catch (RuntimeException unavailable) {
            success = false;
        } finally {
            if (player != null) {
                try { player.pause(); player.flush(); } catch (RuntimeException ignored) {}
                player.release();
            }
        }
        boolean done = success || take.stop;
        host.runOnUiThread(() -> {
            if (current != take) return;
            take.playing = false;
            notifyPage(take.token, done ? "ended" : "playError", "");
        });
    }
}
