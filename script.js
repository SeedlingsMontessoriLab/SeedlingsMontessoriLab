const galleries = Array.from(document.querySelectorAll(".gallery-root"));
const calendarGalleries = Array.from(document.querySelectorAll("[data-calendar-gallery]"));
const menuToggles = Array.from(document.querySelectorAll(".menu-toggle"));
const isSubpage = Boolean(document.querySelector(".subpage-shell"));
// School closure dates (no school). Use "date" for a single day, or "start" + "end" for a range
// (both ends included). To add a new school year, append its dates here and extend calendarCoverage.
const schoolClosures = [
  // 2026
  { date: "2026-06-19", label: "Juneteenth National Independence Day" },
  { date: "2026-07-03", label: "Independence Day observed" },
  { date: "2026-09-07", label: "Labor Day" },
  { date: "2026-10-12", label: "Indigenous Peoples' Day / Columbus Day" },
  { date: "2026-11-11", label: "Veterans Day" },
  { start: "2026-11-25", end: "2026-11-27", label: "Thanksgiving Break" },
  { start: "2026-12-21", end: "2026-12-31", label: "Winter Break" },

  // 2027
  { date: "2027-01-01", label: "New Year's Day" },
  { date: "2027-01-18", label: "Martin Luther King Jr. Day" },
  { date: "2027-02-15", label: "Presidents' Day" },
  { start: "2027-03-22", end: "2027-03-26", label: "Spring Break" },
  { date: "2027-05-31", label: "Memorial Day" },
  { date: "2027-06-18", label: "Juneteenth observed" },
  { date: "2027-07-05", label: "Independence Day observed" },
  { date: "2027-09-06", label: "Labor Day" },
  { date: "2027-11-11", label: "Veterans Day" },
  { start: "2027-11-24", end: "2027-11-26", label: "Thanksgiving Break" },
  { start: "2027-12-20", end: "2027-12-31", label: "Christmas / Winter Break" },
];
// Months whose closure dates have been published (YYYY-MM, inclusive).
// Months outside this range say the dates have not been posted yet.
const calendarCoverage = { start: "2026-06", end: "2027-12" };
const monthNames = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const weekdayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

if (isSubpage && !window.location.hash) {
  if ("scrollRestoration" in window.history) {
    window.history.scrollRestoration = "manual";
  }

  const scrollToTop = () => {
    window.scrollTo(0, 0);
    window.requestAnimationFrame(() => window.scrollTo(0, 0));
  };

  window.addEventListener("DOMContentLoaded", scrollToTop);
  window.addEventListener("load", scrollToTop);
  window.addEventListener("pageshow", scrollToTop);
}

menuToggles.forEach((button) => {
  button.addEventListener("click", () => {
    const nav = button.closest(".history-nav");
    const isOpen = nav.classList.toggle("is-open");
    button.setAttribute("aria-expanded", String(isOpen));
  });
});

document.addEventListener("click", (event) => {
  document.querySelectorAll(".history-nav.is-open").forEach((nav) => {
    if (nav.contains(event.target)) {
      return;
    }

    nav.classList.remove("is-open");
    const button = nav.querySelector(".menu-toggle");

    if (button) {
      button.setAttribute("aria-expanded", "false");
    }
  });
});

