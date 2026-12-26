package cn.lumingxueyu.preview;

import java.util.Arrays;

public final class ShadowPcmTest {
    static void check(boolean ok) {
        if (!ok) throw new AssertionError();
    }
    public static void main(String[] args) {
        ShadowPcm pcm = new ShadowPcm();
        check(!pcm.longEnough() && pcm.envelope().isEmpty());
        short[] chunk = new short[ShadowPcm.FRAME];
        pcm.append(chunk, chunk.length);
        Arrays.fill(chunk, Short.MIN_VALUE);
        pcm.append(chunk, chunk.length);
        check(pcm.envelope().equals("0f"));
        pcm.clear();
        Arrays.fill(chunk, (short) 0);
        for (int i = 0; i < 12; i++) pcm.append(chunk, chunk.length);
        check(!pcm.longEnough());
        pcm.append(chunk, 320);
        check(pcm.longEnough() && pcm.envelope().equals("0000000000000"));
        for (int i = 0; i < 400; i++) {
            for (int j = 0; j < chunk.length; j++)
                chunk[j] = (short)(Math.sin(j * .08) * (i % 3 == 0 ? 12000 : 900));
            pcm.append(chunk, chunk.length);
        }
        check(pcm.size == 192000 && pcm.free() == 0);
        String levels = pcm.envelope();
        check(levels.length() == 300 && levels.contains("f") && levels.contains("0"));
        pcm.clear();
        check(pcm.size == 0);
        for (short v : pcm.audio) check(v == 0);
        System.out.println("PASS local shadow audio synthetic PCM, silence, extreme peaks, 0.5 s minimum, 12 s limit and zeroing");
    }
}
