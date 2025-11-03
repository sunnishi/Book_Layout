// Simple in-browser editor for building multi-page EPUB content

const state = {
  pages: [],
  active: 0,
};

const $ = (s) => document.querySelector(s);
const pageList = $('#pageList');
const pageTitle = $('#pageTitle');
const pageLead = $('#pageLead');
const pageImage = $('#pageImage');
const imagePreview = $('#imagePreview');
const previewImg = $('#previewImg');
const previewMarkers = $('#previewMarkers');
const stepsList = $('#stepsList');
const pageTip = $('#pageTip');
const pageKeywords = $('#pageKeywords');
let bookCSS = '';
const previewFrame = document.getElementById('previewFrame');

// Helpers
function uid() {
  return Math.random().toString(36).slice(2, 9);
}

function createEmptyPage(i = 1) {
  return {
    id: uid(),
    title: `レッスン ${String(i).padStart(2, '0')} タイトル`,
    lead: 'ここにリード文を入力',
    image: null, // File
    imageURL: '',
    markers: [], // {x:%, y:%, text: ''}
    tip: 'ここにヒントを入力',
    keywords: 'キーワード1, キーワード2',
  };
}

function ensureAtLeastOnePage() {
  if (state.pages.length === 0) {
    state.pages.push(createEmptyPage(1));
    state.active = 0;
  }
}

function renderPageList() {
  pageList.innerHTML = '';
  state.pages.forEach((p, idx) => {
    const el = document.createElement('div');
    el.className = 'page-item' + (idx === state.active ? ' active' : '');
    el.innerHTML = `<div>${p.title}</div><small>#${idx + 1}</small>`;
    el.onclick = () => { state.active = idx; bindEditor(); };
    pageList.appendChild(el);
  });
}

function bindEditor() {
  const p = state.pages[state.active];
  if (!p) return;
  pageTitle.value = p.title;
  pageLead.value = p.lead;
  pageTip.value = p.tip;
  pageKeywords.value = p.keywords;

  if (p.imageURL) {
    previewImg.src = p.imageURL;
    previewImg.style.display = 'block';
  } else {
    previewImg.removeAttribute('src');
    previewImg.style.display = 'none';
  }

  renderMarkers();
  renderSteps();
  renderPreviewDocument();
  renderPageList();
}

function renderMarkers() {
  const p = state.pages[state.active];
  previewMarkers.innerHTML = '';
  p.markers.forEach((m, i) => {
    const li = document.createElement('li');
    li.style.left = m.x + '%';
    li.style.top = m.y + '%';
    li.innerHTML = `<span>${i + 1}</span>`;
    previewMarkers.appendChild(li);
  });
}

function renderSteps() {
  const p = state.pages[state.active];
  stepsList.innerHTML = '';
  p.markers.forEach((m, i) => {
    const li = document.createElement('li');
    li.innerHTML = `<div><strong>${i + 1}</strong> <input type="text" placeholder="手順の説明" value="${m.text || ''}" /></div>`;
    const input = li.querySelector('input');
    input.oninput = (e) => { m.text = e.target.value; renderPreviewDocument(); };
    stepsList.appendChild(li);
  });
}

function clickOnImage(e) {
  const rect = previewImg.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * 100;
  const y = ((e.clientY - rect.top) / rect.height) * 100;
  const p = state.pages[state.active];
  p.markers.push({ x: +x.toFixed(2), y: +y.toFixed(2), text: '' });
  renderMarkers();
  renderSteps();
  renderPreviewDocument();
}

function sanitizeFilename(name) {
  return name.replace(/[^\w.\-]/g, '_');
}

