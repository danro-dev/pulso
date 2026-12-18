use etherparse::{NetSlice, SlicedPacket, TransportSlice};
use simple_dns::Packet as DnsPacket;
use tls_parser::{parse_tls_plaintext, TlsExtension, TlsMessage, TlsMessageHandshake};

#[derive(Debug, Clone, Default)]
pub struct PacketInfo {
    pub l4: String,
    pub flags: String,
    pub l7: String,
    pub host: String,
    pub summary: String,
}

pub fn service_for_port(proto: &str, port: u16) -> (&'static str, bool) {
    let p = proto.to_ascii_uppercase();
    match (p.as_str(), port) {
        ("TCP", 443) => ("HTTPS", false),
        ("UDP", 443) => ("QUIC/HTTP3", false),
        (_, 853) => ("DoT/DoQ", false),
        ("TCP", 22) => ("SSH", false),
        ("UDP", 51820) => ("WireGuard", false),
        (_, 1194) => ("OpenVPN", false),
        ("TCP", 993) => ("IMAPS", false),
        ("TCP", 995) => ("POP3S", false),
        ("TCP", 465 | 587) => ("SMTPS", false),
        ("TCP", 3389) => ("RDP", false),
        ("TCP", 445) => ("SMB", false),
        (_, 53) => ("DNS", false),
        ("UDP", 5353) => ("mDNS", false),
        ("UDP", 123) => ("NTP", false),
        ("UDP", 3478 | 19302) => ("STUN/WebRTC", false),
        ("TCP", 5432) => ("PostgreSQL", false),
        ("TCP", 3306) => ("MySQL", false),
        ("TCP", 6379) => ("Redis", false),
        ("TCP", 8443) => ("HTTPS-Alt", false),
        ("TCP", 80 | 8080) => ("HTTP", true),
        ("TCP", 21) => ("FTP", true),
        ("TCP", 23) => ("Telnet", true),
        ("TCP", 25) => ("SMTP", true),
        ("TCP", 110) => ("POP3", true),
        ("TCP", 143) => ("IMAP", true),
        _ => ("", false),
    }
}

pub fn dissect(raw: &[u8]) -> PacketInfo {
    let mut info = PacketInfo::default();
    let Ok(pkt) = SlicedPacket::from_ip(raw) else {
        return info;
    };
    let ttl = match &pkt.net {
        Some(NetSlice::Ipv4(v4)) => Some(v4.header().ttl()),
        Some(NetSlice::Ipv6(v6)) => Some(v6.header().hop_limit()),
        _ => None,
    };
    let (sport, dport, payload) = match &pkt.transport {
        Some(TransportSlice::Tcp(tcp)) => {
            info.l4 = "TCP".into();
            let mut f = Vec::new();
            if tcp.syn() {
                f.push("SYN");
            }
            if tcp.ack() {
                f.push("ACK");
            }
            if tcp.fin() {
                f.push("FIN");
            }
            if tcp.rst() {
                f.push("RST");
            }
            if tcp.psh() {
                f.push("PSH");
            }
            info.flags = f.join(" ");
            (tcp.source_port(), tcp.destination_port(), tcp.payload())
        }
        Some(TransportSlice::Udp(udp)) => {
            info.l4 = "UDP".into();
            (udp.source_port(), udp.destination_port(), udp.payload())
        }
        Some(TransportSlice::Icmpv4(_)) | Some(TransportSlice::Icmpv6(_)) => {
            info.l4 = "ICMP".into();
            info.l7 = "ICMP".into();
            info.summary = ttl.map_or_else(|| "ICMP".into(), |t| format!("ICMP · TTL {t}"));
            return info;
        }
        _ => return info,
    };

    if !payload.is_empty() {
        if info.l4 == "TCP" {
            if let Some((host, summary)) = parse_tls(payload) {
                info.l7 = "TLS".into();
                info.host = host;
                info.summary = summary;
                return info;
            }
            if let Some((host, summary)) = parse_http(payload) {
                info.l7 = "HTTP".into();
                info.host = host;
                info.summary = summary;
                return info;
            }
        }
        if (sport == 53 || dport == 53 || sport == 5353 || dport == 5353) && info.l4 == "UDP" {
            if let Some((host, summary)) = parse_dns(payload) {
                info.l7 = "DNS".into();
                info.host = host;
                info.summary = summary;
                return info;
            }
        }
        if info.l4 == "UDP" && (sport == 443 || dport == 443) {
            info.l7 = "QUIC".into();
            info.summary = format!("QUIC/HTTP3 · {} B", payload.len());
            return info;
        }
    }

    let (svc, _) = service_for_port(&info.l4, dport);
    let (svc2, _) = if svc.is_empty() {
        service_for_port(&info.l4, sport)
    } else {
        (svc, false)
    };
    info.l7 = svc2.to_string();
    let mut parts = Vec::new();
    if !info.l7.is_empty() {
        parts.push(info.l7.clone());
    } else {
        parts.push(info.l4.clone());
    }
    if !info.flags.is_empty() {
        parts.push(info.flags.clone());
    }
    if let Some(t) = ttl {
        parts.push(format!("TTL {t}"));
    }
    info.summary = parts.join(" · ");
    info
}

