/**
 * MahiroCraft Launcher v1.0.1 — Landing Page Scripts
 * - FPS-capped Sakura / Snow Canvas with visibilitychange & prefers-reduced-motion pause
 * - 3 themes (Sakura / Modern Dark / Новогодняя) with legacy 'pastel' migration
 * - Live Animation Speed slider (0.5x – 2.0x)
 * - Sliding capsule indicators for mockup sidebar & segmented controls
 * - Preserved modals, legal viewer, FAQ accordion, and interactive AI chat
 */

// ==========================================
// 0. SHARED SVG ICON HELPER (zero raw emojis)
// ==========================================

function svgIcon(id, sizeClass = 'ui-ico-xs') {
  return `<svg class="ui-ico ${sizeClass}" aria-hidden="true"><use href="#${id}"></use></svg>`;
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// ==========================================
// 1. PARTICLE ENGINE (FPS-capped & auto-paused)
// ==========================================

class ParticleEngine {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext('2d');
    this.mode = localStorage.getItem('mahiro_particles') || 'sakura';
    this.particles = [];
    this.maxParticles = 28;
    this.fpsLimit = 30;
    this.frameInterval = 1000 / this.fpsLimit;
    this.lastFrameTime = 0;
    this.isPaused = false;
    this.animationId = null;
    this.width = 0;
    this.height = 0;

    this.initCanvas();
    this.bindEvents();
    this.createParticles();
    this.syncPauseState();
  }

  initCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  bindEvents() {
    let resizeTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => this.initCanvas(), 120);
    });

    document.addEventListener('visibilitychange', () => {
      document.documentElement.classList.toggle('page-hidden', document.hidden);
      this.syncPauseState();
    });

    if (typeof prefersReducedMotion.addEventListener === 'function') {
      prefersReducedMotion.addEventListener('change', () => this.syncPauseState());
    }
  }

  shouldRun() {
    return (
      this.mode !== 'none' &&
      !document.hidden &&
      !prefersReducedMotion.matches
    );
  }

  syncPauseState() {
    if (this.shouldRun()) {
      this.isPaused = false;
      if (!this.animationId) {
        this.lastFrameTime = performance.now();
        this.animationId = requestAnimationFrame((t) => this.loop(t));
      }
    } else {
      this.isPaused = true;
      if (this.animationId) {
        cancelAnimationFrame(this.animationId);
        this.animationId = null;
      }
      if (this.mode === 'none' || prefersReducedMotion.matches) {
        this.ctx.clearRect(0, 0, this.width, this.height);
      }
    }
  }

  setMode(mode) {
    this.mode = mode;
    localStorage.setItem('mahiro_particles', mode);
    this.particles = [];
    if (mode !== 'none') {
      this.createParticles();
    } else {
      this.ctx.clearRect(0, 0, this.width, this.height);
    }
    updateParticleUI(mode);
    this.syncPauseState();
  }

  createParticles() {
    this.particles = [];
    if (this.mode === 'none') return;
    for (let i = 0; i < this.maxParticles; i++) {
      this.particles.push(this.spawnParticle(true));
    }
  }

  spawnParticle(initial = false) {
    const isSakura = this.mode === 'sakura';
    const isDark = document.documentElement.getAttribute('data-theme') !== 'sakura';
    return {
      x: Math.random() * this.width,
      y: initial ? Math.random() * this.height : -18,
      size: isSakura ? 9 + Math.random() * 8 : 2.5 + Math.random() * 3.8,
      speedX: isSakura ? (Math.random() - 0.5) * 32 + 14 : (Math.random() - 0.5) * 20,
      speedY: isSakura ? 26 + Math.random() * 24 : 22 + Math.random() * 22,
      rotation: Math.random() * Math.PI * 2,
      rotationSpeed: (Math.random() - 0.5) * 1.4,
      flip: Math.random() * Math.PI,
      flipSpeed: 1.0 + Math.random() * 1.2,
      opacity: isSakura
        ? 0.42 + Math.random() * 0.36
        : isDark ? 0.55 + Math.random() * 0.35 : 0.65 + Math.random() * 0.25,
      color: isSakura
        ? (Math.random() > 0.38 ? '#FFB7CE' : '#FF7DA2')
        : (isDark ? '#E6F4FF' : '#94C9EE')
    };
  }

  drawSakuraPetal(p) {
    this.ctx.save();
    this.ctx.translate(p.x, p.y);
    this.ctx.rotate(p.rotation);
    this.ctx.scale(Math.cos(p.flip), 1);
    this.ctx.fillStyle = p.color;
    this.ctx.globalAlpha = p.opacity;

    this.ctx.beginPath();
    this.ctx.moveTo(0, 0);
    this.ctx.bezierCurveTo(-p.size * 0.5, -p.size * 0.45, -p.size, p.size * 0.32, 0, p.size);
    this.ctx.bezierCurveTo(p.size, p.size * 0.32, p.size * 0.5, -p.size * 0.45, 0, 0);
    this.ctx.fill();
    this.ctx.restore();
  }

  drawSnowflake(p) {
    this.ctx.save();
    this.ctx.translate(p.x, p.y);
    this.ctx.fillStyle = p.color;
    this.ctx.globalAlpha = p.opacity;
    this.ctx.beginPath();
    this.ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.restore();
  }

  step(dtSeconds) {
    const speedFactor = parseFloat(document.documentElement.style.getPropertyValue('--anim-speed')) || 1;
    const dt = Math.min(dtSeconds, 0.08) * speedFactor;

    this.ctx.clearRect(0, 0, this.width, this.height);

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      p.x += p.speedX * dt;
      p.y += p.speedY * dt;
      p.rotation += p.rotationSpeed * dt;
      p.flip += p.flipSpeed * dt;

      if (this.mode === 'sakura') {
        this.drawSakuraPetal(p);
      } else {
        this.drawSnowflake(p);
      }

      if (p.y > this.height + 24 || p.x < -30 || p.x > this.width + 30) {
        this.particles[i] = this.spawnParticle(false);
      }
    }
  }

  loop(now) {
    if (this.isPaused) {
      this.animationId = null;
      return;
    }

    const elapsed = now - this.lastFrameTime;
    if (elapsed >= this.frameInterval) {
      this.lastFrameTime = now - (elapsed % this.frameInterval);
      this.step(elapsed / 1000);
    }

    this.animationId = requestAnimationFrame((t) => this.loop(t));
  }
}

