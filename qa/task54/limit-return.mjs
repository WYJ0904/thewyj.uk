import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { openFixture } from '../task37/fixture.mjs';

const fixture = await openFixture(process.cwd());
const browser = await chromium.launch({ channel:process.env.CHROME_CHANNEL || 'chrome' });
try {
  const page = await browser.newPage({ serviceWorkers:'block', locale:'zh-CN' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => { globalThis.__WYJ_TEST_MODE__ = true; });
  await page.goto(fixture.origin+'/login');
  await page.fill('#usernameInput','aeris37b');
  await page.fill('#secretInput',fixture.password);
  await page.click('#loginSubmitBtn');
  await page.locator('#authHomeLauncher').waitFor();
  await page.goto(fixture.origin+'/language/english');
  await page.locator('#setupView.active').waitFor();
  await page.waitForFunction(() => !document.querySelector('#entryScreen') && currentProject === 'english');
  const words = 'apple book cat dog earth flower green house idea juice kite light music night orange paper'.split(' ').join('\n');
  const modal = page.locator('#membershipModal');
  const close = page.locator('[data-close-modal="membershipModal"]').first();
  const input = page.locator('#wordInput');
  const verifyReturn = async () => {
    await close.evaluate(el => el.click());
    await page.waitForFunction(() => location.pathname === '/language/english' &&
      currentProject === 'english' && !state.busy &&
      document.querySelector('#membershipModal').classList.contains('hidden') &&
      document.querySelector('#setupView.active')?.getClientRects().length > 0, null, {timeout:8000});
    assert.equal(await input.inputValue(),words);
  };
  await input.fill(words);
  await modal.waitFor();
  assert.equal(new URL(page.url()).pathname,'/recharge');
  assert.match(await page.locator('#wordLimitHint').textContent(),/15/);
  // Late UI updates can still refresh word stats while the study view is hidden.
  await input.dispatchEvent('input');
  await verifyReturn();

  const denied = page.waitForResponse(r => r.url() === fixture.origin+'/api/quiz/start');
  await page.click('#startBtn');
  const response = await denied;
  assert.equal(response.status(),403);
  assert.equal((await response.json()).code,'membership_required');
  await modal.waitFor();
  await page.waitForFunction(() => /15|上限|会员/.test(document.querySelector('#rechargeMessage').textContent));
  await page.evaluate(() => renderWrongBook());
  await verifyReturn();
  assert.equal(await page.evaluate(() => state.roundActive),false);
  assert.deepEqual(errors,[]);
  console.log('PASS free 16-word prompt, hidden input and review refresh, server denial, two returns, draft retained');
} finally {
  await browser.close();
  await fixture.close();
}
