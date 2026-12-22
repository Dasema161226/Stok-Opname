package com.dasema.stockopname;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import androidx.activity.OnBackPressedCallback;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

public class MainActivity extends AppCompatActivity {

    private static final String APP_URL = "https://dasema161226.github.io/Stok-Opname/";

    private WebView webView;
    private ValueCallback<Uri[]> pendingFileCallback;
    private Uri cameraImageUri;
    private WebChromeClient.FileChooserParams pendingChooserParams;

    private ActivityResultLauncher<Intent> fileChooserLauncher;
    private ActivityResultLauncher<String> cameraPermissionLauncher;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        webView = new WebView(this);
        setContentView(webView);

        registerActivityLaunchers();
        configureWebView();
        configureBackNavigation();

        webView.loadUrl(APP_URL);
    }

    private void registerActivityLaunchers() {
        fileChooserLauncher = registerForActivityResult(
            new ActivityResultContracts.StartActivityForResult(),
            result -> {
                if (pendingFileCallback == null) return;
                Uri[] results = null;
                if (result.getResultCode() == Activity.RESULT_OK) {
                    Intent data = result.getData();
                    if (data != null && data.getData() != null) {
                        results = new Uri[]{ data.getData() };
                    } else if (data != null && data.getClipData() != null && data.getClipData().getItemCount() > 0) {
                        results = new Uri[]{ data.getClipData().getItemAt(0).getUri() };
                    } else if (cameraImageUri != null) {
                        results = new Uri[]{ cameraImageUri };
                    }
                }
                pendingFileCallback.onReceiveValue(results);
                pendingFileCallback = null;
                cameraImageUri = null;
                pendingChooserParams = null;
            }
        );

        cameraPermissionLauncher = registerForActivityResult(
            new ActivityResultContracts.RequestPermission(),
            isGranted -> launchFileChooserIntent(isGranted)
        );
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void configureWebView() {
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setMediaPlaybackRequiresUserGesture(false);

        webView.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        webView.setVerticalScrollBarEnabled(false);
        webView.setHorizontalScrollBarEnabled(false);

        webView.addJavascriptInterface(new AndroidBridge(), "AndroidBridge");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String host = uri.getHost();
                if (host != null && host.endsWith("dasema161226.github.io")) {
                    return false;
                }
                // Buka link Google Drive / eksternal di browser atau aplikasi Drive
                try {
                    Intent intent = new Intent(Intent.ACTION_VIEW, uri);
                    startActivity(intent);
                } catch (Exception e) {
                    Toast.makeText(MainActivity.this, "Tidak dapat membuka tautan.", Toast.LENGTH_SHORT).show();
                }
                return true;
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) {
                    String offlineHtml =
                        "<!DOCTYPE html><html><head><meta name='viewport' content='width=device-width,initial-scale=1'>" +
                        "<style>body{font-family:sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;margin:0;background:#F2F5FA;color:#0F2342;text-align:center;padding:24px;}" +
                        "button{margin-top:16px;padding:12px 24px;border:none;border-radius:14px;background:#0A3D82;color:#fff;font-weight:700;font-size:15px;}</style></head>" +
                        "<body><h2>Tidak Ada Koneksi Internet</h2><p>Pastikan HP terhubung ke internet lalu coba lagi.</p>" +
                        "<button onclick=\"location.href='" + APP_URL + "'\">Coba Lagi</button></body></html>";
                    view.loadDataWithBaseURL(null, offlineHtml, "text/html", "UTF-8", null);
                }
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView webView, ValueCallback<Uri[]> filePathCallback, FileChooserParams fileChooserParams) {
                if (pendingFileCallback != null) {
                    pendingFileCallback.onReceiveValue(null);
                }
                pendingFileCallback = filePathCallback;
                pendingChooserParams = fileChooserParams;

                boolean hasCameraPerm = ContextCompat.checkSelfPermission(
                    MainActivity.this,
                    Manifest.permission.CAMERA
                ) == PackageManager.PERMISSION_GRANTED;

                if (hasCameraPerm) {
                    launchFileChooserIntent(true);
                } else {
                    cameraPermissionLauncher.launch(Manifest.permission.CAMERA);
                }
                return true;
            }
        });
    }

    private void launchFileChooserIntent(boolean includeCamera) {
        Intent takePictureIntent = null;
        if (includeCamera) {
            takePictureIntent = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
            if (takePictureIntent.resolveActivity(getPackageManager()) != null) {
                try {
                    String timeStamp = new SimpleDateFormat("yyyyMMdd_HHmmss", Locale.US).format(new Date());
                    File photoFile = File.createTempFile("SO_" + timeStamp + "_", ".jpg", getCacheDir());
                    cameraImageUri = FileProvider.getUriForFile(
                        this,
                        getPackageName() + ".fileprovider",
                        photoFile
                    );
                    takePictureIntent.putExtra(MediaStore.EXTRA_OUTPUT, cameraImageUri);
                    takePictureIntent.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                } catch (Exception e) {
                    takePictureIntent = null;
                    cameraImageUri = null;
                }
            } else {
                takePictureIntent = null;
            }
        }

        Intent galleryIntent = new Intent(Intent.ACTION_GET_CONTENT);
        galleryIntent.addCategory(Intent.CATEGORY_OPENABLE);
        galleryIntent.setType("image/*");

        if (pendingChooserParams != null && pendingChooserParams.isCaptureEnabled() && takePictureIntent != null) {
            fileChooserLauncher.launch(takePictureIntent);
            return;
        }

        Intent chooser = Intent.createChooser(galleryIntent, "Pilih Sumber Foto");
        if (takePictureIntent != null) {
            chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[]{ takePictureIntent });
        }

        try {
            fileChooserLauncher.launch(chooser);
        } catch (Exception e) {
            if (pendingFileCallback != null) {
                pendingFileCallback.onReceiveValue(null);
                pendingFileCallback = null;
            }
            Toast.makeText(this, "Gagal membuka kamera/galeri.", Toast.LENGTH_SHORT).show();
        }
    }

    private void configureBackNavigation() {
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                webView.evaluateJavascript(
                    "(function(){ return window.__handleAndroidBack ? window.__handleAndroidBack() : 'exit'; })()",
                    value -> {
                        if ("\"exit\"".equals(value) || "exit".equals(value) || "null".equals(value)) {
                            finish();
                        }
                    }
                );
            }
        });
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) {
            webView.onResume();
            // Paksa cek update otomatis setiap kali user kembali membuka aplikasi Android
            webView.evaluateJavascript("if(window.__checkAppUpdateNow){window.__checkAppUpdateNow();}", null);
        }
    }

    @Override
    protected void onPause() {
        if (webView != null) {
            webView.onPause();
        }
        super.onPause();
    }

    public class AndroidBridge {

        @JavascriptInterface
        public void saveBase64File(String base64Data, String fileName, String mimeType) {
            try {
                byte[] bytes = Base64.decode(base64Data, Base64.DEFAULT);
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    ContentValues values = new ContentValues();
                    values.put(MediaStore.Downloads.DISPLAY_NAME, fileName);
                    values.put(MediaStore.Downloads.MIME_TYPE, mimeType);
                    values.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);

                    Uri uri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                    if (uri == null) throw new Exception("MediaStore gagal membuat file.");
                    try (OutputStream os = getContentResolver().openOutputStream(uri)) {
                        if (os == null) throw new Exception("Stream gagal dibuka.");
                        os.write(bytes);
                    }
                } else {
                    File downloadsDir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
                    if (downloadsDir == null || (!downloadsDir.exists() && !downloadsDir.mkdirs())) {
                        downloadsDir = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                    }
                    File outFile = new File(downloadsDir, fileName);
                    try (FileOutputStream fos = new FileOutputStream(outFile)) {
                        fos.write(bytes);
                    } catch (SecurityException se) {
                        File appDir = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                        if (appDir != null && !appDir.exists()) appDir.mkdirs();
                        File fallbackFile = new File(appDir, fileName);
                        try (FileOutputStream fos2 = new FileOutputStream(fallbackFile)) {
                            fos2.write(bytes);
                        }
                    }
                }

                runOnUiThread(() -> Toast.makeText(
                    MainActivity.this,
                    "Tersimpan di folder Download: " + fileName,
                    Toast.LENGTH_LONG
                ).show());
            } catch (Exception e) {
                runOnUiThread(() -> Toast.makeText(
                    MainActivity.this,
                    "Gagal menyimpan file: " + e.getMessage(),
                    Toast.LENGTH_LONG
                ).show());
            }
        }

        @JavascriptInterface
        public void printPage() {
            runOnUiThread(() -> {
                PrintManager printManager = (PrintManager) getSystemService(Context.PRINT_SERVICE);
                if (printManager != null) {
                    PrintDocumentAdapter adapter = webView.createPrintDocumentAdapter("Laporan_Stock_Opname");
                    printManager.print("Laporan Stock Opname", adapter, new PrintAttributes.Builder().build());
                }
            });
        }
    }
}
