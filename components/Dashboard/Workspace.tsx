import React from "react";
import { useRouter } from "next/router";
import {
  addDoc, collection, deleteDoc, doc, onSnapshot, query,
  serverTimestamp, updateDoc, where
} from "firebase/firestore";
import { FiActivity, FiArrowUpRight, FiCalendar, FiCheck, FiCheckCircle, FiChevronDown, FiCircle, FiClock, FiFlag, FiHome, FiLogOut, FiMenu, FiPlus, FiSearch, FiTarget, FiTrash2, FiTrendingUp, FiX } from "react-icons/fi";
import { Logout, auth, db } from "../Utils/Firebase/Firebase";
import { onAuthStateChanged, type User } from "firebase/auth";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";

type Entry = {
  id: string;
  title: string;
  description?: string;
  priority?: string;
  dueDate?: string;
  status?: string;
  createdAt?: any;
};

type EntryKind = "goals" | "todos";

const navItems = [
  { id: "overview", label: "Overview", icon: FiHome },
  { id: "goals", label: "Goals", icon: FiTarget },
  { id: "tasks", label: "Tasks", icon: FiCheckCircle },
  { id: "calendar", label: "Calendar", icon: FiCalendar },
];

const dateKey = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const dateLabel = (value?: string) => {
  if (!value) return "No deadline";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "No deadline" : date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
};

