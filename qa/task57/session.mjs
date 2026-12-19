import assert from 'node:assert/strict';
import { openFixture } from '../task37/fixture.mjs';

export async function session(browser, fixture, user, locale = 'zh-CN') {
  const ctx = await browser.newContext({ serviceWorkers:'block', locale });
  try {
    const page = await ctx.newPage();
    await page.goto(fixture.origin + '/login');
    await page.fill('#usernameInput',user);
    await page.fill('#secretInput',fixture.password);
    await page.click('#loginSubmitBtn');
    await page.locator('#dashboardGreeting').filter({ hasText:user }).waitFor();
    await page.waitForFunction(() => !document.body.classList.contains('auth-transition-active'));
    if (await page.locator('html').getAttribute('lang') !== locale) {
      const saved = page.waitForResponse(r => r.url().endsWith('/api/account/display-language') && r.request().method()==='POST');
      await page.locator('select.display-language').first().evaluate((el,value) => {
        el.value=value;
        el.dispatchEvent(new Event('change',{bubbles:true}));
      },locale);
      assert.ok((await saved).ok());
    }
    return await ctx.storageState({indexedDB:true});
  } finally { await ctx.close(); }
}
export { openFixture };