function toDateKey(year, month, day) {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function toMonthKey(year, month) {
  return `${year}-${String(month + 1).padStart(2, "0")}`;
}

function parseDateKey(value) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

// Expand every closure (single day or range) into a "YYYY-MM-DD" -> label lookup.
const closureLabelsByDate = new Map();

schoolClosures.forEach((closure) => {
  const lastDay = parseDateKey(closure.date || closure.end);

  for (let day = parseDateKey(closure.date || closure.start); day <= lastDay; day.setDate(day.getDate() + 1)) {
    closureLabelsByDate.set(toDateKey(day.getFullYear(), day.getMonth(), day.getDate()), closure.label);
  }
});

function getMonthNote(year, month, daysInMonth) {
  const monthKey = toMonthKey(year, month);

  if (monthKey < calendarCoverage.start || monthKey > calendarCoverage.end) {
    return "School closure dates for this month have not been posted yet.";
  }

  // Group back-to-back days with the same label, e.g. "Spring Break (March 22–26)".
  const runs = [];

  for (let day = 1; day <= daysInMonth; day += 1) {
    const label = closureLabelsByDate.get(toDateKey(year, month, day));
    const lastRun = runs[runs.length - 1];

    if (!label) {
      continue;
    }

    if (lastRun && lastRun.label === label && lastRun.to === day - 1) {
      lastRun.to = day;
    } else {
      runs.push({ label, from: day, to: day });
    }
  }

  if (!runs.length) {
    return "No school closures this month. Regular preschool schedule.";
  }

  const items = runs.map(({ label, from, to }) => {
    const days = from === to ? `${from}` : `${from}–${to}`;
    return `${label} (${monthNames[month]} ${days})`;
  });

  return `Closed: ${items.join(", ")}.`;
}

function buildCalendarMonth(year, month) {
  const monthName = monthNames[month];
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const note = getMonthNote(year, month, daysInMonth);
  const blanks = Array.from({ length: firstDay }, () => '<span class="calendar-blank" aria-hidden="true"></span>')
    .join("");
  const days = Array.from({ length: daysInMonth }, (_, dayIndex) => {
    const day = dayIndex + 1;
    const holidayLabel = closureLabelsByDate.get(toDateKey(year, month, day));
    const dayOfWeek = new Date(year, month, day).getDay();
    const classes = ["calendar-day"];

    if (dayOfWeek === 0 || dayOfWeek === 6) {
      classes.push("is-weekend");
    }

    if (holidayLabel) {
      classes.push("is-closed");
    }

    const ariaLabel = holidayLabel
      ? `${monthName} ${day}, ${holidayLabel}, school closed`
      : `${monthName} ${day}`;

    return `<span class="${classes.join(" ")}" aria-label="${ariaLabel}">${day}</span>`;
  }).join("");
  const weekdays = weekdayLabels.map((day) => `<span>${day}</span>`).join("");

  return `
    <article class="slide calendar-slide" aria-label="${monthName} ${year}">
      <div class="calendar-month-header">
        <h3>${monthName} ${year}</h3>
        <p class="calendar-month-note">${note}</p>
      </div>
      <div class="calendar-weekdays" aria-hidden="true">${weekdays}</div>
      <div class="calendar-days">${blanks}${days}</div>
    </article>
  `;
}

// The calendar always opens on the current month; the arrows (or a swipe) move one month back or forward.
function initCalendarGallery(gallery) {
  const track = gallery.querySelector(".calendar-gallery-track");

  if (!track) {
    return;
  }

  const today = new Date();
  let shownYear = today.getFullYear();
  let shownMonth = today.getMonth();
  let touchStartX = 0;
  let touchStartY = 0;

  function showMonth() {
    track.innerHTML = buildCalendarMonth(shownYear, shownMonth);

    const slide = track.querySelector(".calendar-slide");
    void slide.offsetWidth; // let the fade-in transition run
    slide.classList.add("active");
  }

  function moveMonth(direction) {
    const target = new Date(shownYear, shownMonth + direction, 1);
    shownYear = target.getFullYear();
    shownMonth = target.getMonth();
    showMonth();
  }

  gallery.querySelectorAll(".gallery-button").forEach((button) => {
    button.addEventListener("click", () => {
      moveMonth(button.dataset.direction === "next" ? 1 : -1);
    });
  });

  gallery.addEventListener(
    "touchstart",
    (event) => {
      const touch = event.touches[0];

      if (!touch) {
        return;
      }

      touchStartX = touch.clientX;
      touchStartY = touch.clientY;
    },
    { passive: true }
  );

  gallery.addEventListener("touchend", (event) => {
    const touch = event.changedTouches[0];

    if (!touch) {
      return;
    }

    const deltaX = touch.clientX - touchStartX;
    const deltaY = touch.clientY - touchStartY;

    if (Math.abs(deltaX) > 48 && Math.abs(deltaX) > Math.abs(deltaY)) {
      moveMonth(deltaX < 0 ? 1 : -1);
    }
  });

  showMonth();
}

function initGallery(gallery) {
  const slides = Array.from(gallery.querySelectorAll(".slide"));
  const dots = Array.from(gallery.querySelectorAll(".dot"));
  const controls = Array.from(gallery.querySelectorAll(".gallery-button"));
  const shouldAutoplay = gallery.dataset.autoplay !== "false";

  if (!slides.length) {
    return;
  }

  let currentIndex = 0;
  let autoPlayId;
  let touchStartX = 0;
  let touchStartY = 0;

  function renderSlide(index) {
    slides.forEach((slide, slideIndex) => {
      slide.classList.toggle("active", slideIndex === index);
    });

    dots.forEach((dot, dotIndex) => {
      const isActive = dotIndex === index;
      dot.classList.toggle("active", isActive);
      dot.setAttribute("aria-pressed", String(isActive));
    });

    currentIndex = index;
  }

  function moveSlide(direction) {
    const nextIndex = (currentIndex + direction + slides.length) % slides.length;
    renderSlide(nextIndex);
  }

  function restartAutoplay() {
    if (!shouldAutoplay) {
      return;
    }

    window.clearInterval(autoPlayId);
    autoPlayId = window.setInterval(() => moveSlide(1), 5000);
  }

  controls.forEach((button) => {
    button.addEventListener("click", () => {
      const direction = button.dataset.direction === "next" ? 1 : -1;
      moveSlide(direction);
      restartAutoplay();
    });
  });

  dots.forEach((dot, index) => {
    dot.addEventListener("click", () => {
      renderSlide(index);
      restartAutoplay();
    });
  });

  gallery.addEventListener(
    "touchstart",
    (event) => {
      const touch = event.touches[0];

      if (!touch) {
        return;
      }

      touchStartX = touch.clientX;
      touchStartY = touch.clientY;
    },
    { passive: true }
  );

  gallery.addEventListener("touchend", (event) => {
    const touch = event.changedTouches[0];

    if (!touch) {
      return;
    }

    const deltaX = touch.clientX - touchStartX;
    const deltaY = touch.clientY - touchStartY;

    if (Math.abs(deltaX) > 48 && Math.abs(deltaX) > Math.abs(deltaY)) {
      moveSlide(deltaX < 0 ? 1 : -1);
      restartAutoplay();
    }
  });

  renderSlide(0);
  restartAutoplay();
}

calendarGalleries.forEach(initCalendarGallery);
galleries.filter((gallery) => !gallery.hasAttribute("data-calendar-gallery")).forEach(initGallery);
