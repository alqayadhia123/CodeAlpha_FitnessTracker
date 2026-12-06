import { useEffect, useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  Activity, BarChart3, CalendarDays, Check, Cloud, Download,
  Dumbbell, Footprints, Globe2, HeartPulse, Moon, Plus, RefreshCw,
  Settings2, ShieldCheck, Sparkles, Target, Trash2, TrendingUp,
} from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { db, loadDemoData, saveDailyActivity, saveWorkout, setStepsGoal } from "./db";
import { cloudEnabled, signIn, signOut, signUp, supabase, syncLocalData } from "./lib/cloud";
import { getStepProgress, summarizeActivities } from "./lib/metrics";
import type { DailyActivity } from "./types";

type Language = "ar" | "en";
const copy = {
  ar: {
    overview: "نظرة عامة", activities: "النشاط اليومي", workouts: "التمارين", analytics: "التحليلات",
    settings: "الإعدادات", greeting: "صحتك تبدأ بخطوة", subtitle: "تابع نشاطك اليومي وراقب تقدمك باستمرار.",
    steps: "الخطوات", calories: "السعرات المسجلة", sleep: "متوسط النوم", workoutsCount: "التمارين",
    goal: "هدف الخطوات اليومي", today: "اليوم", week: "آخر 7 أيام", addActivity: "تسجيل نشاط",
    addWorkout: "إضافة تمرين", date: "التاريخ", stepsLabel: "عدد الخطوات", caloriesLabel: "السعرات (اختياري)",
    sleepLabel: "النوم بالساعات", weightLabel: "الوزن كجم (اختياري)", save: "حفظ النشاط",
    workoutName: "اسم التمرين", duration: "المدة بالدقائق", category: "النوع", saveWorkout: "حفظ التمرين",
    cardio: "كارديو", strength: "قوة", walking: "مشي", other: "أخرى", recent: "السجل الأخير",
    noData: "لا توجد بيانات بعد", noDataHint: "سجّل نشاطك الأول أو حمّل بيانات تجريبية لتجربة الرسوم.",
    demo: "تحميل بيانات تجريبية", demoNote: "بيانات اصطناعية للعرض فقط، ولا تختلط بسجلك الشخصي.",
    target: "تعديل الهدف", saveGoal: "حفظ الهدف", progress: "نسبة تحقيق الهدف", cloud: "المزامنة السحابية",
    cloudOff: "التخزين المحلي نشط", cloudReady: "إعداد الاتصال السحابي", email: "البريد الإلكتروني",
    password: "كلمة المرور", signIn: "دخول", signUp: "إنشاء حساب", sync: "مزامنة الآن",
    signOut: "تسجيل الخروج", export: "تصدير نسخة JSON", delete: "حذف", language: "اللغة",
    arabic: "العربية", english: "English", weekly: "نشاط آخر 7 أيام", privacy: "بياناتك محفوظة على جهازك.",
    saved: "تم الحفظ", error: "تعذر إكمال العملية", minutes: "دقيقة", days: "أيام مسجلة",
    sourceDemo: "تجريبي", sourceUser: "شخصي", all: "الكل", clear: "مسح البيانات التجريبية",
  },
  en: {
    overview: "Overview", activities: "Daily activity", workouts: "Workouts", analytics: "Analytics",
    settings: "Settings", greeting: "Your health starts with a step", subtitle: "Track your daily movement and build consistent progress.",
    steps: "Steps", calories: "Reported calories", sleep: "Avg. sleep", workoutsCount: "Workouts",
    goal: "Daily step goal", today: "Today", week: "Last 7 days", addActivity: "Log activity",
    addWorkout: "Add workout", date: "Date", stepsLabel: "Step count", caloriesLabel: "Calories (optional)",
    sleepLabel: "Sleep hours", weightLabel: "Weight kg (optional)", save: "Save activity",
    workoutName: "Workout name", duration: "Duration in minutes", category: "Category", saveWorkout: "Save workout",
    cardio: "Cardio", strength: "Strength", walking: "Walking", other: "Other", recent: "Recent history",
    noData: "No data yet", noDataHint: "Log your first activity or load demo data to explore the charts.",
    demo: "Load demo data", demoNote: "Synthetic demo data only. It stays separate from your personal log.",
    target: "Edit goal", saveGoal: "Save goal", progress: "Goal progress", cloud: "Cloud sync",
    cloudOff: "Local storage active", cloudReady: "Configure cloud connection", email: "Email",
    password: "Password", signIn: "Sign in", signUp: "Create account", sync: "Sync now",
    signOut: "Sign out", export: "Export JSON backup", delete: "Delete", language: "Language",
    arabic: "العربية", english: "English", weekly: "Last 7 days activity", privacy: "Your data is stored on this device.",
    saved: "Saved", error: "Could not complete the action", minutes: "min", days: "logged days",
    sourceDemo: "Demo", sourceUser: "Personal", all: "All", clear: "Clear demo data",
  },
};