let particleEngineInstance = null;

function setParticleMode(mode) {
  if (particleEngineInstance) {
    particleEngineInstance.setMode(mode);
  }
}

function updateParticleUI(mode) {
  const headerSvg = document.getElementById('particleHeaderSvg');
  if (headerSvg) {
    const iconId =
      mode === 'sakura' ? 'ico-flower-line'
        : mode === 'snow' ? 'ico-snowflake'
          : 'ico-ban';
    headerSvg.innerHTML = `<use href="#${iconId}"></use>`;
  }

  document.querySelectorAll('.particle-choice-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.getAttribute('data-particle-choice') === mode);
  });

  updateSegmentedIndicator('particleSegmented');
}

function toggleNextParticle() {
  const current = particleEngineInstance ? particleEngineInstance.mode : 'sakura';
  const modes = ['sakura', 'snow', 'none'];
  const nextMode = modes[(modes.indexOf(current) + 1) % modes.length];
  setParticleMode(nextMode);

  const labels = {
    sakura: { text: 'Частицы: лепестки сакуры', ico: 'ico-flower-line' },
    snow: { text: 'Частицы: снежинки', ico: 'ico-snowflake' },
    none: { text: 'Частицы отключены', ico: 'ico-ban' }
  };
  showToast(labels[nextMode].text, labels[nextMode].ico);
}

// ==========================================
// 2. THEME SWITCHER (Sakura / Modern Dark / Новогодняя)
// ==========================================

const THEME_ORDER = ['sakura', 'dark', 'newyear'];

