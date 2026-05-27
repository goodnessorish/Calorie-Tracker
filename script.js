// ===== CalorieFlow — Smart Calorie Tracker =====
// Pure vanilla JS with localStorage persistence

(function () {
  'use strict';

  // ===== Constants =====
  const STORAGE_KEY = 'calorieflow_data';
  const DEFAULT_GOAL = 2000;
  const RING_CIRCUMFERENCE = 2 * Math.PI * 85; // ~534.07

  const MEAL_ICONS = {
    breakfast: '🌅',
    lunch: '☀️',
    dinner: '🌙',
    snack: '🍿',
  };

  // ===== DOM References =====
  const dom = {
    // Ring
    ringProgress: document.getElementById('ring-progress'),
    ringConsumed: document.getElementById('ring-consumed'),
    ringGoal: document.getElementById('ring-goal'),
    remainingValue: document.getElementById('remaining-value'),
    burnedValue: document.getElementById('burned-value'),
    goalStatValue: document.getElementById('goal-stat-value'),

    // Date nav
    prevDayBtn: document.getElementById('prev-day-btn'),
    nextDayBtn: document.getElementById('next-day-btn'),
    dateText: document.getElementById('date-text'),
    dateDisplayBtn: document.getElementById('date-display-btn'),

    // Food form
    foodForm: document.getElementById('food-form'),
    foodName: document.getElementById('food-name'),
    foodCalories: document.getElementById('food-calories'),
    foodMeal: document.getElementById('food-meal'),

    // Exercise form
    exerciseForm: document.getElementById('exercise-form'),
    exerciseName: document.getElementById('exercise-name'),
    exerciseCalories: document.getElementById('exercise-calories'),

    // Meal bars
    breakfastBar: document.getElementById('breakfast-bar'),
    lunchBar: document.getElementById('lunch-bar'),
    dinnerBar: document.getElementById('dinner-bar'),
    snackBar: document.getElementById('snack-bar'),
    breakfastValue: document.getElementById('breakfast-value'),
    lunchValue: document.getElementById('lunch-value'),
    dinnerValue: document.getElementById('dinner-value'),
    snackValue: document.getElementById('snack-value'),

    // Log
    logEntries: document.getElementById('log-entries'),
    emptyState: document.getElementById('empty-state'),
    clearAllBtn: document.getElementById('clear-all-btn'),

    // Goal modal
    goalModal: document.getElementById('goal-modal'),
    goalInput: document.getElementById('goal-input'),
    editGoalBtn: document.getElementById('edit-goal-btn'),
    goalCancelBtn: document.getElementById('goal-cancel-btn'),
    goalSaveBtn: document.getElementById('goal-save-btn'),

    // Toast
    toastContainer: document.getElementById('toast-container'),
  };

  // ===== State =====
  let currentDate = getTodayString();
  let appData = loadData();

  // ===== Utility Functions =====
  function getTodayString() {
    return new Date().toISOString().split('T')[0];
  }

  function formatDateDisplay(dateStr) {
    const today = getTodayString();
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    if (dateStr === today) return 'Today';
    if (dateStr === yesterdayStr) return 'Yesterday';

    const date = new Date(dateStr + 'T00:00:00');
    const options = { weekday: 'short', month: 'short', day: 'numeric' };
    return date.toLocaleDateString('en-US', options);
  }

  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
  }

  function formatTime(date) {
    return new Date(date).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  }

  // ===== Data Layer (localStorage) =====
  function loadData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        return JSON.parse(raw);
      }
    } catch (e) {
      console.warn('Failed to load data:', e);
    }
    return { goal: DEFAULT_GOAL, days: {} };
  }

  function saveData() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
    } catch (e) {
      console.warn('Failed to save data:', e);
      showToast('Failed to save data', 'error');
    }
  }

  function getDayData(dateStr) {
    if (!appData.days[dateStr]) {
      appData.days[dateStr] = { entries: [], exercises: [] };
    }
    return appData.days[dateStr];
  }

  // ===== Core Logic =====
  function addFoodEntry(name, calories, meal) {
    const day = getDayData(currentDate);
    const entry = {
      id: generateId(),
      name: name.trim(),
      calories: parseInt(calories, 10),
      meal,
      time: new Date().toISOString(),
      type: 'food',
    };
    day.entries.push(entry);
    saveData();
    return entry;
  }

  function addExerciseEntry(name, calories) {
    const day = getDayData(currentDate);
    const entry = {
      id: generateId(),
      name: name.trim(),
      calories: parseInt(calories, 10),
      time: new Date().toISOString(),
      type: 'exercise',
    };
    day.exercises.push(entry);
    saveData();
    return entry;
  }

  function deleteEntry(id, type) {
    const day = getDayData(currentDate);
    if (type === 'food') {
      day.entries = day.entries.filter((e) => e.id !== id);
    } else {
      day.exercises = day.exercises.filter((e) => e.id !== id);
    }
    saveData();
  }

  function clearAllEntries() {
    const day = getDayData(currentDate);
    day.entries = [];
    day.exercises = [];
    saveData();
  }

  function getTotalConsumed(dateStr) {
    const day = getDayData(dateStr);
    return day.entries.reduce((sum, e) => sum + e.calories, 0);
  }

  function getTotalBurned(dateStr) {
    const day = getDayData(dateStr);
    return day.exercises.reduce((sum, e) => sum + e.calories, 0);
  }

  function getMealTotal(dateStr, meal) {
    const day = getDayData(dateStr);
    return day.entries
      .filter((e) => e.meal === meal)
      .reduce((sum, e) => sum + e.calories, 0);
  }

  // ===== UI Updates =====
  function updateRing() {
    const consumed = getTotalConsumed(currentDate);
    const burned = getTotalBurned(currentDate);
    const goal = appData.goal;
    const netConsumed = consumed;
    const remaining = Math.max(0, goal - netConsumed + burned);
    const progress = Math.min(netConsumed / goal, 1);
    const overBudget = netConsumed > goal;

    // Animate ring
    const offset = RING_CIRCUMFERENCE * (1 - progress);
    dom.ringProgress.style.strokeDasharray = RING_CIRCUMFERENCE;
    dom.ringProgress.style.strokeDashoffset = offset;

    // Update text
    animateNumber(dom.ringConsumed, consumed);
    dom.ringGoal.textContent = goal.toLocaleString();
    animateNumber(dom.remainingValue, remaining);
    animateNumber(dom.burnedValue, burned);
    dom.goalStatValue.textContent = goal.toLocaleString();

    // Over budget styling
    if (overBudget) {
      dom.ringConsumed.classList.add('over-budget');
      dom.remainingValue.classList.add('over-budget');
    } else {
      dom.ringConsumed.classList.remove('over-budget');
      dom.remainingValue.classList.remove('over-budget');
    }
  }

  function animateNumber(el, target) {
    const current = parseInt(el.textContent.replace(/,/g, ''), 10) || 0;
    if (current === target) return;

    const duration = 500;
    const startTime = performance.now();

    function update(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // ease out cubic
      const value = Math.round(current + (target - current) * eased);
      el.textContent = value.toLocaleString();
      if (progress < 1) {
        requestAnimationFrame(update);
      }
    }

    requestAnimationFrame(update);
  }

  function updateMealBars() {
    const meals = ['breakfast', 'lunch', 'dinner', 'snack'];
    const goal = appData.goal;

    meals.forEach((meal) => {
      const total = getMealTotal(currentDate, meal);
      const percentage = goal > 0 ? Math.min((total / goal) * 100, 100) : 0;

      dom[meal + 'Bar'].style.width = percentage + '%';
      dom[meal + 'Value'].textContent = total.toLocaleString();
    });
  }

  function renderLogEntries() {
    const day = getDayData(currentDate);
    const allEntries = [
      ...day.entries.map((e) => ({ ...e, type: 'food' })),
      ...day.exercises.map((e) => ({ ...e, type: 'exercise' })),
    ].sort((a, b) => new Date(b.time) - new Date(a.time));

    // Remove existing entries (not empty state)
    const existing = dom.logEntries.querySelectorAll('.log-entry');
    existing.forEach((el) => el.remove());

    if (allEntries.length === 0) {
      dom.emptyState.style.display = 'block';
      return;
    }

    dom.emptyState.style.display = 'none';

    allEntries.forEach((entry) => {
      const el = createLogEntryElement(entry);
      dom.logEntries.appendChild(el);
    });
  }

  function createLogEntryElement(entry) {
    const div = document.createElement('div');
    div.className = 'log-entry' + (entry.type === 'exercise' ? ' exercise-entry' : '');
    div.dataset.id = entry.id;
    div.dataset.type = entry.type;

    const icon = entry.type === 'food' ? MEAL_ICONS[entry.meal] || '🍽️' : '⚡';
    const iconClass = entry.type === 'food' ? entry.meal : 'exercise';
    const calClass = entry.type === 'food' ? 'food-cal' : 'exercise-cal';
    const calPrefix = entry.type === 'exercise' ? '-' : '+';
    const metaText =
      entry.type === 'food'
        ? `${entry.meal} • ${formatTime(entry.time)}`
        : `Exercise • ${formatTime(entry.time)}`;

    div.innerHTML = `
      <div class="entry-icon ${iconClass}">${icon}</div>
      <div class="entry-info">
        <div class="entry-name">${escapeHtml(entry.name)}</div>
        <div class="entry-meta">${metaText}</div>
      </div>
      <div class="entry-calories ${calClass}">${calPrefix}${entry.calories}</div>
      <button class="entry-delete" aria-label="Delete entry" data-id="${entry.id}" data-type="${entry.type}">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
      </button>
    `;

    return div;
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  function updateDateDisplay() {
    dom.dateText.textContent = formatDateDisplay(currentDate);
  }

  function refreshUI() {
    updateDateDisplay();
    updateRing();
    updateMealBars();
    renderLogEntries();
  }

  // ===== Toast Notifications =====
  function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    const icons = {
      success: '✅',
      error: '❌',
      info: 'ℹ️',
    };

    toast.innerHTML = `<span>${icons[type] || ''}</span> ${escapeHtml(message)}`;
    dom.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('toast-exit');
      toast.addEventListener('animationend', () => toast.remove());
    }, 2500);
  }

  // ===== Event Handlers =====

  // Food form submit
  dom.foodForm.addEventListener('submit', function (e) {
    e.preventDefault();

    const name = dom.foodName.value.trim();
    const calories = dom.foodCalories.value;
    const meal = dom.foodMeal.value;

    if (!name || !calories) return;

    addFoodEntry(name, calories, meal);
    showToast(`${name} added — ${parseInt(calories).toLocaleString()} kcal`);

    dom.foodForm.reset();
    dom.foodName.focus();
    refreshUI();
  });

  // Exercise form submit
  dom.exerciseForm.addEventListener('submit', function (e) {
    e.preventDefault();

    const name = dom.exerciseName.value.trim();
    const calories = dom.exerciseCalories.value;

    if (!name || !calories) return;

    addExerciseEntry(name, calories);
    showToast(`${name} — ${parseInt(calories).toLocaleString()} kcal burned`, 'info');

    dom.exerciseForm.reset();
    dom.exerciseName.focus();
    refreshUI();
  });

  // Delete entry (event delegation)
  dom.logEntries.addEventListener('click', function (e) {
    const deleteBtn = e.target.closest('.entry-delete');
    if (!deleteBtn) return;

    const id = deleteBtn.dataset.id;
    const type = deleteBtn.dataset.type;
    const entryEl = deleteBtn.closest('.log-entry');

    // Animate out
    entryEl.style.transition = 'all 0.3s ease';
    entryEl.style.transform = 'translateX(50px)';
    entryEl.style.opacity = '0';

    setTimeout(() => {
      deleteEntry(id, type);
      refreshUI();
      showToast('Entry removed', 'info');
    }, 300);
  });

  // Clear all
  dom.clearAllBtn.addEventListener('click', function () {
    const day = getDayData(currentDate);
    if (day.entries.length === 0 && day.exercises.length === 0) {
      showToast('Nothing to clear', 'info');
      return;
    }

    if (confirm('Clear all entries for ' + formatDateDisplay(currentDate) + '?')) {
      clearAllEntries();
      refreshUI();
      showToast('All entries cleared', 'info');
    }
  });

  // Date navigation
  dom.prevDayBtn.addEventListener('click', function () {
    const d = new Date(currentDate + 'T00:00:00');
    d.setDate(d.getDate() - 1);
    currentDate = d.toISOString().split('T')[0];
    refreshUI();
  });

  dom.nextDayBtn.addEventListener('click', function () {
    const d = new Date(currentDate + 'T00:00:00');
    d.setDate(d.getDate() + 1);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (d > today) {
      showToast("Can't navigate to future dates", 'error');
      return;
    }
    currentDate = d.toISOString().split('T')[0];
    refreshUI();
  });

  // Jump back to today
  dom.dateDisplayBtn.addEventListener('click', function () {
    currentDate = getTodayString();
    refreshUI();
    showToast('Jumped to today', 'info');
  });

  // Goal modal
  dom.editGoalBtn.addEventListener('click', function () {
    dom.goalInput.value = appData.goal;
    dom.goalModal.classList.add('active');
    dom.goalInput.focus();
  });

  dom.goalCancelBtn.addEventListener('click', function () {
    dom.goalModal.classList.remove('active');
  });

  dom.goalSaveBtn.addEventListener('click', function () {
    const value = parseInt(dom.goalInput.value, 10);
    if (isNaN(value) || value < 500 || value > 10000) {
      showToast('Goal must be between 500 and 10,000 kcal', 'error');
      return;
    }
    appData.goal = value;
    saveData();
    dom.goalModal.classList.remove('active');
    refreshUI();
    showToast(`Goal updated to ${value.toLocaleString()} kcal`, 'success');
  });

  // Quick goal buttons
  document.querySelectorAll('.quick-goal-btn').forEach((btn) => {
    btn.addEventListener('click', function () {
      dom.goalInput.value = this.dataset.goal;
    });
  });

  // Close modal on overlay click
  dom.goalModal.addEventListener('click', function (e) {
    if (e.target === dom.goalModal) {
      dom.goalModal.classList.remove('active');
    }
  });

  // Close modal on Escape key
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && dom.goalModal.classList.contains('active')) {
      dom.goalModal.classList.remove('active');
    }
  });

  // ===== Initialize =====
  refreshUI();
})();
