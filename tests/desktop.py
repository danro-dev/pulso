"""Smoke test the actual static UI with an isolated, synthetic Tauri IPC fixture."""
from pathlib import Path
import math, time, json, os
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parent.parent
now = int(time.time())
apps = [dict(id=i+1, name=name, path='/demo/'+name,rx=rx, tx=tx, mode=i%3,
             blocked=int(i==2),routes=route, status='', reason='')
        for i,(name,rx,tx,route) in enumerate([
            ('Navegador',5300000000,260000000,'VPN'),
            ('Reproductor',2800000000,130000000,'Directo'),
            ('Nube',1600000000,1300000000,'VPN'),
            ('Correo',330000000,48000000,'Directo')])]
sample=dict(ts=now,ip='203.0.113.42',name='Nube',app=3,pid=4812,service='Sincronización',port=443,proto='TCP',route='VPN',country='DE',rx=13000,tx=82000,local='192.168.0.40',src=55672)
fixture=dict(apps=apps, interfaces=[dict(name='wg0',route='VPN',rx=6900000000,tx=1560000000)],
 routes=[dict(route=k,rx=sum(r['rx'] for r in apps if r['routes']==k),tx=sum(r['tx'] for r in apps if r['routes']==k)) for k in ['VPN','Directo']],
 settings=[dict(key='sensor',value='Demo · Datos ficticios'),dict(key='riskCount',value='1234')],
 issues=[],disk=410000000, now=now,flows=[sample],packets=[],
 files=[dict(ts=now,op=1,app=3,name='Nube',pid=4812,path='ejemplo/<img onerror=alert(1)>.pdf')],
 alerts=[dict(sample,id=15,action='Bloqueo simulado',blocked=1,path='/demo/Nube',source='Lista de prueba',bytes=0)],
 countries=[dict(country=c,rx=n*10000000,tx=n*340000) for c,n in [('US',500),('DE',320),('BR',150),('JP',31)]],
 months=[dict(month=f'2026-{i:02}',rx=v*10**9,tx=v*10**8) for i,v in enumerate([21,58,37,135,17],1)],
 samples=[dict(ts=now-59+i,rx=int((29+13*math.sin(i/6)+6*math.cos(i*.8)+3*math.sin(i*1.6))*1e5),tx=int((9+6*math.cos(i/4)+2*math.sin(i*1.3))*1e5)) for i in range(60)])
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel="msedge" if os.name=="nt" else None)
    page=browser.new_page(viewport=dict(width=1240,height=890))
    page.set_default_timeout(3500)
    errors=[]
    page.on("pageerror",lambda e: errors.append(str(e)))
    page.add_init_script("window.__TAURI__={core:{invoke:async(name,{request})=>{window.last=request;return "+json.dumps(fixture)+"}}}")
    page.goto((root/'ui/index.html').as_uri())
    page.wait_for_selector('.chart')
    page.screenshot(path=str(root/'target'/'preview.png'))
    for view in ['apps','map','history','alerts','files','settings','home']:
        page.click('#nav [data-view="'+view+'"]')
        page.wait_for_selector('#content section')
        if view=='apps':
            page.click('[data-app="3"]')
            page.select_option('#capture','2')
            page.click('#confirm')
            page.wait_for_selector('#capture')
        if view=='alerts':
            page.click('[data-action="restore"]')
            page.click('#cancel')
        if view=='files':
            assert not page.locator('img').count()
        if view=='settings':
            page.fill('[name="years"]','3')
            page.click('button[type="submit"]')
    page.click('#theme')
    page.set_viewport_size(dict(width=780,height=620))
    page.screenshot(path=str(root/'target'/'narrow.png'))
    assert not errors,errors
    assert page.evaluate('document.body.scrollWidth<=innerWidth')
    print('UI OK')
