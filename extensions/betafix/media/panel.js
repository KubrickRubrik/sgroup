(function () {
  const vscode = acquireVsCodeApi();
  const boot = document.getElementById('boot');
  const auth = document.getElementById('auth');
  const keyInput = document.getElementById('key');
  const loginButton = document.getElementById('login');
  const loginSpin = document.getElementById('login-spin');
  const authError = document.getElementById('auth-error');
  const status = document.getElementById('status');
  const statusSpin = document.getElementById('status-spin');
  const statusText = document.getElementById('status-text');
  const listView = document.getElementById('list-view');
  const banner = document.getElementById('banner');
  const list = document.getElementById('list');
  const chips = document.getElementById('chips');
  const bar = document.getElementById('bar');
  const thumb = document.getElementById('thumb');
  const chrome = document.getElementById('chrome');
  const fixesView = document.getElementById('fixes');
  const pageBags = document.getElementById('page-bags');
  const pageFixes = document.getElementById('page-fixes');
  const filterErrors = document.getElementById('filter-errors');
  const filterIdeas = document.getElementById('filter-ideas');
  const sortOrder = document.getElementById('sort-order');
  const fontGrow = document.getElementById('font-grow');
  const fontShrink = document.getElementById('font-shrink');
  const profileDrop = document.getElementById('profile-drop');
  const profileButton = document.getElementById('toolbar-profile');
  const profileMenu = document.getElementById('profile-menu');
  const profileList = document.getElementById('profile-list');
  const profileBar = document.getElementById('profile-bar');
  const profileThumb = document.getElementById('profile-thumb');
  const projectDrop = document.getElementById('project-drop');
  const projectButton = document.getElementById('toolbar-project');
  const projectMenu = document.getElementById('project-menu');
  const projectList = document.getElementById('project-list');
  const projectBar = document.getElementById('project-bar');
  const projectThumb = document.getElementById('project-thumb');
  const collapseButton = document.getElementById('toolbar-collapse');
  const explorerButton = document.getElementById('toolbar-explorer');
  const settingsButton = document.getElementById('toolbar-settings');
  const notices = document.getElementById('bf-notices');

  const GLYPH =
    'M20 22H4V20C4 17.2386 6.23858 15 9 15H15C17.7614 15 20 17.2386 20 20V22ZM12 13C8.68629 13 6 10.3137 6 7C6 3.68629 8.68629 1 12 1C15.3137 1 18 3.68629 18 7C18 10.3137 15.3137 13 12 13Z';
  /** Path from extensions/syn3/assets/var-fill.svg — error chip avatar. */
  const VAR_FILL =
    'M21.5 6.5V17.5L12 23L2.5 17.5V6.5L12 1L21.5 6.5ZM12 10C10.8954 10 10 10.8954 10 12C10 13.1046 10.8954 14 12 14C13.1046 14 14 13.1046 14 12C14 10.8954 13.1046 10 12 10Z';
  /** Path from extensions/syn3/assets/bolt.svg — suggestion chip avatar. */
  const BOLT = 'M13 10H20L11 23V14H4L13 1V10Z';
  const ARROW_UP =
    'M12 4.83582L5.79291 11.0429L7.20712 12.4571L12 7.66424L16.7929 12.4571L18.2071 11.0429L12 4.83582ZM12 10.4857L5.79291 16.6928L7.20712 18.107L12 13.3141L16.7929 18.107L18.2071 16.6928L12 10.4857Z';
  const BRANCH = 18;
  const ROW_GAP = 10;
  const STAMP_BLOCK = 12;
  const BODY_GAP = 4;
  const CHANNEL_ITEM = ':scope > .report, :scope > .talk';

  let hasMore = false;
  let loading = false;
  let applying = false;
  let anchored = false;
  let sessionOn = false;
  let page = 'bags';
  let bagsBody = 'boot';
  let showErrors = true;
  let showIdeas = true;
  let sortOldest = false;
  let admins = [];
  let projects = [];
  let activeProfileId = null;
  let activeProjectId = null;
  let pendingProfile = null;
  const opening = new Set();
  const olderReplies = new Set();
  const userClosed = new Set();
  const locks = new Set();
  const loadedThreads = new Set();
  const LOCK_CLOSED =
    'M13 7h.5c.83 0 1.5.67 1.5 1.5v5c0 .83-.67 1.5-1.5 1.5h-8c-.83 0-1.5-.67-1.5-1.5v-5C3.5 7.67 4.17 7 5 7H5.5V5.5C5.5 3.57 7.07 2 9 2s3.5 1.57 3.5 3.5V7zm-5.5 0h4V5.5c0-1.1-.9-2-2-2s-2 .9-2 2V7zM5 8.5v5h8v-5H5z';
  const LOCK_OPEN =
    'M5 7h8.5c.83 0 1.5.67 1.5 1.5v5c0 .83-.67 1.5-1.5 1.5h-8C4.17 15 3.5 14.33 3.5 13.5v-5C3.5 7.67 4.17 7 5 7zm6.5-1.5V7H10V5.5c0-1.1.9-2 2-2s2 .9 2 2V6h1.5V5.5C15.5 3.57 13.93 2 12 2s-3.5 1.57-3.5 3.5zM5 8.5v5h8v-5H5z';
  const NOTICE_MS = 3000;
  const NOTICE_CLOSE =
    'M10.5859 12.0001L2.79297 4.20718L4.20718 2.79297L12.0001 10.5858L19.793 2.79297L21.2072 4.20718L13.4143 12.0001L21.2072 19.7929L19.793 21.2072L12.0001 13.4143L4.20718 21.2072L2.79297 19.7929L10.5859 12.0001Z';
  const NOTICE_EXPAND =
    'M11.9999 13.1714L16.9497 8.22168L18.3639 9.63589L11.9999 15.9999L5.63599 9.63589L7.0502 8.22168L11.9999 13.1714Z';
  const NOTICE_ERROR =
    'M17.5 2.47363L23 11.9999L17.5 21.5262H6.5L1 11.9999L6.5 2.47363H17.5ZM8.63398 8.16979L13.634 16.83L15.366 15.83L10.366 7.16979L8.63398 8.16979Z';
  const NOTICE_WARNING =
    'M12.8659 3.00017L22.3922 19.5002C22.6684 19.9785 22.5045 20.5901 22.0262 20.8662C21.8742 20.954 21.7017 21.0002 21.5262 21.0002H2.47363C1.92135 21.0002 1.47363 20.5525 1.47363 20.0002C1.47363 19.8246 1.51984 19.6522 1.60761 19.5002L11.1339 3.00017C11.41 2.52187 12.0216 2.358 12.4999 2.63414C12.6519 2.72191 12.7782 2.84815 12.8659 3.00017ZM4.20568 19.0002H19.7941L11.9999 5.50017L4.20568 19.0002ZM10.9999 16.0002H12.9999V18.0002H10.9999V16.0002ZM10.9999 9.00017H12.9999V14.0002H10.9999V9.00017Z';
  const NOTICE_INFO =
    'M9.9997 15.1709L19.1921 5.97852L20.6063 7.39273L9.9997 17.9993L3.63574 11.6354L5.04996 10.2212L9.9997 15.1709Z';

  function noticeButton(className, label, pathD) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = className;
    button.title = label;
    button.setAttribute('aria-label', label);
    const icon = svg('0 0 24 24', '14', '14');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', pathD);
    path.setAttribute('fill', 'currentColor');
    icon.append(path);
    button.append(icon);
    return button;
  }

  function noticeIcon(pathD) {
    const icon = document.createElement('span');
    icon.className = 'bf-notice-icon';
    icon.setAttribute('aria-hidden', 'true');
    const image = svg('0 0 24 24', '14', '14');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', pathD);
    path.setAttribute('fill', 'currentColor');
    image.append(path);
    icon.append(image);
    return icon;
  }

  function showNotice(text, tone) {
    const body = String(text || '').trim();
    if (!body || !notices) {
      return;
    }
    const kind = tone === 'info' ? 'info' : tone === 'warning' ? 'warning' : 'error';
    const notice = document.createElement('div');
    notice.className = 'bf-notice is-' + kind;
    notice.setAttribute('role', kind === 'error' ? 'alert' : 'status');
    const row = document.createElement('div');
    row.className = 'bf-notice-row';
    const icon = noticeIcon(
      kind === 'info' ? NOTICE_INFO : kind === 'warning' ? NOTICE_WARNING : NOTICE_ERROR,
    );
    const textEl = document.createElement('div');
    textEl.className = 'bf-notice-text';
    textEl.textContent = body;
    const actions = document.createElement('div');
    actions.className = 'bf-notice-actions';
    const close = noticeButton('bf-notice-close', 'Закрыть', NOTICE_CLOSE);
    actions.append(close);
    row.append(icon, textEl, actions);
    notice.append(row);
    notices.prepend(notice);
    let timer = window.setTimeout(dismiss, NOTICE_MS);
    function dismiss() {
      window.clearTimeout(timer);
      notice.remove();
    }
    close.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      dismiss();
    });
    requestAnimationFrame(() => {
      if (!notice.isConnected) {
        return;
      }
      const clamped = textEl.clientHeight;
      textEl.classList.add('is-measuring');
      const full = textEl.scrollHeight;
      textEl.classList.remove('is-measuring');
      if (full <= clamped + 1) {
        return;
      }
      const expand = noticeButton('bf-notice-expand', 'Развернуть', NOTICE_EXPAND);
      expand.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        if (notice.classList.contains('is-open')) {
          return;
        }
        notice.classList.add('is-open');
        window.clearTimeout(timer);
      });
      actions.insertBefore(expand, close);
    });
  }

  function hideStage() {
    boot.hidden = true;
    auth.hidden = true;
    status.hidden = true;
    listView.hidden = true;
    fixesView.hidden = true;
  }

  function paintToneFilters() {
    filterErrors.setAttribute('aria-pressed', showErrors ? 'true' : 'false');
    filterIdeas.setAttribute('aria-pressed', showIdeas ? 'true' : 'false');
    filterErrors.classList.toggle('is-off', !showErrors);
    filterIdeas.classList.toggle('is-off', !showIdeas);
    filterErrors.title = showErrors ? 'Скрыть ошибки' : 'Показать ошибки';
    filterIdeas.title = showIdeas ? 'Скрыть предложения' : 'Показать предложения';
  }

  function paintSort() {
    sortOrder.setAttribute('aria-pressed', sortOldest ? 'true' : 'false');
    sortOrder.title = sortOldest ? 'Сначала свежие' : 'Сначала старые';
    sortOrder.setAttribute('aria-label', sortOrder.title);
  }

  function applyToneFilter() {
    chips.querySelectorAll(':scope > .report').forEach((article) => {
      if (article.classList.contains('is-skel')) {
        article.hidden = false;
        return;
      }
      if (article.classList.contains('is-idea')) {
        article.hidden = !showIdeas;
        return;
      }
      article.hidden = !showErrors;
    });
    chips.querySelectorAll(':scope > .talk').forEach((row) => {
      row.hidden = false;
    });
    layoutElbows(chips);
    updateBar();
  }

  function channelItem(chip) {
    if (chip.tone === 'talk') {
      return replyElement({
        id: chip.id,
        name: chip.name,
        avatar: chip.avatar,
        text: chip.text,
      });
    }
    return reportElement(chip);
  }

  function paintChrome() {
    chrome.hidden = !sessionOn;
    pageBags.setAttribute('aria-pressed', page === 'bags' ? 'true' : 'false');
    pageFixes.setAttribute('aria-pressed', page === 'fixes' ? 'true' : 'false');
    paintToneFilters();
    paintSort();
    if (!sessionOn) {
      return;
    }
    const onFixes = page === 'fixes';
    fixesView.hidden = !onFixes;
    if (onFixes) {
      status.hidden = true;
      listView.hidden = true;
      return;
    }
    status.hidden = bagsBody !== 'status';
    listView.hidden = bagsBody === 'status';
  }

  function showAuth(error, busy) {
    sessionOn = false;
    hideStage();
    paintChrome();
    auth.hidden = false;
    loginButton.disabled = busy;
    keyInput.disabled = busy;
    loginSpin.hidden = !busy;
    authError.hidden = !error;
    authError.textContent = error || '';
  }

  function showStatus(text, spin) {
    if (spin && !text) {
      showSkeletonList();
      return;
    }
    bagsBody = 'status';
    statusSpin.hidden = !spin;
    statusText.hidden = !text;
    statusText.textContent = text || '';
    hideStage();
    paintChrome();
    if (!sessionOn) {
      status.hidden = false;
    }
  }

  function skeletonBar(className, delay) {
    const bar = document.createElement('span');
    bar.className = 'skel-bar ' + className;
    bar.style.animationDelay = delay + 'ms';
    return bar;
  }

  function skeletonReport(variant, delay) {
    const article = document.createElement('article');
    article.className = 'report is-skel is-' + variant;
    article.setAttribute('aria-hidden', 'true');
    const body = document.createElement('div');
    body.className = 'body';
    const pill = document.createElement('div');
    pill.className = 'pill';
    pill.append(skeletonBar('avatar', delay), skeletonBar('skel-label', delay + 40));
    const follow = document.createElement('div');
    follow.className = 'follow';
    follow.append(
      skeletonBar('skel-line is-full', delay + 70),
      skeletonBar('skel-line is-mid', delay + 140),
    );
    body.append(pill, follow);
    article.append(elbowNode(), body);
    return article;
  }

  function clearSkeletons() {
    chips.querySelectorAll(':scope > .report.is-skel').forEach((node) => node.remove());
  }

  function placeSkeletons() {
    clearSkeletons();
    const fragment = document.createDocumentFragment();
    [
      ['a', 0],
      ['b', 90],
      ['c', 180],
    ].forEach(([variant, delay]) => fragment.append(skeletonReport(variant, delay)));
    const anchor = chips.querySelector(CHANNEL_ITEM);
    if (anchor) {
      chips.insertBefore(fragment, anchor);
    } else {
      chips.append(fragment);
    }
    layoutElbows(chips);
    updateBar();
  }

  function showSkeletonList() {
    bagsBody = 'list';
    hideStage();
    paintChrome();
    if (!sessionOn) {
      listView.hidden = false;
    }
    banner.hidden = true;
    const reports = chips.querySelectorAll(':scope > .report');
    const onlySkeleton =
      reports.length === 3 &&
      Array.from(reports).every((node) => node.classList.contains('is-skel')) &&
      chips.querySelector(':scope > .node') === null;
    if (onlySkeleton) {
      return;
    }
    chips.replaceChildren();
    placeSkeletons();
  }

  function svg(viewBox, width, height) {
    const element = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    element.setAttribute('viewBox', viewBox);
    element.setAttribute('width', width);
    element.setAttribute('height', height);
    element.setAttribute('aria-hidden', 'true');
    return element;
  }

  function plateGlyph(paths, evenodd) {
    const element = svg('0 0 22 22', '22', '22');
    const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    group.setAttribute('transform', 'translate(4 4) scale(0.58333)');
    for (const d of paths) {
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', d);
      path.setAttribute('fill', '#fff');
      if (evenodd) {
        path.setAttribute('fill-rule', 'evenodd');
        path.setAttribute('clip-rule', 'evenodd');
      }
      group.append(path);
    }
    element.append(group);
    return element;
  }

  function personGlyph() {
    return plateGlyph([GLYPH], false);
  }

  function toneGlyph(tone) {
    if (tone === 'idea') {
      return plateGlyph([BOLT], false);
    }
    return plateGlyph([VAR_FILL], true);
  }

  function caretIcon() {
    const element = svg('0 0 28 26', '14', '13');
    const rim = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    rim.setAttribute(
      'd',
      'M 10.00 3.80 L 18.00 3.80 Q 24.40 3.80 21.42 9.47 L 16.98 17.93 Q 14.00 23.60 11.02 17.93 L 6.58 9.47 Q 3.60 3.80 10.00 3.80 Z',
    );
    rim.setAttribute('fill', '#fff');
    const fill = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    fill.setAttribute(
      'd',
      'M 11.12 5.65 L 16.88 5.65 Q 21.49 5.65 19.35 9.73 L 16.14 15.82 Q 14.00 19.90 11.86 15.82 L 8.65 9.73 Q 6.51 5.65 11.12 5.65 Z',
    );
    fill.setAttribute('fill', 'currentColor');
    element.append(rim, fill);
    return element;
  }

  function avatarNode(url, tone) {
    const plate = document.createElement('span');
    plate.className = 'avatar';
    if (url) {
      const image = document.createElement('img');
      image.alt = '';
      image.src = url;
      plate.append(image);
      return plate;
    }
    plate.append(tone === 'error' || tone === 'idea' ? toneGlyph(tone) : personGlyph());
    return plate;
  }

  function appendPillText(pill, chip) {
    const title = document.createElement('span');
    title.className = 'pill-label';
    title.textContent = chip.title;
    pill.append(title);
    const screen = String(chip.screen || '').trim();
    if (screen) {
      const badge = document.createElement('span');
      badge.className = 'pill-screen';
      badge.textContent = screen;
      badge.title = screen;
      pill.append(badge);
    }
    const profileName = String(chip.profileName || '').trim();
    const profileId = String(chip.profileId || '').trim();
    if (profileName && profileId) {
      const badge = document.createElement('span');
      badge.className = 'pill-profile';
      badge.setAttribute('role', 'button');
      badge.textContent = profileName;
      badge.title = profileName;
      pill.append(badge);
    }
    const mail = String(chip.mail || '').trim();
    if (mail) {
      const extra = document.createElement('span');
      extra.className = 'pill-label pill-mail';
      extra.textContent = mail;
      extra.title = mail;
      pill.append(extra);
    }
  }

  function canOpen(chip) {
    return typeof chip.threadId === 'string' && chip.threadId.length > 0 && chip.replyCount > 0;
  }

  function elbowNode() {
    const elbow = document.createElement('div');
    elbow.className = 'elbow';
    elbow.setAttribute('aria-hidden', 'true');
    const stem = document.createElement('span');
    stem.className = 'elbow-stem';
    stem.hidden = true;
    const element = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    element.setAttribute('width', String(BRANCH));
    element.setAttribute('height', '100%');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '1.4');
    path.setAttribute('stroke-linecap', 'butt');
    element.append(path);
    elbow.append(stem, element);
    return elbow;
  }

  function toneColor(node) {
    if (!node) {
      return '#6e6e6e';
    }
    if (node.classList.contains('is-skel')) {
      return '#6e6e6e';
    }
    if (node.classList.contains('is-idea')) {
      return '#37beb0';
    }
    if (node.classList.contains('report') || node.classList.contains('is-error')) {
      return '#f2554a';
    }
    const report = node.closest('.report');
    if (report) {
      return report.classList.contains('is-idea') ? '#37beb0' : '#f2554a';
    }
    return '#6e6e6e';
  }

  function layoutElbows(parent) {
    const nodes = Array.from(parent.children).filter(
      (node) =>
        !node.hidden &&
        (node.classList.contains('report') ||
          node.classList.contains('node') ||
          node.classList.contains('talk')),
    );
    nodes.forEach((node, index) => {
      const gapped = index > 0;
      node.classList.toggle('has-gap', gapped);
      const hasStamp = !!node.querySelector(':scope > .body > .stamp');
      const half = node.classList.contains('report') ? 18 : 11;
      const mid = (gapped ? ROW_GAP : 0) + (hasStamp ? STAMP_BLOCK + BODY_GAP : 0) + half;
      const radius = Math.min(8, Math.max(2, mid - 1));
      const turnY = mid - radius;
      const elbow = node.querySelector(':scope > .elbow');
      if (!elbow) {
        return;
      }
      const path = elbow.querySelector('path');
      if (path) {
        path.setAttribute(
          'd',
          'M1 0 V' +
            turnY +
            ' Q1 ' +
            mid +
            ' ' +
            (1 + radius) +
            ' ' +
            mid +
            ' H' +
            BRANCH,
        );
      }
      const next = nodes[index + 1];
      const color = next ? toneColor(next) : toneColor(node);
      const own = node.classList.contains('node') ? color : toneColor(node);
      elbow.style.color = own;
      const stem = elbow.querySelector('.elbow-stem');
      if (!stem) {
        return;
      }
      if (next) {
        stem.hidden = false;
        stem.style.top = turnY + 'px';
        stem.style.background = toneColor(next);
      } else {
        stem.hidden = true;
      }
    });
  }

  function arrowIcon() {
    const icon = svg('0 0 24 24', '16', '16');
    icon.setAttribute('class', 'load-ico');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', ARROW_UP);
    path.setAttribute('fill', 'currentColor');
    icon.append(path);
    return icon;
  }

  function requestOlder() {
    if (loading || !hasMore) {
      return;
    }
    loading = true;
    ensureChannelLoad();
    placeSkeletons();
    vscode.postMessage({ type: 'loadOlder' });
  }

  function loadNode(onClick) {
    const node = document.createElement('div');
    node.className = 'node is-load';
    node.append(elbowNode());
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'load-chip';
    button.setAttribute('aria-label', 'Подгрузить ещё');
    button.append(arrowIcon());
    button.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (button.disabled) {
        return;
      }
      onClick(button);
    });
    node.append(button);
    return node;
  }

  function ensureChannelLoad() {
    const existing = chips.querySelector(':scope > .node.is-load');
    if (!hasMore || loading) {
      if (existing) {
        existing.remove();
      }
      return;
    }
    if (!existing) {
      chips.prepend(loadNode(() => requestOlder()));
    }
  }

  function quoteNode(text) {
    const wrap = document.createElement('div');
    wrap.className = 'quote-wrap';
    wrap.append(clampButton('quote', text));
    return wrap;
  }

  function clampButton(className, text) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = className;
    button.textContent = text;
    button.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      button.classList.toggle('is-open');
      updateBar();
    });
    return button;
  }

  function reportElement(chip) {
    const article = document.createElement('article');
    article.className = 'report is-' + (chip.tone === 'idea' ? 'idea' : 'error');
    article.dataset.id = chip.id;
    article.hidden = chip.tone === 'idea' ? !showIdeas : !showErrors;
    const pill = document.createElement(canOpen(chip) ? 'button' : 'div');
    pill.className = 'pill';
    if (pill instanceof HTMLButtonElement) {
      pill.type = 'button';
    }
    pill.append(avatarNode('', chip.tone === 'idea' ? 'idea' : 'error'));
    appendPillText(pill, chip);
    const openable = canOpen(chip);
    if (openable) {
      const chevron = document.createElement('span');
      chevron.className = 'chevron is-collapsed';
      chevron.append(caretIcon());
      pill.append(chevron);
    }
    if (openable || pill.querySelector('.pill-profile')) {
      pill.addEventListener('click', (event) => {
        if (event.target instanceof Element && event.target.closest('.pill-profile')) {
          event.preventDefault();
          event.stopPropagation();
          const url = String(chip.profileUrl || '').trim();
          if (!/^https?:\/\//i.test(url)) {
            showNotice('Добавь ссылку на профиль', 'error');
            return;
          }
          vscode.postMessage({ type: 'confirmOpenLinkUrl', url: url });
          return;
        }
        if (openable) {
          toggleThread(article, chip.id);
        }
      });
    }
    const chipRow = document.createElement('div');
    chipRow.className = 'chip-row';
    chipRow.append(pill);
    if (typeof chip.threadId === 'string' && chip.threadId.length > 0) {
      chipRow.append(lockButton(chip.id));
    }
    const body = document.createElement('div');
    body.className = 'body';
    const stampText = formatStamp(chip.timestamp);
    if (stampText) {
      const stamp = document.createElement('div');
      stamp.className = 'stamp';
      stamp.textContent = stampText;
      body.append(stamp);
    }
    body.append(chipRow);
    if (chip.quote) {
      const follow = document.createElement('div');
      follow.className = 'follow';
      follow.append(quoteNode(chip.quote));
      body.append(follow);
    }
    article.append(elbowNode(), body);
    return article;
  }

  function followOf(article, quote) {
    const body = article.querySelector(':scope > .body');
    let follow = body.querySelector(':scope > .follow');
    if (!follow) {
      follow = document.createElement('div');
      follow.className = 'follow';
      if (quote) {
        follow.append(quoteNode(quote));
      }
      body.append(follow);
    }
    return follow;
  }

  function closeThread(article) {
    const id = article.dataset.id;
    if (id) {
      opening.delete(id);
    }
    article.classList.remove('is-open');
    const follow = article.querySelector('.follow');
    const quote = follow ? follow.querySelector('.quote') : null;
    const replies = article.querySelector('.replies');
    if (replies) {
      replies.remove();
    }
    if (follow && !quote) {
      follow.remove();
    } else if (follow) {
      follow.classList.remove('is-open', 'has-replies');
    }
    const chevron = article.querySelector('.chevron');
    if (chevron) {
      chevron.classList.add('is-collapsed');
    }
    updateBar();
    syncCollapse();
  }

  function toggleThread(article, id) {
    if (article.classList.contains('is-locked')) {
      return;
    }
    if (article.classList.contains('is-open') || opening.has(id)) {
      userClosed.add(id);
      closeThread(article);
      return;
    }
    userClosed.delete(id);
    opening.add(id);
    vscode.postMessage({ type: 'openThread', id: id });
  }

  function openAnswered() {
    chips.querySelectorAll(':scope > .report').forEach((article) => {
      const id = article.dataset.id;
      if (!id || !article.querySelector('.chevron')) {
        return;
      }
      if (
        article.classList.contains('is-locked') ||
        article.classList.contains('is-open') ||
        userClosed.has(id) ||
        opening.has(id)
      ) {
        return;
      }
      toggleThread(article, id);
    });
  }

  function replyElement(reply) {
    const row = document.createElement('div');
    row.className = 'talk';
    row.dataset.id = reply.id;
    const main = document.createElement('div');
    main.className = 'talk-main';
    const head = document.createElement('div');
    head.className = 'talk-head';
    head.append(avatarNode(reply.avatar));
    const name = document.createElement('span');
    name.className = 'talk-name';
    name.textContent = reply.name;
    head.append(name);
    main.append(head);
    if (reply.text) {
      main.append(clampButton('talk-text', reply.text));
    }
    row.append(elbowNode(), main);
    return row;
  }

  function threadLoadNode(id) {
    return loadNode((button) => {
      if (olderReplies.has(id)) {
        return;
      }
      olderReplies.add(id);
      const node = button.closest('.node');
      if (node) {
        node.hidden = true;
      }
      const box = node && node.parentElement;
      if (box) {
        layoutElbows(box);
      }
      updateBar();
      vscode.postMessage({ type: 'loadOlderReplies', id: id });
    });
  }

  function paintThread(article, message) {
    const follow = followOf(article, '');
    follow.classList.add('is-open', 'has-replies');
    article.classList.add('is-open');
    const chevron = article.querySelector('.chevron');
    if (chevron) {
      chevron.classList.remove('is-collapsed');
    }
    let box = follow.querySelector('.replies');
    if (!box || message.mode !== 'prepend') {
      if (box) {
        box.remove();
      }
      box = document.createElement('div');
      box.className = 'replies';
      follow.append(box);
    }
    box.hidden = false;
    let more = box.querySelector(':scope > .node.is-load');
    if (message.hasMore) {
      if (!more) {
        more = threadLoadNode(message.id);
        box.prepend(more);
      }
      more.hidden = olderReplies.has(message.id);
    } else if (more) {
      more.remove();
    }
    const incoming = takeReplies(message.replies);
    if (message.mode === 'prepend') {
      const seen = new Set(
        Array.from(box.querySelectorAll('.talk')).map((node) => node.dataset.id),
      );
      const fragment = document.createDocumentFragment();
      incoming.forEach((reply) => {
        if (!seen.has(reply.id)) {
          fragment.append(replyElement(reply));
        }
      });
      const anchor = box.querySelector('.talk');
      if (anchor) {
        box.insertBefore(fragment, anchor);
      } else {
        box.append(fragment);
      }
      layoutElbows(box);
      return;
    }
    incoming.forEach((reply) => box.append(replyElement(reply)));
    layoutElbows(box);
  }

  function formatStamp(iso) {
    if (typeof iso !== 'string' || !iso) {
      return '';
    }
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) {
      return '';
    }
    const pad = (value) => String(value).padStart(2, '0');
    return (
      pad(date.getDate()) +
      '.' +
      pad(date.getMonth() + 1) +
      '.' +
      String(date.getFullYear()).slice(-2) +
      ' ' +
      pad(date.getHours()) +
      ':' +
      pad(date.getMinutes())
    );
  }

  function takeChips(raw) {
    if (!Array.isArray(raw)) {
      return [];
    }
    return raw
      .filter((chip) => {
        if (!chip || typeof chip.id !== 'string' || typeof chip.timestamp !== 'string') {
          return false;
        }
        if (chip.tone === 'talk') {
          return (
            typeof chip.name === 'string' &&
            typeof chip.avatar === 'string' &&
            typeof chip.text === 'string'
          );
        }
        return (
          typeof chip.title === 'string' &&
          typeof chip.screen === 'string' &&
          typeof chip.mail === 'string' &&
          typeof chip.quote === 'string' &&
          (chip.tone === 'error' || chip.tone === 'idea') &&
          typeof chip.threadId === 'string' &&
          typeof chip.replyCount === 'number'
        );
      })
      .map((chip) => ({
        ...chip,
        profileName: typeof chip.profileName === 'string' ? chip.profileName : '',
        profileId: typeof chip.profileId === 'string' ? chip.profileId : '',
        profileUrl: typeof chip.profileUrl === 'string' ? chip.profileUrl : '',
        name: typeof chip.name === 'string' ? chip.name : '',
        avatar: typeof chip.avatar === 'string' ? chip.avatar : '',
        text: typeof chip.text === 'string' ? chip.text : '',
      }));
  }

  function takeReplies(raw) {
    if (!Array.isArray(raw)) {
      return [];
    }
    return raw.filter(
      (reply) =>
        reply &&
        typeof reply.id === 'string' &&
        typeof reply.name === 'string' &&
        typeof reply.avatar === 'string' &&
        typeof reply.text === 'string',
    );
  }

  function keepScroll(mutate) {
    applying = true;
    const previous = list.scrollHeight;
    const top = list.scrollTop;
    mutate();
    list.scrollTop = top + (list.scrollHeight - previous);
    applying = false;
  }

  function scrollToBottom() {
    applying = true;
    list.scrollTop = list.scrollHeight;
    applying = false;
    anchored = true;
  }

  function showChips(message) {
    bagsBody = 'list';
    banner.hidden = true;
    hasMore = message.hasMore === true;
    loading = false;
    const incoming = takeChips(message.chips);
    if (message.mode === 'prepend') {
      keepScroll(() => {
        clearSkeletons();
        const fragment = document.createDocumentFragment();
        incoming.forEach((chip) => fragment.appendChild(channelItem(chip)));
        const anchor = chips.querySelector(CHANNEL_ITEM);
        if (anchor) {
          chips.insertBefore(fragment, anchor);
        } else {
          chips.append(fragment);
        }
        ensureChannelLoad();
        applyToneFilter();
      });
    } else {
      anchored = false;
      opening.clear();
      olderReplies.clear();
      userClosed.clear();
      chips.replaceChildren();
      const fragment = document.createDocumentFragment();
      incoming.forEach((chip) => fragment.appendChild(channelItem(chip)));
      chips.append(fragment);
      ensureChannelLoad();
      applyToneFilter();
      requestAnimationFrame(() => {
        scrollToBottom();
        updateBar();
      });
    }
    applyLocks();
    hideStage();
    paintChrome();
    updateBar();
    openAnswered();
    syncCollapse();
  }

  function showThread(message) {
    loadedThreads.add(message.id);
    opening.delete(message.id);
    olderReplies.delete(message.id);
    const article = chips.querySelector('.report[data-id="' + cssEscape(message.id) + '"]');
    if (!article || userClosed.has(message.id) || article.classList.contains('is-locked')) {
      return;
    }
    if (message.mode === 'prepend') {
      keepScroll(() => paintThread(article, message));
    } else {
      paintThread(article, message);
    }
    updateBar();
    syncCollapse();
  }

  function cssEscape(value) {
    if (window.CSS && typeof window.CSS.escape === 'function') {
      return window.CSS.escape(value);
    }
    return value.replace(/[^a-zA-Z0-9_-]/g, '\\$&');
  }

  function showBanner(text) {
    loading = false;
    clearSkeletons();
    if (!sessionOn) {
      showStatus(text, false);
      return;
    }
    ensureChannelLoad();
    layoutElbows(chips);
    banner.hidden = !text;
    banner.textContent = text || '';
    updateBar();
  }

  function syncTail() {
    const tail = Math.round(window.innerHeight / 2) + 'px';
    if (chips.style.getPropertyValue('--chips-tail') === tail) {
      return;
    }
    const stick = anchored;
    chips.style.setProperty('--chips-tail', tail);
    if (stick) {
      list.scrollTop = list.scrollHeight;
    }
  }

  function updateBar() {
    syncTail();
    const overflow = list.scrollHeight - list.clientHeight;
    if (overflow <= 1) {
      bar.hidden = true;
      return;
    }
    bar.hidden = false;
    const paint = () => {
      const track = bar.clientHeight;
      if (track === 0) {
        return;
      }
      const thumbHeight = Math.max(16, (list.clientHeight / list.scrollHeight) * track);
      const maxTop = Math.max(0, track - thumbHeight);
      const top = (list.scrollTop / overflow) * maxTop;
      thumb.style.height = thumbHeight + 'px';
      thumb.style.transform = 'translateY(' + top + 'px)';
    };
    if (bar.clientHeight === 0) {
      requestAnimationFrame(paint);
      return;
    }
    paint();
  }

  function lockIcon(closed) {
    const element = svg('0 0 18 18', '14', '14');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', closed ? LOCK_CLOSED : LOCK_OPEN);
    path.setAttribute('fill', 'currentColor');
    element.append(path);
    return element;
  }

  function lockButton(id) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'history-btn lock-btn';
    button.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      vscode.postMessage({ type: 'toggleLock', id: id });
    });
    return button;
  }

  function applyLocks() {
    chips.querySelectorAll(':scope > .report').forEach((article) => {
      const id = article.dataset.id;
      const locked = !!(id && locks.has(id));
      article.classList.toggle('is-locked', locked);
      const button = article.querySelector('.lock-btn');
      if (!button) {
        return;
      }
      button.setAttribute('aria-pressed', locked ? 'true' : 'false');
      button.title = locked ? 'Снять замок' : 'Замок';
      button.setAttribute('aria-label', button.title);
      button.replaceChildren(lockIcon(locked));
    });
  }

  function syncCollapse() {
    const articles = Array.from(chips.querySelectorAll(':scope > .report')).filter(
      (article) => article.querySelector('.lock-btn') && !article.classList.contains('is-locked'),
    );
    const anyOpen = articles.some(
      (article) => article.classList.contains('is-open') || opening.has(article.dataset.id || ''),
    );
    collapseButton.classList.toggle('is-expanded', !anyOpen);
    collapseButton.title = anyOpen ? 'Свернуть все группы' : 'Развернуть загруженные группы';
    collapseButton.setAttribute('aria-label', collapseButton.title);
  }

  function applyFonts(fonts) {
    if (!fonts) {
      return;
    }
    document.documentElement.style.setProperty('--bf-page', String(fonts.fontPage));
    document.documentElement.style.setProperty('--bf-chip', String(fonts.fontChip));
    document.documentElement.style.setProperty('--bf-quote', String(fonts.fontQuote));
    document.documentElement.style.setProperty('--bf-scale', String(fonts.fontScale));
    fontGrow.disabled = typeof fonts.fontQuote === 'number' && fonts.fontQuote >= 1.999;
    fontShrink.disabled = typeof fonts.fontQuote === 'number' && fonts.fontQuote <= 0.601;
  }

  function updateOverlay(scroll, overlay, overlayThumb) {
    const overflow = scroll.scrollHeight - scroll.clientHeight;
    if (overflow <= 1) {
      overlay.hidden = true;
      return;
    }
    overlay.hidden = false;
    const track = overlay.clientHeight;
    if (track === 0) {
      return;
    }
    const thumbHeight = Math.max(16, (scroll.clientHeight / scroll.scrollHeight) * track);
    const maxTop = Math.max(0, track - thumbHeight);
    const top = (scroll.scrollTop / overflow) * maxTop;
    overlayThumb.style.height = thumbHeight + 'px';
    overlayThumb.style.transform = 'translateY(' + top + 'px)';
  }

  function closeMenus() {
    pendingProfile = null;
    profileMenu.hidden = true;
    projectMenu.hidden = true;
    profileButton.setAttribute('aria-expanded', 'false');
    projectButton.setAttribute('aria-expanded', 'false');
    renderProfiles();
  }

  function renderProfiles() {
    profileList.replaceChildren();
    admins.forEach((admin) => {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'bf-row' + (admin.idProfile === activeProfileId ? ' is-active' : '');
      row.textContent = admin.nickname || 'Профиль ' + admin.idProfile;
      row.addEventListener('click', (event) => {
        event.stopPropagation();
        if (admin.idProfile === activeProfileId) {
          closeMenus();
          return;
        }
        pendingProfile = admin.idProfile;
        renderProfiles();
        const input = profileList.querySelector('.bf-key-input');
        if (input) {
          input.focus();
        }
      });
      profileList.append(row);
      if (pendingProfile === admin.idProfile) {
        profileList.append(keyBox(admin));
      }
    });
    updateOverlay(profileList, profileBar, profileThumb);
  }

  function keyBox(admin) {
    const box = document.createElement('div');
    box.className = 'bf-key';
    const input = document.createElement('input');
    input.className = 'bf-key-input';
    input.type = 'text';
    input.spellcheck = false;
    input.autocomplete = 'off';
    input.placeholder = 'public KEY';
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        pendingProfile = null;
        renderProfiles();
        return;
      }
      if (event.key !== 'Enter' || input.disabled) {
        return;
      }
      const key = input.value.trim();
      if (!key) {
        showKeyError('Неверный public KEY supabase');
        return;
      }
      input.disabled = true;
      vscode.postMessage({ type: 'submitProfileKey', idProfile: admin.idProfile, key: key });
    });
    input.addEventListener('click', (event) => event.stopPropagation());
    const error = document.createElement('p');
    error.className = 'error bf-key-error';
    error.hidden = true;
    box.append(input, error);
    return box;
  }

  function showKeyError(text) {
    const input = profileList.querySelector('.bf-key-input');
    const error = profileList.querySelector('.bf-key-error');
    if (input) {
      input.disabled = false;
    }
    if (error) {
      error.hidden = !text;
      error.textContent = text || '';
    }
  }

  function renderProjects() {
    projectList.replaceChildren();
    projects.forEach((project) => {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'bf-row' + (project.id === activeProjectId ? ' is-active' : '');
      row.textContent = project.title || 'Проект ' + project.id;
      row.addEventListener('click', (event) => {
        event.stopPropagation();
        closeMenus();
        if (project.id !== activeProjectId) {
          vscode.postMessage({ type: 'selectProject', id: project.id });
        }
      });
      projectList.append(row);
    });
    updateOverlay(projectList, projectBar, projectThumb);
  }

  function showShell(message) {
    sessionOn = true;
    admins = Array.isArray(message.admins) ? message.admins : [];
    projects = Array.isArray(message.projects) ? message.projects : [];
    activeProfileId = typeof message.activeProfileId === 'number' ? message.activeProfileId : null;
    activeProjectId = typeof message.activeProjectId === 'number' ? message.activeProjectId : null;
    pendingProfile = null;
    locks.clear();
    if (Array.isArray(message.locks)) {
      message.locks.forEach((id) => {
        if (typeof id === 'string' && id) {
          locks.add(id);
        }
      });
    }
    loadedThreads.clear();
    if (Array.isArray(message.loadedThreadIds)) {
      message.loadedThreadIds.forEach((id) => {
        if (typeof id === 'string' && id) {
          loadedThreads.add(id);
        }
      });
    }
    sortOldest = message.sortOldest === true;
    showErrors = message.showErrors !== false;
    showIdeas = message.showIdeas !== false;
    applyFonts(message.fonts);
    renderProfiles();
    renderProjects();
    applyLocks();
    closeMenus();
    paintChrome();
    syncCollapse();
  }

  loginButton.addEventListener('click', () => {
    if (loginButton.disabled) {
      return;
    }
    const key = keyInput.value.trim();
    if (!key) {
      showAuth('Неверный public KEY supabase', false);
      return;
    }
    showAuth('', true);
    vscode.postMessage({ type: 'login', key: key });
  });

  keyInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      loginButton.click();
    }
  });

  profileButton.addEventListener('click', (event) => {
    event.stopPropagation();
    const willOpen = profileMenu.hidden;
    projectMenu.hidden = true;
    projectButton.setAttribute('aria-expanded', 'false');
    if (!willOpen) {
      pendingProfile = null;
      renderProfiles();
    }
    profileMenu.hidden = !willOpen;
    profileButton.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    if (willOpen) {
      updateOverlay(profileList, profileBar, profileThumb);
    }
  });

  projectButton.addEventListener('click', (event) => {
    event.stopPropagation();
    const willOpen = projectMenu.hidden;
    pendingProfile = null;
    profileMenu.hidden = true;
    profileButton.setAttribute('aria-expanded', 'false');
    renderProfiles();
    projectMenu.hidden = !willOpen;
    projectButton.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    if (willOpen) {
      updateOverlay(projectList, projectBar, projectThumb);
    }
  });

  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Node)) {
      return;
    }
    if (!profileDrop.contains(target)) {
      if (!profileMenu.hidden) {
        pendingProfile = null;
        profileMenu.hidden = true;
        profileButton.setAttribute('aria-expanded', 'false');
        renderProfiles();
      }
    }
    if (!projectDrop.contains(target)) {
      projectMenu.hidden = true;
      projectButton.setAttribute('aria-expanded', 'false');
    }
  });

  pageBags.addEventListener('click', () => {
    page = 'bags';
    paintChrome();
    updateBar();
  });

  pageFixes.addEventListener('click', () => {
    page = 'fixes';
    paintChrome();
  });

  filterErrors.addEventListener('click', () => {
    showErrors = !showErrors;
    paintToneFilters();
    vscode.postMessage({ type: 'toggleFilter', kind: 'errors' });
  });

  filterIdeas.addEventListener('click', () => {
    showIdeas = !showIdeas;
    paintToneFilters();
    vscode.postMessage({ type: 'toggleFilter', kind: 'ideas' });
  });

  sortOrder.addEventListener('click', () => {
    sortOldest = !sortOldest;
    paintSort();
    vscode.postMessage({ type: 'toggleSort' });
  });

  fontGrow.addEventListener('click', () => {
    if (!fontGrow.disabled) {
      vscode.postMessage({ type: 'stepQuote', delta: 0.05 });
    }
  });

  fontShrink.addEventListener('click', () => {
    if (!fontShrink.disabled) {
      vscode.postMessage({ type: 'stepQuote', delta: -0.05 });
    }
  });

  collapseButton.addEventListener('click', () => {
    const articles = Array.from(chips.querySelectorAll(':scope > .report')).filter(
      (article) => article.querySelector('.lock-btn') && !article.classList.contains('is-locked'),
    );
    const anyOpen = articles.some(
      (article) => article.classList.contains('is-open') || opening.has(article.dataset.id || ''),
    );
    if (anyOpen) {
      articles.forEach((article) => {
        const id = article.dataset.id;
        if (id && (article.classList.contains('is-open') || opening.has(id))) {
          userClosed.add(id);
          closeThread(article);
        }
      });
      syncCollapse();
      return;
    }
    articles.forEach((article) => {
      const id = article.dataset.id;
      if (id && loadedThreads.has(id) && !article.classList.contains('is-open') && !opening.has(id)) {
        userClosed.delete(id);
        opening.add(id);
        vscode.postMessage({ type: 'openThread', id: id });
      }
    });
  });

  explorerButton.addEventListener('click', () => {
    vscode.postMessage({ type: 'toggleExplorer' });
  });

  settingsButton.addEventListener('click', () => {
    vscode.postMessage({ type: 'openSettings' });
  });

  profileList.addEventListener('scroll', () => updateOverlay(profileList, profileBar, profileThumb));
  projectList.addEventListener('scroll', () => updateOverlay(projectList, projectBar, projectThumb));

  list.addEventListener('scroll', () => {
    updateBar();
    if (applying || loading || !hasMore || !anchored) {
      return;
    }
    if (list.scrollHeight <= list.clientHeight) {
      return;
    }
    if (list.scrollTop <= 12) {
      requestOlder();
    }
  });

  window.addEventListener('resize', updateBar);

  window.addEventListener('message', (event) => {
    const message = event.data;
    if (!message || typeof message.type !== 'string') {
      return;
    }
    if (message.type === 'auth') {
      showAuth(typeof message.error === 'string' ? message.error : '', message.busy === true);
      return;
    }
    if (message.type === 'shell') {
      showShell(message);
      return;
    }
    if (message.type === 'fonts') {
      applyFonts(message.fonts);
      return;
    }
    if (message.type === 'locks') {
      locks.clear();
      if (Array.isArray(message.locks)) {
        message.locks.forEach((id) => {
          if (typeof id === 'string' && id) {
            locks.add(id);
          }
        });
      }
      applyLocks();
      chips.querySelectorAll(':scope > .report.is-locked.is-open').forEach((article) => {
        closeThread(article);
      });
      openAnswered();
      syncCollapse();
      return;
    }
    if (message.type === 'profileKey') {
      showKeyError(typeof message.error === 'string' ? message.error : '');
      return;
    }
    if (message.type === 'status') {
      showStatus(typeof message.text === 'string' ? message.text : '', message.spin === true);
      return;
    }
    if (message.type === 'chips') {
      showChips(message);
      return;
    }
    if (message.type === 'thread' && typeof message.id === 'string') {
      showThread(message);
      return;
    }
    if (message.type === 'threadIdle' && typeof message.id === 'string') {
      opening.delete(message.id);
      olderReplies.delete(message.id);
      const article = chips.querySelector('.report[data-id="' + cssEscape(message.id) + '"]');
      const more = article ? article.querySelector('.replies > .node.is-load') : null;
      if (more) {
        more.hidden = false;
        const button = more.querySelector('.load-chip');
        if (button) {
          button.disabled = false;
        }
        if (more.parentElement) {
          layoutElbows(more.parentElement);
        }
        updateBar();
      }
      return;
    }
    if (message.type === 'banner') {
      showBanner(typeof message.text === 'string' ? message.text : '');
      return;
    }
    if (message.type === 'idle') {
      loading = false;
      clearSkeletons();
      if (!listView.hidden) {
        ensureChannelLoad();
        layoutElbows(chips);
        updateBar();
      }
    }
  });

  vscode.postMessage({ type: 'ready' });
})();