function normalizeTheme(theme) {
  if (theme === 'pastel') return 'sakura';
  return THEME_ORDER.includes(theme) ? theme : 'sakura';
}

function setAppTheme(theme, autoParticles = false) {
  const validTheme = normalizeTheme(theme);
  document.documentElement.setAttribute('data-theme', validTheme);
  localStorage.setItem('mahiro_theme', validTheme);

  const themeSvg = document.getElementById('themeHeaderSvg');
  if (themeSvg) {
    const iconId =
      validTheme === 'sakura' ? 'ico-sun'
        : validTheme === 'dark' ? 'ico-moon'
          : 'ico-pine';
    themeSvg.innerHTML = `<use href="#${iconId}"></use>`;
  }

  document.querySelectorAll('.theme-select-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.getAttribute('data-theme-choice') === validTheme);
  });

  updateSegmentedIndicator('themeSegmented');

  if (particleEngineInstance) {
    if (autoParticles && validTheme === 'newyear' && particleEngineInstance.mode === 'sakura') {
      setParticleMode('snow');
    } else if (autoParticles && validTheme === 'sakura' && particleEngineInstance.mode === 'snow') {
      setParticleMode('sakura');
    } else {
      particleEngineInstance.createParticles();
    }
  }
}

function toggleAppTheme() {
  const current = normalizeTheme(document.documentElement.getAttribute('data-theme'));
  const nextTheme = THEME_ORDER[(THEME_ORDER.indexOf(current) + 1) % THEME_ORDER.length];
  setAppTheme(nextTheme, true);

  const labels = {
    sakura: { text: 'Тема: Sakura (светлая)', ico: 'ico-sakura' },
    dark: { text: 'Тема: Modern Dark', ico: 'ico-moon' },
    newyear: { text: 'Тема: Новогодняя', ico: 'ico-pine' }
  };
  showToast(labels[nextTheme].text, labels[nextTheme].ico);
}

// ==========================================
// 3. SLIDING INDICATORS & ANIMATION SPEED SLIDER
// ==========================================

function updateSegmentedIndicator(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;
  const indicator = container.querySelector('.seg-indicator');
  const activeBtn = container.querySelector('.seg-btn.active');
  if (!indicator || !activeBtn) return;

  indicator.style.width = `${activeBtn.offsetWidth}px`;
  indicator.style.transform = `translateX(${activeBtn.offsetLeft - 4}px)`;
}

function updateSidebarPill(activeBtn) {
  const pill = document.getElementById('sidebarActivePill');
  const nav = document.getElementById('mockupSidebarNav');
  if (!pill || !nav) return;

  if (!activeBtn) {
    pill.style.opacity = '0';
    return;
  }

  pill.style.opacity = '1';
  pill.style.height = `${activeBtn.offsetHeight}px`;
  pill.style.transform = `translateY(${activeBtn.offsetTop}px)`;
}

function setAnimationSpeed(value) {
  const clamped = Math.min(2.0, Math.max(0.5, parseFloat(value) || 1.0));
  const formatted = `${clamped.toFixed(1)}×`;
  document.documentElement.style.setProperty('--anim-speed', String(clamped));
  localStorage.setItem('mahiro_anim_speed', String(clamped));

  document.querySelectorAll('[data-speed-slider]').forEach((s) => {
    if (parseFloat(s.value) !== clamped) s.value = clamped.toFixed(1);
  });
  document.querySelectorAll('[data-speed-readout]').forEach((el) => {
    el.textContent = formatted;
  });
}

function initSpeedSliders() {
  const saved = parseFloat(localStorage.getItem('mahiro_anim_speed') || '1.0');
  setAnimationSpeed(saved);

  document.querySelectorAll('[data-speed-slider]').forEach((slider) => {
    slider.addEventListener('input', (e) => {
      setAnimationSpeed(e.target.value);
    });
  });
}

// ==========================================
// 4. LAUNCHER MOCKUP INTERACTIVITY (8 tabs + bottom block)
// ==========================================

