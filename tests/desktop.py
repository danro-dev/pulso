"""Smoke test the actual static UI with an isolated, synthetic Tauri IPC fixture."""
from pathlib import Path
import math, time, json, os
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent.parent
now = int(time.time())
apps = [
    dict(
        id=i + 1,
        name=name,
        path='/demo/' + name,
        rx=rx,
        tx=tx,
        mode=i % 3,
        blocked=int(i == 2),
        routes=route,
        status='Política por PID · cobertura parcial' if i == 2 else '',
        reason='',
    )
    for i, (name, rx, tx, route) in enumerate([
        ('Gemini', 5300000000, 260000000, 'VPN'),
        ('Microsoft Edge', 2800000000, 130000000, 'Directo'),
        ('Cloud Sync', 1600000000, 1300000000, 'VPN'),
        ('Discord', 330000000, 48000000, 'Directo'),
    ])
]
sample = dict(
    ts=now, ip='203.0.113.42', name='Cloud Sync', app=3, pid=4812,
    service='Sync', port=443, proto='TCP', route='VPN',
    country='DE', rx=13000, tx=82000, local='192.168.0.40', src=55672,
    service_label='HTTPS',
)
analysis = dict(
    summary=dict(
        findings_count=2,
        cleartext_bytes=1240000,
        cleartext_pct=1.4,
        unique_ips=38,
        unique_ports=12,
        decoded_count=2,
    ),
    protocols=[
        dict(proto='TCP', rx=7200000000, tx=1550000000, total=8750000000, flows=420, share_pct=74.3),
        dict(proto='UDP', rx=2800000000, tx=190000000, total=2990000000, flows=180, share_pct=25.4),
        dict(proto='ICMP', rx=30000000, tx=10000000, total=40000000, flows=15, share_pct=0.3),
    ],
    top_ports=[
        dict(port=443, proto='TCP', service='HTTPS', cleartext=False, rx=6900000000, tx=1450000000, total=8350000000, flows=390),
        dict(port=443, proto='UDP', service='QUIC/HTTP3', cleartext=False, rx=2750000000, tx=180000000, total=2930000000, flows=170),
        dict(port=80, proto='TCP', service='HTTP', cleartext=True, rx=1040000, tx=200000, total=1240000, flows=14),
    ],
    findings=[
        dict(
            severity='medium', kind='upload_ratio', app_id=3, app_name='Cloud Sync',
            title='Upload significantly higher than download',
            detail='Cloud Sync maintained an elevated upload-to-download ratio during this period.',
            metric='45% upload',
        ),
        dict(
            severity='medium', kind='cleartext', app_id=4, app_name='Mail',
            title='Cleartext traffic detected',
            detail='Mail used port 80/TCP (HTTP) in plain text.',
            metric='1.24 MB',
        ),
    ],
    app_scores=[
        dict(id=3, name='Cloud Sync', path='/demo/Cloud Sync', blocked=1, can_isolate=True, rx=1600000000, tx=1300000000, total=2900000000, tx_ratio_pct=45, unique_ips=18, unique_ports=5, unique_countries=3, cleartext_bytes=0, alerts_count=1, risk_score=60, level='High', signals=['1 risk alerts']),
        dict(id=4, name='Mail', path='/demo/Mail', blocked=0, can_isolate=True, rx=330000000, tx=48000000, total=378000000, tx_ratio_pct=13, unique_ips=9, unique_ports=4, unique_countries=2, cleartext_bytes=1240000, alerts_count=0, risk_score=20, level='Low', signals=['Cleartext traffic']),
    ],
    top_endpoints=[],
    decoded_hosts=[
        dict(ts=now, app=3, app_name='Cloud Sync', ip='203.0.113.42', l4='TCP', l7='TLS', host='sync.example.net', flags='PSH ACK', summary='TLS ClientHello (Tls13) · SNI sync.example.net · ALPN h2'),
        dict(ts=now - 12, app=1, app_name='Browser', ip='1.1.1.1', l4='UDP', l7='DNS', host='api.example.org', flags='', summary='DNS Query A · api.example.org'),
    ],
)
fixture = dict(
    version='0.3.0',
    commit='43909d5',
    apps=apps,
    interfaces=[dict(name='wg0', route='VPN', rx=6900000000, tx=1560000000)],
    routes=[
        dict(route=k, rx=sum(r['rx'] for r in apps if r['routes'] == k), tx=sum(r['tx'] for r in apps if r['routes'] == k))
        for k in ['VPN', 'Directo']
    ],
    settings=[
        dict(key='sensor', value='Demo · Synthetic data'),
        dict(key='fileSensor', value='fanotify · active coverage'),
        dict(key='riskCount', value='1234'),
        dict(key='started', value=str(now - 3600)),
        dict(key='autoUpdate', value='1'),
        dict(key='updateAvailable', value='1'),
        dict(key='updateLatestVersion', value='0.3.0'),
        dict(key='updateLatestCommit', value='abc1234'),
        dict(key='updateStatus', value='Available: v0.3.0 (abc1234)'),
        dict(key='updateChecked', value=str(now - 120)),
    ],
    issues=[],
    disk=410000000,
    now=now,
    flows=[sample],
    packets=[dict(
        ts=now, ip='203.0.113.42', bytes=64,
        preview='450000401a2b40004006b1e6c0a80028cb00712ad96801bb',
        l4='TCP', flags='PSH ACK', l7='TLS', host='sync.example.net',
        summary='TLS ClientHello · SNI sync.example.net',
    )],
    files=[dict(ts=now, op=1, app=3, name='Cloud Sync', pid=4812, path='example/<img onerror=alert(1)>.pdf')],
    alerts=[dict(sample, id=15, action='Simulated block', blocked=1, path='/demo/Cloud Sync', source='Test blocklist', bytes=0, until=0)],
    countries=[dict(country=c, rx=n * 10000000, tx=n * 340000) for c, n in [('US', 500), ('DE', 320), ('BR', 150), ('JP', 31)]],
    months=[dict(month=f'2026-{i:02}', rx=v * 10**9, tx=v * 10**8) for i, v in enumerate([21, 58, 37, 135, 17], 1)],
    samples=[
        dict(
            ts=now - 59 + i,
            rx=int((29 + 13 * math.sin(i / 6) + 6 * math.cos(i * .8) + 3 * math.sin(i * 1.6)) * 1e5),
            tx=int((9 + 6 * math.cos(i / 4) + 2 * math.sin(i * 1.3)) * 1e5),
        )
        for i in range(60)
    ],
    analysis=analysis,
)

