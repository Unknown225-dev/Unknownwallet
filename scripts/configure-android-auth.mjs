import fs from 'node:fs';
import path from 'node:path';

const androidDir = path.resolve(process.cwd(), 'android');
const manifestPath = path.join(androidDir, 'app/src/main/AndroidManifest.xml');
const javaDir = path.join(androidDir, 'app/src/main/java/com/unknown/wallet');
const mainActivityPath = path.join(javaDir, 'MainActivity.java');
const pluginPath = path.join(javaDir, 'ApkGoogleAuthPlugin.java');

if (!fs.existsSync(manifestPath)) {
  console.error('AndroidManifest.xml not found at', manifestPath);
  process.exit(1);
}

// 1. Patch AndroidManifest.xml with singleTask launchMode, cleartext support, and deep-link intent-filter
let manifest = fs.readFileSync(manifestPath, 'utf8');
if (!manifest.includes('android:launchMode=')) {
  manifest = manifest.replace('<activity', '<activity android:launchMode="singleTask"');
}
if (!manifest.includes('android:usesCleartextTraffic=')) {
  manifest = manifest.replace('<application', '<application android:usesCleartextTraffic="true"');
}
const schemeFilter = `
            <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="com.unknown.wallet" android:host="auth-callback" />
            </intent-filter>`;
if (!manifest.includes('com.unknown.wallet')) {
  manifest = manifest.replace('</activity>', `${schemeFilter}\n        </activity>`);
}

// 1b. Declare CAMERA permission and optional camera features so WebView getUserMedia & APK Settings show Camera access
const cameraPermissions = [
  '<uses-permission android:name="android.permission.CAMERA" />',
  '<uses-feature android:name="android.hardware.camera" android:required="false" />',
  '<uses-feature android:name="android.hardware.camera.autofocus" android:required="false" />',
];
const missingCameraTags = cameraPermissions.filter((tag) => !manifest.includes(tag));
if (missingCameraTags.length > 0) {
  manifest = manifest.replace(
    '</manifest>',
    `    ${missingCameraTags.join('\n    ')}\n</manifest>`
  );
}

fs.writeFileSync(manifestPath, manifest, 'utf8');

