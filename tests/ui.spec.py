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
    for h in ['#/count/g08u/0', '#/summary', '#/count', '#/count/g08u', '#/count/crates', '#/login']:
        page.goto(base + h); page.wait_for_timeout(150)
        txt = page.locator('main').inner_text()
        assert 'null' not in txt and 'undefined' not in txt and 'object HTML' not in txt, (h, txt[-80:])
    ctx.close()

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
