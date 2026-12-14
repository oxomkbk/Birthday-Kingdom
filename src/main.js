import { App } from './core/App.js';

const app = new App();
app.boot().catch(err => {
  console.error(err);
  const l = document.querySelector('#loader .lbl');
  if (l) l.textContent = '加载失败：' + (err?.message || err) + '（请使用支持 WebGL2 的现代浏览器）';
});
