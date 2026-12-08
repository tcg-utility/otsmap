import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright';
import { loadSearchResults } from '../scripts/pagination.mjs';

let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser?.close(); });

async function searchPage(limit) {
  const page = await browser.newPage();
  await page.setContent(`
    <span class="result-txt">&nbsp;61件</span>
    <div infinite-scroll="next()"></div>
    <script>
      let count = 0;
      function append() {
        const end = Math.min(count + 20, ${limit});
        while (count < end) {
          const link = document.createElement('a');
          link.href = 'store/detail/' + (++count) + 'JP/ja';
          link.style.cssText = 'display:block;height:60px';
          document.querySelector('div').append(link);
        }
      }
      append();
      window.onscroll = () => {
        if (scrollY + innerHeight >= document.documentElement.scrollHeight)
          setTimeout(append, 30);
      };
    </script>`);
  return page;
}

test('次へボタンがなくても端数を含む最終ページまで取得する', async () => {
  assert.equal(await loadSearchResults(await searchPage(61), 10, 1500), 61);
});

test('最低件数を超えても総件数に届かなければ停止する', async () => {
  await assert.rejects(loadSearchResults(await searchPage(60), 10, 300), /60\/61/);
});

test('スクロール上限で途中終了した場合も失敗する', async () => {
  await assert.rejects(loadSearchResults(await searchPage(61), 1, 1500), /40\/61/);
});
