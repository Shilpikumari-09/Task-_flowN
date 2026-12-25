import React, { useEffect, useRef, useState } from 'react';
import { Navigate, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  AlarmClock, ArrowDownUp, ArrowRight, Bell, CalendarDays, Check, ChevronDown, CircleCheck,
  CircleCheckBig, ClipboardList, Clock3, Ellipsis, LayoutGrid, ListTodo, LoaderCircle,
  LogOut, Menu, Moon, Pencil, Plus, Search, Settings2, SlidersHorizontal, Sun, Trash2, X,
} from 'lucide-react';
import { api } from './api';
import { Logo } from './brand';
import { deadline, initialFilters, localDate, priorities, selectTasks, statuses } from './tasks';

const shortDate = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });
const taskTime = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });
const navItems = [
  ['/dashboard', 'Dashboard', LayoutGrid],
  ['/tasks', 'My Tasks', ListTodo],
  ['/completed', 'Completed', CircleCheck],
  ['/settings', 'Settings', Settings2],
];

function Avatar({ user }) {
  return <span className="avatar" aria-hidden="true">{user.name.trim().split(/\s+/).slice(0, 2).map(word => Array.from(word)[0]).join('').toUpperCase()}</span>;
}

function Sidebar({ user, expanded, onClose, onLogout }) {
  return <>
    {expanded && <button className="mobile-scrim" aria-label="Close navigation" onClick={onClose} />}
    <aside className={'sidebar ' + (expanded ? 'expanded' : '')}>
      <NavLink to="/dashboard" className="side-brand" aria-label="TaskFlow dashboard" onClick={onClose}><Logo /></NavLink>
      <nav aria-label="Main navigation">
        <div className="nav-heading">WORKSPACE</div>
        {navItems.map(([to, caption, Icon]) => <NavLink key={to} to={to} onClick={onClose}>
          <Icon size={19} strokeWidth={1.8} />{caption}
        </NavLink>)}
      </nav>
      <div className="sidebar-footer">
        <div className="side-account"><Avatar user={user} /><div><strong>{user.name}</strong><span>{user.isDemo ? 'Demo workspace' : user.email}</span></div></div>
        <button className="nav-button" onClick={onLogout}><LogOut size={18} strokeWidth={1.8} /> Log out</button>
      </div>
    </aside>
  </>;
}

function Header({ section, user, query, onSearch, theme, setTheme, onMenu, reminders, onEdit, logout }) {
  const [popup, setPopup] = useState('');
  const searchRef = useRef(null);
  const navigate = useNavigate();
  const popupRef = useRef(null);
  useEffect(() => {
    function handleKey(event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchRef.current?.focus();
      }
      if (event.key === 'Escape') setPopup('');
    }
    function handleOutside(event) {
      if (!popupRef.current?.contains(event.target)) setPopup('');
    }
    document.addEventListener('keydown', handleKey);
    document.addEventListener('pointerdown', handleOutside);
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.removeEventListener('pointerdown', handleOutside);
    };
  }, []);
  const toggle = name => setPopup(current => current === name ? '' : name);
  return <header className="topbar">
    <div className="top-section">
      <button className="icon-button mobile-menu" aria-label="Open navigation" onClick={onMenu}><Menu size={22} /></button>
      <span>{section}</span>
    </div>
    <div className="top-actions" ref={popupRef}>
      <label className="search-box">
        <Search size={17} />
        <input ref={searchRef} type="search" value={query} onChange={event => onSearch(event.target.value)} placeholder="Search tasks…" aria-label="Search tasks by title" />
        <kbd>{navigator.platform.includes('Mac') ? '⌘' : 'Ctrl'} K</kbd>
      </label>
      <button className="icon-button top-icon theme-button" aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
        onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>{theme === 'light' ? <Moon size={19} /> : <Sun size={19} />}</button>
      <div className="popover-anchor">
        <button className="icon-button top-icon bell-button" aria-label="Deadline reminders" aria-expanded={popup === 'reminders'} onClick={() => toggle('reminders')}>
          <Bell size={20} />{reminders.length > 0 && <i />}
        </button>
        {popup === 'reminders' && <div className="popover reminders-popover">
          <strong>Deadline reminders</strong>
          {reminders.length ? reminders.map(task => <button key={task._id} onClick={() => { setPopup(''); onEdit(task); }}>
            <AlarmClock size={16} /><span>{task.title}<small>{shortDate.format(new Date(task.dueAt))} · {taskTime.format(new Date(task.dueAt))}</small></span>
          </button>) : <p>You’re all caught up.</p>}
        </div>}
      </div>
      <div className="header-divider" />
      <div className="popover-anchor">
        <button className="profile-button" aria-label="Account menu" aria-expanded={popup === 'profile'} onClick={() => toggle('profile')}>
          <Avatar user={user} /><ChevronDown size={14} />
        </button>
        {popup === 'profile' && <div className="popover profile-popover">
          <strong>{user.name}</strong>
          <button onClick={() => { setPopup(''); navigate('/settings'); }}><Settings2 size={16} /> Settings</button>
          <button onClick={() => { setPopup(''); logout(); }}><LogOut size={16} /> Log out</button>
        </div>}
      </div>
    </div>
  </header>;
}

