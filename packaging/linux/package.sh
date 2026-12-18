#!/usr/bin/env bash
set -euo pipefail

VERSION=$(awk -F'"' '/^version *=/{print $2;exit}' Cargo.toml)
BIN=${CARGO_TARGET_DIR:-target}/release
mkdir -p dist

# 1. Debian / Ubuntu (.deb)
deb_root=$(mktemp -d)
mkdir -p "$deb_root"/{DEBIAN,usr/{bin,lib/pulso,share/{applications,pixmaps}},lib/systemd/system,etc/xdg/autostart}
install -m755 "$BIN/pulso" "$deb_root/usr/bin/pulso"
install -m755 "$BIN/pulso-agent" "$deb_root/usr/lib/pulso/pulso-agent"
install -m644 icons/icon.png "$deb_root/usr/share/pixmaps/pulso.png"
install -m644 packaging/linux/pulso.service "$deb_root/lib/systemd/system/"
install -m644 packaging/linux/pulso.desktop "$deb_root/usr/share/applications/"
sed 's|^Exec=.*|Exec=/usr/bin/pulso --notify|' packaging/linux/pulso.desktop > "$deb_root/etc/xdg/autostart/pulso.desktop"

cat > "$deb_root/DEBIAN/control" <<EOF
Package: pulso
Version: ${VERSION}
Section: net
Priority: optional
Architecture: amd64
Maintainer: danro-dev <105675604+danro-dev@users.noreply.github.com>
Depends: systemd, libwebkit2gtk-4.1-0, libgtk-3-0 | libgtk-3-0t64, libbpf1, libayatana-appindicator3-1, libnotify4, adduser
Description: Local per-application network and activity monitor for desktop
 Stores network activity and system file events locally for two years.
 Installs a privileged background agent with automatic blocking and alerts.
EOF

cat > "$deb_root/DEBIAN/postinst" <<'EOF'
#!/bin/sh
set -e
getent group pulso >/dev/null || addgroup --system pulso
if [ -n "${SUDO_USER:-}" ] && [ "$SUDO_USER" != root ]; then
  adduser "$SUDO_USER" pulso || true
fi
echo 'To authorize a desktop user, run: sudo adduser YOUR_USER pulso and re-login.'
if [ -d /run/systemd/system ]; then
  systemctl daemon-reload
  systemctl enable pulso.service
  systemctl restart pulso.service
fi
EOF

cat > "$deb_root/DEBIAN/prerm" <<'EOF'
#!/bin/sh
if [ -d /run/systemd/system ]; then
  systemctl stop pulso.service || true
  if [ "$1" = remove ]; then systemctl disable pulso.service || true; fi
fi
exit 0
EOF

chmod 755 "$deb_root/DEBIAN/postinst" "$deb_root/DEBIAN/prerm"
dpkg-deb --root-owner-group --build "$deb_root" dist/Pulso-Linux-amd64.deb
dpkg-deb --info dist/Pulso-Linux-amd64.deb
rm -rf "$deb_root"

# 2. Fedora / RHEL / openSUSE (.rpm)
if command -v rpmbuild >/dev/null 2>&1; then
  rpm_top=$(mktemp -d)
  mkdir -p "$rpm_top"/{BUILD,RPMS,SOURCES,SPECS,SRPMS}
  cp "$BIN/pulso" "$rpm_top/SOURCES/pulso"
  cp "$BIN/pulso-agent" "$rpm_top/SOURCES/pulso-agent"
  cp icons/icon.png "$rpm_top/SOURCES/pulso.png"
  cp packaging/linux/pulso.service "$rpm_top/SOURCES/pulso.service"
  cp packaging/linux/pulso.desktop "$rpm_top/SOURCES/pulso.desktop"
  sed 's|^Exec=.*|Exec=/usr/bin/pulso --notify|' packaging/linux/pulso.desktop > "$rpm_top/SOURCES/pulso-autostart.desktop"

  cat > "$rpm_top/SPECS/pulso.spec" <<EOF
Name:           pulso
Version:        ${VERSION}
Release:        1
Summary:        Local per-application network monitor, DPI inspector, and firewall
License:        MIT
URL:            https://github.com/danro-dev/pulso
BuildArch:      x86_64
AutoReqProv:    no
Requires:       systemd

%description
Local per-application network monitor, DPI inspector, and per-app firewall for desktop.

