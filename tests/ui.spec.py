"""UI smoke tests. Run: python3 -I tests/ui.spec.py [test_name ...]"""
import sys, os, threading, functools, http.server, socketserver, traceback
from playwright.sync_api import sync_playwright, expect

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'app')
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out')
os.makedirs(OUT, exist_ok=True)

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.webmanifest': 'application/manifest+json'}

def serve():
    socketserver.TCPServer.allow_reuse_address = True
    srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, f'http://127.0.0.1:{srv.server_address[1]}/'

TESTS = []
def ui(fn): TESTS.append(fn); return fn

def new_page(browser, base):
    ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True, accept_downloads=True)
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(base)
    return ctx, page, errors

@ui
def test_home_and_login(browser, base):
    ctx, page, errors = new_page(browser, base)
    for t in ['Optælling', 'Etiketgenerator', 'Scanner-login', 'Samlet oversigt']:
        expect(page.get_by_role('link', name=t)).to_be_visible()
    expect(page.get_by_text('0 af 59 rækker')).to_be_visible()
    page.get_by_role('link', name='Scanner-login').click()
    page.get_by_role('button', name='JBK').click()
    num = page.get_by_label('Nummer')
    num.fill('7')
    expect(page.locator('#user-code-text')).to_have_text('JBK7')
    page.get_by_role('button', name='SCAN').click()
    expect(page.locator('#user-code-text')).to_have_text('SCAN07')
    page.get_by_role('button', name='JBK').click()
    expect(page.locator('#pass-code-text')).to_have_text('0000')
    assert page.locator('.barcode svg').count() == 2
    num.press_sequentially('a9')
    assert num.input_value() == '79', num.input_value()
    expect(page.locator('#user-code-text')).to_have_text('JBK79')
    num.press_sequentially('5')
    assert num.input_value() == '79'
    num.fill('')
    expect(page.locator('#user-code-text')).not_to_have_text('JBK')
    assert page.locator('.barcode svg').count() == 1
    num.fill('7')
    page.screenshot(path=os.path.join(OUT, 'login.png'))
    page.reload()
    expect(page.locator('#user-code-text')).to_have_text('JBK7')
    assert not errors, errors
    ctx.close()

@ui
def test_counting_flow(browser, base):
    ctx, page, errors = new_page(browser, base)
    page.get_by_role('link', name='Optælling').click()
    expect(page.get_by_role('link', name='Gang 08 · Ulige')).to_be_visible()
    page.get_by_role('link', name='Gang 08 · Ulige').click()
    page.get_by_role('link', name='08-01 til 08-09').click()
    expect(page.locator('.sign')).to_contain_text('08-01')
    expect(page.get_by_text('Række 1 af 5')).to_be_visible()
    eps_minus = page.get_by_role('button', name='Træk én fra EPS-kasse')
    eps_plus = page.get_by_role('button', name='Læg én til EPS-kasse')
    eps_val = page.get_by_role('button', name='EPS-kasse antal')
    eps_minus.click()
    expect(eps_val).to_have_text('–')
    for _ in range(3): eps_plus.click()
    expect(eps_val).to_have_text('3')
    page.get_by_role('button', name='Færdig, næste').click()
    expect(page.get_by_text('Række 2 af 5')).to_be_visible()
    page.screenshot(path=os.path.join(OUT, 'row.png'))
    # type a value directly
    page.get_by_role('button', name='EUR-palle (1/1) antal').click()
    inp = page.get_by_label('Antal EUR-palle (1/1)')
    inp.fill('1200'); inp.press('Enter')
    expect(page.get_by_role('button', name='EUR-palle (1/1) antal')).to_have_text('1200')
    page.goto(base + '#/')
    expect(page.get_by_text('1 af 59 rækker')).to_be_visible()
    # crates
    page.goto(base + '#/count/crates')
    page.get_by_label('Stor trækasser').fill('2')
    page.get_by_label('Lille EUR-paller').fill('1')
    page.goto(base + '#/summary')
    expect(page.locator('[data-total="eps"]')).to_have_text('3')
    expect(page.locator('[data-total="stor"]')).to_have_text('2')
    expect(page.locator('[data-total="eur"]')).to_have_text('1.201')
    expect(page.locator('[data-total="halfeur"]')).to_have_text('–')
    expect(page.locator('[data-check="over1000"]')).to_have_text('1')
    page.get_by_label('Håndfilm 45 cm Måltid').fill('4')
    page.screenshot(path=os.path.join(OUT, 'summary.png'), full_page=True)
    with page.expect_download() as dl:
        page.get_by_role('button', name='Eksportér (CSV)').click()
    content = open(dl.value.path(), encoding='utf-8').read()
    assert content.startswith('\ufeffEmballagetype;'), content[:40]
    assert 'EPS-kasse;191003;3' in content
    assert 'Håndfilm 45 cm Måltid;196004;4' in content
    page.on('dialog', lambda d: d.accept())
    page.get_by_role('button', name='Nulstil optælling').click()
    expect(page.locator('[data-total="eps"]')).to_have_text('–')
    assert not errors, errors
    ctx.close()