function ChecklistArt() {
  return <div className="hero-art" aria-hidden="true">
    <span className="orbit orbit-1" /><span className="orbit orbit-2" /><span className="orbit orbit-3" />
    <span className="spark spark-1">✦</span><span className="spark spark-2">✧</span>
    <span className="spark spark-3">✦</span><span className="spark spark-4">·</span>
    <div className="art-paper"><div className="art-clip" /><div className="art-title" />
      {[true, true, false].map((checked, index) => <div className="art-row" key={index}>
        <span className={checked ? 'checked' : ''}>{checked && <Check size={13} strokeWidth={3.4} />}</span><i /><b />
      </div>)}
    </div>
    <span className="art-check"><Check size={26} strokeWidth={3} /></span>
  </div>;
}

function Hero({ name, onAdd }) {
  return <section className="hero">
    <div className="hero-content">
      <h2>Good to see you, {name.split(/\s+/)[0]}! <span aria-hidden="true">✦</span></h2>
      <p>Stay focused, meet your deadlines, and make progress every day.</p>
      <button className="button hero-button" onClick={onAdd}><Plus size={18} /> New task</button>
    </div>
    <ChecklistArt />
  </section>;
}

function Statistics({ tasks, onStat }) {
  const cards = [
    ['Total tasks', tasks.length, ClipboardList, 'violet', 'All your tasks', ''],
    ['Pending', tasks.filter(task => task.status === 'Pending').length, Clock3, 'amber', 'Ready to start', 'Pending'],
    ['In progress', tasks.filter(task => task.status === 'In Progress').length, ListTodo, 'blue', 'Currently underway', 'In Progress'],
    ['Completed', tasks.filter(task => task.status === 'Completed').length, CircleCheckBig, 'mint', 'Finished tasks', 'Completed'],
  ];
  return <section className="stats-grid" aria-label="Task statistics">
    {cards.map(([title, count, Icon, color, caption, filter]) => <button className="stat-card" key={title} onClick={() => onStat(filter)}>
      <div className="stat-top"><span className={'tile ' + color}><Icon size={20} strokeWidth={1.9} /></span><span>{title}</span></div>
      <div className="stat-value">{count}</div><div className="stat-caption">{caption}</div>
    </button>)}
  </section>;
}

function Filters({ filters, onFilter, completedOnly }) {
  return <div className="filters">
    <span className="filter-icon" aria-hidden="true"><SlidersHorizontal size={17} /></span>
    <label className="select-wrap"><select aria-label="Filter by priority" value={filters.priority} onChange={e => onFilter('priority', e.target.value)}>
      <option value="">All priorities</option>{priorities.map(priority => <option key={priority}>{priority}</option>)}
    </select><ChevronDown size={13} /></label>
    {!completedOnly && <label className="select-wrap"><select aria-label="Filter by status" value={filters.status} onChange={e => onFilter('status', e.target.value)}>
      <option value="">All statuses</option>{statuses.map(status => <option key={status}>{status}</option>)}
    </select><ChevronDown size={13} /></label>}
    <label className="select-wrap"><select aria-label="Filter by due date" value={filters.date} onChange={e => onFilter('date', e.target.value)}>
      <option value="">Any due date</option><option value="today">Today</option><option value="week">Next 7 days</option>
      {!completedOnly && <option value="overdue">Overdue</option>}<option value="specific">Specific date</option>
    </select><ChevronDown size={13} /></label>
    {filters.date === 'specific' && <input className="specific-date" type="date" aria-label="Specific due date" value={filters.specificDate} onChange={e => onFilter('specificDate', e.target.value)} />}
    <label className="select-wrap sort-wrap"><ArrowDownUp size={14} /><select aria-label="Sort tasks" value={filters.sort} onChange={e => onFilter('sort', e.target.value)}>
      <option value="newest">Newest</option><option value="oldest">Oldest</option><option value="deadline">Deadline</option>
    </select><ChevronDown size={13} /></label>
  </div>;
}

