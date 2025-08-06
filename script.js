class FocusFlow {
  constructor() {
    this.timer = null;
    this.isRunning = false;
    this.isWorkTime = true;
    this.focusDuration = 25;
    this.breakDuration = 5;
    this.timeLeft = this.focusDuration * 60;
    this.sessionsCompleted = 0;
    this.totalFocusTime = 0;
    this.todayStats = { sessions: 0, focusTime: 0 };

    this.initElements();
    this.initEventListeners();
    this.loadTasks();
    this.loadQuote();
    this.updateDisplay();
    this.updateStats();
  }

  initElements() {
    this.timeDisplay = document.getElementById('time-display');
    this.sessionTypeDisplay = document.getElementById('session-type');
    this.startPauseBtn = document.getElementById('start-pause');
    this.resetBtn = document.getElementById('reset');

    this.focusInput = document.getElementById('focus-time');
    this.breakInput = document.getElementById('break-time');
    this.setTimeBtn = document.getElementById('set-time');

    this.taskInput = document.getElementById('new-task');
    this.addTaskBtn = document.getElementById('add-task');
    this.taskList = document.getElementById('task-list');

    this.todaySessions = document.getElementById('today-sessions');
    this.todayFocus = document.getElementById('today-focus');
    this.weekSessions = document.getElementById('week-sessions');
    this.weekFocus = document.getElementById('week-focus');
    this.totalSessions = document.getElementById('total-sessions');
    this.totalFocus = document.getElementById('total-focus');
    this.sessionsCount = document.getElementById('sessions-count');
    this.focusTimeCount = document.getElementById('focus-time-count');

    this.quoteDiv = document.getElementById('motivational-quote');

    this.volumeControl = document.getElementById('volume-control');
    // Use a valid sound URL (public domain bell sound)
    this.notificationSound = new Audio('https://actions.google.com/sounds/v1/alarms/alarm_clock.ogg');
    this.notificationSound.preload = 'auto';
    this.notificationSound.volume = this.volumeControl.value / 100;

    this.tabButtons = document.querySelectorAll('.tab-btn');
    this.tabContents = document.querySelectorAll('.tab-content');

    // Load saved durations if any
    const savedFocus = parseInt(localStorage.getItem('focusDuration'));
    const savedBreak = parseInt(localStorage.getItem('breakDuration'));
    if (savedFocus > 0 && savedBreak > 0) {
      this.focusDuration = savedFocus;
      this.breakDuration = savedBreak;
      this.focusInput.value = savedFocus;
      this.breakInput.value = savedBreak;
      this.timeLeft = this.focusDuration * 60;
    }

    // Allow sound play on first click (for browser auto-play policy)
    document.body.addEventListener('click', () => {
      this.notificationSound.play().then(() => {
        this.notificationSound.pause();
        this.notificationSound.currentTime = 0;
      }).catch(() => {});
    }, { once: true });
  }

  initEventListeners() {
    this.startPauseBtn.addEventListener('click', () => this.toggleTimer());
    this.resetBtn.addEventListener('click', () => this.resetTimer());
    this.setTimeBtn.addEventListener('click', () => this.setCustomTime());
    this.addTaskBtn.addEventListener('click', () => this.addTask());
    this.taskInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this.addTask();
    });
    this.volumeControl.addEventListener('input', (e) => {
      this.notificationSound.volume = e.target.value / 100;
    });
    this.tabButtons.forEach(button => {
      button.addEventListener('click', () => this.switchTab(button.dataset.tab));
    });
  }

  switchTab(tabId) {
    this.tabButtons.forEach(button => {
      button.classList.toggle('active', button.dataset.tab === tabId);
    });
    this.tabContents.forEach(content => {
      content.classList.toggle('active', content.id === tabId);
    });
  }

  toggleTimer() {
    this.isRunning ? this.pauseTimer() : this.startTimer();
  }

  startTimer() {
    this.timer = setInterval(() => this.updateTimer(), 1000);
    this.isRunning = true;
    this.startPauseBtn.innerHTML = '<span class="btn-icon">⏸️</span><span class="btn-text">Pause</span>';
    this.startPauseBtn.setAttribute('aria-pressed', 'true');
  }

  pauseTimer() {
    clearInterval(this.timer);
    this.isRunning = false;
    this.startPauseBtn.innerHTML = '<span class="btn-icon">▶️</span><span class="btn-text">Start</span>';
    this.startPauseBtn.setAttribute('aria-pressed', 'false');
  }

  updateTimer() {
    if (this.timeLeft > 0) {
      this.timeLeft--;
      this.updateDisplay();
    } else {
      this.handleTimerCompletion();
    }
  }

  handleTimerCompletion() {
    clearInterval(this.timer);
    this.isRunning = false;
    this.playNotificationSound();

    if (this.isWorkTime) {
      this.sessionsCompleted++;
      this.totalFocusTime += this.focusDuration;
      this.updateDailyStats();
      this.timeLeft = this.breakDuration * 60;
      this.isWorkTime = false;
    } else {
      this.timeLeft = this.focusDuration * 60;
      this.isWorkTime = true;
    }

    this.updateStats();
    this.updateDisplay();
  }

  playNotificationSound() {
    this.notificationSound.currentTime = 0;
    this.notificationSound.play()
      .then(() => this.showToast("🔔 Time's up!"))
      .catch(e => console.log("Sound play failed: " + e));
  }

  resetTimer() {
    clearInterval(this.timer);
    this.isRunning = false;
    this.isWorkTime = true;
    this.timeLeft = this.focusDuration * 60;
    this.startPauseBtn.innerHTML = '<span class="btn-icon">▶️</span><span class="btn-text">Start</span>';
    this.startPauseBtn.setAttribute('aria-pressed', 'false');
    this.updateDisplay();
  }

  setCustomTime() {
    const focusVal = parseInt(this.focusInput.value);
    const breakVal = parseInt(this.breakInput.value);
    if (focusVal > 0 && breakVal > 0) {
      this.focusDuration = focusVal;
      this.breakDuration = breakVal;
      this.timeLeft = this.focusDuration * 60;
      localStorage.setItem('focusDuration', focusVal);
      localStorage.setItem('breakDuration', breakVal);
      this.resetTimer();
      this.showToast(`✅ Set to ${focusVal} min focus / ${breakVal} min break`);
    } else {
      this.showToast('⚠️ Enter valid durations!');
    }
  }

  updateDisplay() {
    const minutes = Math.floor(this.timeLeft / 60).toString().padStart(2, '0');
    const seconds = (this.timeLeft % 60).toString().padStart(2, '0');
    this.timeDisplay.textContent = `${minutes}:${seconds}`;
    this.sessionTypeDisplay.textContent = this.isWorkTime ? 'Focus Time' : 'Break Time';
    document.body.className = this.isWorkTime ? 'work-time' : 'break-time';
  }

  updateStats() {
    this.sessionsCount.textContent = this.sessionsCompleted;
    this.focusTimeCount.textContent = `${this.totalFocusTime} min`;
    this.todaySessions.textContent = this.todayStats.sessions || 0;
    this.todayFocus.textContent = `${this.todayStats.focusTime || 0} min`;
    const weekSessions = this.sessionsCompleted % 7;
    const weekHours = Math.floor(this.totalFocusTime / 60);
    this.weekSessions.textContent = weekSessions;
    this.weekFocus.textContent = `${weekHours} hrs`;
    this.totalSessions.textContent = this.sessionsCompleted;
    this.totalFocus.textContent = `${Math.floor(this.totalFocusTime / 60)} hrs`;
  }

  updateDailyStats() {
    const today = new Date().toDateString();
    const storedStats = JSON.parse(localStorage.getItem('dailyStats')) || {};
    if (storedStats.date === today) {
      storedStats.sessions++;
      storedStats.focusTime += this.focusDuration;
    } else {
      storedStats.date = today;
      storedStats.sessions = 1;
      storedStats.focusTime = this.focusDuration;
    }
    localStorage.setItem('dailyStats', JSON.stringify(storedStats));
    this.todayStats = storedStats;
  }

  addTask() {
    const taskText = this.taskInput.value.trim();
    if (taskText !== '') {
      this.addTaskToDOM(taskText);
      this.taskInput.value = '';
      this.saveTasks();
    }
  }

  addTaskToDOM(text, completed = false) {
    const li = document.createElement('li');
    if (completed) li.classList.add('completed');

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = completed;

    const span = document.createElement('span');
    span.textContent = text;

    const deleteBtn = document.createElement('button');
    deleteBtn.innerHTML = '&times;';
    deleteBtn.className = 'delete-btn';

    checkbox.addEventListener('change', () => {
      li.classList.toggle('completed');
      this.saveTasks();
    });

    deleteBtn.addEventListener('click', () => {
      this.taskList.removeChild(li);
      this.saveTasks();
    });

    li.appendChild(checkbox);
    li.appendChild(span);
    li.appendChild(deleteBtn);
    this.taskList.appendChild(li);
  }

  loadTasks() {
    const tasks = JSON.parse(localStorage.getItem('tasks')) || [];
    tasks.forEach(task => this.addTaskToDOM(task.text, task.completed));
    const storedStats = JSON.parse(localStorage.getItem('dailyStats')) || {};
    if (storedStats.date === new Date().toDateString()) {
      this.todayStats = storedStats;
    }
  }

  saveTasks() {
    const tasks = [];
    document.querySelectorAll('#task-list li').forEach(li => {
      const text = li.querySelector('span').textContent;
      const completed = li.classList.contains('completed');
      tasks.push({ text, completed });
    });
    localStorage.setItem('tasks', JSON.stringify(tasks));
  }

  async loadQuote() {
    try {
      const res = await fetch('https://api.quotable.io/random?tags=motivational|inspirational');
      const data = await res.json();
      this.quoteDiv.innerHTML = `"${data.content}" <br><span class="quote-author">— ${data.author}</span>`;
    } catch (err) {
      this.quoteDiv.innerHTML = '"Stay focused and never give up!"';
    }
  }

  showToast(message) {
    const toast = document.createElement('div');
    toast.className = 'toast-message';
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new FocusFlow();
});
