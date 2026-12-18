#!/usr/bin/env bash
set -euo pipefail
root=$(mktemp -d)
bin=${CARGO_TARGET_DIR:-target}/release
mkdir -p "$root"/{DEBIAN,usr/{bin,lib/pulso,share/{applications,pixmaps}},lib/systemd/system,etc/xdg/autostart} dist
install -m755 "$bin/pulso" "$root/usr/bin/pulso"
install -m755 "$bin/pulso-agent" "$root/usr/lib/pulso/pulso-agent"
install -m644 icons/icon.png "$root/usr/share/pixmaps/pulso.png"
install -m644 packaging/linux/pulso.service "$root/lib/systemd/system/"
install -m644 packaging/linux/pulso.desktop "$root/usr/share/applications/"
sed 's|^Exec=.*|Exec=/usr/bin/pulso --notify|' packaging/linux/pulso.desktop > "$root/etc/xdg/autostart/pulso.desktop"
cat > "$root/DEBIAN/control" <<EOF
Package: pulso
Version: $(awk -F'"' '/^version =/{print $2;exit}' Cargo.toml)
Section: net
Priority: optional
Architecture: amd64
Maintainer: danro-dev <105675604+danro-dev@users.noreply.github.com>
Depends: systemd, libwebkit2gtk-4.1-0, libgtk-3-0 | libgtk-3-0t64, libbpf1, libayatana-appindicator3-1, libnotify4, adduser
Description: Local per-application network and activity monitor for desktop
 Stores network activity and system file events locally for two years.
 Installs a privileged background agent with automatic blocking and alerts.
EOF
cat > "$root/DEBIAN/postinst" <<'EOF'
#!/bin/sh
set -e
getent group pulso >/dev/null || addgroup --system pulso
if [ -n "${SUDO_USER:-}" ] && [ "$SUDO_USER" != root ]; then
 adduser "$SUDO_USER" pulso
fi
echo 'Para autorizar un usuario de confianza ejecute sudo adduser USUARIO pulso y vuelva a iniciar sesión.'
if [ -d /run/systemd/system ]; then
 systemctl daemon-reload
 systemctl enable pulso.service
 systemctl restart pulso.service
fi
EOF
cat > "$root/DEBIAN/prerm" <<'EOF'
#!/bin/sh
if [ -d /run/systemd/system ]; then
 systemctl stop pulso.service || true
 if [ "$1" = remove ]; then systemctl disable pulso.service || true; fi
fi
exit 0
EOF
chmod 755 "$root/DEBIAN/postinst" "$root/DEBIAN/prerm"
dpkg-deb --root-owner-group --build "$root" dist/Pulso-Linux-amd64.deb
dpkg-deb --info dist/Pulso-Linux-amd64.deb
