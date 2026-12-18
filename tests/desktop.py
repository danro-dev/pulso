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
        ('Navegador', 5300000000, 260000000, 'VPN'),
        ('Reproductor', 2800000000, 130000000, 'Directo'),
        ('Nube', 1600000000, 1300000000, 'VPN'),
        ('Correo', 330000000, 48000000, 'Directo'),
    ])
]
sample = dict(
    ts=now, ip='203.0.113.42', name='Nube', app=3, pid=4812,
    service='Sincronización', port=443, proto='TCP', route='VPN',
    country='DE', rx=13000, tx=82000, local='192.168.0.40', src=55672,
)
fixture = dict(
    apps=apps,
    interfaces=[dict(name='wg0', route='VPN', rx=6900000000, tx=1560000000)],
    routes=[
        dict(route=k, rx=sum(r['rx'] for r in apps if r['routes'] == k), tx=sum(r['tx'] for r in apps if r['routes'] == k))
        for k in ['VPN', 'Directo']
    ],
    settings=[
        dict(key='sensor', value='Demo · Datos ficticios'),
        dict(key='fileSensor', value='fanotify · cobertura activa'),
        dict(key='riskCount', value='1234'),
        dict(key='started', value=str(now - 3600)),
    ],
    issues=[],
    disk=410000000,
    now=now,
    flows=[sample],
    packets=[dict(ts=now, ip='203.0.113.42', bytes=64, preview='450000401a2b40004006b1e6c0a80028cb00712ad96801bb')],
    files=[dict(ts=now, op=1, app=3, name='Nube', pid=4812, path='ejemplo/<img onerror=alert(1)>.pdf')],
    alerts=[dict(sample, id=15, action='Bloqueo simulado', blocked=1, path='/demo/Nube', source='Lista de prueba', bytes=0, until=0)],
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
            "window.calls=[];window.__TAURI__={core:{invoke:async(name,{request})=>{window.calls.push(request);window.last=request;return "
            + json.dumps(fixture)
            + "}}}"
        )
        page.goto((root / 'ui/index.html').as_uri())
        page.wait_for_selector('.chart')
        page.wait_for_selector('.kpiGrid')

        if os.environ.get('PULSO_UPDATE_DOCS') == '1':
            docs = root / 'docs'
            docs.mkdir(exist_ok=True)
            page.set_viewport_size(dict(width=1280, height=860))
            page.screenshot(path=str(docs / 'preview-light.png'))
            page.click('#theme')
            page.screenshot(path=str(docs / 'preview-dark.png'))
            page.click('#nav [data-view="map"]')
            page.wait_for_selector('svg.map.large')
            page.locator('svg.map [data-country="DE"]').click()
            page.screenshot(path=str(docs / 'destinations.png'))
            page.click('#theme')
            page.click('#nav [data-view="home"]')
            page.set_viewport_size(dict(width=1240, height=890))
            page.wait_for_selector('.chart')

        page.click('#period [data-period="week"]')
        page.click('#period [data-period="today"]')
        page.screenshot(path=str(root / 'target' / 'preview.png'))

        for view in ['apps', 'map', 'history', 'alerts', 'files', 'settings', 'home']:
            page.click('#nav [data-view="' + view + '"]')
            page.wait_for_selector('#content section')
            if view == 'apps':
                page.fill('#search', 'Nube')
                page.select_option('#appSort', 'rx')
                page.click('[data-appfilter="vpn"]')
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
                page.wait_for_selector('#copyMcp')
                page.click('#refreshIntelBtn')
                page.fill('[name="years"]', '3')
                page.click('button[type="submit"]')
                page.screenshot(path=str(root / 'target' / 'settings.png'))

        calls = page.evaluate('window.calls')
        assert any(c.get('period') == 'week' for c in calls), calls
        assert any(c.get('filter') == 'DE' for c in calls), calls
        assert any(c.get('op') == 1 for c in calls), calls
        assert any(c.get('cmd') == 'refresh' for c in calls), calls
        assert any(c.get('cmd') == 'settings' for c in calls), calls

        page.click('#theme')
        page.set_viewport_size(dict(width=780, height=620))
        page.screenshot(path=str(root / 'target' / 'narrow.png'))
        assert not errors, errors
        assert page.evaluate('document.body.scrollWidth<=innerWidth'), 'Horizontal overflow detected'
        print('UI OK')
    finally:
        browser.close()
