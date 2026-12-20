package cn.yufadao.study;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import org.json.JSONObject;

public final class PortfolioBridge {
    static final int SAVE = 24;
    private final Activity host;
    private final WebView view;
    private PortfolioFile pending;
    private boolean closed, writing, pendingCard;

    PortfolioBridge(Activity host, WebView view) {
        this.host = host;
        this.view = view;
    }

    private void event(boolean card, String status) {
        if (!closed && !host.isFinishing()) {
            String handler = card ? "window.cardEvent" : "window.portfolioEvent";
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
            host.runOnUiThread(() -> event(false, "invalid"));
            return;
        }
        choose(file, false);
    }

    @JavascriptInterface public void saveCard(String base64) {
        try {
            choose(PortfolioFile.postcard(base64), true);
        } catch (IllegalArgumentException invalid) {
            host.runOnUiThread(() -> event(true, "invalid"));
        }
    }

    private void choose(final PortfolioFile export, final boolean card) {
        host.runOnUiThread(() -> {
            if (closed || writing || pending != null || host.isFinishing()) {
                export.clear();
                event(card, "busy");
                return;
            }
            Intent save = new Intent(Intent.ACTION_CREATE_DOCUMENT);
            save.addCategory(Intent.CATEGORY_OPENABLE);
            save.setType(card ? "image/png" : "application/json");
            String title = card ? "GrammarIsland-Postcard-" : "GrammarIsland-";
            save.putExtra(Intent.EXTRA_TITLE, title + System.currentTimeMillis() + (card ? ".png" : ".json"));
            pendingCard = card;
            pending = export;
            try {
                host.startActivityForResult(save, SAVE);
            } catch (RuntimeException failure) {
                export.clear();
                pending = null;
                event(card, "error");
            }
        });
    }
    void result(int result, Intent data) {
        final boolean card = pendingCard;
        final PortfolioFile file = pending;
        pending = null;
        if (file == null) {
            event(card, "error");
            return;
        }
        final Uri uri = data == null ? null : data.getData();
        if (result != Activity.RESULT_OK || uri == null || !"content".equals(uri.getScheme())) {
            file.clear();
            event(card, result == Activity.RESULT_CANCELED ? "cancelled" : "error");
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
                event(card, state);
            });
        }, "portfolio-save").start();
    }
    void close() {
        closed = true;
        if (pending != null) pending.clear();
        pending = null;
    }
}
