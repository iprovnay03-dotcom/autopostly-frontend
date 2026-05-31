import React, { useMemo, useState, useEffect } from "react";

const API_URL = "https://autopostly-backend.onrender.com/api";

const platforms = ["Telegram", "VK", "YouTube", "Instagram", "TikTok"];

const defaultGoals = [
  { name: "Без цели", description: "Создайте свою цель, чтобы AutoPostly подстраивал контент под нужный результат." },
  { name: "Продажи", description: "Контент подводит аудиторию к покупке, заявке или консультации." },
  { name: "Лиды", description: "Публикации собирают заявки, контакты и входящие сообщения." },
  { name: "Охваты", description: "Больше реакций, комментариев, репостов и новых подписчиков." },
  { name: "Экспертность", description: "Показывайте опыт, кейсы и доверие к вашему бренду." },
];

const IDEA_PAGE = "Из одной идеи — контент на неделю";
const pages = ["Календарь", "Цели", IDEA_PAGE, "Черновики", "Медиа", "Аналитика", "ИИ-помощник", "Умное время", "Подключения"];

function Button({ children, light = false, className = "", ...props }) {
  return (
    <button {...props} className={`rounded-xl px-5 py-3 text-sm font-medium transition ${light ? "border border-neutral-300 bg-white text-neutral-950 hover:bg-neutral-50" : "bg-neutral-950 text-white hover:bg-neutral-800"} ${className}`}>
      {children}
    </button>
  );
}

function Badge({ children }) {
  return <span className="rounded-full border border-neutral-200 bg-white px-4 py-2 text-sm text-neutral-700 shadow-sm">{children}</span>;
}

function Card({ children, className = "" }) {
  return <div className={`rounded-3xl border border-neutral-200 bg-white shadow-sm ${className}`}>{children}</div>;
}

// API функции
async function apiRequest(endpoint, method = "GET", body = null, token = null) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const options = { method, headers };
  if (body) options.body = JSON.stringify(body);
  const res = await fetch(`${API_URL}${endpoint}`, options);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Ошибка сервера");
  return data;
}

