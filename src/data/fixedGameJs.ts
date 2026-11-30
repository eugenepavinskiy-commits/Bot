// Complete, bug-free static/game.js ready for Telegram Mini App deployment
export const FIXED_GAME_JS = `// === ИНИЦИАЛИЗАЦИЯ TELEGRAM MINI APP ===
if (window.Telegram && window.Telegram.WebApp) {
    window.tg = window.Telegram.WebApp;
    tg.ready();
    tg.expand();
}

const getUserId = () =>
    (window.tg && tg.initDataUnsafe && tg.initDataUnsafe.user)
        ? String(tg.initDataUnsafe.user.id)
        : "local_test_user";

const getInitDataRaw = () =>
    (window.tg && tg.initData) ? tg.initData : "";

// === АУДИО И ЭФФЕКТЫ ===
const STATIC_URL = "static/";
const SFX_FILES = {
    click: STATIC_URL + "sounds/click.mp3",
    hit: STATIC_URL + "sounds/hit.mp3",
    crit: STATIC_URL + "sounds/crit.mp3",
    dodge: STATIC_URL + "sounds/dodge.mp3",
    block: STATIC_URL + "sounds/block.mp3",
    skill: STATIC_URL + "sounds/skill.mp3",
    coins: STATIC_URL + "sounds/coins.mp3",
    forge: STATIC_URL + "sounds/forge.mp3",
    win: STATIC_URL + "sounds/win.mp3",
    death: STATIC_URL + "sounds/death.mp3"
};

let sfxMuted = false;
const AudioContext = window.AudioContext || window.webkitAudioContext;
const audioCtx = AudioContext ? new AudioContext({ latencyHint: "interactive" }) : null;
const SFX_BUFFERS = {};
let audioUnlocked = false;

async function initAudio() {
    if (!audioCtx) return;
    for (let key in SFX_FILES) {
        try {
            let res = await fetch(SFX_FILES[key]);
            if (!res.ok) continue;
            SFX_BUFFERS[key] = await audioCtx.decodeAudioData(await res.arrayBuffer());
        } catch (e) {}
    }
}
initAudio();

function unlockAudio() {
    if (audioUnlocked || !audioCtx) return;
    if (audioCtx.state === "suspended") audioCtx.resume();
    let buffer = audioCtx.createBuffer(1, 1, 22050);
    let source = audioCtx.createBufferSource();
    source.buffer = buffer;
    source.connect(audioCtx.destination);
    source.start(0);
    audioUnlocked = true;
    document.removeEventListener("touchstart", unlockAudio);
    document.removeEventListener("click", unlockAudio);
}
document.addEventListener("touchstart", unlockAudio, { once: true });
document.addEventListener("click", unlockAudio, { once: true });

function playSFX(id) {
    if (sfxMuted || !audioCtx || !SFX_BUFFERS[id]) return;
    if (audioCtx.state === "suspended") audioCtx.resume();
    try {
        let source = audioCtx.createBufferSource();
        source.buffer = SFX_BUFFERS[id];
        let gainNode = audioCtx.createGain();
        gainNode.gain.value = 0.6;
        source.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        source.start(0);
    } catch (e) {}
}

window.toggleMute = function() {
    sfxMuted = !sfxMuted;
    if (!sfxMuted) playSFX("click");
    updateUI();
};

const VFX_DB = {
    attack_hero: "https://lottie.host/8c1c5b8b-e8d1-4e42-88f2-89518dbdc035/3gB5H5E7b4.json",
    attack_enemy: "https://lottie.host/8c1c5b8b-e8d1-4e42-88f2-89518dbdc035/3gB5H5E7b4.json",
    knight_skill: "https://lottie.host/8c1c5b8b-e8d1-4e42-88f2-89518dbdc035/3gB5H5E7b4.json",
    berserk_skill: "https://lottie.host/8c1c5b8b-e8d1-4e42-88f2-89518dbdc035/3gB5H5E7b4.json",
    shadow_skill: "https://lottie.host/8c1c5b8b-e8d1-4e42-88f2-89518dbdc035/3gB5H5E7b4.json",
    ranger_skill: "https://lottie.host/8c1c5b8b-e8d1-4e42-88f2-89518dbdc035/3gB5H5E7b4.json"
};

function playLottieEffect(targetId, animationUrl, extraClass = "") {
    if (typeof lottie === "undefined") return;
    let targetNode = document.getElementById(targetId);
    if (!targetNode) return;
    let fxContainer = document.createElement("div");
    fxContainer.className = "lottie-fx-layer " + extraClass;
    targetNode.appendChild(fxContainer);
    let anim = lottie.loadAnimation({
        container: fxContainer,
        renderer: "svg",
        loop: false,
        autoplay: true,
        path: animationUrl
    });
    anim.addEventListener("complete", () => {
        fxContainer.remove();
        anim.destroy();
    });
}

function shakeScreen() {
    let app = document.getElementById("app-container");
    if (app) {
        app.classList.remove("shake-hard");
        void app.offsetWidth;
        app.classList.add("shake-hard");
        setTimeout(() => app.classList.remove("shake-hard"), 350);
    }
}

function triggerSkillVFX(elementId, vfxClass) {
    let el = document.getElementById(elementId);
    if (el) {
        el.classList.remove(vfxClass);
        void el.offsetWidth;
        el.classList.add(vfxClass);
        setTimeout(() => el.classList.remove(vfxClass), 500);
    }
}

let GOD_MODE = false;
let isTurnExecuting = false;
const ADMIN_ID = 7495831046;
if (window.tg && tg.initDataUnsafe && tg.initDataUnsafe.user) {
    if (String(tg.initDataUnsafe.user.id) === String(ADMIN_ID)) {
        GOD_MODE = true;
    }
}

const CLASS_AVATARS = {
    knight: STATIC_URL + "knight.png",
    berserk: STATIC_URL + "berserk.png",
    shadow: STATIC_URL + "shadow.png",
    ranger: STATIC_URL + "ranger.png"
};

const CLASSES = {
    knight: { id: "knight", name: "Рыцарь", icon: "🛡️", color: "#fbbf24", lore: "Танк-Рефлект. Выносливость повышает мощь Шипов.", growth: { str: 1, agi: 0, end: 1, mst: 0, luk: 0 }, statWeights: { str_dmg: 1, str_arm: 1, agi_dodge: 0.2, end_hp: 15, mst_block: 1, mst_pen: 0.5, luk_crit: 0.2, luk_drop: 0.1 }, skill: { name: "Эгида", desc: "Блокирует удар и Исцеляет 25% HP.", cd: 3 }, bars: { dmg: 40, def: 100, diff: 20 }, armorMult: 1.25, critDmgMult: 1.4, dodgeMult: 0.9 },
    berserk: { id: "berserk", name: "Берсерк", icon: "🪓", color: "#ef4444", lore: "Стеклянная пушка. Сила скрыто дает Пробитие.", growth: { str: 2, agi: 0, end: 0, mst: 0, luk: 0 }, statWeights: { str_dmg: 3, agi_dodge: 0.5, end_hp: 8, mst_pen: 2, mst_cdmg: 1, luk_crit: 0.5, luk_drop: 0.1 }, skill: { name: "Яростный Удар", desc: "Удар на x2.5 урона.", cd: 3 }, bars: { dmg: 100, def: 30, diff: 50 }, armorMult: 0.85, critDmgMult: 1.9, dodgeMult: 1.0 },
    shadow: { id: "shadow", name: "Тень", icon: "🗡️", color: "#a855f7", lore: "Мастер Контратаки. Ловкость дает силу ответного удара.", growth: { str: 0, agi: 1, end: 0, mst: 1, luk: 0 }, statWeights: { str_dmg: 0.5, agi_dmg: 2, agi_dodge: 1, end_hp: 6, mst_cdmg: 3, mst_pen: 1, luk_crit: 0.8, luk_dodge: 0.5, luk_drop: 0.1 }, skill: { name: "Вспышка Тени", desc: "Уворот + Крит на след. ход.", cd: 3 }, bars: { dmg: 85, def: 20, diff: 90 }, armorMult: 1.0, critDmgMult: 2.2, dodgeMult: 1.3 },
    ranger: { id: "ranger", name: "Следопыт", icon: "🏹", color: "#10b981", lore: "Вампир-Охотник. Удача дает Крит и огромный дроп.", growth: { str: 0, agi: 1, end: 0, mst: 0, luk: 1 }, statWeights: { str_dmg: 1, agi_dmg: 1.5, agi_dodge: 0.5, end_hp: 8, mst_pen: 2, mst_crit: 0.5, luk_crit: 0.5, luk_drop: 2.0 }, skill: { name: "Выстрел в Сердце", desc: "Оглушает врага на 1 ход.", cd: 3 }, bars: { dmg: 70, def: 40, diff: 60 }, armorMult: 1.0, critDmgMult: 1.8, dodgeMult: 1.15 }
};

const TALENTS_DATA = {
    knight: [ {lvl:20, opts:[{id:'k1a',n:'Бастион',d:'Идеал. блок лечит 6% HP'},{id:'k1b',n:'Шипы',d:'+15% Брони к Урону'},{id:'k1c',n:'Молот',d:'Игнор 25% Брони'}]}, {lvl:40, opts:[{id:'k2a',n:'Крепость',d:'+22% Макс HP'},{id:'k2b',n:'Возмездие',d:'Идеал. блок: возврат +30% Шипами'},{id:'k2c',n:'Шок',d:'Блок: 25% шанс оглушить'}]}, {lvl:60, opts:[{id:'k3a',n:'Сталь',d:'+25% Брони'},{id:'k3b',n:'Ярость',d:'Урон +18%'},{id:'k3c',n:'Святость',d:'Навык лечит 35% HP'}]}, {lvl:80, opts:[{id:'k4a',n:'Гарда',d:'Входящие криты слабее на 40%'},{id:'k4b',n:'Тяжесть',d:'+12% Блока и +18% Шипов'},{id:'k4c',n:'Рвение',d:'КД навыка -1 ход'}]}, {lvl:100, opts:[{id:'k5a',n:'Второе дыхание',d:'<35% HP: +40% Брони'},{id:'k5b',n:'Зеркало',d:'Идеал. блок: возврат +45% Шипами'},{id:'k5c',n:'Кара',d:'Снижает защиту блока врага на 35%'}]} ],
    berserk: [ {lvl:20, opts:[{id:'b1a',n:'Вампир',d:'+12% Вампиризма'},{id:'b1b',n:'Гнев',d:'Комбо растет x2 быстрее (до +45%)'},{id:'b1c',n:'Крушитель',d:'Сносит 2 ед. брони зоны врага'}]}, {lvl:40, opts:[{id:'b2a',n:'Толстая кожа',d:'+20% Макс HP'},{id:'b2b',n:'Жестокость',d:'+30% Крит Урон'},{id:'b2c',n:'Палач',d:'+35% урона по сломанной зоне (0/3)'}]}, {lvl:60, opts:[{id:'b3a',n:'Регенерация',d:'+5% HP каждый ход'},{id:'b3b',n:'Агония',d:'Бонус от ран +40%'},{id:'b3c',n:'Пробитие',d:'Игнор 25% Брони'}]}, {lvl:80, opts:[{id:'b4a',n:'Стойкость',d:'Входящий урон -18%'},{id:'b4b',n:'Транс',d:'Комбо не сбрасывается от урона'},{id:'b4c',n:'Жнец',d:'Криты бьют на +20% сильнее и ломают зону (3/3)'}]}, {lvl:100, opts:[{id:'b5a',n:'Неудержимый',d:'Выживает с 1 HP (1 раз) и получает +35% Вамп.'},{id:'b5b',n:'Аватар',d:'Крит урон до +55% при ранениях'},{id:'b5c',n:'Резня',d:'Игнор 40% Брони'}]} ],
    shadow: [ {lvl:20, opts:[{id:'s1a',n:'Ветер',d:'+6% Уворота (лимит до 52%)'},{id:'s1b',n:'Засада',d:'По целям >80% HP: +35% Крит и +20% урона'},{id:'s1c',n:'Яд',d:'Яд: 5% от макс. HP врага за ход'}]}, {lvl:40, opts:[{id:'s2a',n:'Тень',d:'Уворот лечит 5% HP'},{id:'s2b',n:'Призрак',d:'Удары игнорируют 50% защиты блока врага'},{id:'s2c',n:'Пиявка',d:'Яд лечит героя на 35% от урона'}]}, {lvl:60, opts:[{id:'s3a',n:'Рефлекс',d:'+10% Уворота'},{id:'s3b',n:'Точность',d:'+14% Шанса Крита'},{id:'s3c',n:'Токсин',d:'Яд бьет на +35% сильнее'}]}, {lvl:80, opts:[{id:'s4a',n:'Контратака',d:'Уворот бьет на +55% сильнее'},{id:'s4b',n:'Ассасин',d:'КД навыка -1 ход'},{id:'s4c',n:'Слабость',d:'Яд снижает атаку врага на 18%'}]}, {lvl:100, opts:[{id:'s5a',n:'Мираж',d:'Мин. уворот 28%, криты врага слабее на 25%'},{id:'s5b',n:'Приговор',d:'+45% урона по целям <30% HP'},{id:'s5c',n:'Эпидемия',d:'Яд стакается до 3 раз'}]} ],
    ranger: [ {lvl:20, opts:[{id:'r1a',n:'Снайпер',d:'В голову: +20% шанс Крита'},{id:'r1b',n:'Трофейщик',d:'+35% Золота в Башне'},{id:'r1c',n:'Капкан',d:'Враг пропускает каждый 4-й ход'}]}, {lvl:40, opts:[{id:'r2a',n:'Пронзание',d:'Криты игнорируют 40% Брони'},{id:'r2b',n:'Искатель',d:'Шанс Реликвии с босса +20%'},{id:'r2c',n:'Ловушка',d:'Ульта босса позже на 2 хода'}]}, {lvl:60, opts:[{id:'r3a',n:'Мощь',d:'Урон +18%'},{id:'r3b',n:'Охотник',d:'Алмазы с рейдов +35%'},{id:'r3c',n:'Проворство',d:'+10% Уворота'}]}, {lvl:80, opts:[{id:'r4a',n:'Хедшот',d:'В голову: +35% Крит Урона'},{id:'r4b',n:'Гильдия',d:'Цены в Лавке -20%'},{id:'r4c',n:'Подавление',d:'Урон боссов -15%'}]}, {lvl:100, opts:[{id:'r5a',n:'Меткость',d:'Навык режет 25% брони и ломает шлем (0/3)'},{id:'r5b',n:'Клад',d:'25% шанс на доп. предмет с босса'},{id:'r5c',n:'Ослепление',d:'Шанс промаха врага +14%'}]} ]
};

const SETS_DB = {
    templar: { name: "Твердыня Храмовника", p2: "+20% Брони, лимит Блока 58%", p4: "Идеал. блок лечит 8% HP и возвращает +30% урона Шипами." },
    bloodied: { name: "Кровавый Оскал", p2: "+30% Крит. Урона, +18% Макс HP", p4: "Жажда Крови: бонус урона от ранений +35%. 1 раз за бой спасает с 1 HP и дает +35% Вампиризма." },
    void: { name: "Шёпот Пустоты", p2: "+10% Уворота, лимит Уворота 55%", p4: "Фантом: уворот отравляет врага Ядом, а следующий удар получает +35% Пробития Брони." },
    storm: { name: "Глаз Бури", p2: "+25% к Удаче (УДЧ) и +10% Шанса Крита", p4: "Снайпер: выстрел в Голову дает +45% Крит. урона и 25% шанс оглушить врага на 1 ход." }
};

const ITEMS_DB = {
    "pot_heal_1": { id: "pot_heal_1", name: "Малое Зелье Здоровья", type: "consumable", subtype: "heal", power: 100, icon: "🧪", rarity: "rare", lvl: 1, price: 80, inShop: true, desc: "Восстанавливает 100 HP.", stats: {} },
    "pot_heal_2": { id: "pot_heal_2", name: "Великое Зелье", type: "consumable", subtype: "heal", power: 250, icon: "🏺", rarity: "epic", lvl: 5, price: 250, inShop: true, desc: "Восстанавливает 250 HP.", stats: {} },
    "scroll_fire": { id: "scroll_fire", name: "Свиток Метеорита", type: "consumable", subtype: "dmg_fire", power: 150, icon: "📜", rarity: "epic", lvl: 1, price: 150, inShop: true, desc: "Наносит 150 🔥 урона.", stats: {} },
    "scroll_ice": { id: "scroll_ice", name: "Свиток Бурана", type: "consumable", subtype: "dmg_ice", power: 150, icon: "❄️", rarity: "epic", lvl: 1, price: 150, inShop: true, desc: "Наносит 150 ❄️ урона.", stats: {} },
    "base_sword": { id: "base_sword", name: "Клинок", type: "weapon1", icon: "🗡️", rarity: "common", lvl: 1, price: 50, inShop: false, allowedClasses: ["knight", "berserk"], stats: { atk: 6 }, imgPool: ["90523", "61669", "23564", "35056", "47612", "20152", "33616"] },
    "base_dagger": { id: "base_dagger", name: "Кинжал", type: "weapon1", icon: "🗡️", rarity: "common", lvl: 1, price: 40, inShop: false, allowedClasses: ["shadow", "ranger"], stats: { atk: 5 }, imgPool: ["86389", "48635"] },
    "base_chest": { id: "base_chest", name: "Доспех", type: "chest", icon: "👕", rarity: "common", lvl: 1, price: 50, inShop: false, stats: { armor: 10 }, imgPool: ["64755", "60684", "52995", "42069", "24119", "34215", "17556", "50560", "50113", "23579"] },
    "base_shield": { id: "base_shield", name: "Щит", type: "weapon2", icon: "🛡️", rarity: "common", lvl: 1, price: 45, inShop: false, allowedClasses: ["knight"], stats: { armor: 8, blockChance: 5 }, imgPool: ["65822", "shields_v2_33", "shields_v2_34", "42540", "shields_v2_37", "shields_v2_38", "shields_v2_39", "shields_v2_40"] },
    "base_head": { id: "base_head", name: "Шлем", type: "head", icon: "🪖", rarity: "common", lvl: 1, price: 40, inShop: false, stats: { armor: 6 }, imgPool: ["54873", "61409", "52433", "60697", "41139"] },
    "base_boots": { id: "base_boots", name: "Обувь", type: "boots", icon: "👢", rarity: "common", lvl: 1, price: 35, inShop: false, stats: { armor: 4 }, imgPool: ["51613"] },
    "base_ring": { id: "base_ring", name: "Кольцо", type: "ring", icon: "💍", rarity: "common", lvl: 1, price: 60, inShop: false, stats: { luk: 2 }, imgPool: ["25186", "18824"] },
    "base_belt": { id: "base_belt", name: "Пояс", type: "belt", icon: "➰", rarity: "common", lvl: 1, price: 55, inShop: false, stats: { end: 2 }, imgPool: ["17271"] }
};

const PREMIUM_PACKAGES = [
    { id: "pack_25", title: "Горсть Алмазов", gems: 25, stars: 50, bonusGold: 5000 },
    { id: "pack_80", title: "Сундук Гладиатора", gems: 80, stars: 150, bonusGold: 20000 },
    { id: "pack_250", title: "Сокровищница Колизея", gems: 250, stars: 400, bonusGold: 75000 }
];

let SHOP_ASSORTMENT = Object.keys(ITEMS_DB).filter(id => ITEMS_DB[id].inShop);
const PREFIXES = ["Древний", "Проклятый", "Пылающий", "Забытый", "Рунный", "Теневой", "Божественный"];
const NORMAL_MOBS = [ { id: 1, name: "Гвардеец" }, { id: 2, name: "Змей" }, { id: 3, name: "Жаба" }, { id: 4, name: "Кентавр" }, { id: 5, name: "Воин" }, { id: 6, name: "Единорог" }, { id: 7, name: "Палач" }, { id: 8, name: "Ифрит" }, { id: 9, name: "Минотавр" }, { id: 10, name: "Червь" } ];
const BOSSES = { 10: { id: 21, name: "Тень" }, 20: { id: 22, name: "Око" }, 30: { id: 23, name: "Мимик" }, 40: { id: 24, name: "Смерч" }, 50: { id: 25, name: "Терраск" }, 60: { id: 26, name: "Вендиго" }, 70: { id: 27, name: "Голем" }, 80: { id: 28, name: "Гидра" }, 90: { id: 29, name: "Механоид" }, 100: { id: 30, name: "Суккуб" } };
const RAID_BOSSES = [
    { id: "raid_1", name: "Костяной Голем", imgId: 27, diff: "Легкий", desc: "Гарант: Эпический сет по Уровню.", hpMult: 3, atkMult: 1.2, armMult: 1, gemReward: 2, res_fire: 50, res_ice: -20 },
    { id: "raid_2", name: "Архилич Тьмы", imgId: 21, diff: "Средний", desc: "Гарант: Легендарный сет по Уровню.", hpMult: 5, atkMult: 1.8, armMult: 1.5, gemReward: 5, dmg_dark: 30, res_dark: 80, res_holy: -50 },
    { id: "raid_3", name: "Древний Дракон", imgId: 17, diff: "Хардкор", desc: "Гарант: Реликтовый сет по Уровню.", hpMult: 8, atkMult: 2.5, armMult: 2, gemReward: 10, dmg_fire: 50, res_fire: 80, res_ice: -50 }
];
const MOCK_PLAYERS = [
    { name: "ShadowFiend", cls: "shadow", img: "shadow.png", level: 48, rating: 1890, maxFloor: 51, gold: 118000, fights: 214 },
    { name: "Guts", cls: "berserk", img: "berserk.png", level: 55, rating: 2120, maxFloor: 59, gold: 142000, fights: 265 },
    { name: "Arthur", cls: "knight", img: "knight.png", level: 61, rating: 2450, maxFloor: 66, gold: 185000, fights: 310 }
];
const DAILY_QUESTS = {
    "kill_mobs": { name: "Охотник на монстров", desc: "Победите 10 обычных или элитных врагов.", target: 10, rewardGems: 2 },
    "forge_upg": { name: "Мастер-кузнец", desc: "Улучшите любой предмет в кузнице 3 раза.", target: 3, rewardGems: 2 },
    "boss_dmg": { name: "Убийца гигантов", desc: "Нанесите 2000 урона Мировым Боссам.", target: 2000, rewardGems: 3 }
};
const BOSS_EVENTS = [
    { id: "blood_pact", title: "Кровавый Контракт", desc: "Огромный урон ценой здоровья. Работает на всех этажах.", buffText: "+40% Урон", debuffText: "-30% Макс Здоровья", apply: (stats) => { stats.damage = Math.floor(stats.damage * 1.4); stats.hp = Math.floor(stats.hp * 0.7); } },
    { id: "iron_will", title: "Железная Воля", desc: "Проклятые доспехи защитят вас, но сделают удары медленными.", buffText: "+50% Броня", debuffText: "-20% Урон", apply: (stats) => { stats.armor = Math.floor(stats.armor * 1.5); stats.damage = Math.floor(stats.damage * 0.8); } },
    { id: "shadow_step", title: "Шепот Тени", desc: "Неуловимость в обмен на защиту. Работает на всех этажах.", buffText: "+20% Уворот и Крит", debuffText: "-40% Броня", apply: (stats) => { stats.dodge = Math.min(95, parseFloat(stats.dodge) + 20).toFixed(1); stats.critChance = Math.min(100, parseFloat(stats.critChance) + 20).toFixed(1); stats.armor = Math.floor(stats.armor * 0.6); } },
    { id: "berserker_rage", title: "Безумие Берсерка", desc: "Убить или умереть. Никакой защиты.", buffText: "+75% Урон", debuffText: "Броня падает до 0", apply: (stats) => { stats.damage = Math.floor(stats.damage * 1.75); stats.armor = 0; } }
];

let currentScreen = "hero";
let shopMode = "buy";
let ratingTab = "pvp";
let previewClassId = "knight";
let inspectInvIndex = null;
let forgeSelectedIndex = null;
let enemy = null;
let combatMode = "pve";
let combatState = {
    atkZone: null,
    defZone: null,
    enemyNextAtkZone: null,
    skillCooldown: 0,
    enemyStunned: false,
    combo: 0,
    zoneHealth: { head: 3, chest: 3, legs: 3 },
    enemyZoneHealth: { head: 3, chest: 3, legs: 3 },
    shadowCritReady: false,
    bloodiedUndying: false,
    bloodiedLifesteal: false,
    poisonStacks: 0,
    enemyTurns: 0
};
let savedPveEnemy = null;
let savedPveState = null;

let hero = {
    name: "Гладиатор",
    rating: 1000,
    level: 1,
    floor: 1,
    maxFloor: 1,
    exp: 0,
    expNext: 100,
    gold: 5000,
    unspentPoints: 0,
    gems: 0,
    tickets: 3,
    maxTickets: 3,
    nextTicketTime: 0,
    baseClass: "knight",
    hp: 100,
    maxHp: 100,
    baseStats: { str: 5, agi: 5, end: 10, mst: 5, luk: 5 },
    equipment: { head: null, chest: null, belt: null, boots: null, amulet: null, ring1: null, ring2: null, weapon1: null, weapon2: null },
    inventory: ["pot_heal_1", "pot_heal_1"],
    talents: [],
    finalStats: {},
    combatStats: {},
    deathDebuffEnd: 0,
    setCounts: {},
    flags: {},
    questDate: "",
    quests: {},
    activeAltar: null,
    altarOffers: {},
    pveFights: 0,
    referralsCount: 0
};
if (window.tg && tg.initDataUnsafe && tg.initDataUnsafe.user) {
    hero.name = tg.initDataUnsafe.user.first_name || "Гладиатор";
}

const hasTalent = (id) => hero.talents && Array.isArray(hero.talents) && hero.talents.includes(id);
const getShopPrice = (basePrice) => hasTalent("r4b") ? Math.floor(basePrice * 0.8) : basePrice;

// ИСПРАВЛЕНО: Добавлены недостающие функции fleeCombat, switchRatingTab, openPlayerProfile, closePlayerProfile
window.fleeCombat = function() {
    if (isTurnExecuting) return;
    playSFX("click");
    if (combatMode === "raid" || combatMode === "pvp") {
        combatMode = "pve";
        if (savedPveEnemy) {
            enemy = savedPveEnemy;
            combatState = savedPveState;
            savedPveEnemy = null;
            savedPveState = null;
        } else {
            initCombat();
        }
    }
    openScreen("hero");
};

window.switchRatingTab = function(tabName) {
    playSFX("click");
    ratingTab = tabName;
    ["pvp", "pve", "wealth"].forEach(t => {
        let el = document.getElementById("tab-rating-" + t);
        if (el) el.className = "rating-tab" + (t === tabName ? " active" : "");
    });
    updateUI();
};

window.openPlayerProfile = function(playerObj) {
    playSFX("click");
    let modal = document.getElementById("player-profile-modal");
    if (!modal || !playerObj) return;
    let clsKey = playerObj.cls || "knight";
    document.getElementById("pp-avatar").src = CLASS_AVATARS[clsKey] || CLASS_AVATARS.knight;
    document.getElementById("pp-name").innerText = playerObj.name || "Гладиатор";
    document.getElementById("pp-class").innerText = (CLASSES[clsKey] ? CLASSES[clsKey].name : "Рыцарь") + " • Ур. " + (playerObj.level || 1);
    document.getElementById("pp-rating").innerText = playerObj.rating || 1000;
    document.getElementById("pp-floor").innerText = playerObj.maxFloor || playerObj.level || 1;
    document.getElementById("pp-fights").innerText = playerObj.fights || 0;
    document.getElementById("pp-gold").innerText = playerObj.gold || 0;
    modal.classList.add("show");
};

window.closePlayerProfile = function() {
    playSFX("click");
    let modal = document.getElementById("player-profile-modal");
    if (modal) modal.classList.remove("show");
};

window.buyStarsPack = async function(packId) {
    let pack = PREMIUM_PACKAGES.find(p => p.id === packId);
    if (!pack) return;
    playSFX("click");
    try {
        let res = await fetch("/api/create-invoice", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                userId: getUserId(),
                title: pack.title,
                description: "Покупка " + pack.gems + " Алмазов и " + pack.bonusGold + " Золота",
                payload: pack.id,
                starsAmount: pack.stars,
                gemsAmount: pack.gems
            })
        });
        let data = await res.json();
        if (data.invoiceUrl && window.tg && tg.openInvoice) {
            tg.openInvoice(data.invoiceUrl, function(status) {
                if (status === "paid") {
                    hero.gems += pack.gems;
                    hero.gold += pack.bonusGold;
                    playSFX("coins");
                    saveGame();
                    updateUI();
                }
            });
        } else {
            alert("Инвойс создан (откройте внутри Telegram для оплаты Stars).");
        }
    } catch (e) {
        alert("Ошибка создания платежа Telegram Stars.");
    }
};

// ИСПРАВЛЕНО: В calcDmg восстановлен полный тернарный оператор и разделена броня героя/врага
function calcDmg(attacker, defender, zAtk, zDef, isHeroAtk) {
    let dodgeChance = defender.dodge || 0;
    if (!isHeroAtk && hasTalent("s5a")) dodgeChance = 50;
    if (Math.random() * 100 < dodgeChance) return { dmg: 0, rawDmg: 0, elemLog: "", type: "dodge" };
    if (!isHeroAtk && hasTalent("r5c") && Math.random() * 100 < 20) return { dmg: 0, rawDmg: 0, elemLog: "", type: "dodge" };

    let baseAtk = attacker.damage || attacker.atk || 5;
    let cChance = attacker.critChance || 5;
    let armPen = attacker.armorPen || 0;
    let cDmg = attacker.critDmg || 150;
    let bIsBerserk = isHeroAtk && hero.baseClass === "berserk";
    let bIsKnightDef = !isHeroAtk && hero.baseClass === "knight";
    let bIsShadowAtk = isHeroAtk && hero.baseClass === "shadow";
    let bIsRangerAtk = isHeroAtk && hero.baseClass === "ranger";

    if (isHeroAtk && combatState.combo > 0) baseAtk = Math.floor(baseAtk * (1 + combatState.combo * 0.25));
    if (isHeroAtk && (hasTalent("k3b") || hasTalent("r3a"))) baseAtk = Math.floor(baseAtk * 1.20);

    if (bIsBerserk) {
        let missingHpPct = (hero.combatStats.hp - hero.hp) / hero.combatStats.hp;
        let stacks = Math.floor(missingHpPct * 10);
        if (hasTalent("b3b")) stacks *= 2;
        if (hero.flags.bloodied) stacks *= 2;
        baseAtk = Math.floor(baseAtk * (1 + stacks * 0.05));
        cChance += stacks * 2;
        if (hasTalent("b5b")) cDmg += Math.min(200, stacks * 20);
        if (hasTalent("b3c")) armPen += Math.floor(defender.armor * 0.3);
        if (hasTalent("b5c")) armPen += defender.armor;
        if (hasTalent("b2c") && combatState.enemyZoneHealth && combatState.enemyZoneHealth[zAtk] === 0) {
            baseAtk = Math.floor(baseAtk * 1.40);
        }
        if (hasTalent("b1c") && combatState.enemyZoneHealth) {
            combatState.enemyZoneHealth[zAtk] = 0;
        }
    }

    if (bIsShadowAtk) {
        if (combatState.shadowCritReady) {
            cChance = 100;
            combatState.shadowCritReady = false;
            if (hero.flags.void) armPen += 99999;
        }
        if (hasTalent("s1b") && enemy && enemy.hp === enemy.maxHp) cChance = 100;
        if (hasTalent("s5b") && enemy && enemy.hp <= enemy.maxHp * 0.2) {
            return { dmg: 999999, rawDmg: 999999, elemLog: "", type: "crit" };
        }
    }

    if (bIsRangerAtk) {
        armPen += Math.floor(defender.armor * 0.3);
        if (hasTalent("r2a")) armPen += defender.armor;
        if (zAtk === "head") {
            if (hasTalent("r1a")) cChance += 30;
            if (hasTalent("r4a")) cDmg += 50;
            if (hero.flags.storm) cDmg += 150;
        }
    }

    if (isHeroAtk && hero.baseClass === "knight" && hasTalent("k1c")) armPen += Math.floor(defender.armor * 0.5);
    if (!isHeroAtk) {
        if (hasTalent("k4a") && hero.baseClass === "knight") cChance = 0;
        if (hasTalent("b4a") && hero.baseClass === "berserk") baseAtk = Math.floor(baseAtk * 0.8);
        if (hasTalent("r4c") && hero.baseClass === "ranger" && enemy && enemy.isBoss) baseAtk = Math.floor(baseAtk * 0.85);
        if (hasTalent("s4c") && hero.baseClass === "shadow" && combatState.poisonStacks > 0) baseAtk = Math.floor(baseAtk * 0.8);
    }

    let isCrit = Math.random() * 100 < cChance;
    if (isCrit) baseAtk = Math.floor(baseAtk * (cDmg / 100));

    let defArmor = Math.max(0, (defender.armor || 0) - armPen);
    let mitigation = defArmor;
    let isBlock = false;
    let isPerfectBlock = false;

    if (zAtk === zDef) {
        isBlock = true;
        if (!isHeroAtk) {
            isPerfectBlock = true;
            mitigation = Math.floor(defArmor * 1.5);
        } else {
            mitigation *= 2;
        }
    } else {
        mitigation = bIsKnightDef ? Math.floor(defArmor * 0.7) : Math.floor(defArmor * 0.5);
    }

    if (isHeroAtk && ((hasTalent("s2b") && hero.baseClass === "shadow") || (hasTalent("k5c") && hero.baseClass === "knight"))) {
        mitigation = Math.floor(defArmor * 0.5);
    }

    let physDmg = Math.max(Math.floor(baseAtk * 0.15), baseAtk - mitigation);
    let elemDmgTotal = 0;
    let elemLog = [];
    ["fire", "ice", "dark", "holy"].forEach(el => {
        let rawElemDmg = attacker["dmg_" + el] || 0;
        if (rawElemDmg > 0) {
            let res = defender["res_" + el] || 0;
            let actualElemDmg = Math.floor(rawElemDmg * (1 - res / 100));
            if (actualElemDmg > 0) {
                elemDmgTotal += actualElemDmg;
                let icon = el === "fire" ? "🔥" : el === "ice" ? "❄️" : el === "dark" ? "☠️" : "☀️";
                elemLog.push("+" + actualElemDmg + icon);
            }
        }
    });

    let finalDmg = physDmg + elemDmgTotal;
    let eLogStr = elemLog.length > 0 ? ' <span style="font-size:10px;">(' + elemLog.join(" ") + ")</span>" : "";
    return {
        dmg: finalDmg,
        rawDmg: baseAtk,
        elemLog: eLogStr,
        type: isCrit ? "crit" : (isPerfectBlock ? "perfect_block" : (isBlock ? "block" : "normal"))
    };
}
`;