function EmptyTasks({ filtered, completedOnly, onAdd, onReset }) {
  return <div className="empty-state">
    <div className="empty-illustration"><span /><ClipboardList size={36} strokeWidth={1.5} /><i><Check size={13} /></i></div>
    <h3>{filtered ? 'No matching tasks' : completedOnly ? 'No completed tasks yet' : 'No tasks yet'}</h3>
    <p>{filtered ? 'Try changing your search or filters.' : completedOnly ? 'Tasks you finish will appear here.' : 'Give yourself something to check off.'}</p>
    {filtered && <button className="text-button" onClick={onReset}>Clear filters</button>}
    {!filtered && !completedOnly && <button className="button primary" onClick={onAdd}><Plus size={16} /> New task</button>}
  </div>;
}

function TaskTable({ tasks, now, onEdit, onDelete, onToggle, busyIds, onAdd, onReset, filtered, completedOnly }) {
  const [menu, setMenu] = useState('');
  const menuRef = useRef(null);
  useEffect(() => {
    function close(event) {
      if (event.key === 'Escape' || (event.type === 'pointerdown' && !menuRef.current?.contains(event.target))) setMenu('');
    }
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', close);
    };
  }, []);
  if (!tasks.length) return <EmptyTasks {...{ filtered, completedOnly, onAdd, onReset }} />;
  return <table className="task-table" role="table">
    <thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader">Task name</th><th scope="col" role="columnheader">Priority</th><th scope="col" role="columnheader">Due date</th><th scope="col" role="columnheader">Status</th><th scope="col" role="columnheader"><span className="sr-only">Actions</span></th></tr></thead>
    <tbody role="rowgroup">{tasks.map(task => {
      const state = deadline(task, now);
      const date = new Date(task.dueAt);
      const finished = task.status === 'Completed';
      return <tr key={task._id} role="row">
        <td role="cell"><div className="task-name">
          <input className="task-check" type="checkbox" checked={finished} disabled={busyIds.has(task._id)} aria-label={finished ? 'Reopen ' + task.title : 'Complete ' + task.title} onChange={() => onToggle(task)} />
          <button className="task-title" onClick={() => onEdit(task)} title={task.title}>{task.title}</button>
        </div></td>
        <td role="cell"><span className={'badge priority-' + task.priority.toLowerCase()}><i />{task.priority}</span></td>
        <td role="cell"><span title={date.toLocaleString()} className={'due-label ' + state}><CalendarDays size={14} />{shortDate.format(date)}</span>
          {state && <small className={'due-note ' + state}>{state === 'soon' ? 'Due soon' : 'Overdue'}</small>}</td>
        <td role="cell"><span className={'badge status-' + task.status.toLowerCase().replace(' ', '-')}>{task.status}</span></td>
        <td role="cell"><div className="popover-anchor row-menu" ref={menu === task._id ? menuRef : null}>
          <button className="icon-button" aria-label={'Actions for ' + task.title} aria-expanded={menu === task._id} onClick={() => setMenu(menu === task._id ? '' : task._id)}><Ellipsis size={19} /></button>
          {menu === task._id && <div className="popover task-menu">
            <button onClick={() => { setMenu(''); onEdit(task); }}><Pencil size={15} /> Edit task</button>
            <button className="danger-text" onClick={() => { setMenu(''); onDelete(task); }}><Trash2 size={15} /> Delete task</button>
          </div>}
        </div></td>
      </tr>;
    })}</tbody>
  </table>;
}

