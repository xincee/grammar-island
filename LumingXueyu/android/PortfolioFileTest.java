package cn.lumingxueyu.preview;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.awt.image.BufferedImage;
import javax.imageio.ImageIO;
import java.util.Base64;
import java.util.Arrays;

public final class PortfolioFileTest {
    private static void empty(PortfolioFile file) {
        for (byte b : file.payload) if (b != 0) throw new AssertionError("export buffer not cleared");
    }
    private static void reject(String data) {
        try {
            PortfolioFile.postcard(data);
            throw new AssertionError("invalid image accepted");
        } catch (IllegalArgumentException expected) {}
    }
    private static void testCard() throws Exception {
        ByteArrayOutputStream png = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(1080, 1440, BufferedImage.TYPE_INT_ARGB), "png", png);
        byte[] image = png.toByteArray();
        String src = Base64.getEncoder().encodeToString(image);
        PortfolioFile card = PortfolioFile.postcard(src);
        ByteArrayOutputStream result = new ByteArrayOutputStream();
        card.write(result);
        if (!Arrays.equals(result.toByteArray(), image)) throw new AssertionError();
        empty(card);
        PortfolioFile cancelled = PortfolioFile.postcard(src);
        cancelled.clear();
        empty(cancelled);
        reject(null);
        reject("invalid payload");
        reject(new String(new char[4 * 1024 * 1024 + 1]));
        reject(Base64.getEncoder().encodeToString(Arrays.copyOf(image, image.length - 1)));
        reject(Base64.getEncoder().encodeToString(Arrays.copyOf(image, image.length + 1)));
        for (int n : new int[]{0, 16, 20, 33, 42, image.length - 1}) {
            image[n] ^= 1;
            reject(Base64.getEncoder().encodeToString(image));
            image[n] ^= 1;
        }
        System.out.println("PASS postcard PNG dimensions, section integrity, size limit and memory release");
    }
    public static void main(String[] args) throws Exception {
        testCard();
        String data = "{\"name\":\"俊毅🌊\"}";
        PortfolioFile success = new PortfolioFile(data);
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        success.write(out);
        if (!data.equals(out.toString("UTF-8"))) throw new AssertionError();
        empty(success);
        PortfolioFile cancel = new PortfolioFile(data);
        cancel.clear();
        empty(cancel);
        PortfolioFile failed = new PortfolioFile(data);
        try {
            failed.write(new OutputStream() {
                public void write(int b) throws IOException { throw new IOException("simulated"); }
            });
            throw new AssertionError();
        } catch (IOException expected) { empty(failed); }
        try {
            new PortfolioFile(new String(new char[PortfolioFile.LIMIT / 2]).replace('\0', '岛'));
            throw new AssertionError();
        } catch (IllegalArgumentException expected) {}
        String csv="\ufeff日期,本地模拟支付分,净额分\r\n2027-01-01,1,-100";
        PortfolioFile aggregate=PortfolioFile.report(csv);
        ByteArrayOutputStream buffer=new ByteArrayOutputStream();
        aggregate.write(buffer);
        if (!csv.equals(buffer.toString("UTF-8"))) throw new AssertionError();
        empty(aggregate);
        for(String bad : new String[]{"",csv+",",csv.replace("-100","=1+2"),csv.replace("-100","-3+1"),
                csv.replace("净额分","@link"),csv.replace("01-01","02-30"),csv.replace(",1,",",x,")}) {
            try { PortfolioFile.report(bad); throw new AssertionError(); }
            catch(IllegalArgumentException expected){}
        }
        System.out.println("PASS report CSV, numeric cells, date validity, unsafe formula rejection and memory release");
        System.out.println("PASS personal export UTF-8, byte limit, cancelled and failed output cleanup");
    }
}
