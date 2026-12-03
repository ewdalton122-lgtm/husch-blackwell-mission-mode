// Full playthrough: all four missions, happy path, using the sandbox's own controls.
const U = 'http://localhost:4175/husch-blackwell-mission-mode/';
async page => {
  const out = [];
  const mc = async () => (await page.locator('.mm-mission').innerText()).replace(/\n+/g, ' | ').slice(0, 140);
  const hash = async (h) => { await page.evaluate((x) => { location.hash = x; }, h); await page.waitForTimeout(900); };
  const runCut = async (id, max = 34) => {
    await hash('/cut/' + id); await page.waitForTimeout(1200);
    for (let i = 0; i < max; i++) {
      if (/Saved/.test(await page.locator('.mm-cut').innerText())) break;
      await page.getByRole('button', { name: 'Do this step for me' }).click(); await page.waitForTimeout(420);
    }
    await page.waitForTimeout(2600);
  };
  await page.goto(U); await page.reload(); await page.waitForTimeout(1200);
  await page.getByRole('button', { name: /Enter the sandbox/ }).nth(1).click(); await page.waitForTimeout(1800);

  // ---- M1
  await hash('/setup/home');
  let box = page.getByRole('textbox', { name: /Describe your task/i });
  await box.fill('Please add a Conflict Review Status picklist and a Conflict Review Date field on Account so we can track conflict checks. Attorneys should edit them, staff read only.');
  await box.press('Enter'); await page.waitForTimeout(3800);
  await page.getByText('➤ Execute the plan').click(); await page.waitForTimeout(3200);
  await page.getByRole('button', { name: 'Confirm' }).last().click(); await page.waitForTimeout(3600);
  await page.getByText(/➤ Yes, proceed with updating field-level security/).click(); await page.waitForTimeout(3600);
  if (await page.getByText(/➤ Use Private_Wealth_Attorney as developer name/).count()) {
    await page.getByText(/➤ Use Private_Wealth_Attorney as developer name/).click(); await page.waitForTimeout(3600);
  }
  await page.getByRole('button', { name: 'Confirm' }).last().click(); await page.waitForTimeout(3600);
  out.push('M1 agent done: ' + await mc());
  await runCut('appbuilder');
  out.push('M1 end: ' + await mc());
  out.push('conflicts on page: ' + (await page.locator('.mm-sec').allInnerTexts()).join(' / ').includes('Conflicts'));

  // ---- M2
  await hash('/setup/home');
  box = page.getByRole('textbox', { name: /Describe your task/i });
  await box.fill('Add a Referral Received stage before Engagement Letter Sent please'); await box.press('Enter'); await page.waitForTimeout(3600);
  await runCut('stage');
  await hash('/o/Opportunity/list');
  await page.getByText(/Harrington Family Trust - Estate/).first().click(); await page.waitForTimeout(1400);
  out.push('path: ' + (await page.locator('.mm-path').innerText()).replace(/\n/g, ' / '));
  await page.waitForTimeout(1200); out.push('M2 end: ' + await mc());

  // ---- M3
  const setField = async (which, kind, val) => {
    await page.getByRole('button', { name: 'Edit ' + which }).click(); await page.waitForTimeout(350);
    if (kind === 'pick') await page.locator('.mm-fld.editing select').selectOption(val);
    else await page.locator('.mm-fld.editing input').fill(val);
    await page.locator('.mm-fld.editing').getByRole('button', { name: 'Save' }).click(); await page.waitForTimeout(800);
  };
  await hash('/o/Account/list?view=PW_Client_Entities');
  await page.getByRole('row').filter({ hasText: 'Delaware' }).getByText('Harrington Holdings LLC').click(); await page.waitForTimeout(1200);
  await setField('Conflict Review Status', 'pick', 'Cleared');
  await setField('Conflict Review Date', 'date', '2026-12-03');
  await hash('/o/Account/list?view=PW_Client_Entities');
  await page.getByRole('row').filter({ hasText: 'Harrington Logistics Group' }).getByText('Harrington Holdings LLC').click(); await page.waitForTimeout(1200);
  await setField('Conflict Review Status', 'pick', 'In Review');
  out.push('M3 records: ' + await mc());
  await runCut('report');
  out.push('report rows: ' + (await page.locator('.mm-table').last().innerText()).replace(/\n/g, ' | ').slice(0, 260));
  await page.waitForTimeout(1400); out.push('M3 end: ' + await mc());

  // ---- M4
  await hash('/setup/home');
  box = page.getByRole('textbox', { name: /Describe your task/i });
  await box.fill('Why can\'t Jordan Reyes edit the Conflict Review Date on Account?'); await box.press('Enter'); await page.waitForTimeout(3600);
  out.push('M4 no-id reply: ' + (await page.locator('.mm-chat').innerText()).slice(-180).replace(/\n/g, ' | '));
  let box2 = page.getByRole('textbox', { name: /Chat message input/i });
  await box2.fill('Why can\'t Jordan Reyes (user ID 005Wt000009tdJiIAI) edit the Conflict Review Date field on Account?'); await box2.press('Enter'); await page.waitForTimeout(4000);
  await page.getByText(/➤ Yes, update his permissions/).click(); await page.waitForTimeout(3800);
  await page.getByRole('button', { name: 'Confirm' }).last().click(); await page.waitForTimeout(3600);
  await hash('/setup/audit'); await page.waitForTimeout(1500);
  out.push('audit rows: ' + (await page.locator('.mm-table').innerText()).split('\n').length);
  await page.waitForTimeout(2200);
  out.push('finale: ' + (await page.locator('.mm-hero').count() ? (await page.locator('.mm-hero').innerText()).replace(/\n+/g, ' | ').slice(0, 300) : 'NOT SHOWN'));
  return out.join('\n');
}
