const STORAGE_KEY = 'fitness_activities_v1';

function loadActivities() {
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw ? JSON.parse(raw) : [];
}

function saveActivities(list) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

const dateEl = document.getElementById('date');
const activityTypeEl = document.getElementById('activityType');
const durationEl = document.getElementById('duration');
const caloriesEl = document.getElementById('calories');
const intensityEl = document.getElementById('intensity');
const weightEl = document.getElementById('weight');
const tableBody = document.querySelector('#activityTable tbody');
const filterRange = document.getElementById('filterRange');
const totalMinutesEl = document.getElementById('totalMinutes');
const totalCaloriesEl = document.getElementById('totalCalories');
const entryCountEl = document.getElementById('entryCount');

const weeklyFeedbackEl = document.getElementById('weeklyFeedback');
const monthlyFeedbackEl = document.getElementById('monthlyFeedback');
const motivationMessageEl = document.getElementById('motivationMessage');

let activities = loadActivities();
let editingId = null;

// Step Navigation
let currentStep = 1;
function showStep(step) {
  document.querySelectorAll('.step').forEach((el, idx) => {
    el.style.display = (idx + 1 === step) ? 'block' : 'none';
  });
  currentStep = step;
}

// Unique ID Generator
function uid() {
  return 'id_' + Math.random().toString(36).slice(2, 9);
}

// Calorie Calculation
const METS = { light: 3.5, moderate: 6, intense: 8 };
function autoCalcCalories(durationMin, intensity, weightKg) {
  const hours = durationMin / 60;
  const met = METS[intensity] || 4;
  const w = weightKg && weightKg > 0 ? weightKg : 60;
  return Math.round(met * w * hours);
}

