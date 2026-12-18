package dev.danro.pulso

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.VpnService
import android.os.Build
import android.os.ParcelFileDescriptor
import androidx.core.app.NotificationCompat
import org.json.JSONObject
import java.io.FileInputStream
import java.net.InetAddress
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.CopyOnWriteArrayList
import java.util.concurrent.atomic.AtomicBoolean
import java.util.concurrent.atomic.AtomicInteger

object BlockedFlowStore {
    val flows = CopyOnWriteArrayList<JSONObject>()
    val alerts = CopyOnWriteArrayList<JSONObject>()
    val decodedHosts = CopyOnWriteArrayList<JSONObject>()
    val packets = CopyOnWriteArrayList<JSONObject>()
    val protoBytes = ConcurrentHashMap<String, Long>()
    val portBytes = ConcurrentHashMap<String, Long>()
    private val alertSeq = AtomicInteger(1)

    fun record(
        pkg: String,
        appId: Int,
        appName: String,
        ip: String,
        port: Int,
        proto: String,
        size: Int,
        l7: String,
        host: String,
        summary: String,
        hexPreview: String
    ) {
        val ts = System.currentTimeMillis() / 1000L
        protoBytes[proto] = (protoBytes[proto] ?: 0L) + size.toLong()
        if (port > 0) {
            val pk = "$port/$proto"
            portBytes[pk] = (portBytes[pk] ?: 0L) + size.toLong()
        }

        val flow = JSONObject()
            .put("ts", ts)
            .put("ip", ip)
            .put("name", appName)
            .put("app", appId)
            .put("pid", 0)
            .put("service", pkg)
            .put("port", port)
            .put("proto", proto)
            .put("route", "Local")
            .put("country", "")
            .put("rx", 0)
            .put("tx", size.toLong())
            .put("local", "10.215.173.1")
            .put("src", 0)
            .put("service_label", if (l7.isNotEmpty()) l7 else "Blocked")
        flows.add(0, flow)
        while (flows.size > 120) {
            flows.removeAt(flows.lastIndex)
        }

        if (hexPreview.isNotEmpty()) {
            packets.add(
                0,
                JSONObject()
                    .put("ts", ts)
                    .put("app", appId)
                    .put("ip", ip)
                    .put("bytes", size)
                    .put("preview", hexPreview)
                    .put("l4", proto)
                    .put("flags", "")
                    .put("l7", l7)
                    .put("host", host)
                    .put("summary", summary)
            )
            while (packets.size > 80) {
                packets.removeAt(packets.lastIndex)
            }
        }

        if (host.isNotEmpty()) {
            decodedHosts.add(
                0,
                JSONObject()
                    .put("ts", ts)
                    .put("app", appId)
                    .put("app_name", appName)
                    .put("ip", ip)
                    .put("l4", proto)
                    .put("l7", l7)
                    .put("host", host)
                    .put("flags", "")
                    .put("summary", summary)
            )
            while (decodedHosts.size > 60) {
                decodedHosts.removeAt(decodedHosts.lastIndex)
            }
        }

        val lastAlert = alerts.firstOrNull()
        if (lastAlert == null || lastAlert.optString("ip") != ip || ts - lastAlert.optLong("ts") > 15) {
            val alert = JSONObject(flow.toString())
                .put("id", alertSeq.getAndIncrement())
                .put("action", "Blocked by local VPN firewall")
                .put("blocked", 1)
                .put("path", pkg)
                .put("source", "Pulse VpnService")
                .put("bytes", size)
                .put("until", 0)
            alerts.add(0, alert)
            while (alerts.size > 100) {
                alerts.removeAt(alerts.lastIndex)
            }
        }
    }
}

class PulsoVpnService : VpnService() {
    companion object {
        const val ACTION_START = "dev.danro.pulso.VPN_START"
        const val ACTION_STOP = "dev.danro.pulso.VPN_STOP"
        const val CHANNEL_ID = "pulso_monitor"
        private const val NOTIF_ID = 4201
        val isRunning = AtomicBoolean(false)
    }

