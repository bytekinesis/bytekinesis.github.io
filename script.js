// News feed (data lives in posts.json)
const ALL = "ทั้งหมด";
const stateEl = document.getElementById("state");
const leadEl = document.getElementById("lead");
const gridEl = document.getElementById("grid");
const filtersEl = document.getElementById("filters");

let posts = [];
let active = ALL;

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

const fmtDate = iso =>
  new Date(iso + "T00:00:00").toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" });

// Posts without a url are plain text, never dead links.
function titleNode(post, tag) {
  const heading = el(tag);
  heading.append(post.url ? el("a", { href: post.url, target: "_blank", rel: "noopener" }, post.title) : post.title);
  return heading;
}

function metaNode(post) {
  const items = [el("span", { className: "pill" }, post.category)];
  if (post.source) items.push(el("span", { className: "src" }, post.source));
  items.push(el("time", { className: "when", dateTime: post.date }, fmtDate(post.date)));
  return el("div", { className: "meta" }, ...items);
}

// The infographic carries the post's text, so its alt text is the post title.
function shotNode(post, { eager = false } = {}) {
  const img = el("img", { src: post.image, width: 900, height: 1125, alt: "อินโฟกราฟิก: " + post.title });
  if (eager) { img.fetchPriority = "high"; } else { img.loading = "lazy"; }
  return el("span", { className: "shot" }, img);
}

function showMessage(title, detail, retry) {
  leadEl.hidden = gridEl.hidden = true;
  stateEl.hidden = false;
  stateEl.replaceChildren(el("strong", {}, title), detail);
  if (retry) stateEl.append(el("br"), el("button", { type: "button", onclick: load }, "โหลดใหม่"));
}

function card(post, i) {
  const style = `--i:${i}`;
  if (post.image) {
    const props = { className: "card rise", style };
    const wrap = post.url
      ? el("a", { ...props, href: post.url, target: "_blank", rel: "noopener", title: post.title })
      : el("article", props);
    wrap.append(shotNode(post), metaNode(post));
    return wrap;
  }
  const art = el("article", { className: "card text rise", style }, metaNode(post), titleNode(post, "h3"));
  if (post.summary) art.append(el("p", {}, post.summary));
  return art;
}

function render() {
  const list = posts.filter(p => active === ALL || p.category === active);
  if (!list.length) {
    showMessage("ยังไม่มีข่าวในหมวดนี้", "เลือกหมวดอื่น หรือกลับไปดูทั้งหมด");
    return;
  }
  stateEl.hidden = true;

  const [first, ...rest] = list;
  const text = el("div", { className: "lead-text rise", style: "--i:1" },
    metaNode(first), titleNode(first, "h2"), el("p", {}, first.summary || ""));
  const shot = first.image
    ? el("div", { className: "rise", style: "--i:0" }, shotNode(first, { eager: true }))
    : null;
  leadEl.replaceChildren(...(shot ? [shot, text] : [text]));
  leadEl.hidden = false;

  gridEl.replaceChildren(...rest.map((p, i) => card(p, i + 2)));
  gridEl.hidden = !rest.length;
}

function renderFilters() {
  const cats = [ALL, ...new Set(posts.map(p => p.category))];
  filtersEl.hidden = cats.length <= 2; // one category: a filter would do nothing
  filtersEl.replaceChildren(...cats.map(c =>
    el("button", {
      type: "button",
      textContent: c,
      onclick: () => { active = c; renderFilters(); render(); }
    })
  ));
  [...filtersEl.children].forEach(b => b.setAttribute("aria-pressed", String(b.textContent === active)));
}

function load() {
  stateEl.hidden = false;
  stateEl.textContent = "กำลังโหลดข่าว...";
  fetch("posts.json")
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(data => {
      posts = data.sort((a, b) => b.date.localeCompare(a.date));
      if (!posts.length) {
        showMessage("ยังไม่มีข่าว", "เพิ่มข่าวชิ้นแรกในไฟล์ posts.json แล้วข่าวจะแสดงที่นี่");
        return;
      }
      renderFilters();
      render();
    })
    .catch(() => showMessage("โหลดข่าวไม่สำเร็จ", "ตรวจการเชื่อมต่ออินเทอร์เน็ต แล้วลองอีกครั้ง", true));
}

load();

// Header and footer social links (edit site.json; entries with an empty url stay hidden)
const ICONS = {
  Facebook: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 22v-8.2h2.8l.5-3.3h-3.3V8.4c0-.95.4-1.7 1.8-1.7h1.6V3.8c-.3 0-1.3-.1-2.4-.1-2.5 0-4.1 1.5-4.1 4.2v2.6H7.5v3.3h2.9V22h3.1z"/></svg>',
  Instagram: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M7.5 2h9A5.5 5.5 0 0 1 22 7.5v9a5.5 5.5 0 0 1-5.5 5.5h-9A5.5 5.5 0 0 1 2 16.5v-9A5.5 5.5 0 0 1 7.5 2zm0 2A3.5 3.5 0 0 0 4 7.5v9A3.5 3.5 0 0 0 7.5 20h9a3.5 3.5 0 0 0 3.5-3.5v-9A3.5 3.5 0 0 0 16.5 4h-9zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm5.2-3.3a1.1 1.1 0 1 1 0 2.2 1.1 1.1 0 0 1 0-2.2z"/></svg>',
  X: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>',
  TikTok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5 2.6 2.6 0 0 1-2.6-2.6 2.6 2.6 0 0 1 3.37-2.48V9.66a5.7 5.7 0 0 0-.78-.05A5.69 5.69 0 0 0 4.1 15.3a5.69 5.69 0 0 0 5.76 5.7 5.69 5.69 0 0 0 5.69-5.7V9.1a7.35 7.35 0 0 0 4.3 1.38V7.4a4.3 4.3 0 0 1-3.25-1.58z"/></svg>'
};

function socialItem(s, labeled) {
  const link = el("a", { href: s.url, target: "_blank", rel: "noopener me" });
  link.innerHTML = ICONS[s.name] || "";
  if (labeled) link.append(s.name);
  else link.setAttribute("aria-label", s.name);
  return el("li", {}, link);
}

fetch("site.json")
  .then(r => (r.ok ? r.json() : { socials: [] }))
  .then(({ socials = [] }) => {
    const live = socials.filter(s => typeof s.url === "string" && s.url.startsWith("https://"));
    if (!live.length) return; // no real links yet: show nothing rather than dead icons
    document.getElementById("header-socials").replaceChildren(...live.map(s => socialItem(s, false)));
    document.getElementById("footer-socials").replaceChildren(...live.map(s => socialItem(s, true)));
    for (const id of ["header-socials", "follow", "nav-follow"]) document.getElementById(id).hidden = false;
  })
  .catch(() => {});
