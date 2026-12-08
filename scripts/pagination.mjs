export async function loadSearchResults(page, maxSteps, timeout = 10_000) {
  const label = await page.locator('.result-txt:visible').first().innerText({ timeout });
  const match = label.match(/([\d,]+)\s*件/);
  if (!match) throw new Error(`検索総件数を確認できません: ${label}`);
  const expected = Number(match[1].replaceAll(',', ''));
  const selector = 'a[href*="store/detail/"]';
  const links = page.locator(selector);
  let count = await links.count();
  let stalls = 0;
  for (let step = 0; count < expected && step < maxSteps; step++) {
    // Trigger another scroll event even when a previous request stalled at the bottom.
    await page.evaluate(() => window.scrollBy(0, -300));
    await page.waitForTimeout(200);
    await page.evaluate(() => window.scrollTo(0, document.scrollingElement.scrollHeight));
    try {
      await links.nth(count).waitFor({ state: 'attached', timeout });
      stalls = 0;
    } catch (error) {
      if (error.name !== 'TimeoutError') throw error;
      if (++stalls >= 3) break;
    }
    count = await links.count();
    console.log(`検索結果の読み込み: ${count}/${expected}`);
  }
  if (count !== expected) throw new Error(`検索結果の読み込み未完了: ${count}/${expected}`);
  return expected;
}