function initLauncherMockup() {
  const navItems = document.querySelectorAll('#mockupSidebarNav .launcher-nav-item');
  const aiBtn = document.getElementById('mockupAiBtn');
  const tabContents = document.querySelectorAll('.launcher-tab-content');

  const activateTab = (targetTab, activeSidebarBtn) => {
    navItems.forEach((n) => n.classList.remove('active'));
    if (aiBtn) aiBtn.classList.remove('active');

    if (activeSidebarBtn) {
      activeSidebarBtn.classList.add('active');
      updateSidebarPill(activeSidebarBtn);
    } else if (aiBtn && targetTab === 'tab-ai') {
      aiBtn.classList.add('active');
      updateSidebarPill(null);
    }

    tabContents.forEach((tab) => {
      tab.classList.toggle('active', tab.id === targetTab);
    });
  };

  navItems.forEach((item) => {
    item.addEventListener('click', () => {
      activateTab(item.getAttribute('data-tab'), item);
    });
  });

  if (aiBtn) {
    aiBtn.addEventListener('click', () => {
      activateTab('tab-ai', null);
    });
  }

  // Initial pill position
  const initialActive = document.querySelector('#mockupSidebarNav .launcher-nav-item.active');
  requestAnimationFrame(() => updateSidebarPill(initialActive));

  window.addEventListener('resize', () => {
    const currentActive = document.querySelector('#mockupSidebarNav .launcher-nav-item.active');
    updateSidebarPill(currentActive);
    updateSegmentedIndicator('themeSegmented');
    updateSegmentedIndicator('particleSegmented');
  });
}

let isLaunching = false;
function simulateGameLaunch() {
  if (isLaunching) return;
  isLaunching = true;

  const playBtn = document.getElementById('launcherPlayBtn');
  const playText = document.getElementById('playBtnText');
  if (!playBtn || !playText) {
    isLaunching = false;
    return;
  }

  playBtn.style.opacity = '0.86';
  playText.textContent = 'Подготовка...';

  setTimeout(() => { playText.textContent = 'Проверка файлов...'; }, 650);
  setTimeout(() => { playText.textContent = 'Запуск 26.3...'; }, 1350);
  setTimeout(() => {
    playText.textContent = 'Запущено';
    playBtn.style.opacity = '1';
    showToast('Minecraft 26.3 запущен (симуляция)', 'ico-play');
  }, 2100);

  setTimeout(() => {
    playText.textContent = 'Играть';
    isLaunching = false;
  }, 4200);
}

function toggleModInstall(btn) {
  if (btn.classList.contains('btn-installed')) {
    btn.classList.remove('btn-installed');
    btn.classList.add('btn-install');
    btn.textContent = 'Установить';
    showToast('Мод удалён из сборки (макет)', 'ico-puzzle');
  } else {
    btn.textContent = 'Загрузка...';
    setTimeout(() => {
      btn.classList.remove('btn-install');
      btn.classList.add('btn-installed');
      btn.textContent = 'Установлено';
      showToast('Мод добавлен в сборку (макет)', 'ico-check');
    }, 450);
  }
}

function switchActiveInstance(btn, name, subtitle) {
  const rows = document.querySelectorAll('#tab-play .instance-row');
  rows.forEach((r) => {
    r.classList.remove('active');
    const badge = r.querySelector('.inst-status');
    if (badge) badge.remove();

    if (!r.querySelector('.btn-tiny-ghost') && !r.contains(btn)) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn-tiny-ghost';
      b.textContent = 'Выбрать';
      const titleText = r.querySelector('strong').textContent;
      const metaText = r.querySelector('.inst-info span').textContent;
      b.onclick = function () {
        switchActiveInstance(b, titleText, `Minecraft 26.3 • ${metaText}`);
      };
      r.appendChild(b);
    }
  });

  const parentRow = btn.closest('.instance-row');
  parentRow.classList.add('active');
  btn.remove();

  const currentBadge = document.createElement('span');
  currentBadge.className = 'inst-status current';
  currentBadge.textContent = 'Выбрано';
  parentRow.appendChild(currentBadge);

  const heroTitle = document.getElementById('selectedInstTitle');
  const heroSub = document.getElementById('selectedInstSub');
  if (heroTitle) heroTitle.textContent = name;
  if (heroSub && subtitle) heroSub.textContent = subtitle;

  showToast(`Выбрана сборка: ${name}`, 'ico-layers');
}

