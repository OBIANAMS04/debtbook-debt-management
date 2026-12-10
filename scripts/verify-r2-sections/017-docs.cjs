// STORY-017 — Documentation portal, in real Chrome.
module.exports = ({ section, check }) => section('STORY-017', async ({ page, go, actAs, msg, tableText, shot, reset }) => {
  const main = () => page.locator('main').innerText();
  await go('docs');
  await actAs('p103');
  await page.getByText('no document is out of date').waitFor();
  check('STORY-017 AC1: documentation complete and up to date at the start', /complete\s+up to date\s+Every workspace screen has a user-guide section/.test(await main()));
  // A new feature ships: update 2.0.1 changes Disclosure tracking.
  await go('support');
  await actAs('p107');
  await page.getByLabel('Change-approval reference').fill('CAB-DEMO-001');
  await page.getByRole('button', { name: 'Apply update 2.0.1' }).click();
  await go('docs');
  await page.getByText('Some documentation is out of date').waitFor();
  let t = await main();
  check('STORY-017 failure: documentation not updated after a new feature is flagged', /Debt book user guide \(version 1\.3\): update 2\.0\.1 \([\d-]+\) changed Disclosure tracking after version 1\.3/.test(t) && /Disclosure officer quick guide \(version 1\.1\)/.test(t), t.slice(0, 800));
  await page.getByRole('button', { name: 'Open Debt book user guide' }).click();
  check('STORY-017 failure: a reader of a stale document is warned', /This document may be out of date/.test(await main()));
  await page.getByLabel('Section to update').selectOption('disclosures');
  await page.getByLabel('Section text').fill('Filed filings now show whether they were filed late; reminders are delivered in-app.');
  await page.getByLabel('What changed').fill('Late flag from update 2.0.1');
  await page.getByRole('button', { name: 'Save new version' }).click();
  t = await msg('docs').innerText();
  check('STORY-017 AC1: the user guide saved as version 1.4 for the new feature', /Debt book user guide saved as version 1\.4 \(SHA-256 [0-9a-f]{12}…\)/.test(t), t);
  for (const [name, text] of [['Release note: disclosure reminders', 'Reminders as before; filed filings now carry a late flag.'], ['Disclosure officer quick guide', 'Log the filing date and reference; a late filing is marked late.']]) {
    await page.getByRole('button', { name: `Open ${name}` }).click();
    await page.getByLabel('Section to update').selectOption('disclosures');
    await page.getByLabel('Section text').fill(text);
    await page.getByLabel('What changed').fill('Update 2.0.1');
    await page.getByRole('button', { name: 'Save new version' }).click();
  }
  await page.getByText('no document is out of date').waitFor();
  check('STORY-017 AC1: complete and up to date again after the new feature is documented', /complete\s+up to date/.test(await main()));
  // Report outdated text as a reader, then the owner fixes it promptly.
  await actAs('p104');
  await page.getByRole('button', { name: 'Open Disclosure officer quick guide' }).click();
  await page.getByRole('button', { name: 'Report as outdated' }).click();
  t = await msg('docs').innerText();
  check('STORY-017 failure: an empty report is not logged and says why', /Report not logged/.test(t) && /at least 10 characters/.test(t), t);
  await page.getByLabel('Section', { exact: true }).selectOption('training');
  await page.getByLabel('What is out of date').fill('The guide does not give the knowledge check pass mark.');
  await page.getByRole('button', { name: 'Report as outdated' }).click();
  t = await msg('docs').innerText();
  check('STORY-017 AC2: outdated report logged with its proposed update-due time', /Report fb-0001 logged on Disclosure officer quick guide version 1\.2\. An update is due by/.test(t), t);
  await page.getByText('reported outdated by Priya Nair').first().waitFor();
  await page.getByLabel('Section to update').selectOption('training');
  await page.getByLabel('Section text').fill('Open the Training Portal, read your guide and take the knowledge check: 3 of 4 correct is a pass.');
  await page.getByLabel('What changed').fill('Pass mark added');
  await page.getByLabel(/fb-0001/).check();
  await page.getByRole('button', { name: 'Save new version' }).click();
  t = await msg('docs').innerText();
  const rep = await tableText('Outdated reports');
  check('STORY-017 AC2: the owner updates it promptly and the report is resolved', /saved as version 1\.3[\s\S]*resolves fb-0001/.test(t) && /resolved in v1\.3/.test(rep), rep);
  const hist = await tableText('Version history');
  check('STORY-017 Trust: version history lists every version with who, when and hash', /1\.3\s+Dec \d+, 2026[\s\S]*Priya Nair\s+Pass mark added/.test(hist) && /1\.1\s+[\s\S]*Baseline of the sample document/.test(hist), hist);
  // Not the owner: refused.
  await actAs('p103');
  check('STORY-017 failure: non-owners cannot save versions', /Only the owner \(Priya Nair\) or an administrator saves new versions/.test(await main()));
  await actAs('p109');
  check('STORY-017 failure: a deactivated account cannot access documentation, and is told where copies are', /cannot read the documentation[\s\S]*docs\/training\//.test(await main()));
  await go('audit');
  const audit = await main();
  check('STORY-017 Trust: documentation updates logged with version control', /Wei Chen updated Debt book user guide \(Disclosure tracking\) from version 1\.3 to 1\.4: Late flag from update 2\.0\.1/.test(audit) && /Priya Nair updated Disclosure officer quick guide \(Your role guide\) from version 1\.2 to 1\.3: Pass mark added\. Resolves fb-0001/.test(audit) && /reported Disclosure officer quick guide version 1\.2 \(training\) as outdated/.test(audit) && /put under version control at version/.test(audit));
  await go('docs');
  await actAs('p104');
  await page.getByRole('button', { name: 'Open Disclosure officer quick guide' }).click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot('r2-STORY-017.png');
  await reset();
});
