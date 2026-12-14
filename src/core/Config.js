// Configuration Manager — every personal detail lives here, editable in the UI (个性化设置),
// importable/exportable as JSON, and overridable by /birthday.config.json. Stored locally only.
const KEY = 'bk-config-v1';

export const DEFAULT_CONFIG = {
  name: '泥嚎糕手',
  title: '星辰为你闪耀 · 生日王国',
  date: '',
  age: '',
  welcome: '今天，整个世界都为你庆祝。',
  subtitle: '一座只为你而存在的生日王国',
  cakeText: '生日快乐',
  cakeSubText: 'Happy Birthday',
  wishPrompt: '在这个属于你的特别时刻，许下一个美好的愿望吧。',
  fireworksText: '生日快乐',
  finalText: '愿今晚的星河、鲜花、烟火与所有浪漫，都只为你一人盛开。今天，整个世界都在为你庆祝。',
  blessings: [
    '愿你岁岁欢愉，万事胜意。',
    '愿所有美好，都如期而至。',
    '愿你眼里有星辰，心中有热爱。',
    '今天，整个世界都为你庆祝。',
    '愿未来的每一天，都值得期待。',
    '愿你的每一个愿望，都能在未来闪闪发光。',
    '愿你永远自由、快乐、被爱。',
    '生日快乐，愿你成为自己最喜欢的模样。',
  ],
  letters: [
    { title: '致最特别的你', body: '在这个世界上，有一个人的出生让所有星星都多亮了一点——那就是你。\n谢谢你来到这个世界，谢谢你一直温柔又勇敢。\n愿新的一岁，你被这世界温柔以待，也继续闪闪发光。' },
    { title: '写给未来的你', body: '无论走了多远，都请记得今天的星空、烟花与灯火。\n它们都在说同一句话：你值得所有的美好。' },
    { title: '秘密的信', body: '你找到了藏在王国最深处的信。\n其实这座王国里的每一盏灯、每一朵花，都是为你点亮和盛开的。\n生日快乐，我最珍贵的人。' },
  ],
  friendsWishes: [
    { from: '星星', text: '今晚我们都会为你多眨几次眼睛。' },
    { from: '月亮', text: '把最温柔的光留给你。' },
    { from: '花园里的玫瑰', text: '我们约好了，今天只为你盛开。' },
    { from: '摩天轮', text: '转一圈，把整个王国的风景都送给你。' },
    { from: '烟花', text: '我会在夜空写下你的名字。' },
  ],
  memoryTitles: ['初见的星光', '温柔的夏夜', '一起看过的海', '闪闪发光的日子', '最好的我们', '未来可期'],
  hiddenSurprise: '恭喜你找到了王国最深处的秘密：你本身，就是这个世界送给我们最好的礼物。',
  gifts: [
    { kind: 'letter', title: '一封信', text: '愿你的每一天，都像今天这样被爱包围。' },
    { kind: 'flower', title: '永不凋谢的玫瑰', text: '这朵玫瑰会一直在王国里为你盛开。' },
    { kind: 'star', title: '一颗收藏星', text: '你获得了一颗闪耀的星星。' },
    { kind: 'blessing', title: '特别的祝福', text: '愿所有美好，都如期而至。' },
    { kind: 'photo', title: '一张回忆', text: '每一段回忆，都是时光写给你的情书。' },
    { kind: 'heart', title: '一颗心', text: '这里装着所有爱你的人的心意。' },
    { kind: 'achievement', title: '隐藏成就', text: '成就解锁：被全世界宠爱的人。' },
    { kind: 'magic', title: '魔法惊喜', text: '轻轻一碰，整个天空都为你绽放。' },
    { kind: 'letter', title: '秘密生日信', text: '有些话想在今天说：遇见你，是我最幸运的事。' },
    { kind: 'star', title: '许愿星', text: '把它留着，留给下一个愿望。' },
    { kind: 'flower', title: '一束星光花', text: '它们在夜里会发光，就像你。' },
    { kind: 'blessing', title: '来自未来的祝福', text: '未来的你，一定会感谢今天依然努力生活的自己。' },
  ],
  accent: '#f3cf8e',
  accent2: '#f4b6d0',
};

export class Config {
  constructor() {
    this.data = structuredClone(DEFAULT_CONFIG);
    this.listeners = new Set();
  }
  async load() {
    try {
      const r = await fetch('./birthday.config.json', { cache: 'no-store' });
      if (r.ok) Object.assign(this.data, await r.json());
    } catch { /* optional file */ }
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (saved) {
        // Keep custom names and the rest of existing invitations intact.
        if (saved.name === '亲爱的你') saved.name = this.data.name;
        Object.assign(this.data, saved);
      }
    } catch { /* corrupted storage */ }
    return this;
  }
  get(k) { return this.data[k]; }
  set(patch) {
    Object.assign(this.data, patch);
    localStorage.setItem(KEY, JSON.stringify(this.data));
    this.listeners.forEach(f => f(patch));
  }
  reset() { localStorage.removeItem(KEY); this.data = structuredClone(DEFAULT_CONFIG); this.listeners.forEach(f => f(this.data)); }
  onChange(f) { this.listeners.add(f); }
  export() { return JSON.stringify(this.data, null, 2); }
  import(json) { const d = JSON.parse(json); this.set(d); }
  /** Replace {name} tokens. */
  fmt(s) { return String(s ?? '').replaceAll('{name}', this.data.name); }
}
