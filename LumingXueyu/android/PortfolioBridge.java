package cn.lumingxueyu.preview;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import org.json.JSONObject;

public final class PortfolioBridge {
    static final int SAVE = 24, OPEN_GUEST = 26;
    private volatile GuestInput guestInput;
    private volatile String guestRequest;
    private boolean guestReading;
    private final Activity host;
    private final WebView view;
    private PortfolioFile pending;
    private boolean closed, writing;
    private enum Export {
        PROFILE("window.portfolioEvent","application/json","Archive",".json"),
        CARD("window.cardEvent","image/png","Postcard",".png"),
        REPORT("window.reportEvent","text/csv","Report",".csv");
        final String handler,mime,title,ext;
        Export(String f,String m,String t,String e){handler=f;mime=m;title=t;ext=e;}
    }
    private Export pendingKind=Export.PROFILE;

    PortfolioBridge(Activity host, WebView view) {
        this.host = host;
        this.view = view;
    }

    private void event(Export kind, String status) {
        if (!closed && !host.isFinishing()) {
            String handler=kind.handler;
            view.evaluateJavascript(handler + " && " + handler + "('" + status + "')", null);
        }
    }

    @JavascriptInterface public void save(String data) {
        PortfolioFile file = null;
        try {
            file = new PortfolioFile(data);
            if (!"grammar-island.learning.v1".equals(new JSONObject(data).optString("format"))) {
                throw new IllegalArgumentException();
            }
        } catch (Exception failure) {
            if (file != null) file.clear();
            host.runOnUiThread(() -> event(Export.PROFILE, "invalid"));
            return;
        }
        choose(file, Export.PROFILE);
    }

    @JavascriptInterface public void saveCard(String base64) {
        try {
            choose(PortfolioFile.postcard(base64), Export.CARD);
        } catch (IllegalArgumentException invalid) {
            host.runOnUiThread(() -> event(Export.CARD, "invalid"));
        }
    }

    @JavascriptInterface public void saveReport(String csv) {
        try {
            choose(PortfolioFile.report(csv),Export.REPORT);
        } catch (IllegalArgumentException invalid) {
            host.runOnUiThread(() -> event(Export.REPORT,"invalid"));
        }
    }
    private void choose(final PortfolioFile export, final Export kind) {
        host.runOnUiThread(() -> {
            if (closed || writing || pending != null || guestRequest!=null || host.isFinishing()) {
                export.clear();
                event(kind, "busy");
                return;
            }
            Intent save = new Intent(Intent.ACTION_CREATE_DOCUMENT);
            save.addCategory(Intent.CATEGORY_OPENABLE);
            save.setType(kind.mime);
            save.putExtra(Intent.EXTRA_TITLE,"Luming-"+kind.title+"-"+System.currentTimeMillis()+kind.ext);
            pendingKind=kind;
            pending = export;
            try {
                host.startActivityForResult(save, SAVE);
            } catch (RuntimeException failure) {
                export.clear();
                pending = null;
                event(kind, "error");
            }
        });
    }
    void result(int result, Intent data) {
        final Export kind=pendingKind;
        final PortfolioFile file = pending;
        pending = null;
        if (file == null) {
            event(kind, "error");
            return;
        }
        final Uri uri = data == null ? null : data.getData();
        if (result != Activity.RESULT_OK || uri == null || !"content".equals(uri.getScheme())) {
            file.clear();
            event(kind, result == Activity.RESULT_CANCELED ? "cancelled" : "error");
            return;
        }
        writing = true;
        new Thread(() -> {
            boolean ok;
            try {
                file.write(host.getContentResolver().openOutputStream(uri, "wt"));
                ok = true;
            } catch (Exception failure) {
                file.clear();
                ok = false;
            }
            final String state = ok ? "saved" : "error";
            host.runOnUiThread(() -> {
                writing = false;
                event(kind, state);
            });
        }, "portfolio-save").start();
    }
    // Only the request id and an enum-like status enter the JS source.
    // The selected document travels through the data bridge, never as executable text.
    private void guestEvent(String id,String state,int count){
        if(!GuestInput.validToken(id)||closed||host.isFinishing())return;
        view.evaluateJavascript("window.guestEvent && window.guestEvent('"+id+"','"+state+"',"+count+")",null);
    }
    @JavascriptInterface public void openGuest(String id){
        if(!GuestInput.validToken(id))return;
        host.runOnUiThread(()->{
            if(closed||host.isFinishing())return;
            if(guestRequest!=null||pending!=null||writing||guestReading){
                guestEvent(id,"busy",0);return;
            }
            Intent open=new Intent(Intent.ACTION_OPEN_DOCUMENT);
            open.addCategory(Intent.CATEGORY_OPENABLE);
            open.putExtra(Intent.EXTRA_LOCAL_ONLY,true);
            open.setType("*/*");
            open.putExtra(Intent.EXTRA_MIME_TYPES,new String[]{"application/json","text/plain","application/octet-stream"});
            guestRequest=id;
            try{host.startActivityForResult(open,OPEN_GUEST);}
            catch(RuntimeException failure){guestRequest=null;guestEvent(id,"error",0);}
        });
    }
    void guestResult(int result,Intent data){
        final String id=guestRequest;
        if(id==null||closed||guestReading||guestInput!=null)return;
        final Uri uri=data==null?null:data.getData();
        if(result!=Activity.RESULT_OK||uri==null||!"content".equals(uri.getScheme())){
            guestRequest=null;
            guestEvent(id,result==Activity.RESULT_CANCELED?"cancelled":"error",0);
            return;
        }
        guestReading=true;
        new Thread(()->{
            GuestInput input=null;String state="ready";
            try{input=GuestInput.load(host.getContentResolver().openInputStream(uri),id);}
            catch(IllegalArgumentException tooLarge){state="invalid";}
            catch(Exception failure){state="error";}
            final GuestInput received=input;
            final String status=state;
            host.runOnUiThread(()->{
                guestReading=false;
                if(closed||host.isFinishing()||!id.equals(guestRequest)){
                    if(received!=null)received.clear();
                    return;
                }
                if(received==null){guestRequest=null;guestEvent(id,status,0);return;}
                guestInput=received;
                guestEvent(id,status,received.size());
                view.postDelayed(()->finishGuest(id),30000);
            });
        },"visitor-file").start();
    }
    @JavascriptInterface public String readGuest(String id,int offset){
        GuestInput source=guestInput;
        return source==null?"":source.read(id,offset);
    }
    @JavascriptInterface public void finishGuest(String id){
        host.runOnUiThread(()->{
            if(guestInput!=null&&id!=null&&id.equals(guestRequest)){
                guestInput.clear();guestInput=null;guestRequest=null;
            }
        });
    }
    void close() {
        closed = true;
        guestRequest=null;
        if(guestInput!=null)guestInput.clear();
        guestInput=null;
        if (pending != null) pending.clear();
        pending = null;
    }
}