@ui
def test_no_stray_null_text(browser, base):
    ctx, page, errors = new_page(browser, base)
    for h in ['#/count/g08u/0', '#/summary', '#/count', '#/count/g08u', '#/count/crates', '#/login', '#/label', '#/drinks']:
        page.goto(base + h); page.wait_for_timeout(150)
        txt = page.locator('main').inner_text()
        assert 'null' not in txt and 'undefined' not in txt and 'object HTML' not in txt, (h, txt[-80:])
    ctx.close()

@ui
def test_label_and_drinks(browser, base):
    import datetime
    ctx, page, errors = new_page(browser, base)
    page.on('dialog', lambda d: d.accept())
    page.get_by_role('link', name='Etiketgenerator').click()
    lab = page.locator('.label')
    expect(lab).to_contain_text('K532')
    expect(lab).to_contain_text('Pink grapefrugtsaft 50 cl')
    page.get_by_label('Drikkevare').select_option(label='Appelsinjuice 750 ml – K745')
    page.get_by_label('Lokation').select_option('A_AARHUS')
    today = datetime.date.today().strftime('%d-%m-%Y')
    expect(lab).to_contain_text('K745')
    expect(lab).to_contain_text(today)
    expect(lab).to_contain_text('A_AARHUS')
    assert lab.locator('svg').count() == 1
    aria = lab.locator('svg').get_attribute('aria-label')
    assert '70260066K745' in aria, aria
    page.screenshot(path=os.path.join(OUT, 'label.png'))
    lb = lab.bounding_box(); ft = lab.locator('.lb-foot').bounding_box()
    assert ft['y'] + ft['height'] <= lb['y'] + lb['height'] + 0.5, ('footer clipped', ft, lb)
    with page.expect_download() as dl:
        page.get_by_role('button', name='Del som billede').click()
    assert dl.value.suggested_filename == 'etiket-K745.png'
    assert open(dl.value.path(), 'rb').read(8) == b'\x89PNG\r\n\x1a\n'
    page.get_by_role('link', name='Rediger drikkeliste').click()
    page.get_by_label('Navn').fill('Test, æble')
    page.get_by_label('K-kode').fill('æ')
    page.get_by_role('button', name='Tilføj').click()
    expect(page.get_by_text('Kun bogstaver og tal')).to_be_visible()
    page.get_by_label('K-kode').fill('k999')
    page.get_by_role('button', name='Tilføj').click()
    expect(page.get_by_text('Test, æble')).to_be_visible()
    # delete the selected drink (K745) -> label falls back to first
    page.get_by_role('button', name='Slet Appelsinjuice 750 ml').click()
    page.goto(base + '#/label')
    page.get_by_label('Drikkevare').select_option(label='Test, æble – K999')
    expect(page.locator('.label')).to_contain_text('K999')
    page.goto(base + '#/drinks')
    page.get_by_role('button', name='Slet Test, æble').click()
    page.goto(base + '#/label')
    expect(page.locator('.label')).to_contain_text('K532')
    assert not errors, errors
    ctx.close()

@ui
def test_label_prints_one_page(browser, base):
    import pypdf
    ctx, page, errors = new_page(browser, base)
    for w, hh in [(100, 50), (60, 40)]:
        page.goto(base + '#/label')
        if not page.get_by_label('Bredde, mm').is_visible(): page.locator('summary').click()
        page.get_by_label('Bredde, mm').fill(str(w)); page.get_by_label('Bredde, mm').dispatch_event('change')
        page.get_by_label('Højde, mm').fill(str(hh)); page.get_by_label('Højde, mm').dispatch_event('change')
        page.emulate_media(media='print')
        path = os.path.join(OUT, f'label-{w}x{hh}.pdf')
        page.pdf(path=path, prefer_css_page_size=True, print_background=True)
        page.emulate_media(media='screen')
        r = pypdf.PdfReader(path)
        size = [round(float(x) / 72 * 25.4) for x in r.pages[0].mediabox[2:]]
        assert len(r.pages) == 1 and size == [w, hh], (len(r.pages), size)
        assert 'A_BARRIT' in r.pages[0].extract_text()
    ctx.close()

@ui
def test_offline(browser, base):
    ctx, page, errors = new_page(browser, base)
    ok = page.evaluate("Promise.race([navigator.serviceWorker.ready.then(()=>true), new Promise(r=>setTimeout(()=>r(false),5000))])")
    assert ok, 'service worker never became ready'
    page.reload()
    assert page.evaluate("navigator.serviceWorker.controller !== null"), 'page not controlled by service worker'
    ctx.set_offline(True)
    for h in ['#/', '#/count/g10l/3', '#/label', '#/login', '#/summary']:
        page.goto(base + h)
        expect(page.locator('main h1, main .sign, main .cards').first).to_be_visible()
    m = page.evaluate("fetch('manifest.webmanifest').then(r=>r.json())")
    assert m['display'] == 'standalone' and any(i['sizes'] == '512x512' for i in m['icons'])
    assert page.locator('link[rel=apple-touch-icon]').count() == 1
    ctx.close()

