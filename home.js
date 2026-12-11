(function () {
  "use strict";

  const data = window.COCKPIT_DATA;
  if (!data) return;

  const $ = (selector) => document.querySelector(selector);
  const DAY = 86400000;
  const parseDate = (value) => new Date(value + "T00:00:00");

  const daysUntil = (target, from) =>
    Math.ceil((parseDate(target) - parseDate(from)) / DAY);

  function renderMasthead() {
    const until = data.meta.launch
      ? daysUntil(data.meta.launch, data.meta.today)
      : null;
    $("#phaseLabel").textContent = data.meta.phase;
    $("#countdownLabel").textContent =
      until === null
        ? "启动待定"
        : until > 0
          ? "距启动 " + until + " 天"
          : "今天启动";
    $("#todayLabel").textContent = data.meta.today.replaceAll("-", ".");
  }

  function renderSpots() {
    const grid = $("#boardGrid");
    grid.innerHTML = "";

    data.works.filter((work) => !work.hidden).forEach((work, index) => {
      const spot = document.createElement("a");
      spot.className = "spot";
      spot.href = work.href || "block.html?id=" + encodeURIComponent(work.id);
      spot.setAttribute("aria-label", work.title + "：" + work.goal);
      spot.style.setProperty("--x", work.spot.x + "%");
      spot.style.setProperty("--y", work.spot.y + "%");
      spot.style.setProperty("--delay", index * 90 + "ms");
      if (work.style) {
        spot.style.setProperty("--ink-c", work.style.ink);
        spot.style.setProperty("--halo", work.style.halo);
        spot.style.setProperty("--tilt", work.style.tilt + "deg");
        spot.style.setProperty("--scale", work.style.scale);
        if (work.style.italic) spot.classList.add("spot--italic");
      }

      spot.innerHTML =
        '<span class="spot-num">' + work.numeral + "</span>" +
        '<span class="spot-title">' + work.title + "</span>" +
        '<span class="spot-goal">' + work.goal + "</span>";

      grid.append(spot);
    });
  }

  function renderPrepTab() {
    const tab = document.getElementById("prepTab");
    if (!tab || !data.prep || !data.prep.now) return;
    tab.querySelector(".prep-tab-label").textContent = data.prep.now.label;
    tab.setAttribute("aria-label", "筹备工作：当前门 " + data.prep.now.label);
  }

  renderMasthead();
  renderSpots();
  renderPrepTab();
})();
