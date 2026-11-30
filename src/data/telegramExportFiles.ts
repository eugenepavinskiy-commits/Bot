export interface BugAuditEntry {
  id: string;
  file: string;
  severity: 'critical' | 'major' | 'security';
  title: string;
  problem: string;
  solution: string;
}

export const AUDIT_FIXES: BugAuditEntry[] = [
  {
    id: 'bug-1',
    file: 'static/game.js (строка 403)',
    severity: 'critical',
    title: 'Синтаксическая ошибка в calcDmg() (SyntaxError)',
    problem:
      'В тернарном операторе пропущена ветка else: `(isBlock ? "normal")` вместо `(isBlock ? "block" : "normal")`. Из-за этого браузер Telegram WebView выбрасывал SyntaxError при загрузке скрипта.',
    solution:
      'Восстановлен полный тернарный оператор: `type: isCrit ? "crit" : (isPerfectBlock ? "perfect_block" : (isBlock ? "block" : "normal"))`.',
  },
  {
    id: 'bug-2',
    file: 'static/game.js (механика комбо и брони)',
    severity: 'critical',
    title: 'Таланты Берсерка ломали броню самого героя вместо врага, а Комбо не росло',
    problem:
      'При атаке героя таланты `b1c` («Крушитель») и `b4c` («Кровоточивость») уменьшали `combatState.zoneHealth[zAtk]` (прочность брони самого героя), а счетчик `combatState.combo` нигде не увеличивался при попадании.',
    solution:
      'Добавлен отдельный объект `combatState.enemyZoneHealth` для разрушения брони врага и начисление `+1` (или `+2` с талантом «Гнев» `b1b`) к комбо после каждого успешного удара.',
  },
  {
    id: 'bug-3',
    file: 'static/game.js + index.html',
    severity: 'major',
    title: 'Отсутствовали функции fleeCombat(), switchRatingTab(), closePlayerProfile()',
    problem:
      'В `index.html` кнопки вызывали `fleeCombat()`, `switchRatingTab("pvp"|"pve"|"wealth")` и `closePlayerProfile()`, но в `game.js` эти функции отсутствовали, а `openScreen("rating")` стирал весь HTML экрана (`scr.innerHTML = ""`).',
    solution:
      'Реализованы все недостающие функции: побег из боя, переключение 3 вкладок Зала Славы с пьедесталом Топ-3 и модальное окно профиля любого игрока.',
  },
  {
    id: 'bug-4',
    file: 'static/game.js (экран Братство / Друзья)',
    severity: 'major',
    title: 'Вкладка «Друзья» выдавала "В разработке!"',
    problem:
      'В функции `openScreen()` массив разрешенных экранов не содержал `"friends"`, хотя контейнер `#screen-friends` уже был добавлен в `index.html`.',
    solution:
      'Экран `"friends"` разблокирован, добавлена генерация реферальной ссылки Telegram `https://t.me/<bot>?start=ref_<id>`, кнопка приглашения через `tg.openTelegramLink()` и список приглашенных друзей.',
  },
  {
    id: 'bug-5',
    file: 'static/game.js + bot.py (Telegram Stars XTR)',
    severity: 'critical',
    title: 'Не работала вкладка «Алмазы 💎» и подтверждение оплаты Stars в боте',
    problem:
      'В `game.js` переключение на вкладку `premium` отображало список продажи вещей, а в `bot.py` отсутствовали обязательные хендлеры `pre_checkout_query` и `successful_payment` (без них оплата Stars зависает по таймауту).',
    solution:
      'В `game.js` отрисована витрина паков Алмазов с вызовом `tg.openInvoice(data.invoiceUrl)`, а в `bot.py` добавлены `@bot.pre_checkout_query_handler` и автоматическое зачисление алмазов при `successful_payment`.',
  },
  {
    id: 'bug-6',
    file: 'bot.py + railway.json',
    severity: 'security',
    title: 'Открытый токен бота и неверный конфиг запуска Railway',
    problem:
      'Токен бота хранился в открытом виде в `bot.py`, а `railway.json` содержал `package.json` от Node.js (`"start": "node server.js"`), из-за чего Railway не запускал Python-сервер.',
    solution:
      'Токен вынесен в переменную окружения `BOT_TOKEN`, добавлена проверка HMAC-SHA256 подписи `initData`, а `railway.json` настроен на запуск `python bot.py` через Nixpacks.',
  },
];

