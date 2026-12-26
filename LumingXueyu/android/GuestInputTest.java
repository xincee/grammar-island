package cn.lumingxueyu.preview;
import java.io.*;
import java.util.Base64;
import java.util.Arrays;

public final class GuestInputTest {
    static final String TOKEN="4294967295-12-0-1";
    static final class Doc extends ByteArrayInputStream {
        boolean closed;
        Doc(int size){super(new byte[size]);for(int i=0;i<size;i++)buf[i]=(byte)(1+i%251);}
        @Override public void close(){closed=true;}
    }
    static void check(boolean ok) {if(!ok)throw new AssertionError();}
    public static void main(String[] a) throws Exception {
        for(String s:new String[]{null,"","1-2-3","x-2-3-4","1-2-3-4'","1-2-3-99999999999"})check(!GuestInput.validToken(s));
        check(GuestInput.validToken(TOKEN));
        for(int size:new int[]{1,GuestInput.CHUNK-1,GuestInput.CHUNK,GuestInput.CHUNK+1,PortfolioFile.LIMIT}){
            Doc doc=new Doc(size);
            GuestInput file=GuestInput.load(doc,TOKEN);
            check(doc.closed && file.size()==size);
            check(file.read("other",0).isEmpty()&&file.read(TOKEN,1).isEmpty()&&file.read(TOKEN,-1).isEmpty());
            int i=0;
            while(i<size){
                byte[] part=Base64.getDecoder().decode(file.read(TOKEN,i));
                check(part.length>0&&part.length<=GuestInput.CHUNK&&file.read(TOKEN,i).isEmpty());
                for(byte b:part){check(b==(byte)(1+i%251));i++;}
            }
            check(i==size && file.read(TOKEN,i).isEmpty());
            file.clear();file.clear();
            check(file.size()==0&&file.read(TOKEN,0).isEmpty());
        }
        for(int size:new int[]{0,PortfolioFile.LIMIT+1}){
            Doc doc=new Doc(size);
            try{GuestInput.load(doc,TOKEN);throw new AssertionError();}
            catch(IllegalArgumentException expected){check(doc.closed);}
        }
        try{GuestInput.load(new InputStream(){public int read()throws IOException{throw new IOException();}},TOKEN);throw new AssertionError();}
        catch(IOException expected){}
        GuestInput cancelled=GuestInput.load(new Doc(1000),TOKEN);
        cancelled.clear();check(cancelled.read(TOKEN,0).isEmpty());
        System.out.println("PASS Android guest archive reader, bounded streams, sequential chunks, token, cancellation and cleanup");
    }
}