const Workspace: React.FC = () => {
  const [user, setUser] = React.useState<User | null>(null);
  const [authReady, setAuthReady] = React.useState(false);
  const router = useRouter();
  const [active, setActive] = React.useState("overview");
  const [goals, setGoals] = React.useState<Entry[]>([]);
  const [tasks, setTasks] = React.useState<Entry[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [modal, setModal] = React.useState(false);
  const [kind, setKind] = React.useState<EntryKind>("goals");
  const [mobileNav, setMobileNav] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [form, setForm] = React.useState({ title: "", description: "", priority: "Medium", dueDate: "" });
  const [selectedDate, setSelectedDate] = React.useState(new Date());
  const [remindersEnabled, setRemindersEnabled] = React.useState(false);
  const notified = React.useRef<Set<string>>(new Set());

  React.useEffect(() => onAuthStateChanged(auth, current => { setUser(current); setAuthReady(true); }), []);

  React.useEffect(() => {
    if (!authReady) return;
    if (!user) { router.replace("/login"); return; }
    const goalsQuery = query(collection(db, "goals"), where("uid", "==", user.uid));
    const tasksQuery = query(collection(db, "todos"), where("uid", "==", user.uid));
    const stopGoals = onSnapshot(goalsQuery, snapshot => {
      setGoals(snapshot.docs.map(item => ({ id: item.id, ...item.data() } as Entry)).sort((a,b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)));
      setLoading(false);
    }, () => setLoading(false));
    const stopTasks = onSnapshot(tasksQuery, snapshot => {
      setTasks(snapshot.docs.map(item => ({ id: item.id, ...item.data() } as Entry)).sort((a,b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)));
      setLoading(false);
    }, () => setLoading(false));
    return () => { stopGoals(); stopTasks(); };
  }, [user, authReady, router]);

  const completedGoals = goals.filter(item => item.status === "completed");
  const completedTasks = tasks.filter(item => item.status === "completed");
  const total = goals.length + tasks.length;
  const completed = completedGoals.length + completedTasks.length;
  const progress = total ? Math.round(completed / total * 100) : 0;
  const datedItems = [...goals.map(item => ({...item, kind: "goals" as EntryKind})), ...tasks.map(item => ({...item, kind: "todos" as EntryKind}))].filter((item): item is Entry & { kind: EntryKind; dueDate: string } => Boolean(item.dueDate));
  const selectedDayItems = datedItems.filter(item => item.dueDate === dateKey(selectedDate));
  const enableReminders = async () => {
    if (typeof Notification === "undefined") { window.alert("This browser does not support notifications."); return; }
    const permission = await Notification.requestPermission();
    setRemindersEnabled(permission === "granted");
    if (permission !== "granted") window.alert("Notifications were not enabled. You can change this in your browser settings.");
  };
  React.useEffect(() => {
    if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
    const today = dateKey(new Date());
    [...goals, ...tasks].filter(item => item.dueDate === today && item.status !== "completed" && !notified.current.has(item.id)).forEach(item => {
      new Notification("GoalTracker reminder", { body: `Due today: ${item.title}` });
      notified.current.add(item.id);
    });
  }, [goals, tasks, remindersEnabled]);
  const firstName = user?.displayName?.split(" ")[0] || user?.email?.split("@")[0] || "there";
  const visibleItems = (active === "goals" ? goals : tasks).filter(item => item.title.toLowerCase().includes(search.toLowerCase()));
  const openCreate = (entryKind: EntryKind) => {
    setKind(entryKind);
    setForm({ title: "", description: "", priority: "Medium", dueDate: "" });
    setModal(true);
  };

  const createEntry = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user || !form.title.trim()) return;
    setSaving(true);
    try {
      await addDoc(collection(db, kind), {
        uid: user.uid,
        title: form.title.trim(),
        description: form.description.trim(),
        priority: form.priority,
        dueDate: form.dueDate || "",
        status: "active",
        createdAt: serverTimestamp(),
      });
      setModal(false);
    } catch (error) {
      console.error("Could not create entry", error);
      window.alert("We couldn't save this item. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  const toggleEntry = async (entry: Entry, entryKind: EntryKind) => {
    try {
      await updateDoc(doc(db, entryKind, entry.id), { status: entry.status === "completed" ? "active" : "completed", updatedAt: serverTimestamp() });
    } catch (error) {
      console.error("Could not update item", error);
      window.alert("Couldn't update this item. Please try again.");
    }
  };

  const removeEntry = async (entry: Entry, entryKind: EntryKind) => {
    if (!window.confirm(`Delete "${entry.title}"? This cannot be undone.`)) return;
    try {
      await deleteDoc(doc(db, entryKind, entry.id));
    } catch (error) {
      console.error("Could not delete item", error);
      window.alert("Couldn't delete this item. Please try again.");
    }
  };

  const signOut = async () => {
    await Logout();
    router.replace("/login");
  };

  const renderEntry = (entry: Entry, entryKind: EntryKind) => (
    <article className="gt-item" key={entry.id}>
      <button className={`gt-check ${entry.status === "completed" ? "is-done" : ""}`} onClick={() => toggleEntry(entry, entryKind)} aria-label={entry.status === "completed" ? "Mark as active" : "Mark as completed"}>
        {entry.status === "completed" && <FiCheck />}
      </button>
      <div className="gt-item-copy">
        <h3 className={entry.status === "completed" ? "is-complete" : ""}>{entry.title}</h3>
        {entry.description && <p>{entry.description}</p>}
        <div className="gt-item-meta">
          <span><FiCalendar /> {dateLabel(entry.dueDate)}</span>
          <span className={`gt-priority priority-${(entry.priority || "medium").toLowerCase()}`}><FiFlag /> {entry.priority || "Medium"}</span>
        </div>
      </div>
      <button className="gt-icon-button gt-delete" onClick={() => removeEntry(entry, entryKind)} aria-label="Delete item"><FiTrash2 /></button>
    </article>
  );

  return (
    <div className="gt-shell">
      <aside className={`gt-sidebar ${mobileNav ? "is-open" : ""}`}>
        <a className="gt-brand" href="/"><span className="gt-brand-mark"><FiTarget /></span><span>goal<span>tracker</span></span></a>
        <div className="gt-workspace-label">WORKSPACE</div>
        <nav className="gt-nav">
          {navItems.map(item => {
            const Icon = item.icon;
            return <button key={item.id} className={active === item.id ? "active" : ""} onClick={() => { setActive(item.id); setMobileNav(false); }}><Icon /><span>{item.label}</span>{item.id === "goals" && <small>{goals.length}</small>}{item.id === "tasks" && <small>{tasks.length}</small>}</button>;
          })}
        </nav>
        <div className="gt-sidebar-bottom">
          <div className="gt-tip"><span className="gt-tip-icon"><FiTrendingUp /></span><strong>Small steps add up.</strong><p>Consistency beats intensity. Keep showing up.</p></div>
          <button className="gt-logout" onClick={signOut}><FiLogOut /> Sign out</button>
          <div className="gt-profile"><div className="gt-avatar">{firstName.slice(0, 1).toUpperCase()}</div><div><strong>{user?.displayName || firstName}</strong><span>{user?.email}</span></div></div>
        </div>
      </aside>

      <main className="gt-main">
        <header className="gt-topbar">
          <button className="gt-mobile-menu" onClick={() => setMobileNav(!mobileNav)} aria-label="Toggle navigation">{mobileNav ? <FiX /> : <FiMenu />}</button>
          <div className="gt-breadcrumb">Workspace <span>/</span> {navItems.find(item => item.id === active)?.label}</div>
          <div className="gt-topbar-right"><span className="gt-live-dot"></span><span>Synced with your workspace</span><div className="gt-avatar small">{firstName.slice(0, 1).toUpperCase()}</div></div>
        </header>

        <div className="gt-content">
          {active === "overview" ? (
            <>
              <section className="gt-welcome">
                <div><div className="gt-eyebrow">YOUR PERSONAL WORKSPACE</div><h1>Good to see you, {firstName} <span>✦</span></h1><p>Make today count. One clear step at a time.</p></div>
                <button className="gt-primary" onClick={() => openCreate("goals")}><FiPlus /> New goal</button>
              </section>
              <section className="gt-stat-grid">
                <div className="gt-stat-card"><div className="gt-stat-top"><span>Total goals</span><span className="gt-stat-icon violet"><FiTarget /></span></div><strong>{goals.length}</strong><small>Across your workspace</small></div>
                <div className="gt-stat-card"><div className="gt-stat-top"><span>Tasks to do</span><span className="gt-stat-icon blue"><FiCheckCircle /></span></div><strong>{tasks.filter(item => item.status !== "completed").length}</strong><small>Ready for your attention</small></div>
                <div className="gt-stat-card"><div className="gt-stat-top"><span>Completed</span><span className="gt-stat-icon green"><FiCheck /></span></div><strong>{completed}</strong><small>Goals and tasks achieved</small></div>
                <div className="gt-stat-card"><div className="gt-stat-top"><span>Overall progress</span><span className="gt-stat-icon orange"><FiActivity /></span></div><strong>{progress}%</strong><small>Of all items completed</small></div>
              </section>

              <section className="gt-overview-grid">
                <div className="gt-panel gt-progress-panel">
                  <div className="gt-panel-heading"><div><span className="gt-eyebrow">YOUR MOMENTUM</span><h2>Progress overview</h2></div><span className="gt-period"><FiActivity /> All time</span></div>
                  <div className="gt-progress-layout"><div className="gt-ring" style={{background:`conic-gradient(#7157e8 ${progress * 3.6}deg, #eeedf4 0deg)`}}><div><strong>{progress}%</strong><span>complete</span></div></div><div className="gt-progress-legend"><div><i className="dot-violet"></i><span>Goals</span><strong>{completedGoals.length}/{goals.length}</strong></div><div><i className="dot-blue"></i><span>Tasks</span><strong>{completedTasks.length}/{tasks.length}</strong></div><p>{progress === 100 && total > 0 ? "Amazing work — everything is complete!" : "Keep moving forward. Every completed item is progress."}</p></div></div>
                </div>
                <div className="gt-panel gt-focus-panel"><span className="gt-focus-icon"><FiFlag /></span><span className="gt-eyebrow">A LITTLE REMINDER</span><h2>Focus on what matters.</h2><p>Choose one meaningful task, give it your attention, and build momentum from there.</p><button onClick={() => { setActive("tasks"); }}>View your tasks <FiArrowUpRight /></button></div>
              </section>

              <section className="gt-panel gt-recent-panel"><div className="gt-panel-heading"><div><span className="gt-eyebrow">STAY ON TRACK</span><h2>Recent goals</h2></div><button className="gt-text-button" onClick={() => setActive("goals")}>View all <FiArrowUpRight /></button></div>{loading ? <div className="gt-empty">Loading your workspace…</div> : goals.length ? goals.slice(0, 4).map(item => renderEntry(item, "goals")) : <div className="gt-empty"><span><FiTarget /></span><strong>Your next chapter starts here.</strong><p>Create your first goal and make it real.</p><button className="gt-primary" onClick={() => openCreate("goals")}><FiPlus /> Create a goal</button></div>}</section>
            </>
          ) : active === "calendar" ? (
            <>
              <section className="gt-welcome">
                <div><div className="gt-eyebrow">PLAN YOUR NEXT MOVE</div><h1>Your calendar</h1><p>Keep deadlines visible and stay ahead of your commitments.</p></div>
                <button className="gt-primary" onClick={enableReminders}><FiClock /> {remindersEnabled ? "Reminders enabled" : "Enable reminders"}</button>
              </section>
              <section className="gt-calendar-grid">
                <div className="gt-panel"><div className="gt-panel-heading"><div><span className="gt-eyebrow">MONTH AT A GLANCE</span><h2>Choose a date</h2></div></div><Calendar value={selectedDate} onChange={value => setSelectedDate(value as Date)} /></div>
                <div className="gt-panel"><div className="gt-panel-heading"><div><span className="gt-eyebrow">YOUR SCHEDULE</span><h2>{selectedDate.toLocaleDateString(undefined, {weekday:"long", month:"long", day:"numeric"})}</h2></div><span className="gt-period">{selectedDayItems.length} due</span></div>{selectedDayItems.length ? selectedDayItems.map(item => renderEntry(item, item.kind)) : <div className="gt-empty"><span><FiCalendar /></span><strong>Nothing due on this day.</strong><p>Enjoy the breathing room or plan your next step.</p></div>}<div className="gt-upcoming"><strong>Upcoming deadlines</strong>{datedItems.filter(item => item.dueDate >= dateKey(new Date()) && item.status !== "completed").sort((a,b) => (a.dueDate || "").localeCompare(b.dueDate || "")).slice(0,5).map(item => <button key={item.id} onClick={() => setSelectedDate(new Date(item.dueDate + "T00:00:00"))}><span>{item.title}</span><small>{dateLabel(item.dueDate)}</small></button>)}</div></div>
              </section>
            </>
          ) : (
            <>
              <section className="gt-welcome">
                <div><div className="gt-eyebrow">{active === "goals" ? "THINK BIGGER, START SMALLER" : "MAKE PROGRESS VISIBLE"}</div><h1>{active === "goals" ? "Your goals" : "Your tasks"}</h1><p>{active === "goals" ? "Turn the things you want into things you do." : "Keep your next actions clear and manageable."}</p></div>
                <button className="gt-primary" onClick={() => openCreate(active === "goals" ? "goals" : "todos")}><FiPlus /> Add {active === "goals" ? "goal" : "task"}</button>
              </section>
              <section className="gt-list-toolbar"><div className="gt-search"><FiSearch /><input value={search} onChange={event => setSearch(event.target.value)} placeholder={`Search ${active}...`} /></div><span>{visibleItems.length} {active === "goals" ? "goals" : "tasks"}</span></section>
              <section className="gt-panel gt-list-panel"><div className="gt-panel-heading"><div><span className="gt-eyebrow">YOUR LIST</span><h2>{active === "goals" ? "All goals" : "All tasks"}</h2></div><span className="gt-period"><FiClock /> Live updates</span></div>{loading ? <div className="gt-empty">Loading your workspace…</div> : visibleItems.length ? visibleItems.map(item => renderEntry(item, active === "goals" ? "goals" : "todos")) : <div className="gt-empty"><span>{active === "goals" ? <FiTarget /> : <FiCheckCircle />}</span><strong>{search ? "No matching items found." : "Nothing here yet."}</strong><p>{search ? "Try another search term." : "Add something you want to make progress on."}</p><button className="gt-primary" onClick={() => openCreate(active === "goals" ? "goals" : "todos")}><FiPlus /> Add {active === "goals" ? "goal" : "task"}</button></div>}</section>
            </>
          )}
          <footer className="gt-footer"><span>© {new Date().getFullYear()} GoalTracker</span><span>Progress, one step at a time.</span></footer>
        </div>
      </main>

      {modal && <div className="gt-modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setModal(false); }}><form className="gt-modal" onSubmit={createEntry}><div className="gt-modal-head"><div><span className="gt-eyebrow">MAKE IT HAPPEN</span><h2>New {kind === "goals" ? "goal" : "task"}</h2></div><button type="button" className="gt-icon-button" onClick={() => setModal(false)} aria-label="Close"><FiX /></button></div><label>Title<input required autoFocus maxLength={100} value={form.title} onChange={event => setForm({...form, title:event.target.value})} placeholder={kind === "goals" ? "e.g. Complete my certification" : "e.g. Study for 30 minutes"} /></label><label>Description <span>Optional</span><textarea rows={3} maxLength={500} value={form.description} onChange={event => setForm({...form, description:event.target.value})} placeholder="Add a little more detail..." /></label><div className="gt-form-row"><label>Priority<select value={form.priority} onChange={event => setForm({...form, priority:event.target.value})}><option>Low</option><option>Medium</option><option>High</option></select></label><label>Due date<input type="date" value={form.dueDate} onChange={event => setForm({...form, dueDate:event.target.value})} /></label></div><div className="gt-modal-actions"><button type="button" className="gt-secondary" onClick={() => setModal(false)}>Cancel</button><button className="gt-primary" disabled={saving}>{saving ? "Saving..." : <><FiPlus /> Create {kind === "goals" ? "goal" : "task"}</>}</button></div></form></div>}
    </div>
  );
};

export default Workspace;