fn parse_tls(payload: &[u8]) -> Option<(String, String)> {
    let (_, rec) = parse_tls_plaintext(payload).ok()?;
    for msg in rec.msg {
        if let TlsMessage::Handshake(TlsMessageHandshake::ClientHello(ch)) = msg {
            let ver = format!("{:?}", ch.version);
            let mut sni = String::new();
            let mut alpn = Vec::new();
            if let Some(ext_bytes) = ch.ext {
                if let Ok((_, exts)) = tls_parser::parse_tls_extensions(ext_bytes) {
                    for ext in exts {
                        match ext {
                            TlsExtension::SNI(list) => {
                                for (_, name) in list {
                                    if let Ok(s) = std::str::from_utf8(name) {
                                        if !s.is_empty() {
                                            sni = s.to_string();
                                            break;
                                        }
                                    }
                                }
                            }
                            TlsExtension::ALPN(protos) => {
                                for p in protos {
                                    if let Ok(s) = std::str::from_utf8(p) {
                                        alpn.push(s.to_string());
                                    }
                                }
                            }
                            _ => {}
                        }
                    }
                }
            }
            let mut summary = format!("TLS ClientHello ({ver})");
            if !sni.is_empty() {
                summary.push_str(&format!(" · SNI {sni}"));
            }
            if !alpn.is_empty() {
                summary.push_str(&format!(" · ALPN {}", alpn.join(",")));
            }
            return Some((sni, summary));
        }
    }
    None
}

fn parse_dns(payload: &[u8]) -> Option<(String, String)> {
    let pkt = DnsPacket::parse(payload).ok()?;
    let q = pkt.questions.first()?;
    let host = q.qname.to_string();
    let kind = if pkt.answers.is_empty() {
        "Consulta"
    } else {
        "Respuesta"
    };
    let qt = format!("{:?}", q.qtype);
    let qt = qt.strip_prefix("TYPE(").and_then(|s| s.strip_suffix(')')).unwrap_or(&qt);
    Some((host.clone(), format!("DNS {kind} {qt} · {host}")))
}

fn parse_http(payload: &[u8]) -> Option<(String, String)> {
    let text = std::str::from_utf8(payload).ok()?;
    let first = text.lines().next()?.trim();
    let is_http = first.starts_with("HTTP/1.")
        || ["GET ", "POST ", "PUT ", "HEAD ", "DELETE ", "OPTIONS ", "PATCH "]
            .iter()
            .any(|m| first.starts_with(m));
    if !is_http {
        return None;
    }
    let host = text
        .lines()
        .find_map(|l| {
            let (k, v) = l.split_once(':')?;
            k.trim().eq_ignore_ascii_case("host").then(|| v.trim().to_string())
        })
        .unwrap_or_default();
    let short: String = first.chars().take(64).collect();
    let summary = if host.is_empty() {
        format!("HTTP · {short}")
    } else {
        format!("HTTP {host} · {short}")
    };
    Some((host, summary))
}
