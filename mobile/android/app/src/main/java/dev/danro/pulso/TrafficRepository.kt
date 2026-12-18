package dev.danro.pulso

import android.app.AppOpsManager
import android.app.usage.NetworkStats
import android.app.usage.NetworkStatsManager
import android.content.Context
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.drawable.BitmapDrawable
import android.graphics.drawable.Drawable
import android.net.ConnectivityManager
import android.net.TrafficStats
import android.net.Uri
import android.os.Build
import android.os.Process
import android.util.Base64
import android.util.LruCache
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale
import java.util.concurrent.CopyOnWriteArrayList

class TrafficRepository(
    private val context: Context,
    private val onOpenUsageSettings: () -> Unit,
    private val onToggleVpn: (Boolean) -> Unit
) {
    private val prefs = context.getSharedPreferences("pulso_prefs", Context.MODE_PRIVATE)
    private val iconCache = LruCache<String, String>(128)
    private val speedSamples = CopyOnWriteArrayList<JSONObject>()
    private var lastRxTotal = TrafficStats.getTotalRxBytes().coerceAtLeast(0L)
    private var lastTxTotal = TrafficStats.getTotalTxBytes().coerceAtLeast(0L)
    private val startedTs = System.currentTimeMillis() / 1000L

    @Volatile
    private var updateStatus = "Up to date"
    @Volatile
    private var updateAvailable = "0"
    @Volatile
    private var updateLatestVersion = BuildConfig.VERSION_NAME
    @Volatile
    private var updateLatestCommit = BuildConfig.PULSO_COMMIT.take(7)
    @Volatile
    private var updateAssetUrl = "https://github.com/danro-dev/pulso/releases/tag/latest"
    @Volatile
    private var updateChecked = 0L

    fun sampleSpeed() {
        val now = System.currentTimeMillis() / 1000L
        val rxNow = TrafficStats.getTotalRxBytes().coerceAtLeast(0L)
        val txNow = TrafficStats.getTotalTxBytes().coerceAtLeast(0L)
        val rxDelta = (rxNow - lastRxTotal).coerceAtLeast(0L)
        val txDelta = (txNow - lastTxTotal).coerceAtLeast(0L)
        lastRxTotal = rxNow
        lastTxTotal = txNow
        speedSamples.add(JSONObject().put("ts", now).put("rx", rxDelta).put("tx", txDelta))
        while (speedSamples.size > 60) {
            speedSamples.removeAt(0)
        }
    }

    fun hasUsagePermission(): Boolean {
        val appOps = context.getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
        val mode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            appOps.unsafeCheckOpNoThrow(
                AppOpsManager.OPSTR_GET_USAGE_STATS,
                Process.myUid(),
                context.packageName
            )
        } else {
            @Suppress("DEPRECATION")
            appOps.checkOpNoThrow(
                AppOpsManager.OPSTR_GET_USAGE_STATS,
                Process.myUid(),
                context.packageName
            )
        }
        return mode == AppOpsManager.MODE_ALLOWED
    }

    private data class AppTraffic(
        val uid: Int,
        val pkg: String,
        val name: String,
        var wifiRx: Long = 0,
        var wifiTx: Long = 0,
        var cellRx: Long = 0,
        var cellTx: Long = 0
    ) {
        val rx: Long get() = wifiRx + cellRx
        val tx: Long get() = wifiTx + cellTx
        val total: Long get() = rx + tx
    }

    private fun periodRange(period: String): Pair<Long, Long> {
        val end = System.currentTimeMillis()
        val cal = Calendar.getInstance()
        when (period) {
            "today" -> {
                cal.set(Calendar.HOUR_OF_DAY, 0)
                cal.set(Calendar.MINUTE, 0)
                cal.set(Calendar.SECOND, 0)
                cal.set(Calendar.MILLISECOND, 0)
            }
            "week" -> cal.add(Calendar.DAY_OF_YEAR, -7)
            "month" -> cal.add(Calendar.DAY_OF_YEAR, -30)
            "year" -> cal.add(Calendar.YEAR, -1)
            else -> return 0L to end
        }
        return cal.timeInMillis to end
    }

    private fun queryAppsTraffic(period: String, blockedSet: Set<String>): List<AppTraffic> {
        val pm = context.packageManager
        val map = HashMap<Int, AppTraffic>()
        val nsm = context.getSystemService(Context.NETWORK_STATS_SERVICE) as? NetworkStatsManager
        val hasPerm = hasUsagePermission()

        if (nsm != null && hasPerm) {
            val (startMs, endMs) = periodRange(period)
            val bucket = NetworkStats.Bucket()
            @Suppress("DEPRECATION")
            for ((netType, isWifi) in listOf(
                ConnectivityManager.TYPE_WIFI to true,
                ConnectivityManager.TYPE_MOBILE to false
            )) {
                try {
                    val stats = nsm.querySummary(netType, null, startMs, endMs)
                    while (stats.hasNextBucket()) {
                        stats.getNextBucket(bucket)
                        val uid = bucket.uid
                        if (uid < 1000) continue
                        val entry = map.getOrPut(uid) {
                            val pkgs = pm.getPackagesForUid(uid)
                            val pkg = pkgs?.firstOrNull() ?: "uid.$uid"
                            val label = try {
                                val ai = pm.getApplicationInfo(pkg, 0)
                                pm.getApplicationLabel(ai).toString()
                            } catch (_: Exception) {
                                pkg
                            }
                            AppTraffic(uid, pkg, label)
                        }
                        if (isWifi) {
                            entry.wifiRx += bucket.rxBytes
                            entry.wifiTx += bucket.txBytes
                        } else {
                            entry.cellRx += bucket.rxBytes
                            entry.cellTx += bucket.txBytes
                        }
                    }
                    stats.close()
                } catch (_: Exception) {
                }
            }
        }

        // Fallback & enrichment: include installed user apps via TrafficStats per-UID counters
        val installed = try {
            pm.getInstalledApplications(PackageManager.GET_META_DATA)
        } catch (_: Exception) {
            emptyList()
        }
        for (ai in installed) {
            val isUserApp = (ai.flags and ApplicationInfo.FLAG_SYSTEM) == 0 ||
                (ai.flags and ApplicationInfo.FLAG_UPDATED_SYSTEM_APP) != 0
            val isBlocked = blockedSet.contains(ai.packageName)
            if (!isUserApp && !isBlocked) continue

            val existing = map[ai.uid]
            if (existing == null) {
                val uidRx = if (!hasPerm) TrafficStats.getUidRxBytes(ai.uid).coerceAtLeast(0L) else 0L
                val uidTx = if (!hasPerm) TrafficStats.getUidTxBytes(ai.uid).coerceAtLeast(0L) else 0L
                if (uidRx + uidTx > 0 || isBlocked || !hasPerm) {
                    val label = try {
                        pm.getApplicationLabel(ai).toString()
                    } catch (_: Exception) {
                        ai.packageName
                    }
                    map[ai.uid] = AppTraffic(
                        uid = ai.uid,
                        pkg = ai.packageName,
                        name = label,
                        wifiRx = uidRx,
                        wifiTx = uidTx
                    )
                }
            }
        }

        return map.values
            .filter { it.total > 0 || blockedSet.contains(it.pkg) || !hasPerm }
            .sortedWith(
                compareByDescending<AppTraffic> { blockedSet.contains(it.pkg) }
                    .thenByDescending { it.total }
                    .thenBy { it.name.lowercase(Locale.US) }
            )
    }

    private fun resolvePackageByAppId(appId: Int): String? {
        val pm = context.packageManager
        val installed = try {
            pm.getInstalledApplications(0)
        } catch (_: Exception) {
            emptyList()
        }
        return installed.firstOrNull { (it.packageName.hashCode() and 0x7FFFFFFF) == appId }?.packageName
    }

    private fun queryMonthlyHistory(): JSONArray {
        val arr = JSONArray()
        val nsm = context.getSystemService(Context.NETWORK_STATS_SERVICE) as? NetworkStatsManager
        if (nsm == null || !hasUsagePermission()) return arr
        val fmt = SimpleDateFormat("yyyy-MM", Locale.US)
        val cal = Calendar.getInstance()
        val bucket = NetworkStats.Bucket()
        for (i in 0 until 6) {
            val monthCal = (cal.clone() as Calendar).apply {
                add(Calendar.MONTH, -i)
                set(Calendar.DAY_OF_MONTH, 1)
                set(Calendar.HOUR_OF_DAY, 0)
                set(Calendar.MINUTE, 0)
                set(Calendar.SECOND, 0)
                set(Calendar.MILLISECOND, 0)
            }
            val startMs = monthCal.timeInMillis
            val endCal = (monthCal.clone() as Calendar).apply { add(Calendar.MONTH, 1) }
            val endMs = minOf(endCal.timeInMillis, System.currentTimeMillis())
            var rx = 0L
            var tx = 0L
            @Suppress("DEPRECATION")
            for (netType in listOf(ConnectivityManager.TYPE_WIFI, ConnectivityManager.TYPE_MOBILE)) {
                try {
                    val stats = nsm.querySummary(netType, null, startMs, endMs)
                    while (stats.hasNextBucket()) {
                        stats.getNextBucket(bucket)
                        rx += bucket.rxBytes
                        tx += bucket.txBytes
                    }
                    stats.close()
                } catch (_: Exception) {
                }
            }
            if (rx + tx > 0) {
                arr.put(JSONObject().put("month", fmt.format(monthCal.time)).put("rx", rx).put("tx", tx))
            }
        }
        return arr
    }

    fun extractIcons(paths: List<String>): JSONObject {
        val out = JSONObject()
        val pm = context.packageManager
        for (pkg in paths.distinct().take(64)) {
            val cached = iconCache.get(pkg)
            if (cached != null) {
                out.put(pkg, cached)
                continue
            }
            try {
                val drawable = pm.getApplicationIcon(pkg)
                val bmp = drawableToBitmap(drawable, 64)
                val baos = ByteArrayOutputStream()
                bmp.compress(Bitmap.CompressFormat.PNG, 90, baos)
                val uri = "data:image/png;base64," + Base64.encodeToString(baos.toByteArray(), Base64.NO_WRAP)
                iconCache.put(pkg, uri)
                out.put(pkg, uri)
            } catch (_: Exception) {
            }
        }
        return out
    }

    private fun drawableToBitmap(drawable: Drawable, size: Int): Bitmap {
        if (drawable is BitmapDrawable && drawable.bitmap != null) {
            return Bitmap.createScaledBitmap(drawable.bitmap, size, size, true)
        }
        val bmp = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bmp)
        drawable.setBounds(0, 0, size, size)
        drawable.draw(canvas)
        return bmp
    }

    fun handle(req: JSONObject): JSONObject {
        val cmd = req.optString("cmd", "report")
        return when (cmd) {
            "report" -> buildReport(req)
            "block", "restore" -> {
                val appId = req.optInt("app", 0)
                val pkg = resolvePackageByAppId(appId) ?: req.optString("path", "")
                if (pkg.isNotEmpty()) {
                    val cur = prefs.getStringSet("blocked_packages", emptySet())?.toMutableSet() ?: mutableSetOf()
                    if (cmd == "block") cur.add(pkg) else cur.remove(pkg)
                    prefs.edit().putStringSet("blocked_packages", cur).apply()
                    if (cmd == "block" || PulsoVpnService.isRunning.get()) {
                        onToggleVpn(true)
                    }
                }
                JSONObject().put("ok", true)
            }
            "toggle_vpn" -> {
                onToggleVpn(!PulsoVpnService.isRunning.get())
                JSONObject().put("ok", true)
            }
            "open_usage_settings" -> {
                onOpenUsageSettings()
                JSONObject().put("ok", true)
            }
            "settings" -> {
                prefs.edit()
                    .putInt("years", req.optInt("years", 2))
                    .putBoolean("notify", req.optBoolean("notify", true))
                    .putBoolean("online", req.optBoolean("online", true))
                    .putBoolean("protect", req.optBoolean("protect", true))
                    .putBoolean("autoUpdate", req.optBoolean("autoUpdate", true))
                    .apply()
                JSONObject().put("ok", true)
            }
            "check_update" -> {
                checkRollingManifest()
                JSONObject().put("ok", true)
            }
            "apply_update" -> {
                val intent = Intent(Intent.ACTION_VIEW, Uri.parse(updateAssetUrl)).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                context.startActivity(intent)
                JSONObject().put("ok", true)
            }
            "notifications" -> JSONObject().put("enabled", false)
            "seen", "prune", "refresh", "capture", "allow" -> JSONObject().put("ok", true)
            else -> JSONObject().put("ok", true)
        }
    }

    private fun checkRollingManifest() {
        try {
            updateStatus = "Checking for updates..."
            val conn = (URL("https://github.com/danro-dev/pulso/releases/latest/download/latest.json").openConnection() as HttpURLConnection).apply {
                connectTimeout = 8000
                readTimeout = 8000
                setRequestProperty("User-Agent", "Pulse-Android/${BuildConfig.VERSION_NAME}")
            }
            val text = conn.inputStream.bufferedReader().use { it.readText() }
            val json = JSONObject(text)
            val remoteCommit = json.optString("commit", "")
            val remoteShort = json.optString("short_commit", remoteCommit.take(7))
            val remoteVer = json.optString("version", BuildConfig.VERSION_NAME)
            val apkUrl = json.optJSONObject("assets")
                ?.optJSONObject("android-apk")
                ?.optString("url", "")
                ?.takeIf { it.startsWith("https://github.com/danro-dev/pulso/releases/download/") }
                ?: "https://github.com/danro-dev/pulso/releases/tag/latest"

            updateChecked = System.currentTimeMillis() / 1000L
            updateLatestVersion = remoteVer
            updateLatestCommit = remoteShort
            updateAssetUrl = apkUrl
            val local = BuildConfig.PULSO_COMMIT
            val newer = remoteCommit.isNotEmpty() && local != "dev" && !remoteCommit.startsWith(local, true) && !local.startsWith(remoteCommit, true)
            updateAvailable = if (newer) "1" else "0"
            updateStatus = if (newer) "Available: $remoteVer ($remoteShort)" else "Up to date"
        } catch (_: Exception) {
            updateStatus = "Error checking updates"
        }
    }

    private fun buildReport(req: JSONObject): JSONObject {
        val now = System.currentTimeMillis() / 1000L
        val period = req.optString("period", "today")
        val view = req.optString("view", "home")
        val appFilter = req.optInt("app", 0)
        val blockedSet = prefs.getStringSet("blocked_packages", emptySet()) ?: emptySet()
        val hasPerm = hasUsagePermission()
        val traffic = queryAppsTraffic(period, blockedSet)

        val appsArr = JSONArray()
        var wifiRx = 0L
        var wifiTx = 0L
        var cellRx = 0L
        var cellTx = 0L

        for (a in traffic) {
            wifiRx += a.wifiRx
            wifiTx += a.wifiTx
            cellRx += a.cellRx
            cellTx += a.cellTx
            val route = when {
                a.wifiRx + a.wifiTx > 0 && a.cellRx + a.cellTx > 0 -> "Directo, Mobile"
                a.cellRx + a.cellTx > 0 -> "Mobile"
                else -> "Directo"
            }
            appsArr.put(
                JSONObject()
                    .put("id", a.pkg.hashCode() and 0x7FFFFFFF)
                    .put("name", a.name)
                    .put("path", a.pkg)
                    .put("rx", a.rx)
                    .put("tx", a.tx)
                    .put("mode", 0)
                    .put("blocked", if (blockedSet.contains(a.pkg)) 1 else 0)
                    .put("routes", route)
                    .put("status", if (blockedSet.contains(a.pkg)) "Local VPN firewall" else "")
                    .put("reason", "")
            )
        }

        val routesArr = JSONArray()
            .put(JSONObject().put("route", "Directo").put("rx", wifiRx).put("tx", wifiTx))
            .put(JSONObject().put("route", "Mobile").put("rx", cellRx).put("tx", cellTx))

        val interfacesArr = JSONArray()
            .put(JSONObject().put("name", "Wi-Fi").put("route", "Directo").put("rx", wifiRx).put("tx", wifiTx))
            .put(JSONObject().put("name", "Mobile Data").put("route", "Mobile").put("rx", cellRx).put("tx", cellTx))

        val settingsArr = JSONArray()
            .put(JSONObject().put("key", "platform").put("value", "android"))
            .put(JSONObject().put("key", "needsUsagePerm").put("value", if (hasPerm) "0" else "1"))
            .put(JSONObject().put("key", "vpnActive").put("value", if (PulsoVpnService.isRunning.get()) "1" else "0"))
            .put(JSONObject().put("key", "sensor").put("value", if (hasPerm) "Android NetworkStatsManager" else "Android TrafficStats (boot)"))
            .put(JSONObject().put("key", "fileSensor").put("value", if (PulsoVpnService.isRunning.get()) "VpnService · firewall active" else "VpnService · standby"))
            .put(JSONObject().put("key", "riskCount").put("value", blockedSet.size.toString()))
            .put(JSONObject().put("key", "started").put("value", startedTs.toString()))
            .put(JSONObject().put("key", "years").put("value", prefs.getInt("years", 2).toString()))
            .put(JSONObject().put("key", "notify").put("value", if (prefs.getBoolean("notify", true)) "1" else "0"))
            .put(JSONObject().put("key", "online").put("value", if (prefs.getBoolean("online", true)) "1" else "0"))
            .put(JSONObject().put("key", "protect").put("value", if (prefs.getBoolean("protect", true)) "1" else "0"))
            .put(JSONObject().put("key", "autoUpdate").put("value", if (prefs.getBoolean("autoUpdate", true)) "1" else "0"))
            .put(JSONObject().put("key", "updateStatus").put("value", updateStatus))
            .put(JSONObject().put("key", "updateAvailable").put("value", updateAvailable))
            .put(JSONObject().put("key", "updateLatestVersion").put("value", updateLatestVersion))
            .put(JSONObject().put("key", "updateLatestCommit").put("value", updateLatestCommit))
            .put(JSONObject().put("key", "updateChecked").put("value", updateChecked.toString()))

        val samplesArr = JSONArray()
        for (s in speedSamples) samplesArr.put(s)

        val flowsArr = JSONArray()
        for (f in BlockedFlowStore.flows) {
            if (appFilter == 0 || f.optInt("app") == appFilter) flowsArr.put(f)
        }

        val alertsArr = JSONArray()
        for (al in BlockedFlowStore.alerts) {
            if (appFilter == 0 || al.optInt("app") == appFilter) alertsArr.put(al)
        }

        val packetsArr = JSONArray()
        if (appFilter > 0) {
            for (p in BlockedFlowStore.packets) {
                if (p.optInt("app") == appFilter) packetsArr.put(p)
            }
        }

        val findings = JSONArray()
        val scores = JSONArray()
        for (a in traffic.take(20)) {
            val ratio = if (a.total > 0) ((a.tx * 100) / a.total).toInt() else 0
            val score = if (ratio >= 65 && a.tx > 5_000_000L) 60 else if (blockedSet.contains(a.pkg)) 75 else 10
            if (ratio >= 65 && a.tx > 5_000_000L) {
                findings.put(
                    JSONObject()
                        .put("severity", "medium")
                        .put("kind", "upload_ratio")
                        .put("app_id", a.pkg.hashCode() and 0x7FFFFFFF)
                        .put("app_name", a.name)
                        .put("title", "High upload ratio in ${a.name}")
                        .put("detail", "Elevated outgoing traffic compared to downloads in this period.")
                        .put("metric", "$ratio% upload")
                )
            }
            scores.put(
                JSONObject()
                    .put("id", a.pkg.hashCode() and 0x7FFFFFFF)
                    .put("name", a.name)
                    .put("path", a.pkg)
                    .put("blocked", if (blockedSet.contains(a.pkg)) 1 else 0)
                    .put("can_isolate", true)
                    .put("rx", a.rx)
                    .put("tx", a.tx)
                    .put("total", a.total)
                    .put("tx_ratio_pct", ratio)
                    .put("unique_ips", 0)
                    .put("unique_ports", 0)
                    .put("unique_countries", 0)
                    .put("cleartext_bytes", 0)
                    .put("alerts_count", 0)
                    .put("risk_score", score)
                    .put("level", if (score >= 60) "Alto" else if (score >= 30) "Medio" else "Bajo")
                    .put("signals", JSONArray())
            )
        }

        val totalProtoBytes = BlockedFlowStore.protoBytes.values.sum().coerceAtLeast(1L)
        val protosArr = JSONArray()
        for ((p, b) in BlockedFlowStore.protoBytes.entries.sortedByDescending { it.value }) {
            protosArr.put(
                JSONObject()
                    .put("proto", p)
                    .put("rx", 0)
                    .put("tx", b)
                    .put("total", b)
                    .put("flows", 0)
                    .put("share_pct", ((b * 1000.0 / totalProtoBytes).toInt() / 10.0))
            )
        }

        val portsArr = JSONArray()
        for ((pk, b) in BlockedFlowStore.portBytes.entries.sortedByDescending { it.value }.take(8)) {
            val parts = pk.split('/')
            val portNum = parts.getOrNull(0)?.toIntOrNull() ?: 0
            val proto = parts.getOrNull(1) ?: "TCP"
            portsArr.put(
                JSONObject()
                    .put("port", portNum)
                    .put("proto", proto)
                    .put("service", if (portNum == 443) "HTTPS" else if (portNum == 80) "HTTP" else if (portNum == 53) "DNS" else "Port $portNum")
                    .put("cleartext", portNum == 80)
                    .put("rx", 0)
                    .put("tx", b)
                    .put("total", b)
                    .put("flows", 0)
            )
        }

        val decodedArr = JSONArray()
        for (h in BlockedFlowStore.decodedHosts) decodedArr.put(h)

        val analysis = JSONObject()
            .put(
                "summary",
                JSONObject()
                    .put("findings_count", findings.length())
                    .put("cleartext_bytes", BlockedFlowStore.portBytes["80/TCP"] ?: 0L)
                    .put("cleartext_pct", 0)
                    .put("unique_ips", BlockedFlowStore.flows.size)
                    .put("unique_ports", BlockedFlowStore.portBytes.size)
                    .put("decoded_count", decodedArr.length())
            )
            .put("protocols", protosArr)
            .put("top_ports", portsArr)
            .put("findings", findings)
            .put("app_scores", scores)
            .put("top_endpoints", JSONArray())
            .put("decoded_hosts", decodedArr)

        return JSONObject()
            .put("version", BuildConfig.VERSION_NAME)
            .put("commit", BuildConfig.PULSO_COMMIT.take(7))
            .put("blocked_count", blockedSet.size)
            .put("apps", appsArr)
            .put("routes", routesArr)
            .put("interfaces", interfacesArr)
            .put("countries", JSONArray())
            .put("flows", flowsArr)
            .put("alerts", alertsArr)
            .put("files", JSONArray())
            .put("packets", packetsArr)
            .put("samples", samplesArr)
            .put("settings", settingsArr)
            .put("issues", JSONArray())
            .put("disk", 0)
            .put("now", now)
            .put("months", if (view == "history") queryMonthlyHistory() else JSONArray())
            .put("analysis", analysis)
    }
}
