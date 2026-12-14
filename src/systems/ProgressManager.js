// Achievement Manager: activities, discoveries, zone unlocks, achievements & secret-realm unlock logic.
import { Progress } from '../core/Storage.js';
import { ZONES, zoneAt } from '../world/zones.js';

export const ACTIVITIES = {
  fair_band: '听兔兔乐队演奏', fair_cups: '乘坐旋转茶杯', fair_box: '拆开草坪惊喜礼盒', fair_lights: '在灯铺放飞天灯',
  candles: '点亮生日蜡烛', wish: '许下生日愿望', blow: '吹灭蜡烛', cut: '切生日蛋糕', finale: '烟花盛典',
  gift: '打开神秘礼物', lantern: '放飞许愿灯', ferris: '乘坐摩天轮', carousel: '乘坐旋转木马', train: '乘坐魔法小火车',
  fountain: '启动音乐喷泉', balloons: '放飞气球', fish: '给锦鲤喂食', bloom: '唤醒魔法花圃', swing: '荡秋千',
  piano: '弹奏钢琴', photo: '拍一张纪念照', coin: '许愿池投币', constellation: '创作专属星座', card: '写一张生日贺卡',
  flowers: '送出一束花', balloonGame: '气球射击', catchGame: '接礼物', bubbles: '泡泡魔法', throne: '坐上寿星宝座',
  timeline: '翻阅回忆卡片', cannon: '彩带礼炮', sit: '坐下来静静欣赏',
  ringToss: '套圈乐园', starChallenge: '星星挑战', balloonRide: '热气球飞行', boatRide: '天鹅船', bouquet: '亲手扎花束', bloomWave: '花海之波',
  decorate: '装饰生日蛋糕', workshop: '烟花工坊', fwShow: '音乐烟花秀', party: '布置派对主题', photoSpot: '打卡相框', event: '遇见惊喜事件',
};
export const ACHIEVEMENTS = {
  birthdayFair: ['🎪', '生日派对之星', '集齐草坪派对的四枚印章，听到隐藏的安可曲'],
  firstSteps: ['🌟', '初入王国', '踏入属于你的生日王国'],
  explorer: ['🗺️', '王国探索家', '到访所有区域'],
  wishMaker: ['🕯️', '心愿成真', '完成许愿仪式'],
  grandFinale: ['🎆', '万众瞩目', '观看烟花盛典'],
  starCollector: ['⭐', '摘星的人', '收集全部 12 颗记忆之星'],
  halfStars: ['✨', '星光闪闪', '收集 6 颗记忆之星'],
  allGifts: ['🎁', '礼物收藏家', '打开全部 12 份礼物'],
  giftAchievement: ['💝', '被全世界宠爱的人', '在礼物中发现隐藏成就'],
  realm: ['🌌', '秘境来客', '进入星辰秘境'],
  rider: ['🎡', '游乐园之星', '乘坐全部三种游乐设施'],
  gamer: ['🏆', '游戏达人', '在任一小游戏中获得高分'],
  photographer: ['📸', '王国摄影师', '拍下第一张纪念照'],
  secretSeeker: ['🗝️', '秘密发现者', '找到隐藏通道'],
  poet: ['💌', '温柔的笔', '写下一张贺卡或心愿'],
  collector: ['💎', '珍宝收藏家', '收集 8 件独一无二的礼物'],
  treasure: ['🧰', '寻宝达人', '打开全部 3 只宝箱'],
  calligrapher: ['🖋️', '集字成诗', '集齐「愿你岁岁平安喜乐」'],
  gardener: ['🌷', '花园主人', '种满整片生日花圃'],
  aviator: ['🎈', '云端旅人', '乘坐热气球飞越王国'],
};

export class ProgressManager {
  constructor(ctx) {
    this.ctx = ctx;
    this.zone = null;
  }
  get acts() { return Progress.get('acts', {}); }
  activity(k) {
    const a = this.acts;
    if (!a[k]) { a[k] = Date.now(); Progress.set('acts', a); this.ctx.bus.emit('progress'); }
    const rides = ['ferris', 'carousel', 'train'];
    if (rides.every(r => a[r])) this.unlock('rider');
    if (['card', 'wish'].some(r => a[r])) this.unlock('poet');
    if (k === 'photo') this.unlock('photographer');
    if (k === 'bloomWave') this.unlock('gardener');
    if (k === 'balloonRide') this.unlock('aviator');
    const pl = Progress.get('play', {});
    if ((pl.chests || []).length >= 3) this.unlock('treasure');
    if ((pl.letters || []).length >= 8) this.unlock('calligrapher');
  }
  discover(k) {
    const d = Progress.get('disc', {});
    if (!d[k]) { d[k] = Date.now(); Progress.set('disc', d); this.ctx.bus.emit('progress'); }
    if (k === 'passage') this.unlock('secretSeeker');
  }
  unlock(id) {
    const u = Progress.get('ach', {});
    if (u[id] || !ACHIEVEMENTS[id]) return;
    u[id] = Date.now(); Progress.set('ach', u);
    const [icon, name] = ACHIEVEMENTS[id];
    this.ctx.ui.achievement(icon, name);
    this.ctx.audio.sfx('win');
    this.ctx.bus.emit('progress');
  }
  bonusStar() { Progress.set('bonusStars', Progress.get('bonusStars', 0) + 1); this.ctx.bus.emit('progress'); }
  visited() { return Progress.get('visited', ['entrance', 'plaza']); }
  isUnlocked(id) {
    if (id === 'concert' || id === 'thrill') return true;
    if (id === 'secret') return this.realmUnlocked();
    return Progress.get('unlockAll', false) || this.visited().includes(id);
  }
  realmUnlocked() { return (this.ctx.secrets?.count ?? 0) >= 8 || !!this.acts.finale; }
  checkUnlocks() {
    const c = this.ctx.secrets.count;
    if (c >= 6) this.unlock('halfStars');
    if (c >= 12) this.unlock('starCollector');
    const was = this._realm;
    this._realm = this.realmUnlocked();
    this.ctx.sanctuary.showPortal(this._realm);
    if (this._realm && was === false) { this.ctx.ui.toast('✨ 星愿圣所的许愿树下，一道星辰之门悄然打开……', 5200); this.ctx.audio.sfx('secret'); }
    if (this._realm && was === undefined) this._realm = true;
  }
  update() {
    const p = this.ctx.player.pos;
    const z = zoneAt(p.x, p.z, p.y);
    if (z && z.id !== this.zone?.id) {
      this.zone = z;
      const v = this.visited();
      if (!z.stop && !v.includes(z.id) && z.id !== 'secret') { v.push(z.id); Progress.set('visited', v); this.ctx.ui.toast(`${z.icon} 发现新区域：${z.name}`, 3000); }
      if (ZONES.filter(Z => !Z.hidden).every(Z => v.includes(Z.id))) this.unlock('explorer');
      this.ctx.ui.zone(z);
      this.ctx.audio.setZone(z.ambience);
      this.ctx.bus.emit('zone', z);
    }
  }
}
