// ===== State Management =====
const state = {
  selectedCategories: [],
  exerciseCount: 5,
  workout: [],
  favorites: loadFavorites(),
  favoritesExpanded: false,
};

const MAX_FAVORITES_PER_CATEGORY = 3;
const STORAGE_KEY = 'sesh-favorites';

// ===== Initialize App =====
document.addEventListener('DOMContentLoaded', () => {
  initCategoryButtons();
  initPresetButtons();
  initSlider();
  initGenerateButton();
  initRandomButtons();
  initFavoritesPanel();
  updateUI();
});

// ===== Category Buttons =====
function initCategoryButtons() {
  const container = document.getElementById('category-buttons');
  const categories = Object.values(CATEGORIES);

  categories.forEach(category => {
    const button = document.createElement('button');
    button.className = 'category-btn';
    button.dataset.category = category;
    button.textContent = CATEGORY_LABELS[category];
    button.addEventListener('click', () => toggleCategory(category));
    container.appendChild(button);
  });
}

function toggleCategory(category) {
  const index = state.selectedCategories.indexOf(category);
  if (index > -1) {
    state.selectedCategories.splice(index, 1);
  } else {
    state.selectedCategories.push(category);
  }
  updateUI();
}

// ===== Preset Buttons =====
function initPresetButtons() {
  const container = document.getElementById('preset-buttons');

  Object.entries(PRESETS).forEach(([key, preset]) => {
    const button = document.createElement('button');
    button.className = 'preset-btn';
    button.innerHTML = `${preset.icon} ${preset.name}`;
    button.addEventListener('click', () => {
      state.selectedCategories = [...preset.categories];
      updateUI();
    });
    container.appendChild(button);
  });
}

// ===== Slider =====
function initSlider() {
  const slider = document.getElementById('exercise-count');
  const valueDisplay = document.getElementById('exercise-count-value');

  slider.addEventListener('input', () => {
    state.exerciseCount = parseInt(slider.value);
    valueDisplay.textContent = state.exerciseCount;
  });
}

// ===== Generate Button =====
function initGenerateButton() {
  const button = document.getElementById('generate-btn');
  button.addEventListener('click', generateWorkout);
}

function generateWorkout() {
  if (state.selectedCategories.length === 0) {
    state.workout = [];
    renderWorkout();
    return;
  }

  // Filter exercises that match ANY selected category
  const matchingExercises = exercises.filter(exercise =>
    exercise.categories.some(cat => state.selectedCategories.includes(cat))
  );

  // Shuffle and take the desired count
  const shuffled = shuffleArray(matchingExercises);
  state.workout = shuffled.slice(0, Math.min(state.exerciseCount, shuffled.length));

  renderWorkout();
}

// ===== Random Buttons =====
function initRandomButtons() {
  document.getElementById('random-exercise-btn').addEventListener('click', () => {
    const randomIndex = Math.floor(Math.random() * exercises.length);
    state.workout = [exercises[randomIndex]];
    renderWorkout();
  });

  document.getElementById('random-set-btn').addEventListener('click', () => {
    const shuffled = shuffleArray(exercises);
    state.workout = shuffled.slice(0, 5);
    renderWorkout();
  });
}

// ===== Shuffle Function =====
function shuffleArray(array) {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

// ===== Favorites =====
function loadFavorites() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (e) {
    console.error('Failed to load favorites:', e);
  }
  // Initialize empty favorites for each category
  return Object.values(CATEGORIES).reduce((acc, category) => {
    acc[category] = [];
    return acc;
  }, {});
}

function saveFavorites() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.favorites));
  } catch (e) {
    console.error('Failed to save favorites:', e);
  }
}

function isFavorite(exercise) {
  const category = exercise.primaryCategory;
  return state.favorites[category]?.some(fav => fav.id === exercise.id) ?? false;
}

function canAddFavorite(exercise) {
  const category = exercise.primaryCategory;
  if (isFavorite(exercise)) return false;
  return (state.favorites[category]?.length ?? 0) < MAX_FAVORITES_PER_CATEGORY;
}

function toggleFavorite(exercise) {
  const category = exercise.primaryCategory;

  if (isFavorite(exercise)) {
    // Remove
    state.favorites[category] = state.favorites[category].filter(fav => fav.id !== exercise.id);
  } else if (canAddFavorite(exercise)) {
    // Add
    state.favorites[category] = [...state.favorites[category], exercise];
  }

  saveFavorites();
  updateFavoritesPanel();
  renderWorkout(); // Re-render to update favorite buttons
}

function removeFavorite(exercise) {
  const category = exercise.primaryCategory;
  state.favorites[category] = state.favorites[category].filter(fav => fav.id !== exercise.id);
  saveFavorites();
  updateFavoritesPanel();
  renderWorkout();
}

function getAllFavorites() {
  return Object.values(state.favorites).flat();
}

function generateFromFavorites() {
  const allFavorites = getAllFavorites();
  if (allFavorites.length === 0) {
    state.workout = [];
  } else {
    const shuffled = shuffleArray(allFavorites);
    state.workout = shuffled.slice(0, Math.min(state.exerciseCount, shuffled.length));
  }
  renderWorkout();
}

// ===== Favorites Panel =====
function initFavoritesPanel() {
  const toggle = document.getElementById('favorites-toggle');
  toggle.addEventListener('click', () => {
    state.favoritesExpanded = !state.favoritesExpanded;
    updateFavoritesPanel();
  });

  document.getElementById('generate-favorites-btn').addEventListener('click', generateFromFavorites);

  updateFavoritesPanel();
}

