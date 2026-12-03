async page => {
  const U = 'http://localhost:4175/husch-blackwell-mission-mode/';
  await page.setViewportSize({ width: 1600, height: 1000 });
  await page.goto(U); await page.reload(); await page.waitForTimeout(1000);
  await page.getByRole('button', { name: /Enter the sandbox/ }).nth(1).click(); await page.waitForTimeout(1600);
  const cuts = await (await page.request.get(U + 'assets/../src/data/cutscenes.json').catch(() => null))?.json?.().catch(() => null);
  const out = [];
  for (const id of ['appbuilder', 'stage', 'report']) {
    await page.evaluate((x) => { location.hash = '/cut/' + x; }, id); await page.waitForTimeout(1500);
    let fails = 0, n = 0;
    for (let guard = 0; guard < 40; guard++) {
      const txt = await page.locator('.mm-cut .bar').innerText().catch(() => '');
      if (/Saved/.test(await page.locator('.mm-cut').innerText().catch(() => 'Saved'))) break;
      const m = txt.match(/Step (\d+) of (\d+)/); if (!m) break;
      const step = +m[1];
      const hot = page.locator('.mm-hot').first();
      const isScroll = (await hot.count()) === 0;
      if (isScroll) { await page.mouse.wheel(0, 300); await page.waitForTimeout(700); n++; continue; }
      const b = await hot.boundingBox();
      const cx = b.x + b.width / 2, cy = b.y + b.height / 2;
      await page.mouse.click(cx, cy); await page.waitForTimeout(450);
      if (await page.locator('.mm-typer').count()) {           // typing step: type the expected value
        const ph = await page.locator('.mm-typer input').getAttribute('placeholder');
        await page.locator('.mm-typer input').fill(ph.replace(/^Type: /, '')); await page.keyboard.press('Enter'); await page.waitForTimeout(500);
      } else {
        const t2 = await page.locator('.mm-cut .bar').innerText().catch(() => '');
        const still = (t2.match(/Step (\d+) of/) || [])[1];
        if (+still === step) {                                   // drag step: a real press-move-release onto the drop zone
          const tgt = page.locator('.mm-hot').last();
          if ((await page.locator('.mm-hot').count()) > 1) {
            const tb = await tgt.boundingBox();
            await page.mouse.move(cx, cy); await page.mouse.down();
            await page.mouse.move((cx + tb.x + tb.width / 2) / 2, (cy + tb.y + tb.height / 2) / 2, { steps: 8 });
            await page.mouse.move(tb.x + tb.width / 2, tb.y + tb.height / 2, { steps: 8 }); await page.mouse.up(); await page.waitForTimeout(500);
          }
        }
      }
      const t3 = await page.locator('.mm-cut .bar').innerText().catch(() => '');
      const now = (t3.match(/Step (\d+) of/) || [])[1];
      const savedNow = /Saved/.test(await page.locator('.mm-cut').innerText().catch(() => 'Saved'));
      if (!savedNow && +now === step) { fails++; out.push(`${id} step ${step}: did NOT advance`); await page.getByRole('button', { name: 'Do this step for me' }).click(); await page.waitForTimeout(450); }
      n++;
    }
    out.push(`${id}: ${n} steps clicked at hotspot centre, ${fails} failures`);
    await page.waitForTimeout(2600);
  }
  return out.join('\n');
}