function Upcoming({ tasks, now, onEdit, onOverdue }) {
  const open = tasks.filter(task => task.status !== 'Completed');
  const upcoming = open.filter(task => new Date(task.dueAt) >= now).sort((a, b) => new Date(a.dueAt) - new Date(b.dueAt)).slice(0, 3);
  const overdue = open.filter(task => deadline(task, now) === 'overdue').length;
  return <section className="panel upcoming">
    <div className="panel-heading"><div><h2>Upcoming deadlines</h2><p>Keep an eye on what’s next.</p></div><span className="tile violet"><CalendarDays size={19} /></span></div>
    {upcoming.length ? <div className="upcoming-list">{upcoming.map(task => {
      const date = new Date(task.dueAt);
      return <button className="upcoming-item" key={task._id} onClick={() => onEdit(task)}>
        <span className="date-tile"><span>{new Intl.DateTimeFormat(undefined, { month: 'short' }).format(date)}</span><strong>{date.getDate()}</strong></span>
        <span className="upcoming-copy"><strong>{task.title}</strong><small>{taskTime.format(date)}{deadline(task, now) === 'soon' && <><i />Due soon</>}</small></span>
      </button>;
    })}</div> : <p className="upcoming-empty">No upcoming deadlines.</p>}
    <button className={'overdue-summary ' + (overdue ? 'has-overdue' : '')} onClick={onOverdue}><AlarmClock size={17} />{overdue} overdue {overdue === 1 ? 'task' : 'tasks'} <ArrowRight size={15} /></button>
  </section>;
}

function Progress({ tasks }) {
  const finished = tasks.filter(task => task.status === 'Completed').length;
  const percent = tasks.length ? Math.round(finished / tasks.length * 100) : 0;
  return <section className="panel progress-panel">
    <div className="panel-heading"><div><h2>Task progress</h2><p>{finished} of {tasks.length} tasks completed</p></div><strong>{percent}%</strong></div>
    <progress aria-label="Task completion percentage" value={percent} max="100">{percent}%</progress>
  </section>;
}

function Modal({ title, children, onClose, busy }) {
  const ref = useRef(null);
  useEffect(() => {
    ref.current.showModal();
  }, []);
  return <dialog ref={ref} className="modal" aria-labelledby="modal-title" onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}
    onClick={event => { if (event.target === event.currentTarget && !busy) onClose(); }}>
    <div className="modal-content">
      <div className="modal-header"><h2 id="modal-title">{title}</h2><button type="button" className="icon-button" aria-label="Close dialog" disabled={busy} onClick={onClose}><X size={21} /></button></div>
      {children}
    </div>
  </dialog>;
}

function TaskModal({ task, onClose, onSave, onDelete }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const deleting = task.mode === 'delete';
  const record = task.record;
  async function submit(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    if (!deleting) {
      data.title = data.title.trim();
      if (!data.title) { setError('Enter a task title.'); return; }
      const dueDate = new Date(data.dueAt);
      if (!Number.isFinite(dueDate.getTime())) { setError('Enter a valid due date and time.'); return; }
      data.dueAt = dueDate.toISOString();
    }
    setBusy(true);
    setError('');
    try {
      if (deleting) await onDelete(record);
      else await onSave(record, data);
      onClose();
    } catch (failure) {
      setError(failure.message);
      setBusy(false);
    }
  }
  return <Modal title={deleting ? 'Delete task?' : record ? 'Edit task' : 'New task'} {...{ busy, onClose }}>
    <form onSubmit={submit}>
      {deleting ? <p className="delete-copy">“{record.title}” will be permanently deleted.</p> : <>
        <label>Task title<input name="title" required maxLength={120} defaultValue={record?.title || ''} placeholder="e.g. Review project proposal" /></label>
        <label>Description <small>(optional)</small><textarea name="description" rows={3} maxLength={2000} defaultValue={record?.description || ''} placeholder="Add details about this task…" /></label>
        <label>Due date and time<input name="dueAt" type="datetime-local" required defaultValue={record ? localDate(record.dueAt) : ''} /></label>
        <div className="form-row">
          <label>Priority<select name="priority" defaultValue={record?.priority || 'Medium'}>{priorities.map(value => <option key={value}>{value}</option>)}</select></label>
          <label>Status<select name="status" defaultValue={record?.status || 'Pending'}>{statuses.map(value => <option key={value}>{value}</option>)}</select></label>
        </div>
        {record && <p className="muted small">Created {new Date(record.createdAt).toLocaleString()}</p>}
      </>}
      {error && <div className="form-error" role="alert">{error}</div>}
      <div className="form-actions"><button type="button" className="button secondary" onClick={onClose} disabled={busy}>Cancel</button>
        <button className={'button ' + (deleting ? 'danger' : 'primary')} disabled={busy}>{busy && <LoaderCircle size={16} className="spin" />}
          {deleting ? 'Delete task' : record ? 'Save changes' : 'Create task'}</button>
      </div>
    </form>
  </Modal>;
}

