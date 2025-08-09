document.addEventListener('DOMContentLoaded', () => {
  // Sidebar navigation logic
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', () => {
      // Hide all sections
      document.querySelectorAll('.section').forEach(section => {
        section.classList.add('hidden');
      });

      // Show the clicked section
      const sectionId = `${item.dataset.section}-section`;
      const activeSection = document.getElementById(sectionId);
      if (activeSection) {
        activeSection.classList.remove('hidden');
      }

      // If the progress section is shown, render the calendar
      if (item.dataset.section === 'progress') {
        renderCalendarGrid();
      }

      // Update the active nav item
      document.querySelectorAll('.nav-item').forEach(nav => {
        nav.classList.remove('active');
      });
      item.classList.add('active');
    });
  });

  const tasksContainer = document.querySelector('.tasks');
  const homeTaskCounter = document.querySelector('.home-task-counter');

  const saveTasks = () => {
    const tasks = [];
    document.querySelectorAll('.task-item').forEach((taskItem, index, array) => {
      // Don't save the last empty input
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
    updateTaskCounter(); // Update counter on every save
  };

  const updateTaskCounter = () => {
    const tasks = JSON.parse(localStorage.getItem('tasks') || '[]');
    const completedTasks = tasks.filter(task => task.done);
    if (homeTaskCounter) {
      homeTaskCounter.textContent = `(${completedTasks.length}/${tasks.length} completed)`;
    }
  };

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
    deleteBtn.innerHTML = '&times;'; // This is the '×' multiplication sign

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

  const loadTasks = () => {
    const tasks = JSON.parse(localStorage.getItem('tasks') || '[]');
    tasksContainer.innerHTML = '';
    if (tasks.length > 0) {
      tasks.forEach(task => tasksContainer.appendChild(createTaskElement(task)));
    }
    // Add the initial empty line for new tasks
    tasksContainer.appendChild(createTaskElement());
    updatePlaceholders();
  };

  const updatePlaceholders = () => {
    document.querySelectorAll('.task-input').forEach((input, index, array) => {
      input.placeholder = (index === array.length - 1) ? 'What needs to be done?' : '...';
    });
  };

  // Use event delegation for handling events on the container
  tasksContainer.addEventListener('click', e => {
    if (e.target.classList.contains('check-btn')) {
      const taskItem = e.target.parentElement;
      const isDone = taskItem.classList.toggle('done');
      if (isDone) {
        // Set completion date if it doesn't exist
        if (!taskItem.dataset.completionDate) {
          taskItem.dataset.completionDate = new Date().toISOString().split('T')[0];
        }
      } else {
        // Optionally remove date when unchecked, or keep for historical data
        // For this calendar, we'll keep it.
      }
      saveTasks();
    } else if (e.target.classList.contains('delete-btn')) {
      const taskItem = e.target.parentElement;
      taskItem.remove();
      updatePlaceholders(); // Ensure the last input has the correct placeholder
      saveTasks();
    }
  });

  tasksContainer.addEventListener('input', e => {
    if (e.target.classList.contains('task-input')) {
      const taskItem = e.target.parentElement;
      // If typing in the last item, add a new one
      if (!taskItem.nextElementSibling) {
        tasksContainer.appendChild(createTaskElement());
        updatePlaceholders();
      }
      saveTasks();
    }
  });

  tasksContainer.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.classList.contains('task-input')) {
      e.preventDefault();
      const taskItem = e.target.parentElement;
      if (taskItem.nextElementSibling) {
        taskItem.nextElementSibling.querySelector('.task-input').focus();
      } else {
        // If at the end, create a new line and focus it
        const newElement = createTaskElement();
        tasksContainer.appendChild(newElement);
        newElement.querySelector('.task-input').focus();
        updatePlaceholders();
      }
    }
  });

  tasksContainer.addEventListener('focusout', e => {
    if (e.target.classList.contains('task-input')) {
      const taskItem = e.target.parentElement;
      // If an input is empty and it's not the last one, remove it
      if (e.target.value.trim() === '' && taskItem.nextElementSibling) {
        taskItem.remove();
        updatePlaceholders();
      }
      saveTasks();
    }
  });

  // Initial Load
  loadTasks();
  updateTaskCounter(); // Initial update on page load

  const renderCalendarGrid = () => {
    const container = document.getElementById('calendar-grid-container');
    if (!container) return;

    const tasks = JSON.parse(localStorage.getItem('tasks') || '[]');
    const completionData = {};
    tasks.forEach(task => {
      if (task.done && task.completionDate) {
        completionData[task.completionDate] = (completionData[task.completionDate] || 0) + 1;
      }
    });

    container.innerHTML = '<div class="calendar-grid"></div>';
    const grid = container.querySelector('.calendar-grid');
    const today = new Date();
    const endDate = new Date(today);
    const startDate = new Date(today);
    startDate.setDate(today.getDate() - 365);

    // Add empty cells for the first week's alignment
    for (let i = 0; i < startDate.getDay(); i++) {
      grid.appendChild(document.createElement('div'));
    }

    for (let d = startDate; d <= endDate; d.setDate(d.getDate() + 1)) {
      const dayCell = document.createElement('div');
      dayCell.className = 'calendar-day';
      const dateString = d.toISOString().split('T')[0];
      const count = completionData[dateString] || 0;

      const getColorLevel = (c) => {
        if (c === 0) return 'color-level-0';
        if (c <= 2) return 'color-level-1';
        if (c <= 4) return 'color-level-2';
        if (c <= 6) return 'color-level-3';
        return 'color-level-4';
      };

      dayCell.classList.add(getColorLevel(count));

      const tooltip = document.createElement('span');
      tooltip.className = 'tooltip';
      tooltip.textContent = `${count} tasks on ${d.toDateString()}`;
      dayCell.appendChild(tooltip);

      grid.appendChild(dayCell);
    }
  };
});