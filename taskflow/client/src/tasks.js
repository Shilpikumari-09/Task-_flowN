export const priorities = ['Low', 'Medium', 'High'];
export const statuses = ['Pending', 'In Progress', 'Completed'];
export const initialFilters = { query: '', priority: '', status: '', date: '', specificDate: '', sort: 'newest' };

export function localDate(value) {
  const date = new Date(value);
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export function deadline(task, now) {
  const time = new Date(task.dueAt).getTime();
  if (task.status === 'Completed') return '';
  if (time < now) return 'overdue';
  if (time - now <= 48 * 60 * 60 * 1000) return 'soon';
  return '';
}

export function selectTasks(tasks, filters, now, completedOnly) {
  const today = localDate(now).slice(0, 10);
  const week = new Date(now);
  week.setHours(0, 0, 0, 0);
  week.setDate(week.getDate() + 7);
  const results = tasks.filter(task => {
    const dueDate = localDate(task.dueAt).slice(0, 10);
    return (!completedOnly || task.status === 'Completed')
      && task.title.toLowerCase().includes(filters.query.trim().toLowerCase())
      && (!filters.priority || task.priority === filters.priority)
      && (!filters.status || task.status === filters.status)
      && (filters.date !== 'today' || dueDate === today)
      && (filters.date !== 'week' || (dueDate >= today && new Date(task.dueAt) < week))
      && (filters.date !== 'overdue' || deadline(task, now) === 'overdue')
      && (filters.date !== 'specific' || !filters.specificDate || dueDate === filters.specificDate);
  });
  return results.sort((a, b) => {
    if (filters.sort === 'deadline') return new Date(a.dueAt) - new Date(b.dueAt);
    const diff = new Date(b.createdAt) - new Date(a.createdAt);
    return filters.sort === 'oldest' ? -diff : diff;
  });
}