function UserSettings({ user, onUser, theme, setTheme, notify, register, expire }) {
  const [busy, setBusy] = useState(false);
  async function save(event) {
    event.preventDefault();
    const { name } = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    try {
      const data = await api('/auth/profile', { method: 'PATCH', body: { name } });
      onUser(data.user);
      notify('Profile updated.');
    } catch (error) {
      if (error.status === 401) expire();
      else notify(error.message, true);
    } finally {
      setBusy(false);
    }
  }
  return <div className="settings-layout">
    <section className="panel settings-card"><h2>Profile</h2><p>Manage your workspace identity.</p>
      <form onSubmit={save}><label>Display name<input name="name" defaultValue={user.name} required maxLength={70} /></label>
        {!user.isDemo && <label>Email address<input value={user.email} readOnly /></label>}
        <button className="button primary" disabled={busy}>Save profile</button>
      </form>
      {user.isDemo && <button className="text-button" onClick={register}>End demo and create an account <ArrowRight size={16} /></button>}
    </section>
    <section className="panel settings-card"><h2>Appearance</h2><p>Choose the theme for this browser.</p>
      <div className="theme-options">{[['light', Sun], ['dark', Moon]].map(([choice, Icon]) => <button key={choice}
        className={'button secondary ' + (theme === choice ? 'selected-theme' : '')} aria-pressed={theme === choice} onClick={() => setTheme(choice)}>
        <Icon size={18} />{choice === 'light' ? 'Light' : 'Dark'}</button>)}</div>
    </section>
  </div>;
}