// Escape HTML
function escapeHTML(s) {
  return String(s).replace(/[&<>\"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Render Table & Summary
function render() {
  const filter = filterRange.value;
  const now = new Date();
  let filtered = activities.slice().sort((a, b) => new Date(b.date) - new Date(a.date));

  if (filter === '7d') {
    const cutoff = new Date();
    cutoff.setDate(now.getDate() - 6);
    filtered = filtered.filter(it => new Date(it.date) >= new Date(cutoff.toDateString()));
  } else if (filter === 'month') {
    const month = now.getMonth();
    const year = now.getFullYear();
    filtered = filtered.filter(it => {
      const d = new Date(it.date);
      return d.getMonth() === month && d.getFullYear() === year;
    });
  }

  tableBody.innerHTML = '';
  if (filtered.length === 0) {
    tableBody.innerHTML = '<tr><td colspan="5" class="muted">No activities recorded.</td></tr>';
  } else {
    filtered.forEach(item => {
      tableBody.innerHTML += `
        <tr>
          <td>${new Date(item.date).toLocaleDateString()}</td>
          <td>${escapeHTML(item.activity)}</td>
          <td>${item.duration}</td>
          <td>${item.calories}</td>
          <td class="actions">
            <button class="btn btn-ghost" onclick="editActivity('${item.id}')">Edit</button>
            <button class="btn" onclick="deleteActivity('${item.id}')">Delete</button>
          </td>
        </tr>
      `;
    });
  }

  totalMinutesEl.textContent = filtered.reduce((s, i) => s + Number(i.duration), 0);
  totalCaloriesEl.textContent = filtered.reduce((s, i) => s + Number(i.calories || 0), 0);
  entryCountEl.textContent = filtered.length;

  saveActivities(activities);
}

// Feedback Calculation
function updateFeedback() {
  const now = new Date();

  // Weekly stats
  const weekCutoff = new Date();
  weekCutoff.setDate(now.getDate() - 6);
  const weekly = activities.filter(it => new Date(it.date) >= weekCutoff);
  const weeklyMinutes = weekly.reduce((s, i) => s + Number(i.duration), 0);
  const weeklyCalories = weekly.reduce((s, i) => s + Number(i.calories || 0), 0);

  weeklyFeedbackEl.textContent = `Weekly: ${weeklyMinutes} minutes, ${weeklyCalories} calories burned.`;

  // Monthly stats
  const month = now.getMonth();
  const year = now.getFullYear();
  const monthly = activities.filter(it => {
    const d = new Date(it.date);
    return d.getMonth() === month && d.getFullYear() === year;
  });
  const monthlyMinutes = monthly.reduce((s, i) => s + Number(i.duration), 0);
  const monthlyCalories = monthly.reduce((s, i) => s + Number(i.calories || 0), 0);

  monthlyFeedbackEl.textContent = `Monthly: ${monthlyMinutes} minutes, ${monthlyCalories} calories burned.`;

  // Motivation message
  if (weeklyMinutes >= 150) {
    motivationMessageEl.textContent = "🔥 Excellent! You're smashing your weekly goals!";
  } else if (weeklyMinutes >= 75) {
    motivationMessageEl.textContent = "💪 Good job! Keep pushing for more!";
  } else {
    motivationMessageEl.textContent = "⚡ You can do it! Try to be more active this week!";
  }
}

// Add / Update Activity
function saveActivity() {
  const date = dateEl.value;
  const activity = activityTypeEl.value;
  const duration = Number(durationEl.value);
  let calories = caloriesEl.value ? Number(caloriesEl.value) : 0;

  if (!date || !activity || !duration || duration <= 0) {
    alert('Please fill Date, Exercise and Duration (minutes).');
    return false;
  }

  if (intensityEl.value !== 'manual' && !calories) {
    calories = autoCalcCalories(duration, intensityEl.value, Number(weightEl.value));
  }

  if (editingId) {
    const idx = activities.findIndex(a => a.id === editingId);
    if (idx > -1) {
      activities[idx] = { ...activities[idx], date, activity, duration, calories };
      editingId = null;
    }
  } else {
    activities.push({ id: uid(), date, activity, duration, calories });
  }

  dateEl.value = '';
  activityTypeEl.value = 'Running';
  durationEl.value = '';
  caloriesEl.value = '';
  intensityEl.value = 'manual';
  weightEl.value = '';

  render();
  return true;
}

// Edit Activity
window.editActivity = function (id) {
  const item = activities.find(a => a.id === id);
  if (!item) return;
  editingId = id;
  dateEl.value = new Date(item.date).toISOString().slice(0, 10);
  activityTypeEl.value = item.activity;
  durationEl.value = item.duration;
  caloriesEl.value = item.calories;
  intensityEl.value = 'manual';
  showStep(1);
};

// Delete Activity
window.deleteActivity = function (id) {
  if (!confirm('Delete this activity?')) return;
  activities = activities.filter(a => a.id !== id);
  render();
};

// Auto Calculate Button
document.getElementById('autoCalcBtn').addEventListener('click', () => {
  const duration = Number(durationEl.value);
  const intensity = intensityEl.value;
  const weight = Number(weightEl.value);
  if (!duration || duration <= 0) {
    alert('Enter duration (minutes) first');
    return;
  }
  if (intensity === 'manual') {
    alert('Choose an intensity other than "Manual calories" to auto-calc.');
    return;
  }
  const c = autoCalcCalories(duration, intensity, weight);
  caloriesEl.value = c;
  alert(`Estimated calories: ${c}\nYou can still edit the value before saving.`);
});

// Navigation Buttons
document.getElementById('next1').addEventListener('click', () => {
  if (saveActivity()) showStep(2);
});
document.getElementById('prev2').addEventListener('click', () => showStep(1));
document.getElementById('next2').addEventListener('click', () => showStep(3));

document.getElementById('prev3').addEventListener('click', () => showStep(2));
document.getElementById('next3').addEventListener('click', () => showStep(4));

document.getElementById('prev4').addEventListener('click', () => showStep(3));
document.getElementById('next4').addEventListener('click', () => {
  updateFeedback();
  showStep(5);
});

document.getElementById('prev5').addEventListener('click', () => showStep(4));
document.getElementById('finishBtn').addEventListener('click', () => {
  alert('Great work! Your data is saved.');
  showStep(1);
});

filterRange.addEventListener('change', render);

// Init
(function init() {
  const today = new Date().toISOString().slice(0, 10);
  dateEl.value = today;
  render();
  showStep(1);
})();