// 2. Write ApkGoogleAuthPlugin.java (embedded localhost loopback HTTP server for Chrome Custom Tabs OAuth)
fs.mkdirSync(javaDir, { recursive: true });
const pluginSource = `package com.unknown.wallet;

import android.content.res.AssetManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.BufferedReader;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;

@CapacitorPlugin(name = "ApkGoogleAuth")
public class ApkGoogleAuthPlugin extends Plugin {
    private ServerSocket serverSocket;
    private volatile String pendingIdToken;
    private volatile String pendingError;

    @PluginMethod
    public void startServer(PluginCall call) {
        closeServerInternal();
        pendingIdToken = null;
        pendingError = null;

        final byte[] htmlBytes;
        try {
            htmlBytes = readAssetBytes("public/apk-auth.html");
        } catch (IOException e) {
            call.reject("Could not load apk-auth.html asset", e);
            return;
        }

        try {
            serverSocket = new ServerSocket(0);
            int port = serverSocket.getLocalPort();
            final ServerSocket activeSocket = serverSocket;

            Thread serverThread = new Thread(() -> {
                while (!activeSocket.isClosed()) {
                    try {
                        Socket client = activeSocket.accept();
                        handleClient(client, htmlBytes);
                    } catch (IOException ignored) {
                        if (activeSocket.isClosed()) break;
                    }
                }
            }, "ApkGoogleAuthLoopback");
            serverThread.setDaemon(true);
            serverThread.start();

            JSObject res = new JSObject();
            res.put("port", port);
            call.resolve(res);
        } catch (IOException e) {
            call.reject("Failed to start local auth server", e);
        }
    }

    @PluginMethod
    public void consumeResult(PluginCall call) {
        JSObject res = new JSObject();
        res.put("idToken", pendingIdToken);
        res.put("error", pendingError);
        pendingIdToken = null;
        pendingError = null;
        call.resolve(res);
    }

    @PluginMethod
    public void stopServer(PluginCall call) {
        closeServerInternal();
        call.resolve();
    }

    private void closeServerInternal() {
        if (serverSocket != null) {
            try {
                serverSocket.close();
            } catch (IOException ignored) {
            }
            serverSocket = null;
        }
    }

    private byte[] readAssetBytes(String assetPath) throws IOException {
        AssetManager assets = getContext().getAssets();
        try (InputStream is = assets.open(assetPath);
             ByteArrayOutputStream buffer = new ByteArrayOutputStream()) {
            byte[] chunk = new byte[4096];
            int n;
            while ((n = is.read(chunk)) != -1) {
                buffer.write(chunk, 0, n);
            }
            return buffer.toByteArray();
        }
    }

    private void handleClient(Socket client, byte[] htmlBytes) {
        try (Socket socket = client) {
            if (!socket.getInetAddress().isLoopbackAddress()) {
                return;
            }
            BufferedReader reader = new BufferedReader(
                new InputStreamReader(socket.getInputStream(), StandardCharsets.UTF_8)
            );
            String requestLine = reader.readLine();
            if (requestLine == null || requestLine.isEmpty()) return;

            String line;
            while ((line = reader.readLine()) != null && !line.isEmpty()) {
                // Drain HTTP headers
            }

            String[] parts = requestLine.split(" ");
            String target = parts.length >= 2 ? parts[1] : "/";
            OutputStream out = socket.getOutputStream();

            if (target.startsWith("/apk-auth.html")) {
                writeResponse(out, "200 OK", "text/html; charset=utf-8", htmlBytes);
            } else if (target.startsWith("/callback")) {
                parseQueryIntoPending(target);
                byte[] ok = "{\\"ok\\":true}".getBytes(StandardCharsets.UTF_8);
                writeResponse(out, "200 OK", "application/json; charset=utf-8", ok);
            } else {
                writeResponse(out, "204 No Content", "text/plain; charset=utf-8", new byte[0]);
            }
        } catch (Exception ignored) {
        }
    }

    private void parseQueryIntoPending(String target) {
        int qIdx = target.indexOf('?');
        if (qIdx < 0 || qIdx >= target.length() - 1) return;
        String query = target.substring(qIdx + 1);
        for (String pair : query.split("&")) {
            int eq = pair.indexOf('=');
            if (eq <= 0) continue;
            try {
                String key = URLDecoder.decode(pair.substring(0, eq), "UTF-8");
                String val = URLDecoder.decode(pair.substring(eq + 1), "UTF-8");
                if ("idToken".equals(key) && !val.isEmpty()) {
                    pendingIdToken = val;
                } else if ("error".equals(key) && !val.isEmpty()) {
                    pendingError = val;
                }
            } catch (Exception ignored) {
            }
        }
    }

    private void writeResponse(OutputStream out, String status, String contentType, byte[] body)
        throws IOException {
        String headers =
            "HTTP/1.1 " + status + "\\r\\n" +
            "Content-Type: " + contentType + "\\r\\n" +
            "Content-Length: " + body.length + "\\r\\n" +
            "Access-Control-Allow-Origin: *\\r\\n" +
            "Cache-Control: no-store\\r\\n" +
            "Connection: close\\r\\n\\r\\n";
        out.write(headers.getBytes(StandardCharsets.US_ASCII));
        if (body.length > 0) {
            out.write(body);
        }
        out.flush();
    }
}
`;
fs.writeFileSync(pluginPath, pluginSource, 'utf8');

// 3. Register ApkGoogleAuthPlugin and request runtime CAMERA permission if not yet granted in MainActivity.java
const mainActivitySource = `package com.unknown.wallet;

import android.Manifest;
import android.content.pm.PackageManager;
import android.os.Bundle;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private static final int CAMERA_PERMISSION_REQUEST_CODE = 1001;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(ApkGoogleAuthPlugin.class);
        super.onCreate(savedInstanceState);
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.CAMERA)
                != PackageManager.PERMISSION_GRANTED) {
            ActivityCompat.requestPermissions(
                this,
                new String[]{Manifest.permission.CAMERA},
                CAMERA_PERMISSION_REQUEST_CODE
            );
        }
    }
}
`;
fs.writeFileSync(mainActivityPath, mainActivitySource, 'utf8');

// 4. Ensure Android launcher label & activity title match "uwallet"
const stringsPath = path.join(androidDir, 'app/src/main/res/values/strings.xml');
if (fs.existsSync(stringsPath)) {
  let stringsXml = fs.readFileSync(stringsPath, 'utf8');
  stringsXml = stringsXml.replace(
    /<string name="app_name">[^<]*<\/string>/,
    '<string name="app_name">uwallet</string>'
  );
  stringsXml = stringsXml.replace(
    /<string name="title_activity_main">[^<]*<\/string>/,
    '<string name="title_activity_main">uwallet</string>'
  );
  fs.writeFileSync(stringsPath, stringsXml, 'utf8');
}

console.log('Configured AndroidManifest.xml (with CAMERA permission), ApkGoogleAuthPlugin.java, MainActivity.java, and app name (uwallet) successfully.');