function mockCreateInstance() {
  showToast('В лаунчере поддерживаются свои аватарки PNG/JPG/WEBP → 256×256', 'ico-image');
}

function mockShaderApply(btn) {
  btn.textContent = 'Активен';
  btn.style.background = '#1FA97E';
  showToast('Шейдерпак выбран (макет)', 'ico-sparkle');
}

function mockAiTip(btn) {
  btn.textContent = 'Совет показан';
  showToast('Проверьте совместимость Sodium и Iris с 26.3', 'ico-bot');
}

// ==========================================
// 5. INTERACTIVE AI ASSISTANT DEMO (preserved)
// ==========================================

const aiResponses = {
  crash: {
    q: 'Exit Code 1 при запуске',
    a: `<strong>Разбор Exit Code 1:</strong><br>
Чаще всего ошибка связана с несовместимой версией модов рендеринга или устаревшим загрузчиком.<br><br>
<strong>Что проверить:</strong><br>
1. Обновите Fabric / NeoForge до актуальной сборки под Minecraft 26.3.<br>
2. Убедитесь, что нет дублирующихся модов или конфликта Sodium с OptiFine.<br>
3. Откройте вкладку <strong>«Логи и Консоль»</strong> и посмотрите последние строки перед закрытием игры.`
  },
  ram: {
    q: 'Сколько ОЗУ выделить?',
    a: `<strong>Рекомендации по памяти:</strong><br>
• <strong>Vanilla:</strong> 2–3 ГБ.<br>
• <strong>Лёгкая сборка (Fabric + оптимизация):</strong> 4–5 ГБ.<br>
• <strong>Крупная сборка с модами:</strong> 6–8 ГБ.<br><br>
Старайтесь оставлять запас оперативной памяти для Windows и фоновых программ.`
  },
  conflict: {
    q: 'Конфликт Sodium и OptiFine',
    a: `<strong>Sodium и OptiFine несовместимы</strong>, так как оба меняют систему рендеринга Minecraft.<br><br>
<strong>Рекомендация:</strong> используйте связку <strong>Sodium + Iris Shaders + Lithium</strong> — она устанавливается прямо из вкладки «Моды (Modrinth)».`
  },
  shaders: {
    q: 'Как включить шейдеры?',
    a: `1. Откройте вкладку <strong>«Шейдеры и Пакеты»</strong> в сайдбаре лаунчера.<br>
2. Выберите шейдерпак из каталога Modrinth и установите его в нужную сборку.<br>
3. В настройках игры включите выбранный шейдерпак (для Fabric потребуется Iris).`
  }
};

function askAiDemo(key) {
  const item = aiResponses[key];
  if (!item) return;

  appendUserMessage(item.q);
  setTimeout(() => appendAiMessage(item.a), 320);
}

function handleAiInput(e) {
  if (e.key === 'Enter') {
    submitCustomAi();
  }
}

