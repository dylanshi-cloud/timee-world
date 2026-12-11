(() => {
  const STATUS_ORDER = { red: 0, yellow: 1, unknown: 2, green: 3 };
  const STATUS_LABELS = { red: "需处理", yellow: "临界", unknown: "未查", green: "正常" };
  const DOMAIN_ORDER = ["代谢与血管", "功能与失能", "心理与睡眠", "用药与安全", "肿瘤与筛查", "营养与吞咽"];
  const CATEGORY = {
    D: { name: "疼痛与结构", color: "#c49255" },
    E: { name: "男性健康", color: "#9b7fb5" },
    F: { name: "体检异常", color: "#6e9aa6" },
    G: { name: "消化与食物反应", color: "#b87855" },
    landmark: { name: "解剖定位", color: "#82968e" }
  };

  const state = {
    filter: "all",
    category: "all",
    sex: "male",
    selected: null
  };

  let data = null;
  let summaryEl;
  let filtersEl;
  let tbodyEl;
  let detailCardEl;

  const profileLineEl = document.getElementById("profile-line");
  const profileDateEl = document.getElementById("profile-date");

  document.addEventListener("DOMContentLoaded", init);

  async function init() {
    try {
      const response = await fetch("body_map.json", { cache: "no-store" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      data = await response.json();
      state.sex = data.profile.sex === "female" ? "female" : "male";
      initTable();
      try {
        init3D();
      } catch (error) {
        showStageError(`3D 渲染失败：${error.message}`);
      }
    } catch (error) {
      const message = location.protocol === "file:"
        ? "请通过本地服务器打开这个原型，直接双击 HTML 无法读取 body_map.json。"
        : `数据加载失败：${error.message}`;
      const body = document.getElementById("indicator-body");
      if (body) body.innerHTML = `<tr><td colspan="6" class="table-error">${escapeHtml(message)}</td></tr>`;
      showStageError(message);
    }
  }

  function showStageError(message) {
    const stage = document.getElementById("stage");
    if (!stage) return;
    const existing = stage.querySelector(".stage-error");
    if (existing) existing.remove();
    const note = document.createElement("p");
    note.className = "stage-error";
    note.textContent = message;
    stage.appendChild(note);
  }

  function initTable() {
    summaryEl = document.getElementById("summary");
    filtersEl = document.getElementById("filters");
    tbodyEl = document.getElementById("indicator-body");

    const { profile, systemic } = data;
    profileLineEl.textContent = `${profile.name} · ${profile.age} 岁 · ${profile.sex === "female" ? "女性" : "男性"} · 最近更新 ${profile.date}`;
    profileDateEl.textContent = profile.note;

    renderSummary(systemic);
    renderFilters();
    renderTable();

    filtersEl.addEventListener("click", (event) => {
      const button = event.target.closest("[data-filter]");
      if (!button) return;
      state.filter = button.dataset.filter;
      renderFilters();
      renderTable();
    });

    tbodyEl.addEventListener("click", (event) => {
      const row = event.target.closest(".indicator-row");
      if (row) toggleDetailRow(row);
    });

    tbodyEl.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      const row = event.target.closest(".indicator-row");
      if (!row) return;
      event.preventDefault();
      toggleDetailRow(row);
    });
  }

  function renderSummary(rows) {
    const counts = { red: 0, yellow: 0, unknown: 0, green: 0 };
    rows.forEach((row) => { counts[row.status] += 1; });
    summaryEl.innerHTML = ["red", "yellow", "unknown", "green"].map((status) => `
      <div class="summary-item" data-status="${status}">
        <span class="summary-count">${counts[status]}</span>
        <span class="summary-label">${STATUS_LABELS[status]}</span>
      </div>
    `).join("");
  }

  function renderFilters() {
    const counts = { red: 0, yellow: 0, unknown: 0, green: 0 };
    data.systemic.forEach((row) => { counts[row.status] += 1; });
    const filters = [
      ["all", "全部", data.systemic.length],
      ["abnormal", "异常", counts.red + counts.yellow],
      ["red", "红标", counts.red],
      ["yellow", "临界", counts.yellow],
      ["unknown", "未查", counts.unknown],
      ["green", "正常", counts.green]
    ];
    filtersEl.innerHTML = filters.map(([key, label, count]) => `
      <button type="button" class="filter-btn${state.filter === key ? " is-active" : ""}" data-filter="${key}" aria-pressed="${state.filter === key}">${label} ${count}</button>
    `).join("");
  }

  function renderTable() {
    const groups = DOMAIN_ORDER.map((domain) => ({
      domain,
      rows: data.systemic
        .filter((row) => row.domain === domain && matchesFilter(row))
        .sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status])
    })).filter((group) => group.rows.length > 0);

    if (!groups.length) {
      tbodyEl.innerHTML = `<tr><td colspan="6" class="table-empty">没有符合条件的指标。</td></tr>`;
      return;
    }

    tbodyEl.innerHTML = groups.map((group) => `
      <tr class="group-row">
        <td colspan="6"><span class="group-name">${escapeHtml(group.domain)}</span><span class="group-count">${group.rows.length} 项</span></td>
      </tr>
      ${group.rows.map(renderRow).join("")}
    `).join("");
  }

  function matchesFilter(row) {
    if (state.filter === "all") return true;
    if (state.filter === "abnormal") return row.status === "red" || row.status === "yellow";
    return row.status === state.filter;
  }

  function renderRow(row) {
    const detailId = `detail-${row.id}`;
    return `
      <tr class="indicator-row" data-id="${row.id}" tabindex="0" aria-expanded="false" aria-controls="${detailId}">
        <td>
          <span class="indicator-name">${escapeHtml(row.name)}</span>
          <span class="indicator-meta">${escapeHtml(row.card)} · ${escapeHtml(row.source)}</span>
        </td>
        <td class="cell-value"><span class="value">${escapeHtml(row.value)}</span>${row.unit ? `<span class="unit">${escapeHtml(row.unit)}</span>` : ""}</td>
        <td class="cell-target">${escapeHtml(row.target)}</td>
        <td><span class="status status-${row.status}"><i></i>${escapeHtml(row.statusLabel)}</span></td>
        <td class="cell-trend">${sparkline(row.trend, row.status)}</td>
        <td class="cell-goal col-goal">${escapeHtml(row.goal)}</td>
      </tr>
      <tr class="detail-row" id="${detailId}" hidden>
        <td colspan="6">
          <div class="row-detail">
            <div><strong>下一步</strong><p>${escapeHtml(row.action)}</p></div>
            <div><strong>来源与证据</strong><p>${escapeHtml(row.source)} · 证据等级 ${escapeHtml(row.evidence)} · 对应卡 ${escapeHtml(row.card)}</p></div>
          </div>
        </td>
      </tr>
    `;
  }

  function toggleDetailRow(row) {
    const detail = document.getElementById(row.getAttribute("aria-controls"));
    if (!detail) return;
    const opening = row.getAttribute("aria-expanded") !== "true";

    tbodyEl.querySelectorAll('.indicator-row[aria-expanded="true"]').forEach((other) => {
      if (other === row) return;
      other.setAttribute("aria-expanded", "false");
      const otherDetail = document.getElementById(other.getAttribute("aria-controls"));
      if (otherDetail) otherDetail.hidden = true;
    });

    row.setAttribute("aria-expanded", String(opening));
    detail.hidden = !opening;
  }

  function sparkline(values, status) {
    if (!Array.isArray(values) || values.length < 2) {
      return `<span class="trend-empty">未查</span>`;
    }
    const numbers = values.map(Number);
    const width = 64;
    const height = 20;
    const padX = 2;
    const padY = 3;
    const min = Math.min(...numbers);
    const max = Math.max(...numbers);
    const span = max - min || 1;
    const points = numbers.map((value, index) => ({
      x: padX + index * (width - padX * 2) / (numbers.length - 1),
      y: height - padY - ((value - min) / span) * (height - padY * 2)
    }));
    const path = points.map((point, index) => `${index ? "L" : "M"}${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(" ");
    const last = points[points.length - 1];
    return `
      <svg class="spark" viewBox="0 0 ${width} ${height}" role="img" aria-label="近三次趋势" style="--state: var(--${status})">
        <path d="M${padX} ${height - padY} H${width - padX}" fill="none" stroke="currentColor" stroke-width="0.75" opacity="0.18"/>
        <path d="${path}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="${last.x.toFixed(1)}" cy="${last.y.toFixed(1)}" r="2.1" fill="currentColor"/>
      </svg>
    `;
  }

  function init3D() {
    const canvas = document.getElementById("body-canvas");
    const stage = document.getElementById("stage");
    const hotspotLayer = document.getElementById("hotspots");
    detailCardEl = document.getElementById("detail-card");

    if (!window.THREE) {
      showStageError("3D 引擎未加载。");
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    camera.position.set(0, 0.03, 4.0);

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;

    const controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.rotateSpeed = 0.55;
    controls.zoomSpeed = 0.65;
    controls.minDistance = 2.6;
    controls.maxDistance = 6.0;
    controls.minAzimuthAngle = -Math.PI * 0.20;
    controls.maxAzimuthAngle = Math.PI * 0.20;
    controls.minPolarAngle = Math.PI * 0.38;
    controls.maxPolarAngle = Math.PI * 0.62;
    controls.saveState();

    scene.add(new THREE.HemisphereLight(0xb9e0d2, 0x08110f, 0.7));
    const key = new THREE.DirectionalLight(0xd8fff2, 1.15);
    key.position.set(2.4, 3.2, 4);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0x7fb3a3, 0.75);
    fill.position.set(-3, 1, 2);
    scene.add(fill);
    const rim = new THREE.DirectionalLight(0x4f8f7d, 0.9);
    rim.position.set(0, 1.2, -3);
    scene.add(rim);
    const front = new THREE.PointLight(0x6fa99a, 0.35, 8);
    front.position.set(0, 0.1, 2.4);
    scene.add(front);

    const bodyRoot = new THREE.Group();
    scene.add(bodyRoot);

    const platform = new THREE.Group();
    platform.position.y = -0.905;
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(0.34, 64),
      new THREE.MeshBasicMaterial({ color: 0x18342d, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false })
    );
    disc.rotation.x = -Math.PI / 2;
    platform.add(disc);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.34, 0.356, 64),
      new THREE.MeshBasicMaterial({ color: 0x8fc9b8, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.002;
    platform.add(ring);
    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(0.40, 0.404, 64),
      new THREE.MeshBasicMaterial({ color: 0x8fc9b8, transparent: true, opacity: 0.11, side: THREE.DoubleSide, depthWrite: false })
    );
    outerRing.rotation.x = -Math.PI / 2;
    platform.add(outerRing);
    scene.add(platform);

    const bodyMat = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(0x8fc9b8) }
      },
      vertexShader: `
        varying vec3 vNormal;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        varying vec3 vNormal;
        void main() {
          vec3 lightDir = normalize(vec3(0.25, 0.55, 1.0));
          float shade = 0.55 + 0.45 * max(dot(normalize(vNormal), lightDir), 0.0);
          gl_FragColor = vec4(uColor * shade, 0.07 + 0.10 * shade);
        }
      `,
      transparent: true,
      side: THREE.FrontSide,
      depthWrite: false
    });

    const bodyGroup = new THREE.Group();
    bodyRoot.add(bodyGroup);
    const bodyModels = {};
    let selectedItem = null;

    loadBodyModels();

    const hotspots = data.localized.map((item) => {
      const el = document.createElement("button");
      el.type = "button";
      el.className = "hotspot";
      el.dataset.id = item.id;
      el.dataset.side = item.labelSide;
      el.style.setProperty("--label-shift", `${item.labelOffset || 0}px`);
      el.style.color = CATEGORY[item.category].color;
      el.setAttribute("aria-label", `${item.title}：${item.summary}`);
      el.innerHTML = `<span class="hotspot__dot"></span><span class="hotspot__label">${escapeHtml(item.label)}</span>`;
      el.addEventListener("click", () => selectLocalized(item.id));
      hotspotLayer.appendChild(el);
      return { el, item };
    });

    document.querySelectorAll(".seg-btn").forEach((button) => {
      const active = button.dataset.sex === state.sex;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
      button.addEventListener("click", () => setSex(button.dataset.sex));
    });

    document.querySelectorAll(".legend-chip").forEach((button) => {
      button.addEventListener("click", () => setCategory(button.dataset.category));
    });

    document.getElementById("reset-view").addEventListener("click", () => controls.reset());
    document.getElementById("detail-close").addEventListener("click", hideDetail);

    const resizeObserver = window.ResizeObserver ? new ResizeObserver(resize3D) : null;
    if (resizeObserver) resizeObserver.observe(stage);
    window.addEventListener("resize", resize3D);
    resize3D();
    animate();

    function loadBodyModels() {
      const loader = new THREE.GLTFLoader();
      const targetHeight = 1.80;
      const floorY = -0.905;

      ["male", "female"].forEach((sex) => {
        loader.load(`vendor/models/${sex}.glb`, (gltf) => {
          const model = gltf.scene;
          model.traverse((child) => {
            if (!child.isMesh) return;
            if (/eye/i.test(child.name)) {
              child.visible = false;
              return;
            }
            child.material = bodyMat;
            child.renderOrder = 2;
            child.frustumCulled = false;
          });

          model.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(model);
          const scale = targetHeight / (box.max.y - box.min.y);
          model.scale.setScalar(scale);

          model.updateMatrixWorld(true);
          box.setFromObject(model);
          const center = box.getCenter(new THREE.Vector3());
          model.position.x -= center.x;
          model.position.z -= center.z;
          model.position.y += floorY - box.min.y;

          model.visible = sex === state.sex;
          bodyModels[sex] = model;
          bodyGroup.add(model);
        }, undefined, (error) => {
          showStageError(`人体模型载入失败：${error.message || error}`);
        });
      });
    }

    function setSex(sex) {
      if (state.sex === sex) return;
      state.sex = sex;
      document.querySelectorAll(".seg-btn").forEach((button) => {
        const active = button.dataset.sex === sex;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", String(active));
      });
      Object.entries(bodyModels).forEach(([key, model]) => {
        model.visible = key === sex;
      });
      if (selectedItem && selectedItem.sex !== "all" && selectedItem.sex !== sex) hideDetail();
    }

    function setCategory(category) {
      state.category = category;
      document.querySelectorAll(".legend-chip").forEach((button) => {
        button.classList.toggle("is-active", button.dataset.category === category);
      });
      if (selectedItem && category !== "all" && selectedItem.category !== category) hideDetail();
    }

    function selectLocalized(id) {
      selectedItem = data.localized.find((item) => item.id === id) || null;
      if (!selectedItem) return;
      state.selected = id;
      document.querySelectorAll(".hotspot").forEach((el) => {
        el.classList.toggle("is-active", el.dataset.id === id);
      });
      const category = CATEGORY[selectedItem.category];
      detailCardEl.style.setProperty("--accent", category.color);
      document.getElementById("detail-kicker").textContent = `${selectedItem.category} ${category.name} · 位置示意`;
      document.getElementById("detail-title").textContent = selectedItem.title;
      document.getElementById("detail-summary").textContent = selectedItem.summary;
      document.getElementById("detail-detail").textContent = selectedItem.detail;
      document.getElementById("detail-action").textContent = selectedItem.action;
      detailCardEl.hidden = false;
    }

    function hideDetail() {
      selectedItem = null;
      state.selected = null;
      detailCardEl.hidden = true;
      document.querySelectorAll(".hotspot.is-active").forEach((el) => el.classList.remove("is-active"));
    }

    function updateHotspots() {
      const rect = stage.getBoundingClientRect();
      const projected = new THREE.Vector3();
      const world = new THREE.Vector3();
      hotspots.forEach(({ el, item }) => {
        const sexOk = item.sex === "all" || item.sex === state.sex;
        const categoryOk = state.category === "all" || item.category === state.category;
        if (!sexOk || !categoryOk) {
          el.style.display = "none";
          return;
        }
        world.set(item.position[0], item.position[1], item.position[2]);
        projected.copy(world).applyMatrix4(bodyRoot.matrixWorld).project(camera);
        if (projected.z < -1 || projected.z > 1) {
          el.style.display = "none";
          return;
        }
        const x = (projected.x * 0.5 + 0.5) * rect.width;
        const y = (-projected.y * 0.5 + 0.5) * rect.height;
        el.style.display = "block";
        el.style.transform = `translate(${x}px, ${y}px)`;
        el.style.opacity = "1";
      });
    }

    function resize3D() {
      const width = stage.clientWidth;
      const height = stage.clientHeight;
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    }

    function animate() {
      requestAnimationFrame(animate);
      controls.update();
      bodyRoot.updateMatrixWorld(true);
      updateHotspots();
      renderer.render(scene, camera);
    }
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (character) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[character]));
  }
})();