    private var tun: ParcelFileDescriptor? = null
    private var worker: Thread? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_STOP) {
            stopVpn()
            return START_NOT_STICKY
        }
        startForeground(NOTIF_ID, buildNotification())
        restartTunnel()
        return START_STICKY
    }

    override fun onDestroy() {
        stopVpn()
        super.onDestroy()
    }

    private fun restartTunnel() {
        worker?.interrupt()
        try {
            tun?.close()
        } catch (_: Exception) {
        }
        tun = null

        val prefs = getSharedPreferences("pulso_prefs", Context.MODE_PRIVATE)
        val blocked = prefs.getStringSet("blocked_packages", emptySet()) ?: emptySet()

        val builder = Builder()
            .setSession("Pulse")
            .setMtu(1500)
            .addAddress("10.215.173.1", 32)
            .addAddress("fd00:1:fd00::1", 128)
            .addRoute("0.0.0.0", 0)
            .addRoute("::", 0)

        var added = 0
        for (pkg in blocked) {
            try {
                builder.addAllowedApplication(pkg)
                added++
            } catch (_: Exception) {
            }
        }
        if (added == 0) {
            try {
                builder.addAllowedApplication(packageName)
            } catch (_: Exception) {
            }
        }

        tun = builder.establish()
        if (tun == null) {
            isRunning.set(false)
            stopSelf()
            return
        }
        isRunning.set(true)

        val nm = getSystemService(NotificationManager::class.java)
        nm.notify(NOTIF_ID, buildNotification())

        val fd = tun!!
        worker = Thread({
            val buf = ByteArray(32767)
            val input = FileInputStream(fd.fileDescriptor)
            while (!Thread.currentThread().isInterrupted && isRunning.get()) {
                try {
                    val len = input.read(buf)
                    if (len <= 0) {
                        Thread.sleep(20)
                        continue
                    }
                    parseDroppedPacket(buf, len, blocked)
                } catch (_: InterruptedException) {
                    break
                } catch (_: Exception) {
                    break
                }
            }
        }, "pulso-vpn-sink").apply {
            isDaemon = true
            start()
        }
    }

    private fun parseDroppedPacket(buf: ByteArray, len: Int, blocked: Set<String>) {
        if (len < 20) return
        val version = (buf[0].toInt() ushr 4) and 0x0F
        val firstBlocked = blocked.firstOrNull() ?: return
        val pm = packageManager
        val appName = try {
            val ai = pm.getApplicationInfo(firstBlocked, 0)
            pm.getApplicationLabel(ai).toString()
        } catch (_: Exception) {
            firstBlocked
        }
        val appId = firstBlocked.hashCode() and 0x7FFFFFFF
        val hexPreview = buf.copyOfRange(0, minOf(len, 64)).joinToString("") { "%02X".format(it) }

        if (version == 4 && len >= 20) {
            val ihl = (buf[0].toInt() and 0x0F) * 4
            val protoNum = buf[9].toInt() and 0xFF
            val ip = try {
                InetAddress.getByAddress(buf.copyOfRange(16, 20)).hostAddress ?: ""
            } catch (_: Exception) {
                ""
            }
            val port = if ((protoNum == 6 || protoNum == 17) && len >= ihl + 4) {
                ((buf[ihl + 2].toInt() and 0xFF) shl 8) or (buf[ihl + 3].toInt() and 0xFF)
            } else {
                0
            }
            val proto = when (protoNum) {
                6 -> "TCP"
                17 -> "UDP"
                1 -> "ICMP"
                else -> protoNum.toString()
            }
            val payloadOffset = when (protoNum) {
                6 -> if (len >= ihl + 13) ihl + (((buf[ihl + 12].toInt() ushr 4) and 0x0F) * 4) else len
                17 -> ihl + 8
                else -> len
            }
            val (l7, host, summary) = extractDpiHost(buf, payloadOffset, protoNum, port, len)
            if (ip.isNotEmpty()) {
                BlockedFlowStore.record(firstBlocked, appId, appName, ip, port, proto, len, l7, host, summary, hexPreview)
            }
        } else if (version == 6 && len >= 40) {
            val protoNum = buf[6].toInt() and 0xFF
            val ip = try {
                InetAddress.getByAddress(buf.copyOfRange(24, 40)).hostAddress ?: ""
            } catch (_: Exception) {
                ""
            }
            val port = if ((protoNum == 6 || protoNum == 17) && len >= 44) {
                ((buf[42].toInt() and 0xFF) shl 8) or (buf[43].toInt() and 0xFF)
            } else {
                0
            }
            val proto = when (protoNum) {
                6 -> "TCP"
                17 -> "UDP"
                58 -> "ICMPv6"
                else -> protoNum.toString()
            }
            val payloadOffset = when (protoNum) {
                6 -> if (len >= 53) 40 + (((buf[52].toInt() ushr 4) and 0x0F) * 4) else len
                17 -> 48
                else -> len
            }
            val (l7, host, summary) = extractDpiHost(buf, payloadOffset, protoNum, port, len)
            if (ip.isNotEmpty()) {
                BlockedFlowStore.record(firstBlocked, appId, appName, ip, port, proto, len, l7, host, summary, hexPreview)
            }
        }
    }

    private fun extractDpiHost(
        buf: ByteArray,
        offset: Int,
        protoNum: Int,
        port: Int,
        len: Int
    ): Triple<String, String, String> {
        if (offset >= len || offset < 0) return Triple("", "", "")
        if (protoNum == 17 && port == 53 && len - offset > 13) {
            val labels = mutableListOf<String>()
            var pos = offset + 12
            while (pos < len) {
                val l = buf[pos].toInt() and 0xFF
                if (l == 0 || pos + 1 + l > len) break
                labels.add(String(buf, pos + 1, l, Charsets.US_ASCII))
                pos += 1 + l
            }
            if (labels.isNotEmpty()) {
                val domain = labels.joinToString(".")
                return Triple("DNS", domain, "DNS Query · $domain")
            }
        }
        if (protoNum == 6 && (port == 80 || port == 8080) && len - offset > 12) {
            val text = String(buf, offset, minOf(len - offset, 512), Charsets.ISO_8859_1)
            val hostLine = text.lines().firstOrNull { it.startsWith("Host:", ignoreCase = true) }
            if (hostLine != null) {
                val host = hostLine.substringAfter(':').trim()
                return Triple("HTTP", host, "HTTP Cleartext · $host")
            }
        }
        if (protoNum == 6 && port == 443 && len - offset > 43 && buf[offset].toInt() == 0x16) {
            val sni = parseTlsSni(buf, offset, len)
            if (sni.isNotEmpty()) {
                return Triple("TLS", sni, "TLS ClientHello · SNI $sni")
            }
        }
        return Triple("", "", "")
    }

    private fun parseTlsSni(buf: ByteArray, start: Int, len: Int): String {
        try {
            var pos = start + 5
            if (pos + 38 >= len || buf[pos].toInt() != 0x01) return ""
            pos += 38 // handshake hdr (4) + version (2) + random (32)
            val sessLen = buf[pos].toInt() and 0xFF
            pos += 1 + sessLen
            if (pos + 2 >= len) return ""
            val csLen = ((buf[pos].toInt() and 0xFF) shl 8) or (buf[pos + 1].toInt() and 0xFF)
            pos += 2 + csLen
            if (pos + 1 >= len) return ""
            val compLen = buf[pos].toInt() and 0xFF
            pos += 1 + compLen
            if (pos + 2 >= len) return ""
            val extEnd = minOf(len, pos + 2 + (((buf[pos].toInt() and 0xFF) shl 8) or (buf[pos + 1].toInt() and 0xFF)))
            pos += 2
            while (pos + 4 <= extEnd) {
                val extType = ((buf[pos].toInt() and 0xFF) shl 8) or (buf[pos + 1].toInt() and 0xFF)
                val extLen = ((buf[pos + 2].toInt() and 0xFF) shl 8) or (buf[pos + 3].toInt() and 0xFF)
                pos += 4
                if (extType == 0 && pos + 5 <= extEnd) {
                    val nameLen = ((buf[pos + 3].toInt() and 0xFF) shl 8) or (buf[pos + 4].toInt() and 0xFF)
                    if (pos + 5 + nameLen <= extEnd) {
                        return String(buf, pos + 5, nameLen, Charsets.US_ASCII)
                    }
                }
                pos += extLen
            }
        } catch (_: Exception) {
        }
        return ""
    }

    private fun stopVpn() {
        isRunning.set(false)
        worker?.interrupt()
        worker = null
        try {
            tun?.close()
        } catch (_: Exception) {
        }
        tun = null
        stopForeground(STOP_FOREGROUND_REMOVE)
        stopSelf()
    }

    private fun buildNotification(): Notification {
        val nm = getSystemService(NotificationManager::class.java)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && nm.getNotificationChannel(CHANNEL_ID) == null) {
            val ch = NotificationChannel(
                CHANNEL_ID,
                "Pulse · Firewall & monitor",
                NotificationManager.IMPORTANCE_LOW
            )
            nm.createNotificationChannel(ch)
        }
        val prefs = getSharedPreferences("pulso_prefs", Context.MODE_PRIVATE)
        val count = prefs.getStringSet("blocked_packages", emptySet())?.size ?: 0
        val launchIntent = Intent(this, MainActivity::class.java)
        val pi = PendingIntent.getActivity(
            this,
            0,
            launchIntent,
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )
        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.stat_sys_warning)
            .setContentTitle("Pulse · Local firewall active")
            .setContentText(
                if (count > 0) "$count app(s) isolated from Internet"
                else "Monitoring in background without root"
            )
            .setOngoing(true)
            .setContentIntent(pi)
            .build()
    }
}