function submitCustomAi() {
  const input = document.getElementById('aiCustomInput');
  if (!input) return;
  const text = input.value.trim();
  if (!text) return;

  appendUserMessage(text);
  input.value = '';

  setTimeout(() => {
    const lower = text.toLowerCase();
    let reply = '';

    if (lower.includes('краш') || lower.includes('crash') || lower.includes('вылет') || lower.includes('ошибк')) {
      reply = 'Попробуйте открыть вкладку <strong>«Логи и Консоль»</strong> и скопировать фрагмент ошибки в Mahiro-Helper — я помогу найти конфликтующий мод.';
    } else if (lower.includes('памят') || lower.includes('озу') || lower.includes('ram')) {
      reply = 'Для сборок на <strong>Minecraft 26.3</strong> обычно достаточно <strong>4–6 ГБ ОЗУ</strong> (или 6–8 ГБ для крупных модпаков).';
    } else if (lower.includes('мод') || lower.includes('шейдер') || lower.includes('modrinth')) {
      reply = 'Моды, шейдеры и ресурспаки можно искать и ставить прямо внутри лаунчера через вкладки <strong>«Моды (Modrinth)»</strong> и <strong>«Шейдеры и Пакеты»</strong>.';
    } else if (lower.includes('ely') || lower.includes('скин') || lower.includes('лиценз')) {
      reply = 'Лаунчер поддерживает бесплатный вход через <strong>Ely.by</strong> со скинами и плащами, а также оффлайн-режим.';
    } else {
      reply = 'Если нужен подробный разбор или помощь с настройкой v1.0.1, загляните в наш Discord: <a href="https://discord.gg/RmEYpcjnNT" target="_blank" rel="noopener noreferrer" style="color: var(--accent-pink); text-decoration: underline;">discord.gg/RmEYpcjnNT</a>.';
    }

    appendAiMessage(reply);
  }, 400);
}

function appendUserMessage(text) {
  const chatBox = document.getElementById('aiChatBox');
  if (!chatBox) return;
  const msgEl = document.createElement('div');
  msgEl.className = 'chat-msg msg-user';
  msgEl.innerHTML = `<div class="msg-author">Вы:</div><div class="msg-bubble">${escapeHtml(text)}</div>`;
  chatBox.appendChild(msgEl);
  chatBox.scrollTop = chatBox.scrollHeight;
}

function appendAiMessage(htmlContent) {
  const chatBox = document.getElementById('aiChatBox');
  if (!chatBox) return;
  const msgEl = document.createElement('div');
  msgEl.className = 'chat-msg msg-ai';
  msgEl.innerHTML = `<div class="msg-author">Mahiro-Helper:</div><div class="msg-bubble">${htmlContent}</div>`;
  chatBox.appendChild(msgEl);
  chatBox.scrollTop = chatBox.scrollHeight;
}

// ==========================================
// 6. FAQ ACCORDION (preserved)
// ==========================================

function toggleFaq(button) {
  const item = button.closest('.faq-item');
  const allItems = document.querySelectorAll('.faq-item');
  allItems.forEach((i) => {
    if (i !== item) i.classList.remove('active');
  });
  item.classList.toggle('active');
}

// ==========================================
// 7. MODALS & DOWNLOAD LEGAL AGREEMENT (preserved)
// ==========================================

const DOWNLOAD_LINKS = {
  exe: 'https://github.com/mahiro10oyama-eng-rus/mahirocraft-site/releases/download/v1.0.1/MahiroCraft_v1.0.1_Setup.exe',
  zip: 'https://github.com/mahiro10oyama-eng-rus/mahirocraft-site/releases/download/v1.0.1/MahiroCraft_v1.0.1_Portable.zip'
};

let currentDownloadFormat = 'exe';

