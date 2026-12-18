package dev.danro.pulso

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.net.VpnService
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.webkit.JavascriptInterface
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.webkit.WebViewAssetLoader
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.Executors
import java.util.concurrent.ScheduledExecutorService
import java.util.concurrent.TimeUnit

class MainActivity : AppCompatActivity() {
    private lateinit var webView: WebView
    private lateinit var repo: TrafficRepository
    private val executor = Executors.newCachedThreadPool()
    private val sampler: ScheduledExecutorService = Executors.newSingleThreadScheduledExecutor()

    private val vpnLauncher = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { res ->
        if (res.resultCode == Activity.RESULT_OK) {
            startVpnService()
        }
    }

    private val notifLauncher = registerForActivityResult(ActivityResultContracts.RequestPermission()) { }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        repo = TrafficRepository(
            context = this,
            onOpenUsageSettings = {
                runOnUiThread {
                    startActivity(Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS))
                }
            },
            onToggleVpn = { enable ->
                runOnUiThread {
                    if (enable) {
                        val prep = VpnService.prepare(this)
                        if (prep != null) {
                            vpnLauncher.launch(prep)
                        } else {
                            startVpnService()
                        }
                    } else {
                        val intent = Intent(this, PulsoVpnService::class.java).apply {
                            action = PulsoVpnService.ACTION_STOP
                        }
                        startService(intent)
                    }
                }
            }
        )

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                notifLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
            }
        }

        val assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        webView = WebView(this)
        setContentView(webView)

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = false
            allowContentAccess = false
        }

        webView.addJavascriptInterface(PulsoBridge(), "PulsoAndroid")
        webView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(
                view: WebView,
                request: WebResourceRequest
            ): WebResourceResponse? = assetLoader.shouldInterceptRequest(request.url)

            override fun onPageFinished(view: WebView, url: String) {
                super.onPageFinished(view, url)
                val shim = """
                    (function(){
                      if (window.__TAURI__) return;
                      var seq = 0, pending = {};
                      window.__pulsoResolve = function(id, ok, payload) {
                        var p = pending[id];
                        if (!p) return;
                        delete pending[id];
                        if (ok) p.resolve(payload); else p.reject(new Error(payload));
                      };
                      window.__TAURI__ = {
                        core: {
                          invoke: function(name, payload) {
                            return new Promise(function(resolve, reject) {
                              var id = ++seq;
                              pending[id] = { resolve: resolve, reject: reject };
                              window.PulsoAndroid.call(id, name, JSON.stringify(payload || {}));
                            });
                          }
                        }
                      };
                    })();
                """.trimIndent()
                view.evaluateJavascript(shim, null)
            }
        }

        webView.loadUrl("https://appassets.androidplatform.net/assets/ui/index.html")
        sampler.scheduleWithFixedDelay({ repo.sampleSpeed() }, 1, 1, TimeUnit.SECONDS)
    }

    private fun startVpnService() {
        val intent = Intent(this, PulsoVpnService::class.java).apply {
            action = PulsoVpnService.ACTION_START
        }
        ContextCompat.startForegroundService(this, intent)
    }

    override fun onDestroy() {
        sampler.shutdownNow()
        executor.shutdownNow()
        super.onDestroy()
    }

    inner class PulsoBridge {
        @JavascriptInterface
        fun call(id: Int, name: String, payloadJson: String) {
            executor.execute {
                try {
                    val payload = JSONObject(payloadJson)
                    val resultJson = when (name) {
                        "app_icons" -> {
                            val arr = payload.optJSONArray("paths") ?: JSONArray()
                            val list = List(arr.length()) { idx -> arr.optString(idx) }
                            repo.extractIcons(list).toString()
                        }
                        "apply_update" -> repo.handle(JSONObject().put("cmd", "apply_update")).toString()
                        else -> {
                            val req = payload.optJSONObject("request") ?: JSONObject().put("cmd", name)
                            repo.handle(req).toString()
                        }
                    }
                    webView.post {
                        webView.evaluateJavascript("window.__pulsoResolve($id, true, $resultJson)", null)
                    }
                } catch (e: Exception) {
                    val msg = JSONObject.quote(e.message ?: "Error en Android")
                    webView.post {
                        webView.evaluateJavascript("window.__pulsoResolve($id, false, $msg)", null)
                    }
                }
            }
        }
    }
}
