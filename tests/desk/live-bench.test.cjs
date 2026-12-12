/* Opt-in, destructive smoke test: use ONLY a disposable bench and test user. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const enabled = process.env.BT_TEST_DISPOSABLE === '1';
test('v16 live bench: theme preview, font, personal list width and locale', { skip: !enabled, timeout: 90000 }, async () => {
  const base = process.env.BT_TEST_BASE_URL;
  const user = process.env.BT_TEST_USER;
  const password = process.env.BT_TEST_PASSWORD;
  const executablePath = process.env.CHROMIUM_PATH || '/usr/bin/chromium';
  if (!base || !user || !password) throw Error('Set BT_TEST_BASE_URL, BT_TEST_USER and BT_TEST_PASSWORD');
  const browser = await chromium.launch({ executablePath, headless: true, args: ['--no-sandbox','--disable-dev-shm-usage'] });
  const page = await browser.newPage({viewport:{width:1440,height:900}});
  const name = `BT Smoke ${Date.now()}`;
  try {
    await page.goto(`${base}/login`);
    await page.locator('#login_email').fill(user);
    await page.locator('#login_password').fill(password);
    await page.locator('.form-login button[type="submit"]').click();
    await page.waitForFunction(() => !!window.frappe?.business_theme, null, {timeout:30000});
    await page.waitForTimeout(2500);
    await page.evaluate(async name => {
      await frappe.xcall('frappe.client.insert', {doc:{doctype:'Workspace Theme',theme_name:name,is_default:1,primary_color:'#176b68',sidebar_style:'Floating',sidebar_density:'Comfortable',font_family:'Cairo',font_scale:'Large'}});
      await frappe.business_theme.refresh_active();
    }, name);
    assert.equal(await page.evaluate(() => document.body.dataset.btSidebar), 'Floating');
    for (const [style,density] of [['Minimal','Comfortable'],['Glassmorphism','Compact'],['Floating','Spacious'],['Expanded','Comfortable']]) {
      const result = await page.evaluate(async ({style,density}) => {
        await frappe.business_theme.preview({primary_color:'#3254a1',sidebar_style:style,sidebar_density:density,font_family:'System'});
        return [document.body.dataset.btSidebar, !!document.querySelector('.bt-preview-bar')];
      }, {style,density});
      assert.deepEqual(result, [style,true]);
    }
    await page.evaluate(() => frappe.business_theme.end_preview());
    assert.equal(await page.evaluate(() => document.body.dataset.btSidebar), 'Floating');
    await page.evaluate(() => frappe.set_route('List','User'));
    await page.waitForTimeout(2500);
    await page.evaluate(() => document.querySelectorAll('.modal.show .btn-modal-close').forEach(e=>e.click()));
    const handle = page.locator('.bt-column-resize').first();
    await handle.waitFor({state:'visible',timeout:15000});
    await handle.focus();
    const before = Number(await handle.getAttribute('aria-valuenow'));
    await page.keyboard.press('ArrowRight');
    assert.equal(Number(await handle.getAttribute('aria-valuenow')), before+10);
    const resized = Number(await handle.getAttribute('aria-valuenow'));
    await page.reload();
    await page.waitForFunction(() => !!window.frappe?.business_theme_list, null, {timeout:30000});
    const restoredHandle = page.locator('.bt-column-resize').first();
    await restoredHandle.waitFor({state:'visible',timeout:15000});
    await restoredHandle.focus();
    assert.equal(Number(await restoredHandle.getAttribute('aria-valuenow')), resized);
    await page.keyboard.press('Home');
    await restoredHandle.focus();
    const dragBefore = Number(await restoredHandle.getAttribute('aria-valuenow'));
    const box = await restoredHandle.boundingBox();
    await page.mouse.move(box.x + box.width/2, box.y + box.height/2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width/2 + 30, box.y + box.height/2, {steps:4});
    await page.mouse.up();
    assert.equal(Number(await restoredHandle.getAttribute('aria-valuenow')), dragBefore + 30);
    await restoredHandle.dblclick();
    const storage = await page.evaluate(() => Object.values(localStorage).filter((_,i)=>localStorage.key(i)?.includes('business_theme:v16')));
    assert(storage.length > 0);
    await page.evaluate(name => frappe.set_route('Form','Workspace Theme',name), name);
    await page.waitForTimeout(1500);
    assert((await page.locator('body').innerText()).includes('Choose Preset'));
    await page.getByRole('button', {name:'Choose Preset'}).click();
    const dialog = page.locator('.modal.show').last();
    await dialog.locator('select').selectOption({label:'Ocean'});
    await dialog.getByRole('button', {name:'Preview', exact:true}).click();
    await page.waitForFunction(() => document.body.dataset.btSidebar === 'Floating' && !!document.querySelector('.bt-preview-bar'));
    await page.evaluate(async () => { frappe.business_theme.end_preview(); await cur_frm.reload_doc(); });
    await page.evaluate(() => frappe.ui.set_theme('dark')); 
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark');
    await page.evaluate(() => frappe.ui.set_theme('light'));
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'light');
    await page.evaluate(() => frappe.business_theme.switch_language());
    await page.waitForFunction(() => document.documentElement.dir === 'rtl', null, {timeout:20000});
    await page.waitForFunction(() => !!frappe?.business_theme, null, {timeout:20000});
    await page.evaluate(() => frappe.set_route('List','User'));
    await page.waitForTimeout(2000);
    const rtlHandle = page.locator('.bt-column-resize').first();
    await rtlHandle.waitFor({state:'visible',timeout:15000});
    await rtlHandle.focus();
    const rtlBefore = Number(await rtlHandle.getAttribute('aria-valuenow'));
    await page.keyboard.press('ArrowRight');
    assert.equal(Number(await rtlHandle.getAttribute('aria-valuenow')), Math.max(80, rtlBefore-10));
    await page.evaluate(() => frappe.business_theme.switch_language());
    await page.waitForFunction(() => document.documentElement.dir === 'ltr', null, {timeout:20000});
  } finally {
    if (!page.isClosed()) {
      await page.evaluate(async name => {
        try { await frappe.xcall('frappe.client.delete',{doctype:'Workspace Theme',name}); } catch (_) {}
      }, name).catch(() => {});
    }
    await browser.close();
  }
});
