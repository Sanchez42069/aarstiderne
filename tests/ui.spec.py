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