// Generate files
function generateIndexXHTML() {
  const sections = state.pages.map((p, idx) => {
    const id = `lesson-${String(idx + 1).padStart(2, '0')}`;
    const steps = p.markers.map((m, i) => `\n        <li><span class="badge">${i + 1}</span> ${escapeHTML(m.text || '')}</li>`).join('');
    const markers = p.markers.map((m, i) => `\n          <li style="--x:${m.x}%; --y:${m.y}%"><span>${i + 1}</span></li>`).join('');
    const keywords = p.keywords.split(',').map(s => s.trim()).filter(Boolean).map(s => `\n        <li>${escapeHTML(s)}</li>`).join('');
    const imgName = p.image ? sanitizeFilename(p.image.name) : 'sample-01.svg';
    return `\n  <section class="lesson pagebreak" id="${id}" epub:type="chapter">\n    <h2>${escapeHTML(p.title)}</h2>\n    <p class="lead">${escapeHTML(p.lead)}</p>\n    <aside class="tip keep" epub:type="sidebar">\n      <p class="tip-title">使いこなしのヒント</p>\n      <p>${escapeHTML(p.tip)}</p>\n    </aside>\n    <div class="figure-steps keep">\n      <figure>\n        <img src="images/${imgName}" alt="" />\n        <ol class="markers" aria-hidden="true">${markers}\n        </ol>\n        <figcaption>${escapeHTML(p.title)} の図解</figcaption>\n      </figure>\n      <ol class="steps">${steps}\n      </ol>\n    </div>\n    <aside class="keyword keep">\n      <p class="keyword-title">キーワード</p>\n      <ul>${keywords}\n      </ul>\n    </aside>\n  </section>`;
  }).join('\n');

  return `<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="ja">\n<head>\n  <meta charset="utf-8" />\n  <meta name="viewport" content="width=device-width, initial-scale=1" />\n  <title>画像処理の本（テンプレート）</title>\n  <link rel="stylesheet" href="styles/book.css" />\n</head>\n<body>\n  <section class="frontmatter keep">\n    <h1>画像処理の本（テンプレート）</h1>\n    <p class="subtitle">Kindle向けリフローEPUB3テンプレート</p>\n  </section>\n${sections}\n</body>\n</html>`;
}

function generateNavXHTML() {
  const items = state.pages.map((p, idx) => {
    const id = `lesson-${String(idx + 1).padStart(2, '0')}`;
    return `\n      <li><a href="index.xhtml#${id}">${escapeHTML(p.title)}</a></li>`;
  }).join('\n');
  return `<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="ja">\n<head><meta charset="utf-8"/><title>目次</title></head>\n<body>\n  <nav epub:type="toc" id="toc">\n    <h2>目次</h2>\n    <ol>${items}\n    </ol>\n  </nav>\n</body>\n</html>`;
}

function generateOPF() {
  const now = new Date().toISOString().replace(/\..+/, 'Z');
  const imageItems = state.pages.filter(p => !!p.image).map((p, idx) => {
    const name = sanitizeFilename(p.image.name);
    const type = p.image.type || 'image/jpeg';
    return `\n    <item id="img${idx + 1}" href="images/${name}" media-type="${type}"/>`;
  }).join('');
  return `<?xml version="1.0" encoding="utf-8"?>\n<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="pub-id" xml:lang="ja">\n  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">\n    <dc:identifier id="pub-id">urn:uuid:${crypto.randomUUID()}</dc:identifier>\n    <dc:title>画像処理の本（テンプレート）</dc:title>\n    <dc:language>ja</dc:language>\n    <meta property="dcterms:modified">${now}</meta>\n  </metadata>\n  <manifest>\n    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>\n    <item id="index" href="index.xhtml" media-type="application/xhtml+xml"/>\n    <item id="css" href="styles/book.css" media-type="text/css"/>${imageItems}\n  </manifest>\n  <spine>\n    <itemref idref="index"/>\n  </spine>\n</package>`;
}

