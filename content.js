// Scrollbud Content Script

let isScrolling = false;
let scrollSpeed = 50; // pixels per second
let lastTimestamp = 0;
let scrollAccumulator = 0;
let direction = 1; // 1 for down, -1 for up

// Create UI
function createWidget() {
    if (document.getElementById('scrollbud-widget')) return;

    const widget = document.createElement('div');
    widget.id = 'scrollbud-widget';

    widget.innerHTML = `
    <div id="scrollbud-header">
      <span id="scrollbud-title">ScrollBud</span>
      <span id="scrollbud-minimize">_</span>
    </div>
    <div class="scrollbud-row">
      <button id="scrollbud-toggle" class="scrollbud-btn">Start</button>
    </div>
    <div class="scrollbud-row">
      <button id="scrollbud-slower" class="scrollbud-btn">-</button>
      <input type="number" id="scrollbud-speed-display" value="${scrollSpeed}" step="1">
      <button id="scrollbud-faster" class="scrollbud-btn">+</button>
    </div>
    <div class="scrollbud-row">
       <button id="scrollbud-dir" class="scrollbud-btn">▼</button>
    </div>
  `;

    document.body.appendChild(widget);
    setupEventListeners();
    loadSettings();
}

function setupEventListeners() {
    const widget = document.getElementById('scrollbud-widget');
    const header = document.getElementById('scrollbud-header');
    const toggleBtn = document.getElementById('scrollbud-toggle');
    const slowerBtn = document.getElementById('scrollbud-slower');
    const fasterBtn = document.getElementById('scrollbud-faster');
    const speedInput = document.getElementById('scrollbud-speed-display');
    const dirBtn = document.getElementById('scrollbud-dir');
    const minimizeBtn = document.getElementById('scrollbud-minimize');

    // Dragging logic
    header.addEventListener('mousedown', (e) => {
        isDragging = true;
        widgetOffset.x = e.clientX - widget.getBoundingClientRect().left;
        widgetOffset.y = e.clientY - widget.getBoundingClientRect().top;

        // Prevent default to avoid text selection inside the widget
        e.preventDefault();
    });

    document.addEventListener('mousemove', (e) => {
        if (isDragging) {
            widget.style.left = (e.clientX - widgetOffset.x) + 'px';
            widget.style.top = (e.clientY - widgetOffset.y) + 'px';
            widget.style.right = 'auto'; // Clear 'right' property once dragged
        }
    });

    document.addEventListener('mouseup', () => {
        isDragging = false;
    });

    // Controls
    toggleBtn.addEventListener('click', toggleScroll);

    slowerBtn.addEventListener('click', () => updateSpeed(scrollSpeed - 5));
    fasterBtn.addEventListener('click', () => updateSpeed(scrollSpeed + 5));

    speedInput.addEventListener('change', (e) => {
        updateSpeed(parseFloat(e.target.value));
    });

    dirBtn.addEventListener('click', () => {
        direction *= -1;
        dirBtn.textContent = direction === 1 ? '▼' : '▲';
    });

    minimizeBtn.addEventListener('click', () => {
        widget.classList.toggle('minimized');
    });

    // Global Keyboard Shortcuts
    document.addEventListener('keydown', (e) => {
        // Check if user is typing in an input field (ignore shortcuts)
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

        if (e.code === 'Space') {
            e.preventDefault(); // Prevent default page jump
            toggleScroll();
        } else if (e.code === 'ArrowUp' && e.ctrlKey) {
            e.preventDefault();
            updateSpeed(scrollSpeed - 10);
        } else if (e.code === 'ArrowDown' && e.ctrlKey) {
            e.preventDefault();
            updateSpeed(scrollSpeed + 10);
        } else if (e.code === 'Escape') {
            if (isScrolling) toggleScroll();
        }
    });

    // Pause on interference (optional, can be a setting)
    document.addEventListener('mousedown', (e) => {
        // If click is NOT on our widget, pause
        if (!widget.contains(e.target) && isScrolling) {
            toggleScroll();
        }
    });

    // Pause on manual scroll (wheel or touch)
    const manualScrollParams = { passive: true };
    document.addEventListener('wheel', () => {
        if (isScrolling) toggleScroll();
    }, manualScrollParams);

    document.addEventListener('touchmove', () => {
        if (isScrolling) toggleScroll();
    }, manualScrollParams);
}

function toggleScroll() {
    isScrolling = !isScrolling;
    const btn = document.getElementById('scrollbud-toggle');
    if (btn) {
        btn.textContent = isScrolling ? 'Stop' : 'Start';
        btn.classList.toggle('active', isScrolling);
    }

    if (isScrolling) {
        lastTimestamp = performance.now();
        requestAnimationFrame(scrollStep);
    }
}

function updateSpeed(newSpeed) {
    scrollSpeed = Math.max(1, newSpeed); // Minimum speed 1
    const input = document.getElementById('scrollbud-speed-display');
    if (input) input.value = scrollSpeed;

    // Save to storage
    chrome.storage.sync.set({ scrollbudSpeed: scrollSpeed });
}

function scrollStep(timestamp) {
    if (!isScrolling) return;

    const deltaTime = (timestamp - lastTimestamp) / 1000; // Seconds
    lastTimestamp = timestamp;

    // Pixel distance to move
    const distance = scrollSpeed * deltaTime;

    // Accumulate fractional pixels
    scrollAccumulator += distance;

    if (scrollAccumulator >= 1) {
        const pixels = Math.floor(scrollAccumulator);
        scrollAccumulator -= pixels;

        // Perform scroll
        window.scrollBy(0, pixels * direction);

        // DOM Awareness: Check for bottom
        if ((window.innerHeight + window.scrollY) >= document.body.offsetHeight - 10) {
            // Near bottom
            console.log('Scrollbud: Near bottom');
            // Here we could try to trigger infinite scroll
        }
    }

    requestAnimationFrame(scrollStep);
}

function loadSettings() {
    chrome.storage.sync.get(['scrollbudSpeed'], (result) => {
        if (result.scrollbudSpeed) {
            updateSpeed(result.scrollbudSpeed);
        }
    });
}

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.type === 'UPDATE_SETTINGS') {
        if (request.speed) updateSpeed(request.speed);
    }
});

// Initialize
createWidget();
