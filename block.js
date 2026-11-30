(function () {
  "use strict";

  const data = window.COCKPIT_DATA;
  if (!data) return;

  const $ = (selector) => document.querySelector(selector);

  const id = new URLSearchParams(location.search).get("id");
  const index = Math.max(0, data.works.findIndex((item) => item.id === id));
  const work = data.works[index];
  const shown = data.works.filter((item) => !item.hidden);
  const shownIndex = shown.findIndex((item) => item.id === work.id);

  document.title = work.title + " · 云品汇健康管理中心";

  $("#phaseLabel").textContent = data.meta.phase;
  $("#todayLabel").textContent = data.meta.today.replaceAll("-", ".");
  $("#versionLabel").textContent = data.meta.version;

  const section = (title, body, className, anchor) =>
    '<section class="block-section' + (className ? " " + className : "") + '"' +
      (anchor ? ' id="' + anchor + '"' : "") + ">" +
      '<div class="sec-head"><h2>' + title + "</h2></div>" +
      body +
    "</section>";

  const linkMarkup = (item) =>
    item.href ? ' <a class="know-link" href="' + item.href + '">' + item.link + " →</a>" : "";

  const kpiMarkup = (kpi) =>
    '<div class="kpi' + (kpi.tone === "good" ? " kpi--good" : "") + '">' +
      '<div class="kpi-head">' +
        '<span class="kpi-label">' + kpi.label + "</span>" +
        '<span class="kpi-target">目标 ' + kpi.target + " " + kpi.unit + "</span>" +
      "</div>" +
      '<div class="kpi-value-row">' +
        '<span class="kpi-value">' + kpi.value + "</span>" +
        '<span class="kpi-unit">' + kpi.unit + "</span>" +
      "</div>" +
      '<div class="meter" role="img" aria-label="' + kpi.label + "进度 " + kpi.pct + '%">' +
        '<span class="meter-fill" style="width:' + Math.max(0, Math.min(100, Number(kpi.pct))) + '%"></span>' +
      "</div>" +
      '<p class="kpi-note">' + kpi.note + "</p>" +
    "</div>";

  const open = data.open.filter((item) => item.work === work.id);

  let body =
    '<div class="block-kicker">' +
      '<span class="kicker-num">' + work.numeral + "</span>" +
      '<span class="kicker-index">' +
        (work.id === "prep" ? "筹备期" : work.hidden ? "组织与经营" : "板块 " + (shownIndex + 1) + " / " + shown.length) +
      "</span>" +
    "</div>" +
    '<h1 class="block-title">' + work.title + "</h1>" +
    (work.goal ? '<p class="block-goal">' + work.goal + "</p>" : "");

  if (work.id === "prep" && data.prep) {
    const p = data.prep;
    const stateLabel = { done: "已过", now: "当前", wait: "待启" };
    const gateMarkup = (gate, i) =>
      '<li class="gate gate--' + gate.state + '">' +
        '<div class="gate-head">' +
          '<span class="gate-state">' + (stateLabel[gate.state] || gate.state) + "</span>" +
          "<h3>" + (i + 1) + ". " + gate.name + "</h3>" +
          '<span class="gate-owner">' + gate.owner + "</span>" +
        "</div>" +
        "<dl>" +
          "<div><dt>触发事件</dt><dd>" + gate.trigger + "</dd></div>" +
          "<div><dt>完成证据</dt><dd>" + gate.evidence + "</dd></div>" +
          "<div><dt>解锁</dt><dd>" + gate.unlocks + "</dd></div>" +
        "</dl>" +
      "</li>";

    body += section(
      "现在",
      '<p class="prose prose--lead">' + p.now.line + "</p>" +
      '<p class="prep-next">下一道门：' + p.now.next + "</p>"
    );

    body += section(
      "关卡",
      '<ol class="gate-list">' + p.gates.map(gateMarkup).join("") + "</ol>"
    );

    body += section("口径", '<p class="prose">' + p.line + "</p>");
  } else if (work.id === "knowledge" && data.knowledge) {
    const k = data.knowledge;
    body += section(
      "五张表",
      '<ul class="know-list">' +
        k.tables.map((t) =>
          '<li><div class="know-main"><strong>' + t.name + "</strong><span>" + t.note + linkMarkup(t) + "</span></div>" +
          '<div class="know-meta"><span>' + t.count + " " + t.unit + "</span><span>" + t.owner + "</span></div></li>"
        ).join("") +
      "</ul>",
      undefined,
      "tables"
    );

    const flag = (v) => '<span class="know-flag' + (v ? " know-flag--on" : "") + '">' + (v ? "有" : "—") + "</span>";
    body += section(
      "问题卡覆盖",
      '<div class="know-coverage">' +
        '<div class="know-cov-row know-cov-row--head"><span>问题卡</span><span>现在卖</span><span>可推荐</span><span>储备</span><span>资源</span></div>' +
        k.coverage.map((row) =>
          '<div class="know-cov-row"><span>' + row.card + "</span>" +
          flag(row.now) + flag(row.rec) + flag(row.reserve) + flag(row.res) + "</div>"
        ).join("") +
      "</div>",
      undefined,
      "coverage"
    );
  } else if (work.sections && work.sections.length) {
    body += work.sections.map((s) => section(s.title, s.body)).join("");
  } else {
    if (work.kpis && work.kpis.length) {
      body += section("指标", '<div class="kpi-strip">' + work.kpis.map(kpiMarkup).join("") + "</div>");
    }

    body += section("下一步", '<p class="prose prose--lead">' + work.next + "</p>");

    body += section(
      "任务清单",
      '<ul class="task-list">' +
        work.tasks.map((task) => "<li>" + task + "</li>").join("") +
      "</ul>"
    );

    if (work.id === "experts" && data.expertLists) {
      body += section(
        "五张清单",
        '<div class="list-grid">' +
          data.expertLists.map((list) =>
            '<div class="list-card"><h3>' + list.title + "</h3><dl>" +
              list.rows.map((row) => "<div><dt>" + row.k + "</dt><dd>" + row.v + "</dd></div>").join("") +
            "</dl></div>"
          ).join("") +
        "</div>",
        undefined,
        "lists"
      );
    }

    if (work.id === "acquisition" && data.entryFlow) {
      body += section(
        data.entryFlow.title,
        '<p class="prose prose--lead">' + data.entryFlow.scene + "</p>" +
        '<ul class="guide-list">' +
          data.entryFlow.steps.map((step) =>
            "<li><strong>" + step.k + "</strong><span>" + step.v + "</span></li>"
          ).join("") +
        "</ul>" +
        '<p class="prose prose--risk">' + data.entryFlow.line + "</p>",
        undefined,
        "entry"
      );
    }

    if (work.id === "acquisition" && data.personas) {
      body += section(
        "三类客户画像",
        '<div class="card-grid card-grid--three">' +
          data.personas.map((p) =>
            '<article class="pcard"><h3>' + p.name + "</h3>" +
              "<p><span>主诉</span>" + p.what + "</p>" +
              "<p><span>最在意</span>" + p.care + "</p>" +
              "<p><span>谁付钱</span>" + p.payer + "</p>" +
              "<p><span>从哪来</span>" + p.source + "</p>" +
              "<p><span>第一次给</span>" + p.first + "</p>" +
            "</article>"
          ).join("") +
        "</div>",
        undefined,
        "personas"
      );
    }

    if (work.id === "product" && data.problemCards) {
      body += section(
        "问题卡（10 张）",
        '<div class="card-grid">' +
          data.problemCards.map((card) =>
            '<article class="pcard"><h3>' + card.name + "</h3>" +
              "<p><span>是什么</span>" + card.what + "</p>" +
              "<p><span>先查</span>" + card.check + "</p>" +
              "<p><span>生活方式</span>" + card.life + "</p>" +
              "<p><span>食疗</span>" + card.diet + "</p>" +
              "<p><span>转介</span>" + card.ref + "</p>" +
            "</article>"
          ).join("") +
        "</div>" +
        '<p class="prose prose--risk" id="redline">' + data.problemCardRedLine + "</p>",
        undefined,
        "cards"
      );
    }

    if (work.risk && ["data-site", "experts", "acquisition"].includes(work.id)) {
      body += section(
        "如果做不成",
        '<p class="prose prose--risk">' + work.risk + "</p>"
      );
    }
  }

  if (open.length) {
    body += section(
      "待拍板",
      open.map((item) =>
        '<div class="open-item">' +
          '<p class="open-q">' + item.question + "</p>" +
          '<p class="open-rec">推荐：' + item.recommendation + "</p>" +
          '<p class="open-cost">代价：' + item.cost + "</p>" +
          '<span class="open-owner">' + item.owner + "</span>" +
        "</div>"
      ).join("")
    );
  }

  $("#blockMain").innerHTML = body;

  if (location.hash) {
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (target) target.scrollIntoView();
  }

  const navList = shownIndex >= 0 ? shown : data.works;
  const navIndex = shownIndex >= 0 ? shownIndex : index;
  const prev = navList[navIndex - 1];
  const next = navList[navIndex + 1];
  const link = (item, direction) =>
    item
      ? '<a class="nav-' + direction + '" href="block.html?id=' + encodeURIComponent(item.id) + '">' +
          "<span>" + (direction === "prev" ? "上一板块" : "下一板块") + "</span>" +
          "<strong>" + item.numeral + " · " + item.title + "</strong></a>"
      : '<span class="nav-empty"></span>';

  if (work.id === "prep") {
    $("#blockNav").innerHTML =
      '<a class="nav-prev" href="index.html"><span>返回</span><strong>首页</strong></a>' +
      link(shown[0], "next");
  } else {
    $("#blockNav").innerHTML = link(prev, "prev") + link(next, "next");
  }
})();
