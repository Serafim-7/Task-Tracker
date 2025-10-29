const api = './api.php';
const tasksEl = document.getElementById('tasks');
const form = document.getElementById('taskForm');
const titleInput = document.getElementById('title');
const descInput = document.getElementById('description');
const dueInput = document.getElementById('due_date');
const priorityInput = document.getElementById('priority');
const categoryInput = document.getElementById('category');
const filterSelect = document.getElementById('filter');
const filterCategory = document.getElementById('filterCategory');

let tasks = [];

async function fetchTasks(){
  const res = await fetch(api + '/tasks');
  tasks = await res.json();
  render(tasks);
  notifyOverdueToast(); // check immediately on load
}

function isOverdue(task){
  if (!task.due_date || task.completed) return false;
  const today = new Date();
  const due = new Date(task.due_date + 'T23:59:59');
  return due < today;
}

function taskToEl(task){
  const li = document.createElement('li');
  li.className = 'task';
  if(task.completed) li.classList.add('completed');
  if(isOverdue(task)) li.classList.add('overdue');
  li.dataset.id = task.id;

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.checked = !!task.completed;
  checkbox.addEventListener('change', () => toggleComplete(task.id, checkbox.checked));

  const meta = document.createElement('div');
  meta.className = 'meta';

  const title = document.createElement('div');
  title.className = 'title';
  title.textContent = task.title;

  const meta2 = document.createElement('div');
  meta2.className = 'small-meta';
  meta2.innerHTML = `
    <strong>Category:</strong> ${task.category || 'Other'} • 
    <strong>Due:</strong> ${task.due_date || 'N/A'} • 
    <strong>Priority:</strong> ${task.priority || 'medium'}<br>
    ${task.description || ''}
  `;

  meta.appendChild(title);
  meta.appendChild(meta2);

  const actions = document.createElement('div');
  actions.className = 'actions';
  const edit = document.createElement('button');
  edit.textContent = 'Edit';
  edit.addEventListener('click', () => editTask(task));
  const del = document.createElement('button');
  del.textContent = 'Delete';
  del.addEventListener('click', () => deleteTask(task.id));
  actions.appendChild(edit);
  actions.appendChild(del);

  li.appendChild(checkbox);
  li.appendChild(meta);
  li.appendChild(actions);

  return li;
}

function render(list){
  tasksEl.innerHTML = '';
  if (!Array.isArray(list)) return;
  let filtered = list.slice();
  const f = filterSelect.value;
  const cat = filterCategory.value;
  if (f === 'overdue') filtered = filtered.filter(t => isOverdue(t));
  if (f === 'completed') filtered = filtered.filter(t => t.completed);
  if (f === 'pending') filtered = filtered.filter(t => !t.completed);
  if (cat !== 'any') filtered = filtered.filter(t => t.category === cat);
  filtered.forEach(t => tasksEl.appendChild(taskToEl(t)));
}

// ------------------ Toast Notification ------------------
function showToast(message) {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => toast.classList.add('show'), 50);
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => container.removeChild(toast), 500);
  }, 4000);
}

function notifyOverdueToast() {
  const overdueTasks = tasks.filter(task => isOverdue(task) && !task.notified);
  overdueTasks.forEach(task => {
    showToast(`⚠️ Task "${task.title}" is overdue!`);
    task.notified = true;
  });
}

// Check every 60 seconds
setInterval(notifyOverdueToast, 60000);
// --------------------------------------------------------

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const title = titleInput.value.trim();
  const description = descInput.value.trim();
  const due_date = dueInput.value || '';
  const priority = priorityInput.value || 'medium';
  const category = categoryInput.value || 'Other';
  if (!title) return;
  await fetch(api + '/tasks', {
    method: 'POST',
    headers: {'Content-Type':'application/json'},
    body: JSON.stringify({title, description, due_date, priority, category})
  });
  titleInput.value = '';
  descInput.value = '';
  dueInput.value = '';
  priorityInput.value = 'medium';
  categoryInput.value = 'Other';
  fetchTasks();
});

async function toggleComplete(id, completed){
  await fetch(api + '/tasks/' + id, {
    method: 'PUT',
    headers: {'Content-Type':'application/json'},
    body: JSON.stringify({completed})
  });
  fetchTasks();
}

function editTask(task){
  const newTitle = prompt('Edit title', task.title);
  if (newTitle === null) return;
  const newDesc = prompt('Edit description', task.description || '');
  const newDue = prompt('Due date (YYYY-MM-DD) — leave blank to remove', task.due_date || '');
  const newPriority = prompt('Priority (low / medium / high)', task.priority || 'medium');
  const newCategory = prompt('Category (Work / Personal / Study / Other)', task.category || 'Other');
  const payload = { title: newTitle.trim(), description: newDesc.trim(), due_date: newDue.trim(), priority: newPriority.trim(), category: newCategory.trim() };
  fetch(api + '/tasks/' + task.id, {
    method: 'PUT',
    headers: {'Content-Type':'application/json'},
    body: JSON.stringify(payload)
  }).then(fetchTasks);
}

async function deleteTask(id){
  if (!confirm('Delete this task?')) return;
  await fetch(api + '/tasks/' + id, {method: 'DELETE'});
  fetchTasks();
}

filterSelect.addEventListener('change', () => render(tasks));
filterCategory.addEventListener('change', () => render(tasks));

fetchTasks();
