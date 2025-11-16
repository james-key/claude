// Timer configuration
const TIMER_MODES = {
    pomodoro: 25 * 60, // 25 minutes
    short: 5 * 60,     // 5 minutes
    long: 15 * 60      // 15 minutes
};

// Color schemes for different modes
const MODE_COLORS = {
    pomodoro: '#ff6b6b',
    short: '#4ecdc4',
    long: '#45b7d1'
};

// State
let currentMode = 'pomodoro';
let timeRemaining = TIMER_MODES.pomodoro;
let isRunning = false;
let timerInterval = null;
let sessionCount = 1;
let completedPomodoros = 0;

// DOM elements
const timerDisplay = document.getElementById('timer');
const startBtn = document.getElementById('start');
const resetBtn = document.getElementById('reset');
const modeBtns = document.querySelectorAll('.mode-btn');
const progressCircle = document.getElementById('progress');
const sessionCountDisplay = document.getElementById('sessionCount');
const timerCard = document.querySelector('.timer-card');

// Initialize
updateDisplay();
updateProgress(100);

// Mode switching
modeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        if (isRunning) {
            stopTimer();
        }

        // Update active button
        modeBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        // Switch mode
        currentMode = btn.dataset.mode;
        timeRemaining = TIMER_MODES[currentMode];

        // Update colors
        updateModeColors();
        updateDisplay();
        updateProgress(100);
    });
});

// Start/Pause button
startBtn.addEventListener('click', () => {
    if (isRunning) {
        pauseTimer();
    } else {
        startTimer();
    }
});

// Reset button
resetBtn.addEventListener('click', () => {
    resetTimer();
});

function startTimer() {
    isRunning = true;
    startBtn.textContent = 'Pause';
    timerCard.classList.add('timer-running');

    timerInterval = setInterval(() => {
        timeRemaining--;
        updateDisplay();

        const totalTime = TIMER_MODES[currentMode];
        const percentage = (timeRemaining / totalTime) * 100;
        updateProgress(percentage);

        if (timeRemaining <= 0) {
            timerComplete();
        }
    }, 1000);
}

function pauseTimer() {
    isRunning = false;
    startBtn.textContent = 'Start';
    timerCard.classList.remove('timer-running');
    clearInterval(timerInterval);
}

function stopTimer() {
    pauseTimer();
}

function resetTimer() {
    stopTimer();
    timeRemaining = TIMER_MODES[currentMode];
    updateDisplay();
    updateProgress(100);
}

function timerComplete() {
    stopTimer();
    playNotification();

    // Update session count
    if (currentMode === 'pomodoro') {
        completedPomodoros++;

        // Auto-switch to break
        if (completedPomodoros % 4 === 0) {
            switchMode('long');
        } else {
            switchMode('short');
        }

        sessionCount = completedPomodoros + 1;
        updateSessionCount();
    } else {
        // Break completed, switch back to pomodoro
        switchMode('pomodoro');
    }
}

function switchMode(mode) {
    currentMode = mode;
    timeRemaining = TIMER_MODES[mode];

    // Update UI
    modeBtns.forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.mode === mode) {
            btn.classList.add('active');
        }
    });

    updateModeColors();
    updateDisplay();
    updateProgress(100);
}

function updateDisplay() {
    const minutes = Math.floor(timeRemaining / 60);
    const seconds = timeRemaining % 60;
    timerDisplay.textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

    // Update document title
    document.title = `${timerDisplay.textContent} - Pomodoro Timer`;
}

function updateProgress(percentage) {
    const radius = 140;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (percentage / 100) * circumference;

    progressCircle.style.strokeDashoffset = offset;
}

function updateModeColors() {
    const color = MODE_COLORS[currentMode];
    progressCircle.style.stroke = color;
    document.documentElement.style.setProperty('--primary-color', color);
}

function updateSessionCount() {
    sessionCountDisplay.textContent = sessionCount;
}

function playNotification() {
    // Visual notification
    document.body.style.animation = 'none';
    setTimeout(() => {
        document.body.style.animation = '';
    }, 10);

    // Browser notification (if permission granted)
    if ('Notification' in window && Notification.permission === 'granted') {
        const title = currentMode === 'pomodoro' ? 'Pomodoro Complete!' : 'Break Complete!';
        const body = currentMode === 'pomodoro'
            ? 'Time for a break!'
            : 'Ready to get back to work?';

        new Notification(title, {
            body: body,
            icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="45" fill="%23ff6b6b"/></svg>'
        });
    }
}

// Request notification permission on load
if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission();
}

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
        e.preventDefault();
        startBtn.click();
    } else if (e.code === 'KeyR') {
        e.preventDefault();
        resetBtn.click();
    }
});

// Prevent timer from running when tab is not visible
document.addEventListener('visibilitychange', () => {
    if (document.hidden && isRunning) {
        // Store the time when tab becomes hidden
        localStorage.setItem('hiddenTime', Date.now());
        localStorage.setItem('timeRemaining', timeRemaining);
    } else if (!document.hidden && isRunning) {
        // Calculate elapsed time while hidden
        const hiddenTime = localStorage.getItem('hiddenTime');
        if (hiddenTime) {
            const elapsed = Math.floor((Date.now() - parseInt(hiddenTime)) / 1000);
            const savedTime = parseInt(localStorage.getItem('timeRemaining'));
            timeRemaining = Math.max(0, savedTime - elapsed);

            if (timeRemaining === 0) {
                timerComplete();
            } else {
                updateDisplay();
                const totalTime = TIMER_MODES[currentMode];
                const percentage = (timeRemaining / totalTime) * 100;
                updateProgress(percentage);
            }

            localStorage.removeItem('hiddenTime');
            localStorage.removeItem('timeRemaining');
        }
    }
});