export function Workspace({ user, onUser, theme, setTheme, notify, logout, register, expire }) {
  const location = useLocation();
  const navigate = useNavigate();
  const page = location.pathname;
  const dashboard = page === '/dashboard';
  const completedOnly = page === '/completed';
  const settings = page === '/settings';
  const section = navItems.find(([path]) => path === page)?.[1];
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [filters, setFilters] = useState(initialFilters);
  const [dialog, setDialog] = useState(null);
  const [navigation, setNavigation] = useState(false);
  const [busyIds, setBusyIds] = useState(new Set());
  const [now, setNow] = useState(Date.now);
  const expireRef = useRef(expire);
  expireRef.current = expire;

  async function load() {
    setLoading(true);
    setLoadError('');
    try {
      setTasks((await api('/tasks')).tasks);
    } catch (error) {
      if (error.status === 401) expireRef.current();
      else setLoadError(error.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  // Views opened through the sidebar start with a clean filter set.
  useEffect(() => {
    setFilters(location.state?.filters || initialFilters);
  }, [location.key, location.state]);

  const add = () => setDialog({ mode: 'add' });
  const edit = record => setDialog({ mode: 'edit', record });
  const remove = record => setDialog({ mode: 'delete', record });
  const onFilter = (field, value) => setFilters(previous => ({ ...previous, [field]: value }));
  const openTasks = filters => navigate('/tasks', { state: { filters: { ...initialFilters, ...filters } } });
  const search = query => settings ? openTasks({ query }) : onFilter('query', query);
  const selected = selectTasks(tasks, filters, now, completedOnly);
  const filtered = Boolean(filters.query.trim() || filters.priority || filters.status || filters.date);
  const reminders = tasks.filter(task => deadline(task, now)).sort((a, b) => new Date(a.dueAt) - new Date(b.dueAt)).slice(0, 8);
  const updateTask = task => setTasks(previous => previous.some(item => item._id === task._id)
    ? previous.map(item => item._id === task._id ? task : item)
    : [task, ...previous]);
  function handleFailure(error) {
    if (error.status === 401) expire();
    else notify(error.message, true);
  }
  async function save(record, body) {
    try {
      const result = await api(record ? '/tasks/' + record._id : '/tasks', { method: record ? 'PUT' : 'POST', body });
      updateTask(result.task);
      notify(record ? 'Task updated.' : 'Task created.');
    } catch (error) {
      handleFailure(error);
      throw error;
    }
  }
  async function deleteTask(record) {
    try {
      await api('/tasks/' + record._id, { method: 'DELETE' });
      setTasks(previous => previous.filter(item => item._id !== record._id));
      notify('Task deleted.');
    } catch (error) {
      handleFailure(error);
      throw error;
    }
  }
  async function toggle(task) {
    const status = task.status === 'Completed' ? 'Pending' : 'Completed';
    if (busyIds.has(task._id)) return;
    setBusyIds(ids => new Set(ids).add(task._id));
    try {
      const result = await api('/tasks/' + task._id + '/status', { method: 'PATCH', body: { status } });
      updateTask(result.task);
      notify(status === 'Completed' ? 'Task completed.' : 'Task reopened.');
    } catch (error) {
      handleFailure(error);
    } finally {
      setBusyIds(ids => { const next = new Set(ids); next.delete(task._id); return next; });
    }
  }
  if (!section) return <Navigate to="/dashboard" replace />;
  return <div className="app-shell">
    <Sidebar user={user} expanded={navigation} onClose={() => setNavigation(false)} onLogout={logout} />
    <div className="main-shell">
      <Header section={dashboard ? 'Dashboard' : section} {...{ user, theme, setTheme, reminders, logout }} query={filters.query} onSearch={search} onMenu={() => setNavigation(true)} onEdit={edit} />
      <main className="main-content">
        <div className="page-heading"><div>
          <h1>{dashboard ? 'Dashboard' : section}</h1>
          <p>{dashboard ? 'Here’s what’s happening with your tasks today.' : settings ? 'Manage your profile and workspace preferences.' : completedOnly ? 'Review the work you’ve finished.' : 'Plan, prioritize, and manage your work.'}</p>
        </div>
          {dashboard ? <span className="today"><CalendarDays size={16} />{new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }).format(now)}</span>
            : !settings && !completedOnly && <button className="button primary" onClick={add}><Plus size={18} /> New task</button>}
        </div>
        {settings ? <UserSettings {...{ user, onUser, theme, setTheme, notify, register, expire }} /> : <>
          {dashboard && <Hero name={user.name} onAdd={add} />}
          {loading ? <div className="panel feedback" role="status"><LoaderCircle size={20} className="spin" />Loading tasks…</div> : loadError
            ? <div className="panel feedback" role="alert">{loadError}<button className="button primary" onClick={load}>Retry</button></div>
            : <>
              {dashboard && <Statistics tasks={tasks} onStat={status => openTasks({ status })} />}
              <div className={dashboard ? 'dashboard-grid' : 'full-list'}>
                <section className="panel task-panel">
                  <div className="panel-heading"><div><h2>{dashboard ? 'Recent tasks' : completedOnly ? 'Completed tasks' : 'All tasks'}</h2>
                    <p>{dashboard ? 'A quick look at your latest tasks.' : selected.length + (selected.length === 1 ? ' task' : ' tasks')}</p></div>
                    {dashboard && <button className="text-button view-all" onClick={() => openTasks(filters)}>View all <ArrowRight size={16} /></button>}
                  </div>
                  <Filters {...{ filters, onFilter, completedOnly }} />
                  <TaskTable tasks={dashboard ? selected.slice(0, 6) : selected} now={now} onEdit={edit} onDelete={remove} onToggle={toggle}
                    busyIds={busyIds} onAdd={add} onReset={() => setFilters(initialFilters)} {...{ filtered, completedOnly }} />
                </section>
                {dashboard && <div className="dashboard-aside"><Upcoming tasks={tasks} now={now} onEdit={edit} onOverdue={() => openTasks({ date: 'overdue' })} /><Progress tasks={tasks} /></div>}
              </div>
            </>}
        </>}
      </main>
    </div>
    {dialog && <TaskModal task={dialog} onClose={() => setDialog(null)} onSave={save} onDelete={deleteTask} />}
  </div>;
}