function escapeHTML(s) {
  return s.replace(/[&<>\"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;'}[c]));
}

function downloadText(filename, text) {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function downloadImagesIndividually() {
  // Users need to save to OEBPS/images/ manually
  state.pages.forEach((p) => {
    if (!p.image) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(p.image);
    a.download = sanitizeFilename(p.image.name);
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
}

// Live preview (render with book.css classes)
function generatePreviewHTML() {
  // Same as index.xhtml but CSSをインライン化し、画像はobjectURLを使う
  const sections = state.pages.map((p, idx) => {
    const id = `lesson-${String(idx + 1).padStart(2, '0')}`;
    const steps = p.markers.map((m, i) => `\n        <li><span class="badge">${i + 1}</span> ${escapeHTML(m.text || '')}</li>`).join('');
    const markers = p.markers.map((m, i) => `\n          <li style="--x:${m.x}%; --y:${m.y}%"><span>${i + 1}</span></li>`).join('');
    const keywords = p.keywords.split(',').map(s => s.trim()).filter(Boolean).map(s => `\n        <li>${escapeHTML(s)}</li>`).join('');
    const imgSrc = p.imageURL || '';
    const imgTag = imgSrc ? `<img src="${imgSrc}" alt="" />` : `<div style="height:240px;border:1px solid #ddd;display:flex;align-items:center;justify-content:center;color:#999">画像未選択</div>`;
    return `\n  <section class="lesson pagebreak" id="${id}" epub:type="chapter">\n    <h2>${escapeHTML(p.title)}</h2>\n    <p class="lead">${escapeHTML(p.lead)}</p>\n    <aside class="tip keep" epub:type="sidebar">\n      <p class="tip-title">使いこなしのヒント</p>\n      <p>${escapeHTML(p.tip)}</p>\n    </aside>\n    <div class="figure-steps keep">\n      <figure>\n        ${imgTag}\n        <ol class="markers" aria-hidden="true">${markers}\n        </ol>\n        <figcaption>${escapeHTML(p.title)} の図解</figcaption>\n      </figure>\n      <ol class="steps">${steps}\n      </ol>\n    </div>\n    <aside class="keyword keep">\n      <p class="keyword-title">キーワード</p>\n      <ul>${keywords}\n      </ul>\n    </aside>\n  </section>`;
  }).join('\n');

  return `<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml" lang="ja">\n<head>\n  <meta charset="utf-8" />\n  <meta name="viewport" content="width=device-width, initial-scale=1" />\n  <title>プレビュー</title>\n  <style>${bookCSS}</style>\n</head>\n<body>\n  <section class="frontmatter keep">\n    <h1>プレビュー</h1>\n    <p class="subtitle">下は生成される本文の見え方です。</p>\n  </section>\n${sections}\n</body>\n</html>`;
}

function renderPreviewDocument() {
  const html = generatePreviewHTML();
  previewFrame.srcdoc = html;
}

// Event bindings
$('#addPage').onclick = () => {
  state.pages.push(createEmptyPage(state.pages.length + 1));
  state.active = state.pages.length - 1;
  bindEditor();
};

$('#dupPage').onclick = () => {
  const p = state.pages[state.active];
  if (!p) return;
  const cp = structuredClone({ ...p, id: uid() });
  // image cannot be cloned (File); keep preview URL but not File
  cp.image = p.image; // acceptable in same session
  cp.imageURL = p.imageURL;
  state.pages.splice(state.active + 1, 0, cp);
  state.active += 1;
  bindEditor();
};

$('#delPage').onclick = () => {
  if (state.pages.length <= 1) return;
  state.pages.splice(state.active, 1);
  state.active = Math.max(0, state.active - 1);
  bindEditor();
};

pageTitle.oninput = (e) => { state.pages[state.active].title = e.target.value; renderPageList(); renderPreviewDocument(); };
pageLead.oninput = (e) => { state.pages[state.active].lead = e.target.value; renderPreviewDocument(); };
pageTip.oninput = (e) => { state.pages[state.active].tip = e.target.value; renderPreviewDocument(); };
pageKeywords.oninput = (e) => { state.pages[state.active].keywords = e.target.value; renderPreviewDocument(); };

pageImage.onchange = (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const p = state.pages[state.active];
  p.image = file;
  p.imageURL = URL.createObjectURL(file);
  previewImg.src = p.imageURL;
  previewImg.style.display = 'block';
  renderPreviewDocument();
};

previewImg.addEventListener('click', (e) => {
  if (!state.pages[state.active].imageURL) return;
  clickOnImage(e);
});

$('#removeLastMarker').onclick = () => {
  const p = state.pages[state.active];
  p.markers.pop();
  renderMarkers();
  renderSteps();
  renderPreviewDocument();
};

$('#clearMarkers').onclick = () => {
  const p = state.pages[state.active];
  p.markers = [];
  renderMarkers();
  renderSteps();
  renderPreviewDocument();
};

$('#downloadIndex').onclick = () => downloadText('index.xhtml', generateIndexXHTML());
$('#downloadNav').onclick = () => downloadText('nav.xhtml', generateNavXHTML());
$('#downloadOPF').onclick = () => downloadText('content.opf', generateOPF());
$('#downloadCSS').onclick = () => {
  // minimal fetch from existing file if served; otherwise embed known CSS (duplicated minimal)
  const css = `"use strict";`;
  fetch('../OEBPS/styles/book.css').then(r => r.text()).then(t => downloadText('book.css', t)).catch(() => {
    const fallback = `:root{--accent:#0b66c3;--accent-2:#e91e63;--tip-bg:#f2f8ff;--tip-border:#cfe4ff;--keyword-bg:#eef8ea;--keyword-border:#bfe1b3;--text:#222;}html,body{margin:0;padding:0}body{color:var(--text);font-family:-apple-system,BlinkMacSystemFont,"Hiragino Sans","Noto Sans CJK JP","Noto Sans JP","Yu Gothic",Meiryo,sans-serif;line-height:1.8;-webkit-text-size-adjust:100%;word-break:break-word}h1,h2,h3{line-height:1.3}h1{font-size:1.8rem;margin:1.2rem 0 .6rem}h2{font-size:1.4rem;margin:1.2rem 0 .6rem;color:var(--accent)}.lead{margin-top:.2rem}.subtitle{opacity:.85}.small{font-size:.85rem;opacity:.9}.keep{break-inside:avoid}.pagebreak{break-before:page;page-break-before:always}.tip,.keyword{border-left:.28rem solid var(--tip-border);background:var(--tip-bg);padding:.8rem .9rem;margin:1rem 0;border-radius:.25rem}.tip-title{margin:0 0 .3rem;font-weight:700}.keyword{background:var(--keyword-bg);border-color:var(--keyword-border)}.keyword-title{margin:0 0 .3rem;font-weight:700}.figure-steps figure{margin:.8rem 0;position:relative}.figure-steps img{max-width:100%;height:auto;display:block;border:1px solid #ddd}.figure-steps{position:relative}.markers{list-style:none;padding:0;margin:0}.markers li{position:absolute;left:var(--x);top:var(--y);transform:translate(-50%,-50%)}.markers li span{display:inline-block;min-width:1.6rem;height:1.6rem;padding:.1rem .3rem;border-radius:999px;background:var(--accent-2);color:#fff;font-weight:700;text-align:center;box-shadow:0 1px 2px rgba(0,0,0,.2);font-size:.95rem;line-height:1.6rem}.steps{counter-reset:step;margin:.6rem 0 0;padding-left:0}.steps li{list-style:none;margin:.35rem 0}.badge{display:inline-block;min-width:1.3rem;height:1.3rem;line-height:1.3rem;text-align:center;border-radius:999px;color:#fff;background:var(--accent-2);font-weight:700;margin-right:.4rem;font-size:.85rem}img{image-rendering:auto}a{color:var(--accent);text-decoration:none}`;
    downloadText('book.css', fallback);
  });
};
$('#downloadImages').onclick = downloadImagesIndividually;

// init
ensureAtLeastOnePage();
// Load book.css for preview (fallback to minimal if not available)
fetch('../OEBPS/styles/book.css').then(r => r.text()).then(t => { bookCSS = t; bindEditor(); }).catch(() => {
  bookCSS = `:root{--accent:#0b66c3;--accent-2:#e91e63;--tip-bg:#f2f8ff;--tip-border:#cfe4ff;--keyword-bg:#eef8ea;--keyword-border:#bfe1b3;--text:#222;}html,body{margin:0;padding:0}body{color:var(--text);font-family:-apple-system,BlinkMacSystemFont,\"Hiragino Sans\",\"Noto Sans CJK JP\",\"Noto Sans JP\",\"Yu Gothic\",Meiryo,sans-serif;line-height:1.8;-webkit-text-size-adjust:100%;word-break:break-word}h1,h2,h3{line-height:1.3}h1{font-size:1.8rem;margin:1.2rem 0 .6rem}h2{font-size:1.4rem;margin:1.2rem 0 .6rem;color:var(--accent)}.lead{margin-top:.2rem}.subtitle{opacity:.85}.small{font-size:.85rem;opacity:.9}.keep{break-inside:avoid}.pagebreak{break-before:page;page-break-before:always}.tip,.keyword{border-left:.28rem solid var(--tip-border);background:var(--tip-bg);padding:.8rem .9rem;margin:1rem 0;border-radius:.25rem}.tip-title{margin:0 0 .3rem;font-weight:700}.keyword{background:var(--keyword-bg);border-color:var(--keyword-border)}.keyword-title{margin:0 0 .3rem;font-weight:700}.figure-steps figure{margin:.8rem 0;position:relative}.figure-steps img{max-width:100%;height:auto;display:block;border:1px solid #ddd}.figure-steps{position:relative}.markers{list-style:none;padding:0;margin:0}.markers li{position:absolute;left:var(--x);top:var(--y);transform:translate(-50%,-50%)}.markers li span{display:inline-block;min-width:1.6rem;height:1.6rem;padding:.1rem .3rem;border-radius:999px;background:var(--accent-2);color:#fff;font-weight:700;text-align:center;box-shadow:0 1px 2px rgba(0,0,0,.2);font-size:.95rem;line-height:1.6rem}.steps{counter-reset:step;margin:.6rem 0 0;padding-left:0}.steps li{list-style:none;margin:.35rem 0}.badge{display:inline-block;min-width:1.3rem;height:1.3rem;line-height:1.3rem;text-align:center;border-radius:999px;color:#fff;background:var(--accent-2);font-weight:700;margin-right:.4rem;font-size:.85rem}img{image-rendering:auto}a{color:var(--accent);text-decoration:none}`;
  bindEditor();
});
