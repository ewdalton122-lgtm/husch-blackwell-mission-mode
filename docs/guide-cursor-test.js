async page => {
  const U = 'http://localhost:4175/husch-blackwell-mission-mode/';
  const out = [];
  const shot = (n) => page.screenshot({ path: `/workspace/Atlas/hb-mission/qa/g${n}.png` });
  await page.setViewportSize({ width: 1600, height: 1000 });
  await page.goto(U); await page.reload(); await page.waitForTimeout(1200);
  // enter via the hero CTA, catch the transition mid-flight
  await page.getByRole('button', { name: /Enter the sandbox/ }).nth(1).click();
  await page.waitForTimeout(450); await shot(1);
  await page.waitForTimeout(1400); out.push('after enter: ' + page.url().split('#')[1]); await shot(2);
  // take me there from the mission card: goal = open Setup -> should point at the gear
  await page.locator('.mm-mission .ft button', { hasText: 'Take me there' }).click();
  await page.waitForTimeout(1600); await shot(3);
  out.push('spot on: ' + await page.evaluate(() => { const s = document.querySelector('.mm-spot'); const t = document.querySelector('.mm-guide-tip'); return (s ? 'spot ' : 'NO SPOT ') + (t ? t.textContent : ''); }));
  // user clicks the highlighted gear -> guide continues to "Setup" item
  await page.locator('[data-guide="gear"]').click(); await page.waitForTimeout(1900); await shot(4);
  out.push('step 2: ' + await page.evaluate(() => document.querySelector('.mm-guide-tip')?.textContent || 'none'));
  await page.locator('[data-guide="gear-setup"]').click(); await page.waitForTimeout(1900); await shot(5);
  out.push('after setup: ' + page.url().split('#')[1] + ' | tip: ' + await page.evaluate(() => document.querySelector('.mm-guide-tip')?.textContent || 'none'));
  // overview button back to landing, then resume
  await page.locator('[data-guide="overview"]').click(); await page.waitForTimeout(900);
  out.push('overview: ' + page.url().split('#')[1] + ' | resume btn: ' + await page.getByRole('button', { name: /Resume/ }).count());
  await page.getByRole('button', { name: /Resume/ }).first().click(); await page.waitForTimeout(1800);
  out.push('resumed to: ' + page.url().split('#')[1]);
  return out.join('\n');
}