function updateFavoritesPanel() {
  const content = document.getElementById('favorites-content');
  const arrow = document.getElementById('favorites-arrow');
  const countEl = document.getElementById('favorites-count');
  const generateBtn = document.getElementById('generate-favorites-btn');
  const list = document.getElementById('favorites-list');

  const totalFavorites = getAllFavorites().length;
  countEl.textContent = `(${totalFavorites} saved)`;

  // Toggle expansion
  if (state.favoritesExpanded) {
    content.classList.remove('hidden');
    arrow.classList.add('rotated');
  } else {
    content.classList.add('hidden');
    arrow.classList.remove('rotated');
  }

  // Show/hide generate button
  if (totalFavorites > 0) {
    generateBtn.classList.remove('hidden');
  } else {
    generateBtn.classList.add('hidden');
  }

  // Render favorites list
  list.innerHTML = '';
  Object.values(CATEGORIES).forEach(category => {
    const categoryFavorites = state.favorites[category] || [];
    
    const categoryDiv = document.createElement('div');
    categoryDiv.className = 'favorites-category';
    
    categoryDiv.innerHTML = `
      <div class="favorites-category-header">
        <span class="favorites-category-name ${category}">${CATEGORY_LABELS[category]}</span>
        <span class="favorites-category-count">${categoryFavorites.length}/${MAX_FAVORITES_PER_CATEGORY}</span>
      </div>
      <div class="favorites-items">
        ${categoryFavorites.length > 0 
          ? categoryFavorites.map(exercise => `
              <div class="favorites-item">
                <span class="favorites-item-name">${exercise.name}</span>
                <button class="favorites-remove-btn" data-id="${exercise.id}" data-category="${category}">✕</button>
              </div>
            `).join('')
          : '<span class="favorites-empty">No favorites yet</span>'
        }
      </div>
    `;
    
    list.appendChild(categoryDiv);
  });

  // Add event listeners to remove buttons
  list.querySelectorAll('.favorites-remove-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = e.target.dataset.id;
      const category = e.target.dataset.category;
      const exercise = state.favorites[category].find(ex => ex.id === id);
      if (exercise) {
        removeFavorite(exercise);
      }
    });
  });
}

// ===== Update UI =====
function updateUI() {
  updateCategoryButtons();
  updateGenerateButton();
  updatePresetButtons();
}

function updateCategoryButtons() {
  document.querySelectorAll('.category-btn').forEach(btn => {
    const category = btn.dataset.category;
    if (state.selectedCategories.includes(category)) {
      btn.classList.add('selected');
    } else {
      btn.classList.remove('selected');
    }
  });
}

function updateGenerateButton() {
  const button = document.getElementById('generate-btn');
  const countSpan = document.getElementById('selected-count');

  const count = state.selectedCategories.length;
  button.disabled = count === 0;
  countSpan.textContent = `(${count} categor${count === 1 ? 'y' : 'ies'})`;
}

function updatePresetButtons() {
  document.querySelectorAll('.preset-btn').forEach(btn => {
    // Check if this preset matches current selection
    const presetName = btn.textContent.split(' ').slice(1).join(' ');
    const preset = Object.values(PRESETS).find(p => p.name === presetName);
    
    if (preset) {
      const isActive = preset.categories.length === state.selectedCategories.length &&
        preset.categories.every(cat => state.selectedCategories.includes(cat));
      
      if (isActive) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    }
  });
}

// ===== Render Workout =====
function renderWorkout() {
  const container = document.getElementById('workout-display');

  if (state.workout.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">🏃‍♂️</div>
        <h3 class="empty-title">Ready to Workout?</h3>
        <p class="empty-text">Select categories above and hit Generate, or try a Random Exercise to get started!</p>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <div class="workout-header">
      <h3 class="workout-title">
        Your Workout
        <span class="workout-count">(${state.workout.length} exercise${state.workout.length !== 1 ? 's' : ''})</span>
      </h3>
      <button class="shuffle-button" id="shuffle-btn">
        🔄 Shuffle
      </button>
    </div>
    <div class="exercise-grid">
      ${state.workout.map((exercise, index) => renderExerciseCard(exercise, index)).join('')}
    </div>
  `;

  // Add shuffle button listener
  document.getElementById('shuffle-btn').addEventListener('click', () => {
    if (state.selectedCategories.length === 0) {
      const shuffled = shuffleArray(exercises);
      state.workout = shuffled.slice(0, 5);
    } else {
      generateWorkout();
    }
  });

  // Add favorite button listeners
  container.querySelectorAll('.favorite-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = e.target.dataset.id;
      const exercise = exercises.find(ex => ex.id === id);
      if (exercise) {
        toggleFavorite(exercise);
      }
    });
  });
}

function renderExerciseCard(exercise, index) {
  const favorited = isFavorite(exercise);
  const canFav = canAddFavorite(exercise);
  
  let favBtnClass = 'favorite-btn';
  if (favorited) favBtnClass += ' favorited';
  if (!favorited && !canFav) favBtnClass += ' disabled';

  return `
    <div class="exercise-card" style="animation-delay: ${index * 50}ms">
      <div class="exercise-card-header">
        <h4 class="exercise-name">${exercise.name}</h4>
        <button 
          class="${favBtnClass}" 
          data-id="${exercise.id}"
          ${!favorited && !canFav ? 'title="Category full (3/3)"' : ''}
        >
          ${favorited ? '❤️' : '🤍'}
        </button>
      </div>
      <p class="exercise-description">${exercise.description}</p>
      <div class="exercise-footer">
        <span class="exercise-reps">${exercise.reps}</span>
        <div class="exercise-categories">
          ${exercise.categories.map(cat => `
            <span class="category-tag ${cat}">${CATEGORY_LABELS[cat]}</span>
          `).join('')}
        </div>
      </div>
    </div>
  `;
}
