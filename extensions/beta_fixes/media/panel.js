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

  const GLYPH =
    'M20 22H4V20C4 17.2386 6.23858 15 9 15H15C17.7614 15 20 17.2386 20 20V22ZM12 13C8.68629 13 6 10.3137 6 7C6 3.68629 8.68629 1 12 1C15.3137 1 18 3.68629 18 7C18 10.3137 15.3137 13 12 13Z';
  const ARROW_UP =
    'M12 4.83582L5.79291 11.0429L7.20712 12.4571L12 7.66424L16.7929 12.4571L18.2071 11.0429L12 4.83582ZM12 10.4857L5.79291 16.6928L7.20712 18.107L12 13.3141L16.7929 18.107L18.2071 16.6928L12 10.4857Z';
  const BRANCH = 18;
  const ROW_GAP = 10;
  const STAMP_BLOCK = 12;
  const BODY_GAP = 4;

  let hasMore = false;
  let loading = false;
  let applying = false;
  let anchored = false;
  const opening = new Set();
  const olderReplies = new Set();

  function hideAll() {
    boot.hidden = true;
    auth.hidden = true;
    status.hidden = true;
    listView.hidden = true;
  }

  function showAuth(error, busy) {
    hideAll();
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
    hideAll();
    status.hidden = false;
    statusSpin.hidden = !spin;
    statusText.hidden = !text;
    statusText.textContent = text || '';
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
    const anchor = chips.querySelector(':scope > .report');
    if (anchor) {
      chips.insertBefore(fragment, anchor);
    } else {
      chips.append(fragment);
    }
    layoutElbows(chips);
    updateBar();
  }

  function showSkeletonList() {
    hideAll();
    listView.hidden = false;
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

  function personGlyph() {
    const element = svg('0 0 22 22', '22', '22');
    const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    group.setAttribute('transform', 'translate(4 4) scale(0.58333)');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', GLYPH);
    path.setAttribute('fill', '#fff');
    group.append(path);
    element.append(group);
    return element;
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

  function avatarNode(url) {
    const plate = document.createElement('span');
    plate.className = 'avatar';
    if (url) {
      const image = document.createElement('img');
      image.alt = '';
      image.src = url;
      plate.append(image);
      return plate;
    }
    plate.append(personGlyph());
    return plate;
  }

  function pillLabel(chip) {
    const parts = [chip.title];
    if (chip.screen) {
      parts.push(chip.screen);
    }
    if (chip.mail) {
      parts.push(chip.mail);
    }
    return parts.join(' | ');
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
    const pill = document.createElement(canOpen(chip) ? 'button' : 'div');
    pill.className = 'pill';
    if (pill instanceof HTMLButtonElement) {
      pill.type = 'button';
    }
    pill.append(avatarNode(''));
    const label = document.createElement('span');
    label.className = 'pill-label';
    label.textContent = pillLabel(chip);
    pill.append(label);
    if (canOpen(chip)) {
      const chevron = document.createElement('span');
      chevron.className = 'chevron is-collapsed';
      chevron.append(caretIcon());
      pill.append(chevron);
      pill.addEventListener('click', () => toggleThread(article, chip.id));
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
    body.append(pill);
    if (chip.quote) {
      const follow = document.createElement('div');
      follow.className = 'follow';
      follow.append(clampButton('quote', chip.quote));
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
        follow.append(clampButton('quote', quote));
      }
      body.append(follow);
    }
    return follow;
  }

  function closeThread(article) {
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
  }

  function toggleThread(article, id) {
    if (article.classList.contains('is-open')) {
      closeThread(article);
      return;
    }
    if (opening.has(id)) {
      return;
    }
    opening.add(id);
    vscode.postMessage({ type: 'openThread', id: id });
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
    return raw.filter(
      (chip) =>
        chip &&
        typeof chip.id === 'string' &&
        typeof chip.title === 'string' &&
        typeof chip.screen === 'string' &&
        typeof chip.mail === 'string' &&
        typeof chip.quote === 'string' &&
        (chip.tone === 'error' || chip.tone === 'idea') &&
        typeof chip.threadId === 'string' &&
        typeof chip.replyCount === 'number' &&
        typeof chip.timestamp === 'string',
    );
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
    hideAll();
    listView.hidden = false;
    banner.hidden = true;
    hasMore = message.hasMore === true;
    loading = false;
    const incoming = takeChips(message.chips);
    if (message.mode === 'prepend') {
      keepScroll(() => {
        clearSkeletons();
        const fragment = document.createDocumentFragment();
        incoming.forEach((chip) => fragment.appendChild(reportElement(chip)));
        const anchor = chips.querySelector(':scope > .report');
        if (anchor) {
          chips.insertBefore(fragment, anchor);
        } else {
          chips.append(fragment);
        }
        ensureChannelLoad();
        layoutElbows(chips);
      });
    } else {
      anchored = false;
      opening.clear();
      olderReplies.clear();
      chips.replaceChildren();
      const fragment = document.createDocumentFragment();
      incoming.forEach((chip) => fragment.appendChild(reportElement(chip)));
      chips.append(fragment);
      ensureChannelLoad();
      layoutElbows(chips);
      requestAnimationFrame(() => {
        scrollToBottom();
        updateBar();
      });
    }
    updateBar();
  }

  function showThread(message) {
    opening.delete(message.id);
    olderReplies.delete(message.id);
    const article = chips.querySelector('.report[data-id="' + cssEscape(message.id) + '"]');
    if (!article) {
      return;
    }
    if (message.mode === 'prepend') {
      keepScroll(() => paintThread(article, message));
    } else {
      paintThread(article, message);
    }
    updateBar();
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
    if (listView.hidden) {
      showStatus(text, false);
      return;
    }
    ensureChannelLoad();
    layoutElbows(chips);
    banner.hidden = !text;
    banner.textContent = text || '';
  }

  function updateBar() {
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