function todayISO() { return new Date().toISOString().slice(0, 10); }
function asNumber(value: FormDataEntryValue | null) { return value == null || value === "" ? undefined : Number(value); }

export default function App() {
  const initialSettings = useLiveQuery(() => db.settings.get("app"), []);
  const [language, setLanguage] = useState<Language>("ar");
  const [active, setActive] = useState("overview");
  const [notice, setNotice] = useState("");
  const [goal, setGoal] = useState(7000);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [cloudUser, setCloudUser] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showActivity, setShowActivity] = useState(false);
  const [showWorkout, setShowWorkout] = useState(false);
  const [showGoal, setShowGoal] = useState(false);
  const t = copy[language];
  const activities = useLiveQuery(() => db.dailyActivities.orderBy("date").reverse().toArray(), []) ?? [];
  const workouts = useLiveQuery(() => db.workouts.orderBy("date").reverse().toArray(), []) ?? [];
  const goals = useLiveQuery(() => db.dailyGoals.orderBy("date").reverse().first(), []);
  const personal = activities.filter((item) => item.source === "user");
  const demos = activities.filter((item) => item.source === "synthetic_demo");
  const todayActivity = personal.find((item) => item.date === todayISO());
  const todaySteps = todayActivity?.steps ?? 0;
  const summary = useMemo(() => summarizeActivities(personal), [personal]);
  const progress = getStepProgress(todaySteps, goals?.stepsTarget ?? goal);
  const chartData = useMemo(() => {
    const last7 = Array.from({ length: 7 }, (_, index) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - index));
      const iso = date.toISOString().slice(0, 10);
      const record = personal.find((item) => item.date === iso);
      const demo = demos.find((item) => item.date === iso);
      return {
        day: new Intl.DateTimeFormat(language === "ar" ? "ar" : "en", { weekday: "short" }).format(date),
        steps: record?.steps ?? 0,
        demo: demo?.steps ?? 0,
      };
    });
    return last7;
  }, [personal, demos, language]);

  useEffect(() => {
    if (initialSettings?.language && initialSettings.language !== language) setLanguage(initialSettings.language);
  }, [initialSettings?.language, language]);

  async function handleActivity(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const steps = Number(data.get("steps"));
    if (!Number.isInteger(steps) || steps < 0) return setNotice(t.error);
    try {
      await saveDailyActivity({
        date: String(data.get("date")), steps,
        calories: asNumber(data.get("calories")), sleepHours: asNumber(data.get("sleep")),
        weightKg: asNumber(data.get("weight")),
      });
      setShowActivity(false); setNotice(t.saved); event.currentTarget.reset();
    } catch { setNotice(t.error); }
  }

  async function handleWorkout(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const duration = Number(data.get("duration"));
    if (!Number.isFinite(duration) || duration <= 0) return setNotice(t.error);
    try {
      await saveWorkout({
        date: String(data.get("date")), title: String(data.get("title")).trim(),
        category: data.get("category") as "cardio" | "strength" | "walking" | "other",
        durationMinutes: duration,
      });
      setShowWorkout(false); setNotice(t.saved); event.currentTarget.reset();
    } catch { setNotice(t.error); }
  }

  async function exportBackup() {
    const payload = { exportedAt: new Date().toISOString(), dailyActivities: activities, workouts, goals: await db.dailyGoals.toArray() };
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = "fittrack-backup.json"; anchor.click();
    URL.revokeObjectURL(url);
  }

  async function handleAuth(kind: "in" | "up") {
    setBusy(true);
    try {
      const result = kind === "in" ? await signIn(email, password) : await signUp(email, password);
      if (result.error) throw result.error;
      setCloudUser(result.data.user?.email ?? email);
      setNotice(t.saved);
    } catch (error) { setNotice(error instanceof Error ? error.message : t.error); }
    finally { setBusy(false); }
  }

  async function handleSync() {
    setBusy(true);
    try { await syncLocalData(); setNotice(t.saved); }
    catch (error) { setNotice(error instanceof Error ? error.message : t.error); }
    finally { setBusy(false); }
  }

  async function removeDemo() {
    await db.dailyActivities.where("source").equals("synthetic_demo").delete();
    setNotice(t.saved);
  }

  async function changeLanguage(next: Language) {
    setLanguage(next);
    const current = await db.settings.get("app");
    await db.settings.put({ ...current, id: "app", language: next, updatedAt: new Date().toISOString() });
  }

  const isRTL = language === "ar";
  const navItems: Array<{ key: string; Icon: React.ComponentType<{ size?: number }>; label: string }> = [
    { key: "overview", Icon: BarChart3, label: t.overview },
    { key: "activities", Icon: Footprints, label: t.activities },
    { key: "workouts", Icon: Dumbbell, label: t.workouts },
    { key: "analytics", Icon: TrendingUp, label: t.analytics },
    { key: "settings", Icon: Settings2, label: t.settings },
  ];
  return (
    <div className="app-shell" dir={isRTL ? "rtl" : "ltr"}>
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark"><Activity size={22}/></div><div><b>FitTrack</b><small>MOVE WITH PURPOSE</small></div></div>
        <div className="nav-label">{t.overview}</div>
        {navItems.map(({ key, Icon, label }) => (
          <button className={active === key ? "nav-item active" : "nav-item"} key={key} onClick={() => setActive(key)}>
            <Icon size={18}/><span>{label}</span>
          </button>
        ))}
        <div className="sidebar-bottom"><div className="privacy-chip"><ShieldCheck size={16}/><span>{t.privacy}</span></div><span className="version">FITTRACK • v1.0</span></div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="mobile-brand"><div className="brand-mark"><Activity size={20}/></div><b>FitTrack</b></div>
          <div className="topbar-date"><CalendarDays size={16}/>{new Intl.DateTimeFormat(language === "ar" ? "ar" : "en", { dateStyle: "full" }).format(new Date())}</div>
          <div className="top-actions">
            <button className="icon-button" aria-label={t.language} onClick={() => void changeLanguage(language === "ar" ? "en" : "ar")}><Globe2 size={18}/><span>{language.toUpperCase()}</span></button>
            <div className="avatar">FT</div>
          </div>
        </header>

        <section className="welcome-row">
          <div><span className="eyebrow"><Sparkles size={14}/> FITTRACK PERSONAL</span><h1>{t.greeting}</h1><p>{t.subtitle}</p></div>
          <div className="welcome-actions"><button className="button secondary" onClick={() => setShowWorkout(true)}><Dumbbell size={17}/>{t.addWorkout}</button><button className="button primary" onClick={() => setShowActivity(true)}><Plus size={18}/>{t.addActivity}</button></div>
        </section>

        {notice && <div className="notice" role="status">{notice}<button onClick={() => setNotice("")}>×</button></div>}

        {active === "settings" ? (
          <section className="panel settings-panel">
            <div className="section-heading"><div><h2>{t.settings}</h2><p>{t.privacy}</p></div></div>
            <div className="settings-grid">
              <div className="setting-card"><div className="setting-icon"><Globe2/></div><h3>{t.language}</h3><button className="button secondary" onClick={() => void changeLanguage(language === "ar" ? "en" : "ar")}>{language === "ar" ? t.english : t.arabic}</button></div>
              <div className="setting-card"><div className="setting-icon"><Target/></div><h3>{t.goal}</h3><b>{(goals?.stepsTarget ?? goal).toLocaleString(language)}</b><button className="button secondary" onClick={() => setShowGoal(true)}>{t.target}</button></div>
              <div className="setting-card"><div className="setting-icon"><Download/></div><h3>{t.export}</h3><button className="button secondary" onClick={() => void exportBackup()}>{t.export}</button></div>
              <div className="setting-card"><div className="setting-icon"><Cloud/></div><h3>{t.cloud}</h3><p>{cloudEnabled ? "Supabase configured" : t.cloudReady}</p>
                {cloudEnabled ? <><input className="field" placeholder={t.email} type="email" value={email} onChange={(e) => setEmail(e.target.value)}/><input className="field" placeholder={t.password} type="password" value={password} onChange={(e) => setPassword(e.target.value)}/><div className="button-row"><button className="button secondary" disabled={busy} onClick={() => void handleAuth("in")}>{t.signIn}</button><button className="button secondary" disabled={busy} onClick={() => void handleAuth("up")}>{t.signUp}</button></div>{cloudUser && <><small>{cloudUser}</small><button className="button primary" disabled={busy} onClick={() => void handleSync()}><RefreshCw size={16}/>{t.sync}</button><button className="text-button" onClick={() => { void signOut(); setCloudUser(null); }}>{t.signOut}</button></>}</> : <p className="muted">{t.cloudOff}</p>}
              </div>
            </div>
          </section>
        ) : (
          <>
            <section className="stats-grid">
              <StatCard icon={<Footprints/>} label={t.steps} value={todaySteps.toLocaleString(language)} detail={t.today} tone="mint"/>
              <StatCard icon={<HeartPulse/>} label={t.calories} value={todayActivity?.calories?.toLocaleString(language) ?? "—"} detail={t.today} tone="orange"/>
              <StatCard icon={<Moon/>} label={t.sleep} value={summary.sleepAverage ? `${summary.sleepAverage}h` : "—"} detail={t.days + ": " + summary.days} tone="purple"/>
              <StatCard icon={<Dumbbell/>} label={t.workoutsCount} value={workouts.filter((item) => item.source === "user").length.toLocaleString(language)} detail={t.recent} tone="blue"/>
            </section>

            <section className="content-grid">
              <div className="panel chart-panel">
                <div className="section-heading"><div><h2>{t.weekly}</h2><p>{t.week}</p></div><span className="chart-legend"><i/> {t.steps}</span></div>
                <div className="chart-wrap">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 10, right: 4, left: 0, bottom: 0 }}>
                      <defs><linearGradient id="stepsFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#37c9a5" stopOpacity={0.3}/><stop offset="95%" stopColor="#37c9a5" stopOpacity={0}/></linearGradient></defs>
                      <CartesianGrid strokeDasharray="3 5" stroke="#26364b" vertical={false}/>
                      <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: "#8291a6", fontSize: 12 }}/>
                      <YAxis axisLine={false} tickLine={false} tick={{ fill: "#8291a6", fontSize: 11 }} width={42}/>
                      <Tooltip contentStyle={{ background: "#172538", border: "1px solid #2b3d54", borderRadius: 12, color: "#f4f7fb" }}/>
                      <Area type="monotone" dataKey="steps" stroke="#37c9a5" strokeWidth={3} fill="url(#stepsFill)" connectNulls/>
                      <Area type="monotone" dataKey="demo" stroke="#9b8df0" strokeWidth={2} strokeDasharray="5 4" fill="none" connectNulls/>
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
                <div className="chart-foot"><span>{t.progress}</span><b>{progress}%</b></div><div className="progress-track"><span style={{ width: `${progress}%` }}/></div>
              </div>
              <div className="panel goal-panel">
                <div className="section-heading"><div><h2>{t.goal}</h2><p>{t.today}</p></div><button className="icon-button" onClick={() => setShowGoal(true)} aria-label={t.target}><Settings2 size={17}/></button></div>
                <div className="goal-ring" style={{ background: `conic-gradient(#37c9a5 ${progress * 3.6}deg, #26364b 0deg)` }}><div><strong>{progress}%</strong><small>{t.progress}</small></div></div>
                <div className="goal-numbers"><strong>{todaySteps.toLocaleString(language)}</strong><span>/ {(goals?.stepsTarget ?? goal).toLocaleString(language)}</span></div>
                <p className="muted">{t.steps}</p>
                <button className="button secondary full" onClick={() => setShowActivity(true)}><Plus size={16}/>{t.addActivity}</button>
              </div>
            </section>

            <section className="panel history-panel">
              <div className="section-heading"><div><h2>{t.recent}</h2><p>{t.activities}</p></div><button className="text-button" onClick={() => setActive("activities")}>{t.activities} ←</button></div>
              {activities.length === 0 ? <div className="empty-state"><div className="empty-icon"><Activity size={28}/></div><h3>{t.noData}</h3><p>{t.noDataHint}</p><div className="button-row"><button className="button primary" onClick={() => setShowActivity(true)}><Plus size={16}/>{t.addActivity}</button><button className="button secondary" onClick={() => void loadDemoData().then(() => setNotice(t.saved))}><Sparkles size={16}/>{t.demo}</button></div></div> :
                <div className="table-wrap"><table><thead><tr><th>{t.date}</th><th>{t.steps}</th><th>{t.calories}</th><th>{t.sleep}</th><th>{t.all}</th></tr></thead><tbody>{activities.slice(0, 8).map((item) => <tr key={item.id}><td>{item.date}</td><td>{item.steps.toLocaleString(language)}</td><td>{item.calories ?? "—"}</td><td>{item.sleepHours == null ? "—" : `${item.sleepHours}h`}</td><td><span className={item.source === "user" ? "source-pill personal" : "source-pill demo"}>{item.source === "user" ? t.sourceUser : t.sourceDemo}</span></td></tr>)}</tbody></table></div>}
            </section>

            {active === "activities" && <section className="panel"><div className="section-heading"><h2>{t.activities}</h2><button className="button primary" onClick={() => setShowActivity(true)}><Plus size={16}/>{t.addActivity}</button></div><div className="table-wrap"><table><thead><tr><th>{t.date}</th><th>{t.steps}</th><th>{t.calories}</th><th>{t.sleep}</th><th></th></tr></thead><tbody>{personal.map((item) => <tr key={item.id}><td>{item.date}</td><td>{item.steps}</td><td>{item.calories ?? "—"}</td><td>{item.sleepHours ?? "—"}</td><td><button className="danger-icon" aria-label={t.delete} onClick={() => void db.dailyActivities.delete(item.id)}><Trash2 size={16}/></button></td></tr>)}</tbody></table></div></section>}
            {active === "workouts" && <section className="panel"><div className="section-heading"><h2>{t.workouts}</h2><button className="button primary" onClick={() => setShowWorkout(true)}><Plus size={16}/>{t.addWorkout}</button></div>{workouts.filter((item) => item.source === "user").map((item) => <div className="workout-row" key={item.id}><div className="workout-icon"><Dumbbell/></div><div><b>{item.title}</b><small>{item.date} • {item.durationMinutes} {t.minutes}</small></div><span>{t[item.category]}</span><button className="danger-icon" aria-label={t.delete} onClick={() => void db.workouts.delete(item.id)}><Trash2 size={16}/></button></div>)}</section>}
            {active === "analytics" && <section className="panel analytics-panel"><h2>{t.analytics}</h2><div className="analytics-kpis"><div><span>{t.steps}</span><b>{summary.steps.toLocaleString(language)}</b></div><div><span>{t.days}</span><b>{summary.days}</b></div><div><span>{t.calories}</span><b>{summary.caloriesReported.toLocaleString(language)}</b></div></div><p className="muted">Calories are source-reported or user-entered values; they are not an independently validated energy estimate.</p></section>}
          </>
        )}
        <footer className="footer"><span>© {new Date().getFullYear()} FitTrack</span><span><ShieldCheck size={14}/>{t.privacy}</span></footer>
      </main>

      {showActivity && <Modal title={t.addActivity} onClose={() => setShowActivity(false)}><form className="form-grid" onSubmit={handleActivity}>
        <label>{t.date}<input name="date" type="date" defaultValue={todayISO()} required/></label>
        <label>{t.stepsLabel}<input name="steps" type="number" min="0" step="1" required placeholder="6500"/></label>
        <label>{t.caloriesLabel}<input name="calories" type="number" min="0" step="1" placeholder="Optional"/></label>
        <label>{t.sleepLabel}<input name="sleep" type="number" min="0" max="24" step="0.25" placeholder="7.5"/></label>
        <label>{t.weightLabel}<input name="weight" type="number" min="0" step="0.1" placeholder="Optional"/></label>
        <button className="button primary full" type="submit"><Check size={16}/>{t.save}</button>
      </form></Modal>}
      {showWorkout && <Modal title={t.addWorkout} onClose={() => setShowWorkout(false)}><form className="form-grid" onSubmit={handleWorkout}>
        <label>{t.date}<input name="date" type="date" defaultValue={todayISO()} required/></label>
        <label>{t.workoutName}<input name="title" required maxLength={80} placeholder="Workout"/></label>
        <label>{t.category}<select name="category"><option value="cardio">{t.cardio}</option><option value="strength">{t.strength}</option><option value="walking">{t.walking}</option><option value="other">{t.other}</option></select></label>
        <label>{t.duration}<input name="duration" type="number" min="1" max="1440" required/></label>
        <button className="button primary full" type="submit"><Check size={16}/>{t.saveWorkout}</button>
      </form></Modal>}
      {showGoal && <Modal title={t.target} onClose={() => setShowGoal(false)}><form className="form-grid" onSubmit={(event) => { event.preventDefault(); const value = Number(new FormData(event.currentTarget).get("goal")); if (value > 0 && value <= 100000) { setGoal(value); void setStepsGoal(value); setShowGoal(false); } }}><label>{t.goal}<input name="goal" type="number" min="1" max="100000" defaultValue={goals?.stepsTarget ?? goal}/></label><button className="button primary full" type="submit">{t.saveGoal}</button></form></Modal>}
    </div>
  );
}

function StatCard({ icon, label, value, detail, tone }: { icon: React.ReactNode; label: string; value: string; detail: string; tone: string }) {
  return <div className="stat-card"><div className={`stat-icon ${tone}`}>{icon}</div><span>{label}</span><strong>{value}</strong><small>{detail}</small></div>;
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="modal" role="dialog" aria-modal="true" aria-label={title}><div className="modal-head"><h2>{title}</h2><button className="icon-button" onClick={onClose} aria-label="Close">×</button></div>{children}</section></div>;
}
