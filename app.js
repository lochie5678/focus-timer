const CIRCUMFERENCE = 2 * Math.PI * 90;

const state = {
  mode: "focus",
  totalSeconds: 25 * 60,
  remainingSeconds: 25 * 60,
  running: false,
  intervalId: null,
  sessionCount: Number(localStorage.getItem("focusTimerSessions") || 0),
  tasks: JSON.parse(localStorage.getItem("focusTimerTasks") || "[]"),
};

const els = {
  modeTabs: document.querySelectorAll(".mode-tab"),
  timeText: document.getElementById("time-text"),
  ring: document.getElementById("progress-ring"),
  startBtn: document.getElementById("start-btn"),
  resetBtn: document.getElementById("reset-btn"),
  sessionCount: document.getElementById("session-count"),
  taskForm: document.getElementById("task-form"),
  taskInput: document.getElementById("task-input"),
  taskList: document.getElementById("task-list"),
  ding: document.getElementById("ding"),
};

els.ring.style.strokeDasharray = CIRCUMFERENCE;

function formatTime(seconds) {
  const m = Math.floor(seconds / 60).toString().padStart(2, "0");
  const s = Math.floor(seconds % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

function updateDisplay() {
  els.timeText.textContent = formatTime(state.remainingSeconds);
  const fraction = state.remainingSeconds / state.totalSeconds;
  els.ring.style.strokeDashoffset = CIRCUMFERENCE * (1 - fraction);
  document.title = `${formatTime(state.remainingSeconds)} - Focus Timer`;
}

function switchMode(mode, minutes) {
  if (state.running) stopTimer();
  state.mode = mode;
  state.totalSeconds = minutes * 60;
  state.remainingSeconds = minutes * 60;
  els.modeTabs.forEach((tab) => tab.classList.toggle("active", tab.dataset.mode === mode));
  updateDisplay();
}

function tick() {
  state.remainingSeconds -= 1;
  updateDisplay();
  if (state.remainingSeconds <= 0) {
    completeSession();
  }
}

function startTimer() {
  state.running = true;
  els.startBtn.textContent = "Pause";
  state.intervalId = setInterval(tick, 1000);
}

function stopTimer() {
  state.running = false;
  els.startBtn.textContent = "Start";
  clearInterval(state.intervalId);
}

function resetTimer() {
  stopTimer();
  state.remainingSeconds = state.totalSeconds;
  updateDisplay();
}

function completeSession() {
  stopTimer();
  playDing();
  notify();
  if (state.mode === "focus") {
    state.sessionCount += 1;
    localStorage.setItem("focusTimerSessions", state.sessionCount);
    els.sessionCount.textContent = state.sessionCount;
  }
  state.remainingSeconds = 0;
  updateDisplay();
}

function playDing() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
    osc.start();
    osc.stop(ctx.currentTime + 0.6);
  } catch (e) {}
}

function notify() {
  if (!("Notification" in window)) return;
  const label = state.mode === "focus" ? "Focus session complete!" : "Break's over!";
  if (Notification.permission === "granted") {
    new Notification(label);
  } else if (Notification.permission !== "denied") {
    Notification.requestPermission().then((perm) => {
      if (perm === "granted") new Notification(label);
    });
  }
}

els.modeTabs.forEach((tab) => {
  tab.addEventListener("click", () => switchMode(tab.dataset.mode, Number(tab.dataset.minutes)));
});

els.startBtn.addEventListener("click", () => {
  if (state.running) {
    stopTimer();
  } else {
    startTimer();
  }
});

els.resetBtn.addEventListener("click", resetTimer);

function saveTasks() {
  localStorage.setItem("focusTimerTasks", JSON.stringify(state.tasks));
}

function renderTasks() {
  els.taskList.innerHTML = "";
  if (state.tasks.length === 0) {
    const empty = document.createElement("li");
    empty.className = "empty-state";
    empty.textContent = "No tasks yet — add one above.";
    els.taskList.appendChild(empty);
    return;
  }
  state.tasks.forEach((task) => {
    const li = document.createElement("li");
    li.className = "task-item" + (task.done ? " done" : "");

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "task-checkbox";
    checkbox.checked = task.done;
    checkbox.addEventListener("change", () => {
      task.done = checkbox.checked;
      saveTasks();
      renderTasks();
    });

    const label = document.createElement("span");
    label.className = "task-label";
    label.textContent = task.text;

    const del = document.createElement("button");
    del.className = "task-delete";
    del.textContent = "✕";
    del.addEventListener("click", () => {
      state.tasks = state.tasks.filter((t) => t.id !== task.id);
      saveTasks();
      renderTasks();
    });

    li.appendChild(checkbox);
    li.appendChild(label);
    li.appendChild(del);
    els.taskList.appendChild(li);
  });
}

els.taskForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = els.taskInput.value.trim();
  if (!text) return;
  state.tasks.push({ id: Date.now(), text, done: false });
  els.taskInput.value = "";
  saveTasks();
  renderTasks();
});

els.sessionCount.textContent = state.sessionCount;
updateDisplay();
renderTasks();
