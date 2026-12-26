package cn.lumingxueyu.preview;
import java.io.InputStream;
import java.io.IOException;
import java.util.Arrays;
import java.util.Base64;

/** A bounded, one-pass copy of the document chosen by the user. No filesystem paths. */
final class GuestInput {
    static final int CHUNK = 48 * 1024;
    private final String token;
    private byte[] bytes;
    private int next;
    private GuestInput(String token, byte[] bytes) {
        this.token=token;
        this.bytes=bytes;
    }
    static boolean validToken(String value) {
        return value!=null && value.length()<=43 && value.matches("[0-9]{1,10}(-[0-9]{1,10}){3}");
    }
    static GuestInput load(InputStream source, String id) throws IOException {
        byte[] buf=new byte[32768];
        try(InputStream in=source) {
            if(in==null || !validToken(id))throw new IOException();
            int n=0;
            for(;;) {
                if(n==buf.length) {
                    if(n==PortfolioFile.LIMIT) {
                        if(in.read()!=-1)throw new IllegalArgumentException();
                        break;
                    }
                    byte[] old=buf;
                    buf=Arrays.copyOf(old,Math.min(PortfolioFile.LIMIT,n*2));
                    Arrays.fill(old,(byte)0);
                }
                int read=in.read(buf,n,buf.length-n);
                if(read<0)break;
                if(read==0)throw new IOException();
                n+=read;
            }
            if(n==0)throw new IllegalArgumentException();
            return new GuestInput(id,Arrays.copyOf(buf,n));
        } finally { Arrays.fill(buf,(byte)0); }
    }
    synchronized int size() {return bytes==null?0:bytes.length;}
    synchronized String read(String id,int offset) {
        if(bytes==null || !token.equals(id) || offset!=next || offset<0 || offset>=bytes.length)return "";
        int end=Math.min(offset+CHUNK,bytes.length);
        byte[] part=Arrays.copyOfRange(bytes,offset,end);
        try {
            String encoded=Base64.getEncoder().encodeToString(part);
            Arrays.fill(bytes,offset,end,(byte)0);
            next=end;
            return encoded;
        } finally {Arrays.fill(part,(byte)0);}
    }
    synchronized void clear(){
        if(bytes!=null)Arrays.fill(bytes,(byte)0);
        bytes=null;
    }
}