/* VERIFY BEFORE PUBLISH: проверить формулировки о Windows DPAPI и обезличивании путей в реальном коде лаунчера */
const legalDocsData = {
  terms: {
    title: 'Условия использования MahiroCraft',
    html: `
      <h4>1. Статус проекта и отказ от ответственности</h4>
      <p>
        <strong>MahiroCraft</strong> является независимым проектом, созданным разработчиком <strong>_Mah1r0_</strong>.
        Лаунчер не является официальным программным обеспечением Mojang Studios, Xbox Game Studios или Microsoft Corporation, а также не спонсируется и не одобряется ими.
      </p>
      <p>
        Minecraft является зарегистрированной торговой маркой Mojang AB. Все товарные знаки, моды, шейдеры и игровые ассеты принадлежат их законным правообладателям.
      </p>
      <h4>2. Предоставление программного обеспечения</h4>
      <p>
        Клиент MahiroCraft распространяется бесплатно по принципу <em>«как есть» (AS IS)</em>. Разработчик не несёт ответственности за сбои сторонних модов, конфликты видеодрайверов или потерю несохранённых миров.
      </p>
      <h4>3. Сервисы авторизации</h4>
      <p>
        Лаунчер использует сторонний сервис <strong>Ely.by</strong> для скинов и плащей, а также автономный оффлайн-режим. Использование Ely.by регулируется правилами самого сервиса.
      </p>
      <h4>4. Правила использования</h4>
      <p>
        Запрещается модифицировать клиент для внедрения вредоносного ПО или распространять изменённые сборки от лица автора <strong>_Mah1r0_</strong>.
      </p>
    `
  },
  privacy: {
    title: 'Политика конфиденциальности MahiroCraft',
    html: `
      <h4>1. Базовые принципы приватности</h4>
      <p>
        В лаунчере <strong>MahiroCraft</strong> отсутствуют рекламные трекеры и скрытый сбор личных файлов пользователя.
      </p>
      <h4>2. Данные на локальном устройстве</h4>
      <ul>
        <li><strong>Токены сессий:</strong> при входе через Ely.by токен сохраняется локально на компьютере пользователя <em>(механизм шифрования / Windows DPAPI — сверить с кодом перед публикацией)</em>.</li>
        <li><strong>Настройки:</strong> тема оформления, скорость анимаций, параметры памяти и пути к сборкам хранятся локально.</li>
        <li><strong>Краш-логи:</strong> при обращении к ИИ-помощнику передаётся отправляемый пользователем фрагмент ошибки <em>(автоматическое обезличивание путей Windows — сверить с кодом перед публикацией)</em>.</li>
      </ul>
      <h4>3. Прямые соединения</h4>
      <p>
        Игровые файлы загружаются напрямую с CDN Mojang; моды, шейдеры и пакеты ресурсов — через публичный API Modrinth.
      </p>
      <h4>4. Контакты автора</h4>
      <p>
        Discord: <a href="https://discord.gg/RmEYpcjnNT" target="_blank" rel="noopener noreferrer" style="color: var(--accent-pink); text-decoration: underline;">https://discord.gg/RmEYpcjnNT</a>.
      </p>
    `
  }
};

function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.remove('open');
    document.body.style.overflow = '';
  }
}

function closeModalOnBackdrop(event, modalId) {
  if (event.target.id === modalId) {
    closeModal(modalId);
  }
}

function openDownloadModal() {
  const dlMainView = document.getElementById('dlMainView');
  const dlLegalView = document.getElementById('dlLegalView');
  const consentWrap = document.getElementById('consentWrap');
  const consentCb = document.getElementById('legalConsentCheckbox');
  const confirmBtn = document.getElementById('btnConfirmDownload');

  if (dlMainView) dlMainView.style.display = 'block';
  if (dlLegalView) dlLegalView.style.display = 'none';
  if (consentWrap) consentWrap.classList.remove('highlight-error');

  if (confirmBtn && consentCb) {
    confirmBtn.disabled = !consentCb.checked;
    confirmBtn.classList.toggle('disabled', !consentCb.checked);
  }

  openModal('downloadModal');
}

function selectDownloadFormat(format) {
  currentDownloadFormat = format;
  const exeOpt = document.getElementById('formatExeOption');
  const zipOpt = document.getElementById('formatZipOption');

  if (exeOpt) {
    exeOpt.classList.toggle('active', format === 'exe');
    exeOpt.setAttribute('aria-checked', String(format === 'exe'));
  }
  if (zipOpt) {
    zipOpt.classList.toggle('active', format === 'zip');
    zipOpt.setAttribute('aria-checked', String(format === 'zip'));
  }
}

function handleConsentToggle(checkbox) {
  const confirmBtn = document.getElementById('btnConfirmDownload');
  const consentWrap = document.getElementById('consentWrap');
  if (consentWrap) consentWrap.classList.remove('highlight-error');

  if (confirmBtn) {
    confirmBtn.disabled = !checkbox.checked;
    confirmBtn.classList.toggle('disabled', !checkbox.checked);
  }
}

