package cn.yufadao.study;

import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Base64;
import java.util.zip.CRC32;
import java.nio.ByteBuffer;

/** The picker serializes exactly one explicitly requested export. */
final class PortfolioFile {
    static final int LIMIT = 8 * 1024 * 1024;
    final byte[] payload;

    PortfolioFile(String json) {
        if (json == null || json.length() == 0 || json.length() > LIMIT) throw new IllegalArgumentException();
        payload = json.getBytes(StandardCharsets.UTF_8);
        if (payload.length > LIMIT) {
            clear();
            throw new IllegalArgumentException();
        }
    }

    private PortfolioFile(byte[] bytes) { payload = bytes; }

    // Only accept a bounded PNG exported from the postcard canvas. Check section
    // bounds before reading, and reject truncated data or tails after IEND.
    static PortfolioFile postcard(String encoded) {
        if (encoded == null || encoded.isEmpty() || encoded.length() > 4 * 1024 * 1024)
            throw new IllegalArgumentException();
        byte[] bytes = Base64.getDecoder().decode(encoded);
        try {
            ByteBuffer png = ByteBuffer.wrap(bytes);
            if (bytes.length < 57 || png.getLong() != 0x89504e470d0a1a0aL ||
                png.getInt(8) != 13 || png.getInt(12) != 0x49484452 ||
                png.getInt(16) != 1080 || png.getInt(20) != 1440)
                throw new IllegalArgumentException();
            CRC32 check = new CRC32();
            boolean pixels = false;
            while (png.remaining() >= 12) {
                int size = png.getInt();
                int start = png.position();
                int kind = png.getInt();
                if (size < 0 || size > png.remaining() - 4 || (kind == 0x49484452 && start != 12))
                    throw new IllegalArgumentException();
                check.reset();
                check.update(bytes, start, size + 4);
                png.position(png.position() + size);
                if (png.getInt() != (int) check.getValue()) throw new IllegalArgumentException();
                if (kind == 0x49444154 && size > 0) pixels = true;
                if (kind == 0x49454e44) {
                    if (!pixels || size != 0 || png.hasRemaining()) throw new IllegalArgumentException();
                    return new PortfolioFile(bytes);
                }
            }
            throw new IllegalArgumentException();
        } catch (RuntimeException invalid) {
            Arrays.fill(bytes, (byte) 0);
            throw invalid;
        }
    }

    void clear() { Arrays.fill(payload, (byte) 0); }

    void write(OutputStream out) throws IOException {
        try (OutputStream destination = out) {
            if (destination == null) throw new IOException("Missing destination");
            destination.write(payload);
            destination.flush();
        } finally {
            clear();
        }
    }
}
