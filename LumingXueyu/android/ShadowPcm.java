package cn.lumingxueyu.preview;

import java.util.Arrays;

/** The only retained copy of a take. Used on one audio worker, never serialized. */
final class ShadowPcm {
    static final int RATE = 16000;
    static final int FRAME = RATE / 25;
    static final int LIMIT = RATE * 12;
    final short[] audio = new short[LIMIT];
    int size;

    int free() { return LIMIT - size; }
    boolean longEnough() { return size >= RATE / 2; }
    void append(short[] chunk, int length) {
        int n = Math.min(free(), length);
        System.arraycopy(chunk, 0, audio, size, n);
        size += n;
    }

    // Relative levels per 40 ms, as in the bundled teacher recordings.
    String envelope() {
        double[] power = new double[(size + FRAME - 1) / FRAME];
        for (int frame = 0; frame < power.length; frame++) {
            int start = frame * FRAME, end = Math.min(size, start + FRAME);
            double sum = 0;
            for (int i = start; i < end; i++) sum += audio[i] * (double) audio[i];
            power[frame] = Math.sqrt(sum / (end - start));
        }
        if (power.length == 0) return "";
        double[] ordered = power.clone();
        Arrays.sort(ordered);
        double peak = Math.max(200, ordered[(int) (ordered.length * 0.95)]);
        StringBuilder levels = new StringBuilder(power.length);
        for (double rms : power) {
            double relative = Math.min(1, Math.pow(Math.max(0, (rms / peak - .045) * 1.06), .55));
            levels.append(Character.forDigit((int) Math.round(15 * relative), 16));
        }
        return levels.toString();
    }
    void clear() {
        Arrays.fill(audio, (short) 0);
        size = 0;
    }
}