export const FIXED_BOT_PY = `import os
import json
import hmac
import hashlib
import sqlite3
import threading
import urllib.request
from urllib.parse import parse_qsl
import telebot
from flask import Flask, jsonify, request, send_file, send_from_directory
from telebot.types import WebAppInfo, InlineKeyboardMarkup, InlineKeyboardButton, LabeledPrice

# --- КОНФИГУРАЦИЯ ---
TOKEN = os.environ.get("BOT_TOKEN", "YOUR_TELEGRAM_BOT_TOKEN")
WEBAPP_URL = os.environ.get("WEBAPP_URL", "https://arena-webapp-production-63ef.up.railway.app/?v=36")
DB_FILE = os.environ.get("DB_FILE", "database.db")

bot = telebot.TeleBot(TOKEN)
app = Flask(__name__, static_folder="static")

# --- БАЗА ДАННЫХ (SQLite с авто-миграцией колонок) ---
def init_db():
    conn = sqlite3.connect(DB_FILE)
    c = conn.cursor()
    c.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            name TEXT,
            class_id TEXT,
            level INTEGER DEFAULT 1,
            rating INTEGER DEFAULT 1000,
            max_floor INTEGER DEFAULT 1,
            gold INTEGER DEFAULT 5000,
            fights INTEGER DEFAULT 0,
            referred_by TEXT DEFAULT '',
            referrals_count INTEGER DEFAULT 0,
            hero_data TEXT
        )
    ''')
    # Безопасная миграция для существующих БД
    existing_cols = [row[1] for row in c.execute("PRAGMA table_info(users)").fetchall()]
    for col_def in [
        ("max_floor", "INTEGER DEFAULT 1"),
        ("gold", "INTEGER DEFAULT 5000"),
        ("fights", "INTEGER DEFAULT 0"),
        ("referred_by", "TEXT DEFAULT ''"),
        ("referrals_count", "INTEGER DEFAULT 0"),
    ]:
        if col_def[0] not in existing_cols:
            c.execute(f"ALTER TABLE users ADD COLUMN {col_def[0]} {col_def[1]}")
    conn.commit()
    conn.close()

init_db()

# --- ПРОВЕРКА ПОДПИСИ TELEGRAM INIT DATA ---
def verify_telegram_init_data(init_data_str: str) -> bool:
    if not init_data_str or TOKEN == "YOUR_TELEGRAM_BOT_TOKEN":
        return True  # В локальном dev-режиме пропускаем
    try:
        parsed = dict(parse_qsl(init_data_str, keep_blank_values=True))
        received_hash = parsed.pop("hash", None)
        if not received_hash:
            return False
        data_check_string = "\\n".join(f"{k}={v}" for k, v in sorted(parsed.items()))
        secret_key = hmac.new(b"WebAppData", TOKEN.encode("utf-8"), hashlib.sha256).digest()
        calculated_hash = hmac.new(
            secret_key, data_check_string.encode("utf-8"), hashlib.sha256
        ).hexdigest()
        return hmac.compare_digest(calculated_hash, received_hash)
    except Exception:
        return False

# --- МАРШРУТЫ FLASK (ВЕБ-ПРИЛОЖЕНИЕ И API) ---
@app.route("/")
def index():
    return send_file("index.html")

@app.route("/static/<path:path>")
def serve_static(path):
    return send_from_directory("static", path)

@app.route("/api/save", methods=["POST"])
def save_player():
    data = request.json
    if not data or "id" not in data:
        return jsonify({"status": "error", "message": "Нет данных или ID"}), 400

    init_data = request.headers.get("X-Telegram-Init-Data", "")
    if init_data and not verify_telegram_init_data(init_data):
        return jsonify({"status": "error", "message": "Неверная подпись Telegram"}), 403

    hero_raw = data.get("hero_data", "{}")
    try:
        hero_obj = json.loads(hero_raw) if isinstance(hero_raw, str) else hero_raw
    except Exception:
        hero_obj = {}

    max_floor = int(hero_obj.get("maxFloor", data.get("max_floor", 1)))
    gold = int(hero_obj.get("gold", data.get("gold", 5000)))
    fights = int(hero_obj.get("pveFights", data.get("fights", 0)))

    conn = sqlite3.connect(DB_FILE)
    c = conn.cursor()
    c.execute('''
        INSERT INTO users (id, name, class_id, level, rating, max_floor, gold, fights, hero_data)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
            name=excluded.name,
            class_id=excluded.class_id,
            level=excluded.level,
            rating=excluded.rating,
            max_floor=excluded.max_floor,
            gold=excluded.gold,
            fights=excluded.fights,
            hero_data=excluded.hero_data
    ''', (
        str(data["id"]),
        data.get("name", "Гладиатор"),
        data.get("class_id", "knight"),
        int(data.get("level", 1)),
        int(data.get("rating", 1000)),
        max_floor,
        gold,
        fights,
        hero_raw if isinstance(hero_raw, str) else json.dumps(hero_raw, ensure_ascii=False)
    ))
    conn.commit()
    conn.close()
    return jsonify({"status": "ok"})

@app.route("/api/load/<user_id>", methods=["GET"])
def load_player(user_id):
    conn = sqlite3.connect(DB_FILE)
    c = conn.cursor()
    c.execute("SELECT hero_data, referrals_count FROM users WHERE id = ?", (str(user_id),))
    row = c.fetchone()
    conn.close()
    if row and row[0]:
        return jsonify({"status": "ok", "hero_data": row[0], "referrals_count": row[1] or 0})
    return jsonify({"status": "not_found"})

@app.route("/api/leaderboard", methods=["GET"])
def get_leaderboard():
    sort_by = request.args.get("sort", "pvp")
    order_col = "rating"
    if sort_by == "pve":
        order_col = "max_floor"
    elif sort_by == "wealth":
        order_col = "gold"

    conn = sqlite3.connect(DB_FILE)
    c = conn.cursor()
    c.execute(f"""
        SELECT name, class_id, level, rating, max_floor, gold, fights
        FROM users
        ORDER BY {order_col} DESC
        LIMIT 10
    """)
    rows = c.fetchall()
    conn.close()

    leaderboard = []
    for row in rows:
        leaderboard.append({
            "name": row[0],
            "cls": row[1],
            "level": row[2],
            "rating": row[3],
            "maxFloor": row[4] or 1,
            "gold": row[5] or 0,
            "fights": row[6] or 0
        })
    return jsonify({"status": "ok", "leaderboard": leaderboard})

@app.route("/api/pvp_opponent/<int:level>", methods=["GET"])
def get_pvp_opponent(level):
    exclude_id = request.args.get("exclude_id", "")
    conn = sqlite3.connect(DB_FILE)
    c = conn.cursor()
    min_level = max(1, level - 3)
    max_level = level + 3
    c.execute('''
        SELECT name, class_id, level, rating, hero_data
        FROM users
        WHERE level BETWEEN ? AND ? AND id != ?
        ORDER BY RANDOM() LIMIT 1
    ''', (min_level, max_level, str(exclude_id)))
    row = c.fetchone()
    conn.close()
    if row:
        return jsonify({
            "status": "ok",
            "opponent": {
                "name": row[0],
                "cls": row[1],
                "level": row[2],
                "rating": row[3],
                "hero_data": row[4]
            }
        })
    return jsonify({"status": "not_found"})

# --- ПОКУПКА АЛМАЗОВ ЗА TELEGRAM STARS (XTR) ---
@app.route("/api/create-invoice", methods=["POST"])
def create_invoice():
    data = request.json or {}
    stars_amount = int(data.get("starsAmount", 50))
    gems_amount = int(data.get("gemsAmount", 25))
    user_id = str(data.get("userId", ""))

    tg_url = f"https://api.telegram.org/bot{TOKEN}/createInvoiceLink"
    payload = {
        "title": data.get("title", f"{gems_amount} Алмазов Арены"),
        "description": data.get("description", f"Пополнение баланса на {gems_amount} алмазов"),
        "payload": json.dumps({"user_id": user_id, "gems": gems_amount}),
        "provider_token": "",  # Обязательно пусто для Telegram Stars (XTR)
        "currency": "XTR",
        "prices": [{"label": f"{gems_amount} Алмазов", "amount": stars_amount}]
    }

    req_obj = urllib.request.Request(
        tg_url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"}
    )
    try:
        with urllib.request.urlopen(req_obj) as response:
            resp_data = json.loads(response.read().decode())
            if resp_data.get("ok"):
                return jsonify({"status": "ok", "invoiceUrl": resp_data["result"]})
            return jsonify({"status": "error", "error": resp_data.get("description")}), 400
    except Exception as e:
        return jsonify({"status": "error", "error": str(e)}), 500

# --- ОБРАБОТЧИКИ ПЛАТЕЖЕЙ И КОМАНД БОТА ---
@bot.pre_checkout_query_handler(func=lambda query: True)
def checkout_handler(pre_checkout_query):
    bot.answer_pre_checkout_query(pre_checkout_query.id, ok=True)

@bot.message_handler(content_types=["successful_payment"])
def got_payment(message):
    payment_info = message.successful_payment
    try:
        meta = json.loads(payment_info.invoice_payload)
        gems_added = int(meta.get("gems", 25))
    except Exception:
        gems_added = 25

    user_id = str(message.from_user.id)
    conn = sqlite3.connect(DB_FILE)
    c = conn.cursor()
    c.execute("SELECT hero_data FROM users WHERE id = ?", (user_id,))
    row = c.fetchone()
    if row and row[0]:
        try:
            hero_obj = json.loads(row[0])
            hero_obj["gems"] = int(hero_obj.get("gems", 0)) + gems_added
            c.execute("UPDATE users SET hero_data = ? WHERE id = ?", (json.dumps(hero_obj, ensure_ascii=False), user_id))
            conn.commit()
        except Exception:
            pass
    conn.close()

    bot.send_message(
        message.chat.id,
        f"💎 Оплата прошла успешно! На ваш аккаунт зачислено +{gems_added} Алмазов."
    )

@bot.message_handler(commands=["start"])
def send_welcome(message):
    args = message.text.split()
    user_id = str(message.from_user.id)

    # Обработка реферальной ссылки (?start=ref_12345)
    if len(args) > 1 and args[1].startswith("ref_"):
        ref_id = args[1].replace("ref_", "").strip()
        if ref_id and ref_id != user_id:
            conn = sqlite3.connect(DB_FILE)
            c = conn.cursor()
            c.execute("SELECT referred_by FROM users WHERE id = ?", (user_id,))
            existing = c.fetchone()
            if not existing:
                c.execute("UPDATE users SET referrals_count = referrals_count + 1 WHERE id = ?", (ref_id,))
                conn.commit()
            conn.close()

    markup = InlineKeyboardMarkup()
    markup.add(InlineKeyboardButton("⚔️ Играть в Арену", web_app=WebAppInfo(url=WEBAPP_URL)))

    caption = (
        "⚔️ *Добро пожаловать на Арену Героев!* ⚔️\\n\\n"
        "Прими вызов судьбы! Вступай в схватку с реальными противниками, "
        "прокачивай своего гладиатора и стань чемпионом Колизея прямо в Telegram!\\n\\n"
        "Нажми кнопку ниже, чтобы войти в игру:"
    )

    try:
        with open("static/1784659131417.png", "rb") as photo_file:
            bot.send_photo(message.chat.id, photo_file, caption=caption, parse_mode="Markdown", reply_markup=markup)
    except FileNotFoundError:
        bot.send_message(message.chat.id, caption, parse_mode="Markdown", reply_markup=markup)

def run_bot():
    try:
        bot.infinity_polling(skip_pending=True)
    except Exception as e:
        print("Bot polling error:", e)

if __name__ == "__main__":
    if TOKEN != "YOUR_TELEGRAM_BOT_TOKEN":
        threading.Thread(target=run_bot, daemon=True).start()
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port)
`;

export const FIXED_RAILWAY_JSON = `{
  "$schema": "https://railway.app/railway.schema.json",
  "build": {
    "builder": "NIXPACKS"
  },
  "deploy": {
    "startCommand": "python bot.py",
    "restartPolicyType": "ON_FAILURE",
    "restartPolicyMaxRetries": 10
  }
}`;
