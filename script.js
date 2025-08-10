document.addEventListener('DOMContentLoaded', () => {

  // ==================================================================================
  //
  //  SECTION: INITIALIZATION & DOM ELEMENTS
  //
  // ==================================================================================

  const tasksContainer = document.querySelector('.tasks');
  const homeTaskCounter = document.querySelector('.home-task-counter');

  // Handle navigation
  const navItems = document.querySelectorAll('.nav-item');
  const sections = document.querySelectorAll('.section');

  // DOM Elements
  const darkModeToggle = document.getElementById('darkModeToggle');
  const paperTextureSelect = document.getElementById('paperTexture');

  // Load saved preferences from localStorage
  function loadPreferences() {
    // Dark mode
    const darkMode = localStorage.getItem('darkMode') === 'true';
    document.body.classList.toggle('dark-mode', darkMode);
    darkModeToggle.checked = darkMode;
  
    // Paper texture
    const savedTexture = localStorage.getItem('paperTexture') || 'plain';
    document.body.className = document.body.className
      .split(' ')
      .filter(cls => !cls.startsWith('texture-'))
      .join(' ');
    document.body.classList.add(`texture-${savedTexture}`);
    paperTextureSelect.value = savedTexture;
  }

  // Save preferences to localStorage
  function savePreference(key, value) {
    localStorage.setItem(key, value);
  }

  // Event Listeners
  if (darkModeToggle) {
    darkModeToggle.addEventListener('change', (e) => {
      const isDarkMode = e.target.checked;
      document.body.classList.toggle('dark-mode', isDarkMode);
      savePreference('darkMode', isDarkMode);
    });
  }

  if (paperTextureSelect) {
    paperTextureSelect.addEventListener('change', (e) => {
      const texture = e.target.value;
      document.body.className = document.body.className
        .split(' ')
        .filter(cls => !cls.startsWith('texture-'))
        .join(' ');
      document.body.classList.add(`texture-${texture}`);
      savePreference('paperTexture', texture);
    });
  }

  // Load saved preferences when the page loads
  loadPreferences();

  // ==================================================================================
  //
  //  SECTION: SIDEBAR NAVIGATION
  //  Handles switching between Home, Progress, and Settings sections.
  //
  // ==================================================================================

  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', (e) => {
      // Skip if it's the settings button (which has data-bs-toggle="modal")
      if (item.getAttribute('data-bs-toggle') === 'modal') {
        e.stopPropagation();
        return;
      }
      
      // Hide all sections first
      document.querySelectorAll('.section').forEach(section => {
        section.classList.add('hidden');
      });

      // Show the section corresponding to the clicked item
      const sectionId = `${item.dataset.section}-section`;
      const activeSection = document.getElementById(sectionId);
      if (activeSection) {
        activeSection.classList.remove('hidden');
      }

      // If the progress section is now visible, render the calendar
      if (item.dataset.section === 'progress') {
        renderCalendarGrid();
      }

      // Update the active state on the sidebar
      document.querySelectorAll('.nav-item').forEach(nav => {
        nav.classList.remove('active');
      });
      item.classList.add('active');
    });
  });

  // ==================================================================================
  //
  //  SECTION: TASK MANAGEMENT
  //  Core functions for creating, saving, loading, and updating tasks.
  //
  // ==================================================================================

  /**
   * Saves all current tasks to localStorage.
   */
  const saveTasks = () => {
    const tasks = [];
    document.querySelectorAll('.task-item').forEach((taskItem, index, array) => {
      // Don't save the final empty input field
      if (index === array.length - 1 && taskItem.querySelector('.task-input').value.trim() === '') {
        return;
      }
      const taskData = {
        text: taskItem.querySelector('.task-input').value,
        done: taskItem.classList.contains('done'),
      };
      if (taskData.done) {
        taskData.completionDate = taskItem.dataset.completionDate;
      }
      tasks.push(taskData);
    });
    localStorage.setItem('tasks', JSON.stringify(tasks));
    updateTaskCounter(); // Always update the counter after saving
  };

  /**
   * Updates the task counter in the header (e.g., "(3/5 completed)").
   */
  const updateTaskCounter = () => {
    const tasks = JSON.parse(localStorage.getItem('tasks') || '[]');
    const completedTasks = tasks.filter(task => task.done);
    if (homeTaskCounter) {
      homeTaskCounter.textContent = `(${completedTasks.length}/${tasks.length} completed)`;
    }
  };

  /**
   * Creates a new task element (a line in the to-do list).
   * @param {object} task - The task object, or empty for a new task.
   * @returns {HTMLElement} The created task item element.
   */
  const createTaskElement = (task = { text: '', done: false }) => {
    const taskItem = document.createElement('div');
    taskItem.classList.add('task-item');
    if (task.done) {
      taskItem.classList.add('done');
      if (task.completionDate) {
        taskItem.dataset.completionDate = task.completionDate;
      }
    }

    const deleteBtn = document.createElement('button');
    deleteBtn.classList.add('delete-btn');
    deleteBtn.innerHTML = '&times;';

    const checkBtn = document.createElement('button');
    checkBtn.classList.add('check-btn');
    checkBtn.innerHTML = '&#10003;';

    const input = document.createElement('input');
    input.type = 'text';
    input.classList.add('task-input');
    input.value = task.text;
    input.placeholder = '...';

    taskItem.appendChild(deleteBtn);
    taskItem.appendChild(checkBtn);
    taskItem.appendChild(input);
    return taskItem;
  };

  /**
   * Loads tasks from localStorage and displays them on the page.
   */
  const loadTasks = () => {
    const tasks = JSON.parse(localStorage.getItem('tasks') || '[]');
    tasksContainer.innerHTML = '';
    if (tasks.length > 0) {
      tasks.forEach(task => tasksContainer.appendChild(createTaskElement(task)));
    }
    // Always add an empty line at the end for new tasks
    tasksContainer.appendChild(createTaskElement());
    updatePlaceholders();
  };

  /**
   * Updates the placeholder text for task inputs.
   */
  const updatePlaceholders = () => {
    document.querySelectorAll('.task-input').forEach((input, index, array) => {
      input.placeholder = (index === array.length - 1) ? 'What needs to be done?' : '...';
    });
  };

  // ==================================================================================
  //
  //  SECTION: EVENT HANDLING FOR TASKS
  //  Listeners for clicks, typing, and other interactions with the to-do list.
  //
  // ==================================================================================

  // Use a single 'click' listener on the container for efficiency (event delegation)
  tasksContainer.addEventListener('click', e => {
    // Handle checking/unchecking a task
    if (e.target.classList.contains('check-btn')) {
      const taskItem = e.target.parentElement;
      const isDone = taskItem.classList.toggle('done');
      if (isDone) {
        if (!taskItem.dataset.completionDate) {
          taskItem.dataset.completionDate = new Date().toISOString().split('T')[0];
        }
      }
      saveTasks();
    } 
    // Handle deleting a task
    else if (e.target.classList.contains('delete-btn')) {
      const taskItem = e.target.parentElement;
      taskItem.remove();
      updatePlaceholders();
      saveTasks();
    }
  });

  // Handle typing in a task input
  tasksContainer.addEventListener('input', e => {
    if (e.target.classList.contains('task-input')) {
      const taskItem = e.target.parentElement;
      // If typing in the last item, automatically add a new one
      if (!taskItem.nextElementSibling) {
        tasksContainer.appendChild(createTaskElement());
        updatePlaceholders();
      }
      saveTasks();
    }
  });

  // Handle pressing 'Enter' to move to the next task
  tasksContainer.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.classList.contains('task-input')) {
      e.preventDefault();
      const taskItem = e.target.parentElement;
      if (taskItem.nextElementSibling) {
        taskItem.nextElementSibling.querySelector('.task-input').focus();
      } else {
        const newElement = createTaskElement();
        tasksContainer.appendChild(newElement);
        newElement.querySelector('.task-input').focus();
        updatePlaceholders();
      }
    }
  });

  // Handle removing empty task lines when they lose focus
  tasksContainer.addEventListener('focusout', e => {
    if (e.target.classList.contains('task-input')) {
      const taskItem = e.target.parentElement;
      if (e.target.value.trim() === '' && taskItem.nextElementSibling) {
        taskItem.remove();
        updatePlaceholders();
      }
      saveTasks();
    }
  });

  // ==================================================================================
  //
  //  SECTION: INITIAL PAGE LOAD
  //  Load tasks and update the counter when the app starts.
  //
  // ==================================================================================

  loadTasks();
  updateTaskCounter();

  // ==================================================================================
  //
  //  SECTION: PROGRESS CALENDAR GRID
  //  Renders the GitHub-style contribution graph.
  //
  // ==================================================================================

  const renderCalendarGrid = () => {
    const container = document.getElementById('calendar-grid-container');
    if (!container) return;

    // 1. Get task completion data from localStorage
    const tasks = JSON.parse(localStorage.getItem('tasks') || '[]');
    const completionData = {};
    tasks.forEach(task => {
      if (task.done && task.completionDate) {
        completionData[task.completionDate] = (completionData[task.completionDate] || 0) + 1;
      }
    });

    // 2. Clear previous grid and set up date range (past year)
    container.innerHTML = '';
    const today = new Date();
    const endDate = new Date(today);
    const startDate = new Date(today);
    startDate.setFullYear(today.getFullYear() - 1);

    // 3. Create the main containers for the calendar elements
    const calendarWrapper = document.createElement('div');
    calendarWrapper.className = 'calendar-wrapper';

    const monthsContainer = document.createElement('div');
    monthsContainer.className = 'calendar-months';

    const gridWrapper = document.createElement('div');
    gridWrapper.className = 'calendar-grid-wrapper';
    const grid = document.createElement('div');
    grid.className = 'calendar-grid';
    gridWrapper.appendChild(grid);

    const legend = document.createElement('div');
    legend.className = 'calendar-legend';
    legend.innerHTML = `
      <span>Less</span>
      <div class="calendar-day color-level-0"></div>
      <div class="calendar-day color-level-1"></div>
      <div class="calendar-day color-level-2"></div>
      <div class="calendar-day color-level-3"></div>
      <div class="calendar-day color-level-4"></div>
      <span>More</span>
    `;

    calendarWrapper.appendChild(monthsContainer);
    calendarWrapper.appendChild(gridWrapper);
    calendarWrapper.appendChild(legend);
    container.appendChild(calendarWrapper);

    // 4. Prepare day-of-the-week labels
    const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const dayLabels = document.createElement('div');
    dayLabels.className = 'calendar-day-labels';
    daysOfWeek.forEach(day => {
        const dayLabel = document.createElement('span');
        dayLabel.textContent = day;
        dayLabels.appendChild(dayLabel);
    });
    gridWrapper.insertBefore(dayLabels, grid);

    // 5. Fill the grid with 50 weeks × 7 days (350 cells total)
    const totalWeeks = 50;
    const daysInWeek = 7;
    const totalCells = totalWeeks * daysInWeek;
    
    // Calculate the start date (50 weeks ago from today)
    const gridStartDate = new Date(endDate);
    gridStartDate.setDate(gridStartDate.getDate() - (totalWeeks * 7) + 1);
    
    // Adjust to the nearest Sunday
    gridStartDate.setDate(gridStartDate.getDate() - gridStartDate.getDay());
    
    // Create all cells
    for (let i = 0; i < totalCells; i++) {
      const currentDate = new Date(gridStartDate);
      currentDate.setDate(currentDate.getDate() + i);
      
      const dayCell = document.createElement('div');
      dayCell.className = 'calendar-day';
      
      // Only process dates within our actual range
      if (currentDate >= startDate && currentDate <= endDate) {
        const dateString = currentDate.toISOString().split('T')[0];
        const count = completionData[dateString] || 0;
        
        // Determine color based on task count
        const getColorLevel = (c) => {
          if (c === 0) return 'color-level-0';
          if (c <= 2) return 'color-level-1';
          if (c <= 4) return 'color-level-2';
          if (c <= 6) return 'color-level-3';
          return 'color-level-4';
        };
        
        dayCell.classList.add(getColorLevel(count));
        
        // Add a tooltip showing the date and task count
        const tooltip = document.createElement('span');
        tooltip.className = 'tooltip';
        tooltip.textContent = `${count} tasks on ${currentDate.toDateString()}`;
        dayCell.appendChild(tooltip);
      }
      
      grid.appendChild(dayCell);
    }
  };

});
var myModal = document.getElementById('myModal')
var myInput = document.getElementById('myInput')

myModal.addEventListener('shown.bs.modal', function () {
  myInput.focus()
})