@ui
def test_typed_value_saved_without_blur(browser, base):
    ctx, page, errors = new_page(browser, base)
    page.goto(base + '#/count/g08u/0')
    page.get_by_role('button', name='EPS-kasse antal').click()
    page.get_by_label('Antal EPS-kasse').press_sequentially('9')
    page.reload()
    expect(page.get_by_role('button', name='EPS-kasse antal')).to_have_text('9')
    ctx.close()

@ui
def test_tap_after_typing_is_not_lost(browser, base):
    ctx, page, errors = new_page(browser, base)
    page.goto(base + '#/count/g08u/0')
    page.get_by_role('button', name='EPS-kasse antal').click()
    page.get_by_label('Antal EPS-kasse').press_sequentially('7')
    page.get_by_role('button', name='Læg én til EUR-palle (1/1)').tap()
    expect(page.get_by_role('button', name='EUR-palle (1/1) antal')).to_have_text('1')
    expect(page.get_by_role('button', name='EPS-kasse antal')).to_have_text('7')
    page.get_by_role('button', name='½ EUR-palle antal').click()
    page.get_by_label('Antal ½ EUR-palle').press_sequentially('2')
    page.get_by_role('button', name='Færdig, næste').tap()
    expect(page.get_by_text('Række 2 af 5')).to_be_visible()
    page.goto(base + '#/count/g08u/0')
    expect(page.get_by_role('button', name='½ EUR-palle antal')).to_have_text('2')
    expect(page.locator('.tag-done')).to_be_visible()
    ctx.close()

@ui
def test_damaged_storage_never_blank(browser, base):
    ctx, page, errors = new_page(browser, base)
    page.evaluate("""localStorage.setItem('lager-app', JSON.stringify({v:1,counts:{g08u:{0:{done:true}}},drinks:[{name:'X',kcode:'K\u00f8'}],login:{prefix:'SCAN',num:'1',pass:'p\u00f8l'}}))""")
    for h in ['#/summary', '#/count/g08u/0', '#/label', '#/login', '#/count/g08u']:
        page.goto(base + h); page.reload()
        expect(page.locator('main h1, main .sign').first).to_be_visible()
    assert not errors, errors
    ctx.close()

@ui
def test_counter_buttons_do_not_zoom(browser, base):
    ctx, page, errors = new_page(browser, base)
    page.goto(base + '#/count/g08u/0')
    ta = page.locator('.step').first.evaluate("e => getComputedStyle(e).touchAction")
    assert ta == 'manipulation', ta
    ctx.close()

@ui
def test_brand_is_aarstiderne_lager(browser, base):
    ctx, page, errors = new_page(browser, base)
    assert page.title() == 'Aarstiderne Lager', page.title()
    expect(page.locator('.brand')).to_have_text('Aarstiderne Lager')
    expect(page.get_by_text('Hal 1 · 0 af 59 rækker')).to_be_visible()
    m = page.evaluate("fetch('manifest.webmanifest').then(r=>r.json())")
    assert m['name'] == 'Aarstiderne Lager' and m['short_name'] == 'Lager', m
    assert page.locator('meta[name=apple-mobile-web-app-title]').get_attribute('content') == 'Lager'
    assert 'JBK' not in page.content()
    page.screenshot(path=os.path.join(OUT, 'home.png'))
    ctx.close()

@ui
def test_update_applies_without_manual_steps(browser, base):
    import shutil, tempfile, re
    tmp = tempfile.mkdtemp()
    shutil.copytree(ROOT, tmp, dirs_exist_ok=True)
    socketserver.TCPServer.allow_reuse_address = True
    srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=tmp))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{srv.server_address[1]}/'
    try:
        ctx, page, errors = new_page(browser, url)
        page.evaluate("navigator.serviceWorker.ready.then(()=>1)")
        page.reload()
        assert page.evaluate("!!navigator.serviceWorker.controller")
        # publish a new version
        idx = os.path.join(tmp, 'index.html'); sw = os.path.join(tmp, 'sw.js')
        html = open(idx).read().replace('<title>Aarstiderne Lager</title>', '<title>Ny version</title>')
        swsrc = re.sub(r"const VERSION = '[^']+';", "const VERSION = 'test-next';", open(sw).read())
        open(idx, 'w').write(html)
        open(sw, 'w').write(swsrc)
        page.reload()   # old SW serves old page, finds update, reloads itself
        page.wait_for_function("document.title === 'Ny version'", timeout=15000)
        ctx.close()
    finally:
        srv.shutdown(); shutil.rmtree(tmp, ignore_errors=True)

def main(names):
    srv, base = serve()
    failed = 0
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for fn in TESTS:
            if names and fn.__name__ not in names: continue
            try:
                fn(browser, base); print('ok  ', fn.__name__)
            except Exception:
                failed += 1; print('FAIL', fn.__name__); traceback.print_exc(limit=3)
        browser.close()
    srv.shutdown()
    print(f'# pass {len([t for t in TESTS if not names or t.__name__ in names]) - failed}  fail {failed}')
    sys.exit(1 if failed else 0)

if __name__ == '__main__':
    main(sys.argv[1:])
