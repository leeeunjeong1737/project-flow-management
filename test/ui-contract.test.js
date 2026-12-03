import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('app shell exposes the approved product views and state module', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const app = await readFile(new URL('../src/app.js', import.meta.url), 'utf8');
  for (const label of ['대시보드', '프로젝트 보드', '인수인계', '캘린더', '타임라인']) {
    assert.match(app, new RegExp(label));
  }
  assert.match(app, /from ['"]\.\/state\.js['"]/);
  assert.match(app, /sessionStorage/);
});