%install
install -Dm755 %{SOURCE0} %{buildroot}/usr/bin/pulso
install -Dm755 %{SOURCE1} %{buildroot}/usr/lib/pulso/pulso-agent
install -Dm644 %{SOURCE2} %{buildroot}/usr/share/pixmaps/pulso.png
install -Dm644 %{SOURCE3} %{buildroot}/usr/lib/systemd/system/pulso.service
install -Dm644 %{SOURCE4} %{buildroot}/usr/share/applications/pulso.desktop
install -Dm644 %{SOURCE5} %{buildroot}/etc/xdg/autostart/pulso.desktop

%post
getent group pulso >/dev/null || groupadd -r pulso
if [ -n "\${SUDO_USER:-}" ] && [ "\$SUDO_USER" != "root" ]; then
  usermod -aG pulso "\$SUDO_USER" || true
fi
if [ -d /run/systemd/system ]; then
  systemctl daemon-reload
  systemctl enable pulso.service
  systemctl restart pulso.service
fi

%preun
if [ \$1 -eq 0 ] && [ -d /run/systemd/system ]; then
  systemctl stop pulso.service || true
  systemctl disable pulso.service || true
fi

%files
/usr/bin/pulso
/usr/lib/pulso/pulso-agent
/usr/share/pixmaps/pulso.png
/usr/lib/systemd/system/pulso.service
/usr/share/applications/pulso.desktop
/etc/xdg/autostart/pulso.desktop
EOF

  rpmbuild -bb \
    --define "_topdir $rpm_top" \
    --define "SOURCE0 $rpm_top/SOURCES/pulso" \
    --define "SOURCE1 $rpm_top/SOURCES/pulso-agent" \
    --define "SOURCE2 $rpm_top/SOURCES/pulso.png" \
    --define "SOURCE3 $rpm_top/SOURCES/pulso.service" \
    --define "SOURCE4 $rpm_top/SOURCES/pulso.desktop" \
    --define "SOURCE5 $rpm_top/SOURCES/pulso-autostart.desktop" \
    "$rpm_top/SPECS/pulso.spec"
  cp "$rpm_top"/RPMS/x86_64/*.rpm dist/Pulso-Linux-x86_64.rpm
  rpm -qpi dist/Pulso-Linux-x86_64.rpm
  rpm -qpl dist/Pulso-Linux-x86_64.rpm
  rm -rf "$rpm_top"
fi

# 3. Arch Linux / Manjaro / CachyOS (.pkg.tar.zst)
if command -v zstd >/dev/null 2>&1; then
  arch_root=$(mktemp -d)
  mkdir -p "$arch_root"/{usr/{bin,lib/{pulso,systemd/system},share/{applications,pixmaps}},etc/xdg/autostart}
  install -m755 "$BIN/pulso" "$arch_root/usr/bin/pulso"
  install -m755 "$BIN/pulso-agent" "$arch_root/usr/lib/pulso/pulso-agent"
  install -m644 icons/icon.png "$arch_root/usr/share/pixmaps/pulso.png"
  install -m644 packaging/linux/pulso.service "$arch_root/usr/lib/systemd/system/pulso.service"
  install -m644 packaging/linux/pulso.desktop "$arch_root/usr/share/applications/pulso.desktop"
  sed 's|^Exec=.*|Exec=/usr/bin/pulso --notify|' packaging/linux/pulso.desktop > "$arch_root/etc/xdg/autostart/pulso.desktop"
  pkg_size=$(du -sb "$arch_root/usr" "$arch_root/etc" | awk '{s+=$1} END{print s}')
  build_date=$(date -u +%s)

  cat > "$arch_root/.PKGINFO" <<EOF
pkgname = pulso
pkgbase = pulso
pkgver = ${VERSION}-1
pkgdesc = Local per-application network monitor, DPI inspector, and firewall
url = https://github.com/danro-dev/pulso
builddate = ${build_date}
packager = danro-dev <105675604+danro-dev@users.noreply.github.com>
size = ${pkg_size}
arch = x86_64
license = MIT
depend = systemd
depend = webkit2gtk-4.1
depend = gtk3
depend = libbpf
depend = libayatana-appindicator
depend = libnotify
EOF

  cat > "$arch_root/.INSTALL" <<'EOF'
post_install() {
  getent group pulso >/dev/null || groupadd -r pulso
  if [ -n "${SUDO_USER:-}" ] && [ "$SUDO_USER" != "root" ]; then
    usermod -aG pulso "$SUDO_USER" || true
  fi
  if [ -d /run/systemd/system ]; then
    systemctl daemon-reload
    systemctl enable pulso.service
    systemctl restart pulso.service
  fi
}
post_upgrade() {
  post_install
}
pre_remove() {
  if [ -d /run/systemd/system ]; then
    systemctl stop pulso.service || true
    systemctl disable pulso.service || true
  fi
}
EOF

  LC_ALL=C tar --numeric-owner --owner=0 --group=0 --zstd -cf dist/Pulso-Linux-x86_64.pkg.tar.zst -C "$arch_root" .PKGINFO .INSTALL usr etc
  zstd -t dist/Pulso-Linux-x86_64.pkg.tar.zst
  tar --zstd -tf dist/Pulso-Linux-x86_64.pkg.tar.zst
  rm -rf "$arch_root"
fi

# 4. Universal systemd tarball (.tar.gz)
uni_root=$(mktemp -d)
pkg_dir="$uni_root/pulso-${VERSION}"
mkdir -p "$pkg_dir"/{bin,lib,share}
install -m755 "$BIN/pulso" "$pkg_dir/bin/pulso"
install -m755 "$BIN/pulso-agent" "$pkg_dir/lib/pulso-agent"
install -m644 icons/icon.png "$pkg_dir/share/pulso.png"
install -m644 packaging/linux/pulso.service "$pkg_dir/share/pulso.service"
install -m644 packaging/linux/pulso.desktop "$pkg_dir/share/pulso.desktop"
sed 's|^Exec=.*|Exec=/usr/bin/pulso --notify|' packaging/linux/pulso.desktop > "$pkg_dir/share/pulso-autostart.desktop"

cat > "$pkg_dir/install.sh" <<'EOF'
#!/usr/bin/env bash
set -euo pipefail
if [ "$(id -u)" -ne 0 ]; then
  echo "Please run as root (e.g. sudo ./install.sh)" >&2
  exit 1
fi
DIR=$(cd "$(dirname "$0")" && pwd)
UPGRADE=0
if [ "${1:-}" = "--upgrade" ]; then UPGRADE=1; fi

install -Dm755 "$DIR/bin/pulso" /usr/bin/pulso
install -Dm755 "$DIR/lib/pulso-agent" /usr/lib/pulso/pulso-agent
install -Dm644 "$DIR/share/pulso.png" /usr/share/pixmaps/pulso.png
install -Dm644 "$DIR/share/pulso.service" /usr/lib/systemd/system/pulso.service
install -Dm644 "$DIR/share/pulso.desktop" /usr/share/applications/pulso.desktop
install -Dm644 "$DIR/share/pulso-autostart.desktop" /etc/xdg/autostart/pulso.desktop

getent group pulso >/dev/null || groupadd -r pulso
if [ -n "${SUDO_USER:-}" ] && [ "$SUDO_USER" != "root" ]; then
  usermod -aG pulso "$SUDO_USER" || true
fi
if [ -d /run/systemd/system ]; then
  systemctl daemon-reload
  systemctl enable pulso.service
  systemctl restart pulso.service
fi
if [ "$UPGRADE" -eq 0 ]; then
  echo "Pulse installed. If needed, run: sudo usermod -aG pulso \$USER and re-login."
fi
EOF

cat > "$pkg_dir/uninstall.sh" <<'EOF'
#!/usr/bin/env bash
set -euo pipefail
if [ "$(id -u)" -ne 0 ]; then
  echo "Please run as root (e.g. sudo ./uninstall.sh)" >&2
  exit 1
fi
if [ -d /run/systemd/system ]; then
  systemctl stop pulso.service || true
  systemctl disable pulso.service || true
fi
rm -f /usr/bin/pulso /usr/lib/pulso/pulso-agent /usr/lib/systemd/system/pulso.service /usr/share/applications/pulso.desktop /usr/share/pixmaps/pulso.png /etc/xdg/autostart/pulso.desktop
rmdir /usr/lib/pulso 2>/dev/null || true
if [ "${1:-}" = "--purge" ]; then
  rm -rf /var/lib/pulso /run/pulso
fi
if [ -d /run/systemd/system ]; then
  systemctl daemon-reload
fi
echo "Pulse removed."
EOF

chmod 755 "$pkg_dir/install.sh" "$pkg_dir/uninstall.sh"
bash -n "$pkg_dir/install.sh"
bash -n "$pkg_dir/uninstall.sh"
LC_ALL=C tar --numeric-owner --owner=0 --group=0 -czf dist/Pulso-Linux-x86_64.tar.gz -C "$uni_root" "pulso-${VERSION}"
tar -tzf dist/Pulso-Linux-x86_64.tar.gz
rm -rf "$uni_root"
