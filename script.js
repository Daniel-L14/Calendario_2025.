// script.js
// Calendario responsive y táctil — funciona en iOS y Android (webview o navegador).
// Coloca este archivo en el mismo directorio que index.html y styles.css.

(() => {
  const locale = navigator.language || 'es-ES';
  const weekdayShort = new Intl.DateTimeFormat(locale, { weekday: 'short' });
  const monthName = (d) => new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(d);

  // App state
  let viewDate = new Date(); // fecha que controla mes mostrado (1er día de mes)
  viewDate.setDate(1);
  let selectedDate = null;

  // DOM
  const monthYearEl = document.getElementById('monthYear');
  const calendarGrid = document.getElementById('calendarGrid');
  const weekdayBar = document.getElementById('weekdayBar');
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');
  const todayBtn = document.getElementById('todayBtn');
  const selectedInfo = document.getElementById('selectedInfo');

  function buildWeekdayBar() {
    // Start from Monday if locale prefers it? We'll use Intl to get weekday names starting Sun..Sat,
    // but we will display in local short form in order Sun-Sat (common web pattern).
    const base = new Date(Date.UTC(2021, 0, 3)); // Sunday
    weekdayBar.innerHTML = '';
    for (let i = 0; i < 7; i++) {
      const w = new Date(base);
      w.setDate(base.getDate() + i);
      const el = document.createElement('div');
      el.className = 'weekday';
      el.textContent = weekdayShort.format(w).slice(0,2); // e.g., "lu", "ma"
      el.setAttribute('aria-hidden','true');
      weekdayBar.appendChild(el);
    }
  }

  function startOfMonth(d) {
    return new Date(d.getFullYear(), d.getMonth(), 1);
  }
  function endOfMonth(d) {
    return new Date(d.getFullYear(), d.getMonth() + 1, 0);
  }

  function sameDay(a, b) {
    if (!a || !b) return false;
    return a.getFullYear() === b.getFullYear() &&
           a.getMonth() === b.getMonth() &&
           a.getDate() === b.getDate();
  }

  function formatDateHuman(d) {
    if (!d) return 'Ninguna fecha seleccionada';
    return new Intl.DateTimeFormat(locale, { weekday:'short', day:'numeric', month:'short', year:'numeric' }).format(d);
  }

  function render() {
    // Title
    monthYearEl.textContent = monthName(viewDate);

    // Grid
    calendarGrid.innerHTML = '';

    const first = startOfMonth(viewDate);
    const last = endOfMonth(viewDate);
    // weekday: 0 (Sunday) .. 6 (Saturday)
    const startWeekday = first.getDay();
    // number of days in the month
    const daysInMonth = last.getDate();

    // days from previous month to fill first week
    const prevFill = startWeekday; // number of leading blanks (Sun-start)
    // show 6 rows to keep stable height (6*7=42 cells)
    const totalCells = 42;

    // compute the date for cell 0
    const firstCellDate = new Date(first);
    firstCellDate.setDate(firstCellDate.getDate() - prevFill);

    for (let i = 0; i < totalCells; i++) {
      const cellDate = new Date(firstCellDate);
      cellDate.setDate(firstCellDate.getDate() + i);

      const cell = document.createElement('button');
      cell.className = 'day';
      cell.setAttribute('role','gridcell');
      cell.setAttribute('tabindex','0');
      const dayNum = document.createElement('div');
      dayNum.className = 'num';
      dayNum.textContent = String(cellDate.getDate());
      cell.appendChild(dayNum);

      // mark inactive days (not in current month)
      if (cellDate.getMonth() !== viewDate.getMonth()) {
        cell.classList.add('inactive');
        cell.setAttribute('aria-disabled','true');
      } else {
        cell.setAttribute('aria-disabled','false');
        // only clickable for current-month days
        cell.addEventListener('click', () => {
          selectedDate = new Date(cellDate);
          updateSelection();
        });
        // keyboard support: Enter and Space select
        cell.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            selectedDate = new Date(cellDate);
            updateSelection();
          }
        });
      }

      // highlight today
      const now = new Date();
      if (sameDay(cellDate, now)) {
        cell.classList.add('today');
        cell.setAttribute('aria-current','date');
      }

      // highlight selected
      if (selectedDate && sameDay(cellDate, selectedDate)) {
        cell.classList.add('selected');
      }

      // accessibility label for the cell
      const label = new Intl.DateTimeFormat(locale, { weekday:'long', day:'numeric', month:'long', year:'numeric' }).format(cellDate);
      cell.setAttribute('aria-label', label);

      calendarGrid.appendChild(cell);
    }

    // update selected info
    selectedInfo.textContent = formatDateHuman(selectedDate);
  }

  function updateSelection() {
    // re-render to update selected classes (cheap but simple)
    render();
  }

  // Navigation
  function goPrevMonth() {
    viewDate.setMonth(viewDate.getMonth() - 1);
    render();
  }
  function goNextMonth() {
    viewDate.setMonth(viewDate.getMonth() + 1);
    render();
  }
  function goToday() {
    const now = new Date();
    viewDate = new Date(now.getFullYear(), now.getMonth(), 1);
    selectedDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    render();
  }

  // Attach controls
  prevBtn.addEventListener('click', goPrevMonth);
  nextBtn.addEventListener('click', goNextMonth);
  todayBtn.addEventListener('click', goToday);

  // Touch: swipe to change month (works on iOS/Android)
  (function enableSwipe(el) {
    let startX = 0;
    let startY = 0;
    let startTime = 0;
    const threshold = 40; // px to be considered swipe
    const restraint = 100; // max perpendicular movement
    const allowedTime = 500; // ms

    el.addEventListener('touchstart', function(e){
      const t = e.changedTouches[0];
      startX = t.pageX; startY = t.pageY; startTime = new Date().getTime();
    }, {passive:true});

    el.addEventListener('touchend', function(e){
      const t = e.changedTouches[0];
      const distX = t.pageX - startX;
      const distY = t.pageY - startY;
      const elapsed = new Date().getTime() - startTime;
      if (elapsed <= allowedTime && Math.abs(distX) >= threshold && Math.abs(distY) <= restraint) {
        if (distX < 0) goNextMonth();
        else goPrevMonth();
      }
    }, {passive:true});
  })(calendarGrid);

  // Keyboard navigation for accessibility: left/right change month, up/down jump by week
  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { goPrevMonth(); }
    else if (e.key === 'ArrowRight') { goNextMonth(); }
    else if (e.key === 'Home') { goToday(); }
  });

  // Initialize
  buildWeekdayBar();
  render();

  // expose for debugging (optional)
  window._Calendar = { goPrevMonth, goNextMonth, goToday, render };
})();
