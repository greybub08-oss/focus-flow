const DURATIONS = { focus: 25 * 60, short: 5 * 60, long: 15 * 60 };
const RING_CIRCUMFERENCE = 2 * Math.PI * 100;

const state = {
  mode: 'focus',
  secondsLeft: DURATIONS.focus,
  running: false,
  intervalId: null,
  activeTaskId: null,
  tasks: loadTasks(),
  sessionsToday: loadSessionsToday(),
};

const els = {
  ring: document.getElementById('ring-progress'),
  time: document.getElementById('time-display'),
  taskLabel: document.getElementById('active-task-label'),
  startPause: document.getElementById('start-pause-btn'),
  reset: document.getElementById('reset-btn'),
  modeSwitch: document.getElementById('mode-switch'),
  taskForm: document.getElementById('task-form'),
  taskInput: document.getElementById('task-input'),
  taskList: document.getElementById('task-list'),
  streakCount: document.getElementById('streak-count'),
};

els.ring.style.strokeDasharray = String(RING_CIRCUMFERENCE);

function loadTasks() {
  try {
    return JSON.parse(localStorage.getItem('focusflow.tasks')) || [];
  } catch {
    return [];
  }
}

function saveTasks() {
  localStorage.setItem('focusflow.tasks', JSON.stringify(state.tasks));
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function loadSessionsToday() {
  const stored = JSON.parse(localStorage.getItem('focusflow.sessions') || '{}');
  return stored[todayKey()] || 0;
}

function saveSessionsToday(count) {
  const stored = JSON.parse(localStorage.getItem('focusflow.sessions') || '{}');
  stored[todayKey()] = count;
  localStorage.setItem('focusflow.sessions', JSON.stringify(stored));
}

function formatTime(totalSeconds) {
  const m = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
  const s = Math.floor(totalSeconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

function updateRing() {
  const total = DURATIONS[state.mode];
  const fraction = state.secondsLeft / total;
  els.ring.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - fraction));
}

function updateTimeDisplay() {
  els.time.textContent = formatTime(state.secondsLeft);
  document.title = state.running
    ? `${formatTime(state.secondsLeft)} · Focus Flow`
    : 'Focus Flow';
}

function updateTaskLabel() {
  const task = state.tasks.find(t => t.id === state.activeTaskId);
  els.taskLabel.textContent = task ? task.text : 'No task selected';
}

function updateStreak() {
  els.streakCount.textContent = `${state.sessionsToday} session${state.sessionsToday === 1 ? '' : 's'} today`;
}

function setMode(mode, resetTime = true) {
  state.mode = mode;
  if (resetTime) state.secondsLeft = DURATIONS[mode];
  [...els.modeSwitch.children].forEach(btn => {
    btn.classList.toggle('active', btn.dataset.mode === mode);
  });
  updateRing();
  updateTimeDisplay();
}

function playChime() {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const now = ctx.currentTime;
  [523.25, 659.25, 783.99].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, now + i * 0.12);
    gain.gain.linearRampToValueAtTime(0.2, now + i * 0.12 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.5);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now + i * 0.12);
    osc.stop(now + i * 0.12 + 0.5);
  });
}

function tick() {
  state.secondsLeft -= 1;
  updateRing();
  updateTimeDisplay();
  if (state.secondsLeft <= 0) {
    completeSession();
  }
}

function completeSession() {
  pause();
  playChime();

  if (state.mode === 'focus') {
    state.sessionsToday += 1;
    saveSessionsToday(state.sessionsToday);
    updateStreak();
    const task = state.tasks.find(t => t.id === state.activeTaskId);
    if (task) {
      task.pomos = (task.pomos || 0) + 1;
      saveTasks();
      renderTasks();
    }
    const nextMode = state.sessionsToday % 4 === 0 ? 'long' : 'short';
    setMode(nextMode);
  } else {
    setMode('focus');
  }
}

function start() {
  if (state.running) return;
  state.running = true;
  els.startPause.textContent = 'Pause';
  state.intervalId = setInterval(tick, 1000);
}

function pause() {
  state.running = false;
  els.startPause.textContent = 'Start';
  clearInterval(state.intervalId);
  updateTimeDisplay();
}

function reset() {
  pause();
  state.secondsLeft = DURATIONS[state.mode];
  updateRing();
  updateTimeDisplay();
}

function renderTasks() {
  els.taskList.innerHTML = '';
  if (state.tasks.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'empty-state';
    empty.textContent = 'No tasks yet — add one above.';
    els.taskList.appendChild(empty);
    return;
  }

  state.tasks.forEach(task => {
    const li = document.createElement('li');
    li.className = 'task-item' + (task.done ? ' done' : '') + (task.id === state.activeTaskId ? ' active' : '');

    const check = document.createElement('div');
    check.className = 'task-check';
    check.textContent = task.done ? '✓' : '';
    check.addEventListener('click', e => {
      e.stopPropagation();
      task.done = !task.done;
      saveTasks();
      renderTasks();
    });

    const text = document.createElement('div');
    text.className = 'task-text';
    text.textContent = task.text;

    const pomos = document.createElement('div');
    pomos.className = 'task-pomos';
    pomos.textContent = task.pomos ? '🍅'.repeat(Math.min(task.pomos, 5)) + (task.pomos > 5 ? ` +${task.pomos - 5}` : '') : '';

    const del = document.createElement('button');
    del.className = 'task-delete';
    del.textContent = '✕';
    del.addEventListener('click', e => {
      e.stopPropagation();
      state.tasks = state.tasks.filter(t => t.id !== task.id);
      if (state.activeTaskId === task.id) state.activeTaskId = null;
      saveTasks();
      renderTasks();
      updateTaskLabel();
    });

    li.addEventListener('click', () => {
      state.activeTaskId = task.id;
      renderTasks();
      updateTaskLabel();
    });

    li.append(check, text, pomos, del);
    els.taskList.appendChild(li);
  });
}

els.modeSwitch.addEventListener('click', e => {
  const btn = e.target.closest('.mode-btn');
  if (!btn) return;
  pause();
  setMode(btn.dataset.mode);
});

els.startPause.addEventListener('click', () => {
  state.running ? pause() : start();
});

els.reset.addEventListener('click', reset);

els.taskForm.addEventListener('submit', e => {
  e.preventDefault();
  const text = els.taskInput.value.trim();
  if (!text) return;
  const task = { id: crypto.randomUUID(), text, done: false, pomos: 0 };
  state.tasks.push(task);
  if (!state.activeTaskId) state.activeTaskId = task.id;
  saveTasks();
  renderTasks();
  updateTaskLabel();
  els.taskInput.value = '';
});

document.addEventListener('keydown', e => {
  if (e.code === 'Space' && document.activeElement !== els.taskInput) {
    e.preventDefault();
    state.running ? pause() : start();
  }
});

setMode('focus');
renderTasks();
updateTaskLabel();
updateStreak();