export default function AutoPostlyApp() {
  const [page, setPage] = useState("Календарь");
  const [channel, setChannel] = useState("Telegram");
  const [goal, setGoal] = useState("Без цели");
  const [prompt, setPrompt] = useState("Запуск новой услуги для малого бизнеса");
  const [tasks, setTasks] = useState([]);
  const [workspaces] = useState([{ name: "Основной проект", goal: "Без цели", platforms: ["Telegram"] }]);
  const [activeWorkspace] = useState("Основной проект");
  const [postModalOpen, setPostModalOpen] = useState(false);
  const [newPostTitle, setNewPostTitle] = useState("");
  const [newPostDay, setNewPostDay] = useState("1");
  const [newPostTime, setNewPostTime] = useState("12:00");
  const [newPostText, setNewPostText] = useState("");
  const [newPostPlatforms, setNewPostPlatforms] = useState(["Telegram"]);
  const [goalSavedMessage, setGoalSavedMessage] = useState("");
  const [goals] = useState(defaultGoals);
  const daysInMonth = 31;
  const days = useMemo(() => Array.from({ length: daysInMonth }, (_, i) => i + 1), []);
  const [weekPlanGenerated, setWeekPlanGenerated] = useState(false);
  const [weekPlan, setWeekPlan] = useState([]);
  const [drafts, setDrafts] = useState([]);
  const [aiMessage, setAiMessage] = useState("");
  const [aiPlatform, setAiPlatform] = useState("VK");
  const [aiContentType, setAiContentType] = useState("Продажа");
  const [aiTone, setAiTone] = useState("Дружелюбный");
  const [aiMessages, setAiMessages] = useState([
    { role: "assistant", text: "Привет! Я помогу написать пост, сценарий, прогрев, контент-план или рекламный текст. Опишите задачу — я сразу соберу готовый материал." }
  ]);
  const [lastAiAnswer, setLastAiAnswer] = useState("");
  const [mediaFiles] = useState([]);
  const [authModal, setAuthModal] = useState(null);
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPhone, setAuthPhone] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authPasswordRepeat, setAuthPasswordRepeat] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [token, setToken] = useState(null);
  const [connections, setConnections] = useState([
    { platform: "Telegram", status: "not_connected", method: "Telegram-бот", account: "", color: "#2AABEE", description: "Добавьте бота @AutoPostly_RuBot администратором в ваш канал." },
    { platform: "VK", status: "not_connected", method: "VK OAuth", account: "", color: "#4680C2", description: "Подключение через VK OAuth. Скоро будет доступно." },
    { platform: "YouTube", status: "not_connected", method: "Google OAuth", account: "", color: "#FF0000", description: "Подключение через Google OAuth. Скоро будет доступно." },
    { platform: "Instagram", status: "not_connected", method: "Meta OAuth", account: "", color: "#E1306C", description: "Подключение через Meta Graph API. Скоро будет доступно." },
    { platform: "TikTok", status: "not_connected", method: "TikTok OAuth", account: "", color: "#69C9D0", description: "Подключение через TikTok API. Скоро будет доступно." },
  ]);
  const [connectionMessage, setConnectionMessage] = useState("");
  const [telegramChannelId, setTelegramChannelId] = useState("");
  const [connectLoading, setConnectLoading] = useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);

  // Загружаем пользователя из localStorage при старте
  useEffect(() => {
    const savedToken = localStorage.getItem("ap_token");
    const savedUser = localStorage.getItem("ap_user");
    if (savedToken && savedUser) {
      setToken(savedToken);
      setCurrentUser(JSON.parse(savedUser));
      loadPosts(savedToken);
      loadConnections(savedToken);
    }
  }, []);

  const loadPosts = async (t) => {
    try {
      const posts = await apiRequest("/posts", "GET", null, t);
      setTasks(posts.map(p => ({
        id: p.id,
        day: new Date(p.scheduledAt).getDate(),
        time: new Date(p.scheduledAt).toTimeString().slice(0, 5),
        title: p.title,
        platform: p.platforms?.[0] || "Telegram",
        state: p.status,
        text: p.text,
        workspace: p.workspace,
      })));
    } catch (err) {
      console.error("Ошибка загрузки постов:", err);
    }
  };

  const loadConnections = async (t) => {
    try {
      const data = await apiRequest("/connections", "GET", null, t);
      setConnections(prev => prev.map(c => {
        const key = c.platform.toLowerCase();
        const conn = data[key];
        return conn ? { ...c, status: conn.connected ? "connected" : "not_connected", account: conn.channel || "" } : c;
      }));
    } catch (err) {
      console.error("Ошибка загрузки подключений:", err);
    }
  };

  const handleLogin = async () => {
    if (!authEmail.trim() || !authPassword.trim()) { setAuthMessage("Введите email и пароль."); return; }
    setAuthLoading(true);
    try {
      const data = await apiRequest("/auth/login", "POST", { email: authEmail, password: authPassword });
      setToken(data.token);
      setCurrentUser(data.user);
      localStorage.setItem("ap_token", data.token);
      localStorage.setItem("ap_user", JSON.stringify(data.user));
      await loadPosts(data.token);
      await loadConnections(data.token);
      setAuthModal(null);
      setPage("Календарь");
    } catch (err) {
      setAuthMessage(err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!authName.trim() || !authEmail.trim() || !authPassword.trim()) { setAuthMessage("Заполните все поля."); return; }
    if (authPassword !== authPasswordRepeat) { setAuthMessage("Пароли не совпадают."); return; }
    setAuthLoading(true);
    try {
      const data = await apiRequest("/auth/register", "POST", { name: authName, email: authEmail, phone: authPhone, password: authPassword });
      setToken(data.token);
      setCurrentUser(data.user);
      localStorage.setItem("ap_token", data.token);
      localStorage.setItem("ap_user", JSON.stringify(data.user));
      setAuthModal(null);
      setPage("Календарь");
    } catch (err) {
      setAuthMessage(err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setToken(null);
    setTasks([]);
    localStorage.removeItem("ap_token");
    localStorage.removeItem("ap_user");
  };

  const connectTelegram = async () => {
    if (!token) { setConnectionMessage("Сначала войдите в аккаунт."); return; }
    if (!telegramChannelId.trim()) { setConnectionMessage("Введите @username канала."); return; }
    setConnectLoading(true);
    try {
      const data = await apiRequest("/connections/telegram", "POST", { channelId: telegramChannelId }, token);
      setConnectionMessage("✅ " + data.message);
      await loadConnections(token);
      setTelegramChannelId("");
    } catch (err) {
      setConnectionMessage("❌ " + err.message);
    } finally {
      setConnectLoading(false);
    }
  };

  const disconnectPlatform = async (platform) => {
    if (!token) return;
    try {
      await apiRequest(`/connections/${platform.toLowerCase()}`, "DELETE", null, token);
      setConnectionMessage(`${platform} отключён.`);
      await loadConnections(token);
    } catch (err) {
      setConnectionMessage("Ошибка: " + err.message);
    }
  };

  const createPost = async () => {
    if (!token) { alert("Сначала войдите в аккаунт"); return; }
    const title = newPostTitle.trim() || "Новая публикация";
    const selected = newPostPlatforms.length ? newPostPlatforms : [channel];
    const now = new Date();
    now.setDate(Number(newPostDay));
    const [hours, minutes] = newPostTime.split(":");
    now.setHours(Number(hours), Number(minutes), 0, 0);
    try {
      await apiRequest("/posts", "POST", {
        title, text: newPostText, platforms: selected,
        scheduledAt: now.toISOString(), workspace: activeWorkspace, goal,
      }, token);
      await loadPosts(token);
      setNewPostTitle(""); setNewPostText(""); setNewPostPlatforms([channel]);
      setPostModalOpen(false); setPage("Календарь");
    } catch (err) {
      alert("Ошибка: " + err.message);
    }
  };

  const deletePost = async (post) => {
    if (!token || !post.id) return;
    try {
      await apiRequest(`/posts/${post.id}`, "DELETE", null, token);
      await loadPosts(token);
    } catch (err) {
      setTasks(cur => cur.filter(p => p !== post));
    }
  };

  const addWeek = () => {
    const topic = prompt.trim() || "Новая идея";
    setWeekPlan([
      { day: 1, time: "10:00", title: `Анонс: ${topic}`, type: "Пост-анонс", text: `Сегодня рассказываем про: ${topic}.` },
      { day: 2, time: "12:00", title: `Польза: ${topic}`, type: "Полезный пост", text: `3 главные мысли по теме «${topic}».` },
      { day: 3, time: "15:00", title: `Кейс: ${topic}`, type: "Кейс", text: `Пример из практики по теме «${topic}».` },
      { day: 4, time: "18:00", title: `Вопрос: ${topic}`, type: "Вовлечение", text: `Вопрос аудитории по теме «${topic}».` },
      { day: 5, time: "11:00", title: `Продажа: ${topic}`, type: "Продающий пост", text: `Как ${topic} решает вашу задачу.` },
      { day: 6, time: "14:00", title: `Видео: ${topic}`, type: "Сценарий", text: `Короткий сценарий по теме «${topic}».` },
      { day: 7, time: "19:00", title: `Итог: ${topic}`, type: "Итоговый пост", text: `Главные выводы недели по теме «${topic}».` },
    ]);
    setWeekPlanGenerated(true);
  };

  const generate = () => {
    const topic = aiMessage.trim() || "пост для соцсетей";
    const answer = `🔥 ${topic}\n\nИногда достаточно одного правильного решения.\n\nЧто вы получаете:\n✔ понятное решение;\n✔ аккуратный подход;\n✔ поддержку на каждом этапе.\n\n📩 Напишите нам — расскажем подробнее.`;
    setAiMessages(cur => [...cur, { role: "user", text: topic }, { role: "assistant", text: answer }]);
    setLastAiAnswer(answer);
    setAiMessage("");
  };

  const saveAiToDrafts = () => {
    const text = lastAiAnswer;
    if (!text) return;
    setDrafts(cur => [...cur, { title: `ИИ: ${aiContentType}`, text, platform: aiPlatform, goal, updated: "Сегодня" }]);
    setPage("Черновики");
  };

  const togglePostPlatform = (p) => setNewPostPlatforms(cur => cur.includes(p) ? cur.filter(x => x !== p) : [...cur, p]);

  const content = () => {
    if (page === "Цели") return (
      <div>
        {goalSavedMessage && <div className="mb-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-700">{goalSavedMessage}</div>}
        <div className="grid gap-4 md:grid-cols-2">
          {goals.map(g => (
            <button key={g.name} onClick={() => setGoal(g.name)} className={`rounded-3xl border p-6 text-left transition ${goal === g.name ? "border-neutral-950 bg-neutral-950 text-white" : "border-neutral-200 bg-white hover:border-neutral-400"}`}>
              <p className="text-2xl font-semibold">{g.name}</p>
              <p className={`mt-3 text-sm leading-6 ${goal === g.name ? "text-white/70" : "text-neutral-500"}`}>{g.description}</p>
            </button>
          ))}
        </div>
      </div>
    );

    if (page === IDEA_PAGE) return (
      <div className="space-y-5">
        <div className="rounded-3xl border border-neutral-200 bg-white p-6">
          <label className="block">
            <span className="text-base font-medium">О чём будет контент?</span>
            <textarea value={prompt} onChange={e => setPrompt(e.target.value)} className="mt-4 min-h-32 w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-neutral-950" placeholder="Напишите идею..." />
          </label>
          <Button className="mt-4" onClick={addWeek}>Создать план</Button>
        </div>
        {weekPlanGenerated && (
          <div className="rounded-3xl border border-neutral-200 bg-white p-6">
            <p className="text-lg font-semibold mb-4">Готовый план на 7 дней</p>
            <div className="grid gap-4 md:grid-cols-2">
              {weekPlan.map(post => (
                <div key={post.day} className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4">
                  <span className="rounded-full bg-neutral-950 px-3 py-1 text-xs text-white">День {post.day}</span>
                  <h3 className="mt-3 font-semibold">{post.title}</h3>
                  <p className="mt-2 text-sm text-neutral-600">{post.text}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );

    if (page === "Черновики") return (
      <div>
        {drafts.length === 0
          ? <div className="rounded-3xl border border-dashed border-neutral-300 bg-neutral-50 p-8 text-center"><p className="text-xl font-semibold">Черновиков пока нет</p><p className="mt-2 text-sm text-neutral-500">Сохраните текст из ИИ-помощника.</p></div>
          : <div className="grid gap-4 md:grid-cols-2">{drafts.map((d, i) => <div key={i} className="rounded-2xl border border-neutral-200 bg-neutral-50 p-5"><h3 className="font-semibold">{d.title}</h3><p className="mt-2 text-sm text-neutral-600 line-clamp-3">{d.text}</p></div>)}</div>
        }
      </div>
    );

    if (page === "Медиа") return (
      <div className="rounded-3xl border border-dashed border-neutral-300 bg-neutral-50 p-8 text-center">
        <p className="text-xl font-semibold">Медиафайлов нет</p>
        <p className="mt-2 text-sm text-neutral-500">Загрузите фото или видео.</p>
      </div>
    );

    if (page === "ИИ-помощник") return (
      <div className="rounded-3xl border border-neutral-200 bg-white p-5">
        <div className="mb-4 grid gap-3 md:grid-cols-3">
          <label className="block"><span className="text-sm font-medium text-neutral-700">Платформа</span><select value={aiPlatform} onChange={e => setAiPlatform(e.target.value)} className="mt-2 w-full rounded-xl border border-neutral-300 bg-white px-4 py-3 text-sm">{["VK","Telegram","Instagram","TikTok","YouTube"].map(p => <option key={p}>{p}</option>)}</select></label>
          <label className="block"><span className="text-sm font-medium text-neutral-700">Тип</span><select value={aiContentType} onChange={e => setAiContentType(e.target.value)} className="mt-2 w-full rounded-xl border border-neutral-300 bg-white px-4 py-3 text-sm">{["Продажа","Прогрев","Экспертность","Вовлечение","Кейс","Видео"].map(t => <option key={t}>{t}</option>)}</select></label>
          <label className="block"><span className="text-sm font-medium text-neutral-700">Тон</span><select value={aiTone} onChange={e => setAiTone(e.target.value)} className="mt-2 w-full rounded-xl border border-neutral-300 bg-white px-4 py-3 text-sm">{["Дружелюбный","Деловой","Продающий"].map(t => <option key={t}>{t}</option>)}</select></label>
        </div>
        <div className="rounded-2xl bg-neutral-50 p-4 max-h-72 overflow-y-auto space-y-3">
          {aiMessages.map((m, i) => (
            <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[85%] rounded-2xl p-4 text-sm leading-6 ${m.role === "user" ? "bg-neutral-950 text-white" : "border border-neutral-200 bg-white"}`}><p className="whitespace-pre-line">{m.text}</p></div>
            </div>
          ))}
        </div>
        <div className="mt-4">
          <textarea value={aiMessage} onChange={e => setAiMessage(e.target.value)} placeholder="Напишите задачу..." className="w-full min-h-20 rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm outline-none focus:border-neutral-950" />
          <div className="mt-3 flex gap-2 flex-wrap">
            <Button onClick={generate}>Отправить</Button>
            <button onClick={saveAiToDrafts} className="rounded-xl border border-neutral-300 bg-white px-4 py-3 text-sm hover:bg-neutral-50">В черновики</button>
          </div>
        </div>
      </div>
    );

    if (page === "Аналитика") return (
      <div className="grid gap-4 md:grid-cols-3">
        {[{label:"Постов запланировано", value: tasks.length},{label:"Черновиков", value: drafts.length},{label:"Подключено каналов", value: connections.filter(c => c.status === "connected").length}].map(item => (
          <Card key={item.label} className="p-6"><p className="text-sm text-neutral-500">{item.label}</p><p className="mt-4 text-4xl font-semibold">{item.value}</p></Card>
        ))}
      </div>
    );

    if (page === "Умное время") return (
      <div className="grid gap-4 md:grid-cols-3">
        {[{p:"Telegram",t:"18:30",r:"выше активность"},{p:"VK",t:"12:15",r:"короткие посты"},{p:"TikTok",t:"20:45",r:"пик просмотров"}].map(item => (
          <Card key={item.p} className="p-6"><p className="text-sm text-neutral-500">{item.p}</p><p className="mt-4 text-4xl font-semibold">{item.t}</p><p className="mt-3 text-sm text-neutral-500">{item.r}</p></Card>
        ))}
      </div>
    );

    if (page === "Подключения") return (
      <div className="space-y-5">
        <div className="rounded-3xl border border-neutral-200 bg-white p-6">
          <p className="text-xl font-semibold">Подключение платформ</p>
          <p className="mt-2 text-sm text-neutral-500">Пароли не хранятся. Подключение через официальный OAuth каждой платформы.</p>
          {!currentUser && <div className="mt-4 rounded-2xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-700">⚠️ Войдите в аккаунт чтобы подключить платформы.</div>}
          {connectionMessage && <div className={`mt-4 rounded-2xl p-4 text-sm font-medium ${connectionMessage.startsWith("✅") ? "bg-emerald-50 border border-emerald-200 text-emerald-700" : "bg-red-50 border border-red-200 text-red-700"}`}>{connectionMessage}</div>}
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {connections.map(item => {
            const connected = item.status === "connected";
            return (
              <div key={item.platform} className="rounded-3xl border border-neutral-200 bg-white p-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="grid h-12 w-12 place-items-center rounded-2xl text-white text-lg font-bold" style={{background: item.color}}>{item.platform[0]}</div>
                    <div><p className="text-lg font-semibold">{item.platform}</p><p className="text-xs text-neutral-400">{item.method}</p></div>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-medium ${connected ? "bg-emerald-50 text-emerald-700" : "bg-neutral-100 text-neutral-500"}`}>{connected ? "✓ Подключено" : "Не подключено"}</span>
                </div>
                <p className="mt-4 text-sm text-neutral-500">{item.description}</p>
                {connected && <div className="mt-3 rounded-xl bg-neutral-50 p-3 text-sm text-neutral-600">Канал: <b>{item.account}</b></div>}
                {item.platform === "Telegram" && !connected && currentUser && (
                  <div className="mt-4">
                    <input value={telegramChannelId} onChange={e => setTelegramChannelId(e.target.value)} placeholder="@username_канала" className="w-full rounded-xl border border-neutral-300 px-4 py-2 text-sm outline-none focus:border-neutral-950 mb-3" />
                    <Button className="w-full" onClick={connectTelegram} disabled={connectLoading}>{connectLoading ? "Подключаю..." : "Подключить Telegram"}</Button>
                  </div>
                )}
                {item.platform !== "Telegram" && !connected && <div className="mt-4 rounded-xl bg-neutral-50 p-3 text-xs text-neutral-400">Скоро будет доступно</div>}
                {connected && <button onClick={() => disconnectPlatform(item.platform)} className="mt-4 w-full rounded-xl border border-neutral-300 px-4 py-2 text-sm hover:bg-neutral-50">Отключить</button>}
              </div>
            );
          })}
        </div>
      </div>
    );

    // Календарь
    return (
      <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
        <div className="rounded-2xl border border-neutral-200">
          <div className="grid grid-cols-7 border-b border-neutral-200 text-center text-xs font-medium uppercase tracking-wider text-neutral-400">
            {["Пн","Вт","Ср","Чт","Пт","Сб","Вс"].map(d => <div key={d} className="py-3">{d}</div>)}
          </div>
          <div className="grid grid-cols-7 min-h-[300px]">
            {days.map(d => {
              const dayPosts = tasks.filter(t => t.day === d);
              return (
                <div key={d} className="min-h-24 border-r border-t border-neutral-200 p-2">
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-xs text-neutral-400">{d}</p>
                    <button onClick={() => { setNewPostDay(String(d)); setPostModalOpen(true); }} className="text-xs text-neutral-400 hover:text-neutral-950">+</button>
                  </div>
                  {dayPosts.map((post, i) => (
                    <div key={i} className="rounded-lg bg-neutral-950 px-2 py-1 text-[11px] text-white mb-1">
                      <div className="flex justify-between">
                        <span className="truncate">{post.title}</span>
                        <button onClick={() => deletePost(post)} className="ml-1 text-white/60 hover:text-white">×</button>
                      </div>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
        <div className="rounded-2xl border border-neutral-200 p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">Публикации</h3>
            <span className="rounded-full bg-neutral-100 px-2 py-1 text-xs">{tasks.length}</span>
          </div>
          {tasks.length === 0
            ? <p className="text-sm text-neutral-500 rounded-xl border border-dashed border-neutral-300 p-4">Постов нет. Создайте первую публикацию.</p>
            : tasks.map((t, i) => (
              <div key={i} className="rounded-xl border border-neutral-200 p-3 mb-3">
                <div className="flex justify-between">
                  <p className="text-sm font-medium truncate">{t.title}</p>
                  <button onClick={() => deletePost(t)} className="text-neutral-400 hover:text-neutral-950 ml-2">×</button>
                </div>
                <div className="mt-2 flex justify-between text-xs text-neutral-500">
                  <span>{t.platform}</span>
                  <span className="rounded-full bg-neutral-100 px-2 py-1">{t.state}</span>
                </div>
              </div>
            ))
          }
        </div>
      </div>
    );
  };

  const pageActionLabel = { Календарь: "+ Создать пост", Черновики: "+ Создать черновик", Аналитика: "Обновить", "Умное время": "Рассчитать", Цели: "Применить цель", [IDEA_PAGE]: "Создать план", "ИИ-помощник": "Отправить" };
  const pageAction = () => {
    if (page === "Календарь") setPostModalOpen(true);
    else if (page === IDEA_PAGE) addWeek();
    else if (page === "ИИ-помощник") generate();
    else if (page === "Цели") setGoalSavedMessage(`Цель «${goal}» применена.`);
  };

  return (
    <div className="min-h-screen bg-[#fbfbfa] text-neutral-950">
      <header className="sticky top-0 z-50 border-b border-neutral-200/80 bg-[#fbfbfa]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <div className="flex items-center gap-2">
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-neutral-950 text-xs font-semibold text-white">AP</div>
            <span className="text-lg font-semibold tracking-tight">AutoPostly</span>
          </div>
          <nav className="hidden md:flex gap-8 text-sm text-neutral-600">
            <a href="#product">Продукт</a><a href="#features">Функции</a><a href="#pricing">Тарифы</a>
          </nav>
          <div className="hidden md:flex gap-3 items-center">
            {currentUser
              ? <>
                  <span className="text-sm text-neutral-600">{currentUser.name}</span>
                  <Button light className="px-4 py-2" onClick={handleLogout}>Выйти</Button>
                </>
              : <>
                  <Button light className="px-4 py-2" onClick={() => { setAuthModal("login"); setAuthMessage(""); }}>Войти</Button>
                  <Button className="px-4 py-2" onClick={() => { setAuthModal("register"); setAuthMessage(""); }}>Создать аккаунт</Button>
                </>
            }
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-5 pb-20 pt-20 md:pt-28">
          <div className="mx-auto max-w-4xl text-center">
            <div className="mx-auto mb-7 inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-4 py-2 text-sm text-neutral-600 shadow-sm">AI · Автопостинг + контент-стратегия</div>
            <h1 className="text-5xl font-semibold leading-tight tracking-[-0.04em] md:text-7xl">Публикуйте во все соцсети автоматически. Теперь — под вашу цель.</h1>
            <p className="mx-auto mt-7 max-w-2xl text-lg leading-8 text-neutral-600">Планируйте контент, превращайте один исходник в неделю публикаций и выбирайте цель: продажи, лиды, охваты или экспертность.</p>
            <div className="mx-auto mt-9 max-w-md">
              <Button className="min-h-12 w-full" onClick={() => { setAuthModal("register"); setAuthMessage(""); }}>Начать бесплатно →</Button>
            </div>
          </div>
          <div className="mt-12 flex flex-wrap justify-center gap-2">{platforms.map(p => <Badge key={p}>{p}</Badge>)}</div>
        </section>

        <section id="product" className="mx-auto max-w-6xl px-5 pb-24">
          <Card className="overflow-hidden">
            <div className="border-b border-neutral-200 px-5 py-4"><div className="flex gap-2"><span className="h-3 w-3 rounded-full bg-red-400"/><span className="h-3 w-3 rounded-full bg-yellow-400"/><span className="h-3 w-3 rounded-full bg-green-400"/></div></div>
            <div className="grid min-h-[560px] md:grid-cols-[240px_1fr]">
              <aside className="border-b md:border-b-0 md:border-r border-neutral-200 bg-neutral-50 p-5">
                <p className="text-sm font-medium text-neutral-500 mb-4">Рабочая область</p>
                <div className="space-y-1 mb-6">
                  {workspaces.map(ws => (
                    <div key={ws.name} className="rounded-xl px-3 py-2 bg-white shadow-sm text-sm font-medium">{ws.name}</div>
                  ))}
                </div>
                <div className="space-y-1">
                  {pages.map(item => (
                    <button key={item} onClick={() => setPage(item)} className={`w-full rounded-xl px-3 py-2 text-left text-sm transition ${page === item ? "bg-neutral-950 text-white" : "text-neutral-600 hover:bg-white"}`}>{item}</button>
                  ))}
                </div>
                <p className="mt-8 mb-3 text-xs font-medium uppercase tracking-wider text-neutral-400">Каналы</p>
                <div className="space-y-1">
                  {platforms.map(p => (
                    <button key={p} onClick={() => setChannel(p)} className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm transition ${channel === p ? "bg-neutral-950 text-white" : "bg-white text-neutral-700 hover:bg-neutral-100"}`}>
                      {p}<span className={`h-2 w-2 rounded-full ${channel === p ? "bg-white" : connections.find(c => c.platform === p)?.status === "connected" ? "bg-emerald-500" : "bg-neutral-300"}`} />
                    </button>
                  ))}
                </div>
              </aside>
              <div className="p-5 md:p-8">
                <div className="mb-8 flex flex-col md:flex-row justify-between gap-5 md:items-center">
                  <div>
                    <p className="text-sm text-neutral-500">{activeWorkspace} · {channel} · цель: {goal}</p>
                    <h2 className="mt-1 text-3xl font-semibold tracking-tight">{page}</h2>
                  </div>
                  {pageActionLabel[page] && <Button onClick={pageAction}>{pageActionLabel[page]}</Button>}
                </div>
                {content()}
              </div>
            </div>
          </Card>
        </section>

        <section id="features" className="border-y border-neutral-200 bg-white py-20">
          <div className="mx-auto max-w-6xl px-5">
            <div className="grid gap-10 md:grid-cols-[0.85fr_1.15fr]">
              <div>
                <p className="text-sm font-medium uppercase tracking-wider text-neutral-400">Функции</p>
                <h2 className="mt-4 text-4xl font-semibold tracking-tight md:text-5xl">AutoPostly с AI-слоем для результата.</h2>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {["Планирование","Контент на неделю","Цели контента","ИИ-помощник","Аналитика","Подключение платформ"].map((f, i) => (
                  <div key={f} className="rounded-2xl border border-neutral-200 bg-[#fbfbfa] p-5">
                    <span className="rounded-md border border-neutral-200 bg-white px-2 py-1 text-xs font-semibold">0{i+1}</span>
                    <h3 className="mt-5 font-semibold">{f}</h3>
                    <p className="mt-2 text-sm leading-6 text-neutral-600">Инструмент для публикаций, стратегии и роста.</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="pricing" className="mx-auto max-w-6xl px-5 py-20">
          <div className="mb-10 text-center">
            <p className="text-sm font-medium uppercase tracking-wider text-neutral-400">Тарифы</p>
            <h2 className="mt-4 text-4xl font-semibold tracking-tight md:text-5xl">Простая цена для старта</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { name: "Старт", price: "Бесплатно", period: "навсегда", text: "Для первых публикаций", items: ["1 проект","1 канал","10 публикаций","календарь"] },
              { name: "Бизнес", price: "400 ₽", period: "/ месяц", text: "Для регулярного контента", items: ["5 проектов","все соцсети","ИИ-помощник","контент на неделю"] },
              { name: "Про", price: "700 ₽", period: "/ месяц", text: "Для активного продвижения", items: ["безлимит постов","автопостинг","аналитика","умное время"] },
              { name: "Агентство", price: "1000 ₽", period: "/ месяц", text: "Для клиентов и команд", items: ["много клиентов","командная работа","медиа-библиотека","поддержка"] },
            ].map((plan, i) => (
              <div key={plan.name} className={`flex flex-col rounded-3xl border border-neutral-200 p-6 shadow-sm ${i === 1 ? "bg-neutral-950 text-white" : "bg-white"}`}>
                <p className="text-xl font-semibold">{plan.name}</p>
                <p className={`mt-2 text-sm ${i === 1 ? "text-white/60" : "text-neutral-500"}`}>{plan.text}</p>
                <p className="mt-7 text-4xl font-semibold tracking-tight">{plan.price}</p>
                <p className={`mt-1 text-sm ${i === 1 ? "text-white/50" : "text-neutral-400"}`}>{plan.period}</p>
                <div className="mt-7 grid gap-2 flex-1">
                  {plan.items.map(item => <span key={item} className={`rounded-full px-3 py-2 text-center text-sm ${i === 1 ? "bg-white/10 text-white/80" : "bg-neutral-100 text-neutral-700"}`}>✓ {item}</span>)}
                </div>
                <Button light={i === 1} className="mt-6 w-full" onClick={() => { setSelectedPlan(plan); setPaymentModalOpen(true); }}>
                  {plan.price === "Бесплатно" ? "Начать бесплатно" : "Выбрать тариф →"}
                </Button>
              </div>
            ))}
          </div>
        </section>
      </main>

      {postModalOpen && (
        <div className="fixed inset-0 z-[100] overflow-y-auto bg-black/40 px-4 py-6 backdrop-blur-sm" onClick={() => setPostModalOpen(false)}>
          <div className="mx-auto my-6 w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="mb-6 flex justify-between">
              <h2 className="text-2xl font-semibold">Создать пост</h2>
              <button onClick={() => setPostModalOpen(false)} className="rounded-full border px-3 py-1 text-sm text-neutral-500">✕</button>
            </div>
            {!currentUser && <div className="mb-4 rounded-2xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-700">⚠️ Войдите в аккаунт чтобы создавать посты.</div>}
            <div className="space-y-4">
              <label className="block"><span className="text-sm font-medium text-neutral-700">Название</span><input value={newPostTitle} onChange={e => setNewPostTitle(e.target.value)} placeholder="Анонс акции" className="mt-2 w-full rounded-xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-neutral-950" /></label>
              <div>
                <span className="text-sm font-medium text-neutral-700">Платформы</span>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {platforms.map(p => <button key={p} onClick={() => togglePostPlatform(p)} className={`rounded-xl border px-3 py-2 text-sm ${newPostPlatforms.includes(p) ? "border-neutral-950 bg-neutral-950 text-white" : "border-neutral-200 bg-white text-neutral-600"}`}>{p}</button>)}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block"><span className="text-sm font-medium text-neutral-700">День</span><select value={newPostDay} onChange={e => setNewPostDay(e.target.value)} className="mt-2 w-full rounded-xl border border-neutral-300 px-4 py-3 text-sm">{days.map(d => <option key={d} value={d}>{d}</option>)}</select></label>
                <label className="block"><span className="text-sm font-medium text-neutral-700">Время</span><input type="time" value={newPostTime} onChange={e => setNewPostTime(e.target.value)} className="mt-2 w-full rounded-xl border border-neutral-300 px-4 py-3 text-sm" /></label>
              </div>
              <label className="block"><span className="text-sm font-medium text-neutral-700">Текст</span><textarea value={newPostText} onChange={e => setNewPostText(e.target.value)} placeholder="Текст публикации" className="mt-2 min-h-24 w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-neutral-950" /></label>
              <Button className="w-full" onClick={createPost} disabled={!currentUser}>Сохранить пост</Button>
            </div>
          </div>
        </div>
      )}

      {authModal && (
        <div className="fixed inset-0 z-[130] overflow-y-auto bg-black/40 px-4 py-6 backdrop-blur-sm" onClick={() => setAuthModal(null)}>
          <div className="mx-auto my-10 w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="mb-6 flex justify-between">
              <h2 className="text-2xl font-semibold">{authModal === "login" ? "Войти" : "Создать аккаунт"}</h2>
              <button onClick={() => setAuthModal(null)} className="rounded-full border px-3 py-1 text-sm text-neutral-500">✕</button>
            </div>
            <div className="space-y-4">
              {authModal === "register" && <>
                <label className="block"><span className="text-sm font-medium text-neutral-700">Имя</span><input value={authName} onChange={e => setAuthName(e.target.value)} placeholder="Ваше имя" className="mt-2 w-full rounded-xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-neutral-950" /></label>
                <label className="block"><span className="text-sm font-medium text-neutral-700">Телефон</span><input value={authPhone} onChange={e => setAuthPhone(e.target.value)} placeholder="+7 900 000-00-00" className="mt-2 w-full rounded-xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-neutral-950" /></label>
              </>}
              <label className="block"><span className="text-sm font-medium text-neutral-700">Email</span><input type="email" value={authEmail} onChange={e => setAuthEmail(e.target.value)} placeholder="you@example.com" className="mt-2 w-full rounded-xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-neutral-950" /></label>
              <label className="block"><span className="text-sm font-medium text-neutral-700">Пароль</span><input type="password" value={authPassword} onChange={e => setAuthPassword(e.target.value)} placeholder="••••••••" className="mt-2 w-full rounded-xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-neutral-950" /></label>
              {authModal === "register" && <label className="block"><span className="text-sm font-medium text-neutral-700">Повторите пароль</span><input type="password" value={authPasswordRepeat} onChange={e => setAuthPasswordRepeat(e.target.value)} placeholder="••••••••" className="mt-2 w-full rounded-xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-neutral-950" /></label>}
              {authMessage && <div className="rounded-2xl bg-neutral-50 p-4 text-sm text-neutral-600">{authMessage}</div>}
              <Button className="w-full" onClick={authModal === "login" ? handleLogin : handleRegister} disabled={authLoading}>
                {authLoading ? "Загрузка..." : authModal === "login" ? "Войти" : "Создать аккаунт"}
              </Button>
              <button onClick={() => setAuthModal(authModal === "login" ? "register" : "login")} className="w-full text-center text-sm text-neutral-500 hover:text-neutral-950">
                {authModal === "login" ? "Нет аккаунта? Создать" : "Уже есть аккаунт? Войти"}
              </button>
            </div>
          </div>
        </div>
      )}

      {paymentModalOpen && selectedPlan && (
        <div className="fixed inset-0 z-[120] overflow-y-auto bg-black/40 px-4 py-6 backdrop-blur-sm" onClick={() => setPaymentModalOpen(false)}>
          <div className="mx-auto my-10 w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="mb-6 flex justify-between">
              <h2 className="text-2xl font-semibold">{selectedPlan.name}</h2>
              <button onClick={() => setPaymentModalOpen(false)} className="rounded-full border px-3 py-1 text-sm text-neutral-500">✕</button>
            </div>
            <div className="rounded-3xl bg-neutral-950 p-5 text-white">
              <p className="text-sm text-white/60">К оплате</p>
              <p className="mt-2 text-4xl font-semibold">{selectedPlan.price}</p>
              <p className="text-sm text-white/50">{selectedPlan.period}</p>
            </div>
            {selectedPlan.price === "Бесплатно"
              ? <Button className="mt-6 w-full" onClick={() => { setPaymentModalOpen(false); setAuthModal("register"); setAuthMessage(""); }}>Начать бесплатно</Button>
              : <div className="mt-6 space-y-4">
                  <p className="text-sm text-neutral-500 text-center">Оплата будет доступна после подключения платёжного провайдера.</p>
                  <Button className="w-full" onClick={() => setPaymentModalOpen(false)}>Закрыть</Button>
                </div>
            }
          </div>
        </div>
      )}
    </div>
  );
}