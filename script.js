const taskInput = document.getElementById('task-input');
const addTaskBtn = document.getElementById('add-task-btn');
const columns = {
    todo: document.getElementById('todo'),
    inprogress: document.getElementById('inprogress'),
    done: document.getElementById('done')
};

let tasks = JSON.parse(localStorage.getItem('kanbanTasks')) || [];
renderTasks();

addTaskBtn.addEventListener('click', addTask);
taskInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addTask();
});

function addTask() {
    const text = taskInput.value.trim();
    if (!text) return;

    const newTask = {
        id: Date.now().toString(36),
        text,
        status: 'todo',
        createdAt: new Date().toISOString()
    };

    tasks.push(newTask);
    saveToStorage();
    renderTasks();

    taskInput.value = '';
    taskInput.focus();
}

function renderTasks() {
    Object.values(columns).forEach(col => col.innerHTML = '');

    const grouped = tasks.reduce((acc, task) => {
        if (!acc[task.status]) acc[task.status] = [];
            acc[task.status].push(task);
            return acc;
        }, 
    {});

    for (const [status, taskList] of Object.entries(grouped)) {
        const container = columns[status];
            if (!container) continue;

        taskList.forEach(task => {
            const taskEl = document.createElement('div');
            taskEl.className = `task task--${task.status}`;
            taskEl.draggable = true;
            taskEl.dataset.id = task.id;
            const taskId = task.id;
      
            taskEl.innerHTML = `
                <span class="task__text">${escapeHtml(task.text)}</span>
                <div class="task__actions">
                    <button class="task__edit-btn" aria-label="Изменить задачу">✏️</button>
                    <button class="task__delete-btn" aria-label="Удалить задачу">🗑</button>
                </div>`;

            taskEl.addEventListener('dragstart', handleDragStart);
            taskEl.addEventListener('dragend', handleDragEnd);
            const editBtn = taskEl.querySelector('.task__edit-btn');
            editBtn.addEventListener('click', () => {
                const textSpan = taskEl.querySelector('.task__text');
                const currentText = textSpan.textContent;

                const input = document.createElement('input');
                input.type = 'text';
                input.className = 'task__edit-input';
                input.value = currentText;
                input.maxLength = 100;
                input.placeholder = 'Введите задачу...';

                textSpan.replaceWith(input);
                input.focus();

                const saveEdit = () => {
                    const newText = input.value.trim();
                        if (newText) {
                            task.text = newText;
                            saveToStorage();
                        }

                    input.replaceWith(textSpan);
                    textSpan.textContent = task.text;
                };

                input.addEventListener('blur', saveEdit);
                input.addEventListener('keypress', (e) => {
                    if (e.key === 'Enter') saveEdit();
                });
            });

            const deleteBtn = taskEl.querySelector('.task__delete-btn');
                deleteBtn.addEventListener('click', () => {
                    tasks = tasks.filter(t => t.id !== taskId);
                    saveToStorage();
                    renderTasks();
                });
            container.appendChild(taskEl);
        });
    }
}

let draggedTask = null;
function handleDragStart(e) {
    draggedTask = this;
    e.dataTransfer.effectAllowed = 'move';
    setTimeout(() => {
        this.style.opacity = '0.5';
    }, 0);
}

function handleDragEnd() {
    this.style.opacity = '1';
    draggedTask = null;
}

function handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
}

function handleDragEnter(e) {
    const column = e.currentTarget;
    column.classList.add('drag-over');
}

function handleDragLeave(e) {
    const column = e.currentTarget;
    column.classList.remove('drag-over');
}

function handleDrop(e) {
    e.preventDefault();
    const column = e.currentTarget;
    column.classList.remove('drag-over');

    if (!draggedTask) return;

    const newStatus = column.dataset.column;
    const taskId = draggedTask.dataset.id;

    const task = tasks.find(t => t.id === taskId);
    if (task && task.status !== newStatus) {
        task.status = newStatus;
        saveToStorage();
        renderTasks();
    }
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function saveToStorage() {
    localStorage.setItem('kanbanTasks', JSON.stringify(tasks));
}

window.addEventListener('storage', () => {
    tasks = JSON.parse(localStorage.getItem('kanbanTasks')) || [];
    renderTasks();
});