with sync_playwright() as pw:
    try:
        browser = pw.chromium.launch()
    except Exception:
        browser = pw.chromium.launch(channel='msedge')
    try:
        page = browser.new_page(viewport=dict(width=1240, height=890))
        page.set_default_timeout(4000)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.add_init_script(
            "window.calls=[];window.__TAURI__={core:{invoke:async(name,payload)=>{if(name==='app_icons'){return {'/demo/Discord':'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='};}const req=(payload&&payload.request)||{cmd:name};window.calls.push(req);window.last=req;return "
            + json.dumps(fixture)
            + "}}}"
        )
        page.goto((root / 'ui/index.html').as_uri())
        page.wait_for_selector('.chart')
        page.wait_for_selector('.kpiGrid')

        def check_theme_alignment():
            ico = page.locator('#themeIcon').bounding_box()
            txt = page.locator('#themeText').bounding_box()
            assert ico and txt
            assert abs((ico['y'] + ico['height'] / 2) - (txt['y'] + txt['height'] / 2)) <= 2.0

        check_theme_alignment()
        page.click('#theme')
        page.wait_for_timeout(120)
        check_theme_alignment()
        page.click('#theme')
        page.wait_for_timeout(120)

        if os.environ.get('PULSO_UPDATE_DOCS') == '1':
            docs = root / 'docs'
            docs.mkdir(exist_ok=True)
            page.set_viewport_size(dict(width=1280, height=860))
            page.evaluate("const b=document.getElementById('banner'); if(b) b.style.display='none';")
            page.screenshot(path=str(docs / 'preview-light.png'))
            page.click('#theme')
            page.wait_for_timeout(260)
            page.screenshot(path=str(docs / 'preview-dark.png'))
            page.click('#nav [data-view="map"]')
            page.wait_for_selector('svg.map.large')
            page.locator('svg.map [data-country="DE"]').click()
            page.wait_for_timeout(120)
            page.screenshot(path=str(docs / 'destinations.png'))
            page.click('#nav [data-view="analysis"]')
            page.wait_for_selector('.donutSvg')
            page.wait_for_timeout(120)
            page.screenshot(path=str(docs / 'analysis.png'))
            page.evaluate("const b=document.getElementById('banner'); if(b) b.style.display='';")
            page.click('#theme')
            page.wait_for_timeout(220)
            page.click('#nav [data-view="home"]')
            page.set_viewport_size(dict(width=1240, height=890))
            page.wait_for_selector('.chart')

        page.click('#period [data-period="week"]')
        page.click('#period [data-period="today"]')
        page.screenshot(path=str(root / 'target' / 'preview.png'))

        for view in ['apps', 'map', 'analysis', 'history', 'alerts', 'files', 'settings', 'home']:
            page.click('#nav [data-view="' + view + '"]')
            page.wait_for_selector('#content section')
            if view == 'apps':
                page.wait_for_selector('.appIcoBrand')
                page.wait_for_selector('.appIcoImg')
                page.fill('table[data-smart-table="appsMain"] [data-col-filter="name"]', 'Cloud Sync')
                page.click('table[data-smart-table="appsMain"] [data-sort-col="rx"]')
                page.screenshot(path=str(root / 'target' / 'apps.png'))
                page.click('[data-app="3"]')
                page.wait_for_selector('#capture')
                page.wait_for_selector('.hexDump')
                page.select_option('#capture', '2')
                page.click('#confirm')
                page.wait_for_selector('#capture')
                page.screenshot(path=str(root / 'target' / 'detail.png'))
            if view == 'map':
                page.locator('svg.map [data-country="DE"]').click()
                page.screenshot(path=str(root / 'target' / 'map.png'))
            if view == 'analysis':
                page.wait_for_selector('.donutSvg')
                page.screenshot(path=str(root / 'target' / 'analysis.png'))
            if view == 'history':
                assert page.locator('#period').is_hidden()
                page.wait_for_selector('.barChart')
                page.screenshot(path=str(root / 'target' / 'history.png'))
            if view == 'alerts':
                assert page.locator('#period').is_hidden()
                page.click('[data-action="restore"]')
                page.click('#cancel')
                page.screenshot(path=str(root / 'target' / 'alerts.png'))
            if view == 'files':
                assert not page.locator('img').count()
                page.click('[data-op="1"]')
            if view == 'settings':
                assert page.locator('#period').is_hidden()
                assert page.locator('#title').inner_text() == 'Settings'
                assert page.locator('.aboutCard h2').inner_text() == 'About Pulse'
                page.wait_for_selector('#langSelect')
                page.select_option('#langSelect', 'es')
                assert page.locator('#title').inner_text() == 'Ajustes'
                assert page.locator('.aboutCard h2').inner_text() == 'Acerca de Pulse'
                page.select_option('#langSelect', 'en')
                assert page.locator('#title').inner_text() == 'Settings'
                page.wait_for_selector('#copyMcp')
                page.wait_for_selector('[data-copy-prompt="chatgpt"]')
                page.wait_for_selector('[data-copy-prompt="claude"]')
                page.wait_for_selector('[data-copy-prompt="antigravity"]')
                page.wait_for_selector('#checkUpdateBtn')
                page.wait_for_selector('#applyUpdateBtn')
                page.click('#checkUpdateBtn')
                page.click('#refreshIntelBtn')
                page.fill('[name="years"]', '3')
                page.click('button[type="submit"]')
                page.screenshot(path=str(root / 'target' / 'settings.png'))

        calls = page.evaluate('window.calls')
        assert any(c.get('period') == 'week' for c in calls), calls
        assert any(c.get('filter') == 'DE' for c in calls), calls
        assert any(c.get('view') == 'analysis' for c in calls), calls
        assert any(c.get('op') == 1 for c in calls), calls
        assert any(c.get('cmd') == 'refresh' for c in calls), calls
        assert any(c.get('cmd') == 'settings' for c in calls), calls

        page.click('#theme')
        page.wait_for_timeout(240)
        page.set_viewport_size(dict(width=780, height=620))
        page.screenshot(path=str(root / 'target' / 'narrow.png'))
        page.set_viewport_size(dict(width=390, height=844))
        page.wait_for_timeout(150)
        nav_box = page.locator('#nav [data-view="apps"]').bounding_box()
        assert nav_box and nav_box['y'] > 700
        page.screenshot(path=str(root / 'target' / 'mobile.png'))
        assert not errors, errors
        assert page.evaluate('document.body.scrollWidth<=innerWidth'), 'Horizontal overflow detected'

        android_fixture = dict(
            version='0.3.0',
            commit='c50e9b3',
            blocked_count=0,
            apps=[
                dict(id=101, name='YouTube', path='com.google.android.youtube', rx=420000000, tx=18000000, mode=0, blocked=0, routes='Directo, Mobile', status='', reason=''),
                dict(id=102, name='WhatsApp', path='com.whatsapp', rx=85000000, tx=24000000, mode=0, blocked=0, routes='Mobile', status='', reason=''),
            ],
            routes=[
                dict(route='Directo', rx=420000000, tx=18000000),
                dict(route='Mobile', rx=85000000, tx=24000000),
            ],
            interfaces=[
                dict(name='Wi-Fi', route='Directo', rx=420000000, tx=18000000),
                dict(name='Mobile Data', route='Mobile', rx=85000000, tx=24000000),
            ],
            countries=[],
            flows=[],
            alerts=[],
            files=[],
            packets=[],
            months=[],
            samples=[dict(ts=now - 1, rx=120000, tx=24000), dict(ts=now, rx=240000, tx=48000)],
            settings=[
                dict(key='platform', value='android'),
                dict(key='needsUsagePerm', value='1'),
                dict(key='vpnActive', value='0'),
                dict(key='sensor', value='Android TrafficStats (boot)'),
                dict(key='fileSensor', value='VpnService · standby'),
                dict(key='riskCount', value='0'),
                dict(key='started', value=str(now - 60)),
            ],
            issues=[],
            disk=0,
            now=now,
            analysis=analysis,
        )
        apage = browser.new_page(viewport=dict(width=390, height=844))
        apage.set_default_timeout(4000)
        aerrors = []
        apage.on('pageerror', lambda e: aerrors.append(str(e)))
        apage.add_init_script(
            "window.PulsoAndroid={call:(id,name,payload)=>{const data="
            + json.dumps(android_fixture)
            + ";const res=name==='app_icons'?{}:data;setTimeout(()=>window.__pulsoResolve(id,true,res),0);}};"
        )
        apage.goto((root / 'ui/index.html').as_uri())
        apage.wait_for_selector('.kpiGrid')
        apage.wait_for_selector('[data-android-cmd="open_usage_settings"]')
        assert 'Monitor unavailable' not in apage.content()
        apage.screenshot(path=str(root / 'target' / 'android-sim.png'))
        assert not aerrors, aerrors
        assert apage.evaluate('document.body.scrollWidth<=innerWidth'), 'Android horizontal overflow detected'

        print('UI OK')
    finally:
        browser.close()