function handleConfirmedDownload() {
  const consentCb = document.getElementById('legalConsentCheckbox');
  const consentWrap = document.getElementById('consentWrap');

  if (!consentCb || !consentCb.checked) {
    if (consentWrap) {
      consentWrap.classList.add('highlight-error');
      setTimeout(() => consentWrap.classList.remove('highlight-error'), 650);
    }
    showToast('Подтвердите согласие с правилами для скачивания', 'ico-alert');
    return;
  }

  const downloadUrl = DOWNLOAD_LINKS[currentDownloadFormat] || DOWNLOAD_LINKS.exe;
  window.location.href = downloadUrl;
  closeModal('downloadModal');
  showToast('Загрузка MahiroCraft v1.0.1 началась', 'ico-download');
}

function showLegalInDownload(event, type) {
  if (event) event.preventDefault();
  const dlMainView = document.getElementById('dlMainView');
  const dlLegalView = document.getElementById('dlLegalView');
  const dlLegalTitle = document.getElementById('dlLegalTitle');
  const dlLegalContent = document.getElementById('dlLegalContent');

  const doc = legalDocsData[type];
  if (!doc) return;

  if (dlLegalTitle) dlLegalTitle.textContent = doc.title;
  if (dlLegalContent) dlLegalContent.innerHTML = doc.html;
  if (dlMainView) dlMainView.style.display = 'none';
  if (dlLegalView) dlLegalView.style.display = 'block';
}

function backToDownloadView() {
  const dlMainView = document.getElementById('dlMainView');
  const dlLegalView = document.getElementById('dlLegalView');
  if (dlLegalView) dlLegalView.style.display = 'none';
  if (dlMainView) dlMainView.style.display = 'block';
}

function acceptLegalAndReturn() {
  const consentCb = document.getElementById('legalConsentCheckbox');
  if (consentCb) {
    consentCb.checked = true;
    handleConsentToggle(consentCb);
  }
  showToast('Согласие с условиями принято', 'ico-check');
  backToDownloadView();
}

// ==========================================
// 8. TOAST NOTIFICATIONS
// ==========================================

function showToast(message, iconId = 'ico-sakura') {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `${svgIcon(iconId, 'ui-ico-xs')}<span>${escapeHtml(message)}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('toast-out');
    setTimeout(() => toast.remove(), 280);
  }, 3000);
}

// ==========================================
// 9. INITIALIZATION
// ==========================================

document.addEventListener('DOMContentLoaded', () => {
  initSpeedSliders();

  particleEngineInstance = new ParticleEngine('particleCanvas');
  const savedParticles = localStorage.getItem('mahiro_particles') || 'sakura';
  updateParticleUI(savedParticles);

  const savedTheme = normalizeTheme(localStorage.getItem('mahiro_theme') || 'sakura');
  setAppTheme(savedTheme, false);

  const particleBtn = document.getElementById('particleToggleBtn');
  if (particleBtn) particleBtn.addEventListener('click', toggleNextParticle);

  const themeBtn = document.getElementById('themeToggleBtn');
  if (themeBtn) themeBtn.addEventListener('click', toggleAppTheme);

  const burgerBtn = document.getElementById('burgerBtn');
  const mobileDrawer = document.getElementById('mobileDrawer');
  if (burgerBtn && mobileDrawer) {
    burgerBtn.addEventListener('click', () => mobileDrawer.classList.toggle('open'));
    document.querySelectorAll('.mobile-link').forEach((link) => {
      link.addEventListener('click', () => mobileDrawer.classList.remove('open'));
    });
  }

  initLauncherMockup();

  // Keyboard support for clickable theme cards and download format radios
  document.querySelectorAll('.palette-card[role="button"], .format-option[role="radio"]').forEach((el) => {
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        el.click();
      }
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-overlay.open').forEach((modal) => closeModal(modal.id));
    }
  });

  // Align segmented control indicators after webfont loads
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      updateSegmentedIndicator('themeSegmented');
      updateSegmentedIndicator('particleSegmented');
      updateSidebarPill(document.querySelector('#mockupSidebarNav .launcher-nav-item.active'));
    });
  }
});
