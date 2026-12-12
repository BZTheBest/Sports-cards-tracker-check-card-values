const STORAGE_KEY = "cardinal-tracker-v1";
const countryNames = {
  US: "United States",
  CA: "Canada",
  GB: "United Kingdom",
  AU: "Australia"
};
const starterCards = [
  { id: "wemby", name: "Victor Wembanyama", set: "2023 Prizm Silver · #136 · PSA 10", sport: "Basketball", value: 348, change: 12.4, status: "collection", signal: "high", sales: { US: [302, 318, 325, 331, 340, 348], CA: [315, 322, 337] }, listing: { price: 329, type: "Buy it now", source: "eBay" }, art: 1 },
  { id: "mahomes", name: "Patrick Mahomes II", set: "2017 Donruss Optic Holo · PSA 9", sport: "Football", value: 685, change: 6.8, status: "collection", signal: "", sales: { US: [640, 652, 671, 685], CA: [630, 651, 670] }, listing: { price: 619, type: "Auction", source: "eBay" }, art: 2 },
  { id: "ohtani", name: "Shohei Ohtani", set: "2018 Topps Update US1 · PSA 10", sport: "Baseball", value: 425, change: -3.2, status: "watchlist", signal: "low", sales: { US: [461, 449, 438, 425], GB: [430, 444, 455] }, listing: { price: 399, type: "Buy it now", source: "Fanatics" }, art: 3 },
  { id: "messi", name: "Lionel Messi", set: "2004 Mega Cracks #71 · PSA 7", sport: "Soccer", value: 1850, change: 4.1, status: "watchlist", signal: "", sales: { US: [1760, 1800, 1830, 1850], GB: [1690, 1720, 1755, 1800] }, listing: { price: 1725, type: "Auction", source: "eBay" }, art: 4 },
  { id: "jordan", name: "Michael Jordan", set: "1986 Fleer #57 · BGS 8.5", sport: "Basketball", value: 2380, change: 1.7, status: "collection", signal: "", sales: { US: [2290, 2320, 2350, 2380], CA: [2250, 2340, 2400] }, listing: { price: 2299, type: "Buy it now", source: "eBay" }, art: 5 },
  { id: "judge", name: "Aaron Judge", set: "2017 Topps Chrome Update · PSA 10", sport: "Baseball", value: 145, change: -1.4, status: "watchlist", signal: "", sales: { US: [142, 145, 148, 153], AU: [149, 152, 160] }, listing: { price: 129, type: "Auction", source: "Fanatics" }, art: 6 },
  { id: "curry", name: "Stephen Curry", set: "2009 Topps #321 · PSA 9", sport: "Basketball", value: 395, change: 2.2, status: "collection", signal: "", sales: { US: [371, 380, 389, 395], CA: [366, 385, 400] }, listing: { price: 375, type: "Buy it now", source: "eBay" }, art: 1 },
  { id: "caleb", name: "Caleb Williams", set: "2024 Prizm Silver · #339 · PSA 10", sport: "Football", value: 210, change: 8.5, status: "watchlist", signal: "", sales: { US: [175, 188, 198, 210], GB: [168, 189, 201] }, listing: { price: 189, type: "Auction", source: "eBay" }, art: 2 },
  { id: "ronaldo", name: "Cristiano Ronaldo", set: "2002 Panini Sports Mega Craques · PSA 8", sport: "Soccer", value: 920, change: -2.1, status: "collection", signal: "", sales: { US: [901, 915, 920], GB: [885, 899, 915, 920] }, listing: { price: 879, type: "Buy it now", source: "Fanatics" }, art: 4 }
];

const starterSets = [
  { title: "2025 Topps Chrome Basketball", note: "Basketball · Topps", date: "Dec 18, 2026", mark: "T" },
  { title: "2026 Panini Prizm Football", note: "Football · Panini", date: "Jan 8, 2027", mark: "P" },
  { title: "2027 Topps Series 1", note: "Baseball · Topps", date: "Feb 12, 2027", mark: "T" }
];

function normalizeSales(sales = {}) {
  const normalized = {};
  for (const [country, history] of Object.entries(sales)) {
    if (!Array.isArray(history)) continue;
    normalized[country] = history.map((sale, index) => {
      if (typeof sale === "number") {
        const ageInDays = (history.length - index) * 55;
        return { price: sale, date: new Date(Date.now() - ageInDays * 86400000).toISOString().slice(0, 10), source: "Sample feed" };
      }
      return sale;
    });
  }
  return normalized;
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && Array.isArray(saved.cards)) return {
      ...saved,
      country: saved.country || "US",
      dealThreshold: Number(saved.dealThreshold) || 10,
      cards: saved.cards.map(card => ({ ...card, sales: normalizeSales(card.sales) }))
    };
  } catch (error) {
    console.warn("Could not load saved collection.", error);
  }
  return { cards: starterCards.map(card => ({ ...card, sales: normalizeSales(card.sales) })), country: "US", alerts: [], dealThreshold: 10 };
}

const state = loadState();
state.alerts ||= [];
let currentFilter = "all";
let currentSport = "All sports";
let currentView = "overview";
let sortDescending = true;
let scanImageUrl = "";
let currentSaleCardId = null;

const $ = selector => document.querySelector(selector);
const escapeHTML = value => String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
const currency = value => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);
const regionName = () => countryNames[state.country] || state.country;
const localDateString = (date = new Date()) => new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const relevantSales = card => (card.sales?.[state.country] || []).filter(sale => {
  const soldAt = Date.parse(`${sale.date}T12:00:00`);
  return Number.isFinite(soldAt) && soldAt <= Date.now() && soldAt >= Date.now() - 365 * 86400000 && Number(sale.price) > 0;
});
const qualifies = card => relevantSales(card).length >= 3;
const listingMatches = card => card.listing && Number(card.listing.price) <= Number(card.value) * (1 - state.dealThreshold / 100);

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.error("Could not save your collection.", error);
    toast("Your changes couldn't be saved in this browser.");
  }
}

function updateCounts() {
  const owned = state.cards.filter(card => card.status === "collection");
  const watching = state.cards.filter(card => card.status === "watchlist");
  $("#collection-count").textContent = owned.length;
  $("#watchlist-count").textContent = watching.length;
  $("#alert-count").textContent = state.alerts.length;
  $("#tracking-count").textContent = state.cards.length;
  $("#owned-count").textContent = `${owned.length} owned`;
  $("#watch-count").textContent = `${watching.length} watched`;
  $("#collection-value").textContent = currency(owned.reduce((total, card) => total + Number(card.value || 0), 0));
  $("#collection-change").textContent = `+$${Math.round(owned.reduce((total, card) => total + Number(card.value || 0) * Number(card.change || 0) / 100, 0)).toLocaleString()}`;
  $("#high-count").textContent = state.cards.filter(card => card.status === "collection" && card.signal === "high" && qualifies(card)).length;
  $("#low-count").textContent = state.cards.filter(card => card.status === "watchlist" && card.signal === "low" && qualifies(card)).length;
  $("#sidebar-country").textContent = regionName();
  $("#qualifier-text").textContent = `Based on ${regionName()} sales`;
  $("#deal-preference").textContent = `Deal alerts: ${state.dealThreshold}% off`;
}

function cardSignal(card) {
  if (!qualifies(card)) return "";
  if (card.signal === "high" && card.status === "collection") return "high";
  if (card.signal === "low" && card.status === "watchlist") return "low";
  return "";
}

function cardMarkup(card, index) {
  const signal = cardSignal(card);
  const sales = relevantSales(card).length;
  const changeClass = Number(card.change) >= 0 ? "change-up" : "change-down";
  const changePrefix = Number(card.change) >= 0 ? "+" : "";
  const tag = signal === "high" ? '<span class="card-ribbon ribbon-high">↗ 52-WEEK HIGH</span>' : signal === "low" ? '<span class="card-ribbon ribbon-low">↘ 52-WEEK LOW</span>' : !qualifies(card) ? '<span class="card-ribbon ribbon-new">BUILDING HISTORY</span>' : "";
  const statusText = card.status === "collection" ? "In collection" : "Want-it list";
  const dealMet = listingMatches(card);
  const saleText = sales >= 3 ? `${sales} local sales` : `${sales}/3 local sales`;
  return `<article class="card-tile" data-card-id="${escapeHTML(card.id)}">
    <div class="card-art art-${((Number(card.art) + index) % 6) + 1}">${tag}<button class="card-menu" data-action="record-sale" data-id="${escapeHTML(card.id)}" aria-label="Record a sale for ${escapeHTML(card.name)}">＋</button><span class="art-initial">${escapeHTML(card.name.split(/\s+/).map(part => part[0]).slice(0, 2).join(""))}</span></div>
    <div class="card-details"><div class="card-sport">${escapeHTML(card.sport)}</div><h3 title="${escapeHTML(card.name)}">${escapeHTML(card.name)}</h3><div class="card-set">${escapeHTML(card.set)}</div>
      <div class="card-value-row"><div><div class="value-label">Market value</div><div class="card-value">${currency(card.value)}</div></div><div style="text-align:right"><div class="value-label">30-day</div><span class="value-change ${changeClass}">${changePrefix}${Number(card.change || 0).toFixed(1)}%</span></div>
      <svg class="sparkline ${Number(card.change) < 0 ? "down" : ""}" viewBox="0 0 66 24" aria-label="Sample price trend"><polyline points="${Number(card.change) < 0 ? "1,5 12,8 22,7 33,14 44,12 55,18 65,20" : "1,20 12,15 22,17 33,10 44,13 55,5 65,7"}"/></svg></div>
    </div>
    <div class="card-meter"></div><div class="card-meta"><span class="sales-meta"><span class="mini-check">${qualifies(card) ? "✓" : "○"}</span>${saleText}</span><button class="track-pill" data-action="toggle-status" data-id="${escapeHTML(card.id)}" aria-label="Move ${escapeHTML(card.name)} between collection and watchlist">${statusText} ↔</button></div>
    <div class="marketplace-row"><span>${escapeHTML(card.listing?.source || "No listing")} · ${escapeHTML(card.listing?.type || "—")}</span><strong>${card.listing ? currency(card.listing.price) : "—"} ${dealMet ? '<span class="buy-tag">DEAL</span>' : ""}</strong><button class="record-sale-button" data-action="record-sale" data-id="${escapeHTML(card.id)}">+ Sale</button></div>
  </article>`;
}

function visibleCards() {
  const query = $("#search-input").value.trim().toLowerCase();
  return state.cards.filter(card => {
    const matchesStatus = currentFilter === "all" || card.status === currentFilter;
    const matchesSport = currentSport === "All sports" || card.sport === currentSport;
    const matchesQuery = !query || `${card.name} ${card.set} ${card.sport}`.toLowerCase().includes(query);
    const matchesView = currentView !== "collection" && currentView !== "watchlist" || card.status === currentView;
    return matchesStatus && matchesSport && matchesQuery && matchesView;
  }).sort((a, b) => sortDescending ? Number(b.value) - Number(a.value) : Number(a.value) - Number(b.value));
}

function renderCards() {
  const cards = visibleCards();
  $("#cards-grid").innerHTML = cards.map(cardMarkup).join("");
  $("#visible-count").textContent = cards.length;
  $("#cards-grid").classList.toggle("hidden", cards.length === 0);
  $("#empty-state").classList.toggle("hidden", cards.length !== 0);
  const names = { overview: "Cards on your radar", collection: "Your collection", watchlist: "Your want-it watchlist", alerts: "Cards on your radar" };
  $("#cards-heading").innerHTML = `${names[currentView] || names.overview} <span class="heading-count" id="visible-count">${cards.length}</span>`;
  const descriptions = {
    overview: "Your collection and watchlist, all in one place.",
    collection: "Cards you own, with potential 52-week high alerts.",
    watchlist: "Cards you want to buy, with 52-week low signals."
  };
  $("#cards-description").textContent = descriptions[currentView] || descriptions.overview;
}

function renderAlerts() {
  const defaults = [
    { type: "high", title: "Victor Wembanyama · 52-week high", detail: "2023 Prizm Silver · 6 sample US sales", price: "$348", time: "Today · sample alert" },
    { type: "low", title: "Shohei Ohtani · 52-week low", detail: "2018 Topps Update · watchlist buying signal", price: "$425", time: "Yesterday · sample alert" },
    { type: "info", title: "2025 Topps Chrome Basketball", detail: "New set release added to your set watch", price: "Dec 18", time: "This week · sample alert" }
  ];
  const alerts = [...state.alerts.map(item => ({ ...item, time: "Just now" })), ...defaults].slice(0, 4);
  $("#recent-alerts").innerHTML = alerts.map(alert => `<div class="alert-item"><span class="alert-icon ${escapeHTML(alert.type)}">${alert.type === "low" ? "↘" : alert.type === "high" ? "↗" : "✳"}</span><div class="alert-copy"><strong>${escapeHTML(alert.title)}</strong><small>${escapeHTML(alert.detail)} · ${escapeHTML(alert.time)}</small></div><span class="alert-price">${escapeHTML(alert.price)}</span></div>`).join("");
}

function renderSets() {
  $("#sets-list").innerHTML = starterSets.map(set => `<div class="set-item"><div class="set-art">${escapeHTML(set.mark)}</div><div class="set-info"><strong>${escapeHTML(set.title)}</strong><small>${escapeHTML(set.note)}</small></div><span class="set-release">${escapeHTML(set.date)}</span></div>`).join("");
}

function render() {
  updateCounts();
  renderCards();
  renderAlerts();
  renderSets();
}

function toast(message) {
  const item = document.createElement("div");
  item.className = "toast";
  item.textContent = message;
  $("#toast-region").append(item);
  window.setTimeout(() => item.remove(), 3600);
}

function addAlert(card, type, value) {
  const title = `${card.name} · 52-week ${type === "high" ? "high" : "low"}`;
  const alert = { type, title, detail: `${card.set} · ${type === "low" ? "watchlist buying signal" : "collection value alert"}`, price: currency(value) };
  state.alerts.unshift(alert);
  persist();
  render();
  const message = type === "low" ? `${card.name} is at a 52-week low (${currency(value)}).` : `${card.name} reached a 52-week high (${currency(value)}).`;
  toast(message);
  if ("Notification" in window && Notification.permission === "granted") new Notification("Cardinal price alert", { body: message });
}

function openModal({ scan = false } = {}) {
  $("#card-form").reset();
  $("#card-modal").classList.remove("hidden");
  $("#scan-preview").classList.toggle("hidden", !scanImageUrl);
  if (scan && !scanImageUrl) $("#camera-input").click();
  $("#card-form").elements.namedItem("name").focus();
}

function closeModal() {
  $("#card-modal").classList.add("hidden");
}

function openSaleModal(card) {
  currentSaleCardId = card.id;
  $("#sale-form").reset();
  $("#sale-card-name").textContent = `${card.name} · ${card.set}`;
  $("#sale-region").value = regionName();
  const dateInput = $("#sale-form").elements.namedItem("date");
  dateInput.value = localDateString();
  dateInput.max = localDateString();
  dateInput.min = localDateString(new Date(Date.now() - 365 * 86400000));
  $("#sale-modal").classList.remove("hidden");
  $("#sale-form").elements.namedItem("price").focus();
}

function closeSaleModal() {
  $("#sale-modal").classList.add("hidden");
  currentSaleCardId = null;
}

function setView(view) {
  currentView = view;
  currentFilter = "all";
  document.querySelectorAll(".nav-link").forEach(button => button.classList.toggle("active", button.dataset.view === view));
  document.querySelectorAll(".filter-tab").forEach(tab => tab.classList.toggle("active", tab.dataset.filter === "all"));
  $("#breadcrumb-current").textContent = view === "overview" ? "Overview" : view === "collection" ? "My collection" : view === "watchlist" ? "Watchlist" : "Price alerts";
  $("#page-title").innerHTML = view === "collection" ? 'What you own,<br /><span>all in one place.</span>' : view === "watchlist" ? 'Your next great find,<br /><span>starts here.</span>' : view === "alerts" ? 'The moments that<br /><span>matter.</span>' : 'Your collection,<br /><span>at a glance.</span>';
  $("#page-subtitle").textContent = view === "watchlist" ? "Your want-it list, with signals when prices hit a 52-week low." : view === "collection" ? "Keep an eye on value and catch a new 52-week high." : view === "alerts" ? "Price milestones and hobby updates worth knowing about." : "A smarter way to know what your cards are worth.";
  if (view === "alerts") {
    currentFilter = "all";
    document.querySelectorAll(".filter-tab").forEach(tab => tab.classList.toggle("active", tab.dataset.filter === "all"));
  }
  renderCards();
}

document.querySelectorAll(".nav-link").forEach(button => button.addEventListener("click", () => setView(button.dataset.view)));
document.querySelectorAll(".sport-link").forEach(button => button.addEventListener("click", () => {
  currentSport = button.dataset.sport;
  document.querySelectorAll(".sport-link").forEach(item => item.classList.toggle("selected", item === button));
  renderCards();
}));
document.querySelectorAll(".filter-tab").forEach(button => button.addEventListener("click", () => {
  currentFilter = button.dataset.filter;
  document.querySelectorAll(".filter-tab").forEach(item => item.classList.toggle("active", item === button));
  renderCards();
}));
document.querySelectorAll("[data-close-modal]").forEach(button => button.addEventListener("click", closeModal));
$("#top-add").addEventListener("click", () => openModal());
$("#empty-add").addEventListener("click", () => openModal());
$("#scan-button").addEventListener("click", () => openModal({ scan: true }));
$("#search-input").addEventListener("input", renderCards);
$("#sort-button").addEventListener("click", () => {
  sortDescending = !sortDescending;
  $("#sort-button").innerHTML = `⇅ <span>${sortDescending ? "Value ↓" : "Value ↑"}</span><span class="chevron">⌄</span>`;
  renderCards();
});
$("#dismiss-banner").addEventListener("click", () => $(".demo-banner").remove());
$("#edit-country").addEventListener("click", () => {
  const choice = window.prompt("Choose sales region: US, CA, GB, or AU", state.country);
  if (!choice) return;
  const country = choice.trim().toUpperCase();
  if (!countryNames[country]) {
    toast("Choose US, CA, GB, or AU.");
    return;
  }
  state.country = country;
  persist();
  render();
});
$("#deal-preference").addEventListener("click", () => {
  const choice = window.prompt("Notify me when a listing is at least what percent below market value? (1–90)", String(state.dealThreshold));
  if (choice === null) return;
  const threshold = Number(choice);
  if (!Number.isInteger(threshold) || threshold < 1 || threshold > 90) {
    toast("Enter a whole-number discount between 1 and 90.");
    return;
  }
  state.dealThreshold = threshold;
  persist();
  render();
  toast(`Deal preference set to ${threshold}% below market value.`);
});
document.querySelectorAll("[data-go]").forEach(button => button.addEventListener("click", () => setView(button.dataset.go)));
document.addEventListener("click", event => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const card = state.cards.find(item => item.id === button.dataset.id);
  if (!card) return;
  if (button.dataset.action === "record-sale") {
    openSaleModal(card);
  } else if (button.dataset.action === "toggle-status") {
    card.status = card.status === "collection" ? "watchlist" : "collection";
    card.signal = "";
    persist();
    render();
    toast(`${card.name} moved to your ${card.status === "collection" ? "collection" : "want-it watchlist"}.`);
  }
});
$("#card-form").addEventListener("submit", event => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const name = String(form.get("name")).trim();
  const value = Number(form.get("value"));
  if (!name || !Number.isFinite(value) || value < 0) {
    toast("Enter a card name and a valid estimated value.");
    return;
  }
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const card = {
    id,
    name,
    set: `${String(form.get("set")).trim()}${form.get("grade") ? ` · ${String(form.get("grade")).trim()}` : ""}`,
    sport: String(form.get("sport")),
    value,
    change: 0,
    status: String(form.get("status")),
    signal: "",
    sales: { [state.country]: [] },
    listing: null,
    art: state.cards.length % 6 + 1
  };
  state.cards.unshift(card);
  persist();
  closeModal();
  render();
  toast(`${name} added to your ${card.status === "collection" ? "collection" : "want-it watchlist"}.`);
  if (scanImageUrl) URL.revokeObjectURL(scanImageUrl);
  scanImageUrl = "";
  $("#camera-input").value = "";
  $("#scan-preview").classList.add("hidden");
});
$("#sale-form").addEventListener("submit", event => {
  event.preventDefault();
  const card = state.cards.find(item => item.id === currentSaleCardId);
  if (!card) {
    toast("That card could not be found. Close this form and try again.");
    closeSaleModal();
    return;
  }
  const form = new FormData(event.currentTarget);
  const price = Number(form.get("price"));
  const date = String(form.get("date"));
  const soldAt = Date.parse(`${date}T12:00:00`);
  const today = localDateString();
  const earliestDate = localDateString(new Date(Date.now() - 365 * 86400000));
  if (!Number.isFinite(price) || price <= 0 || !Number.isFinite(soldAt) || date > today || date < earliestDate) {
    toast("Enter a valid sale price and a sale date within the last 52 weeks.");
    return;
  }
  const previousSales = relevantSales(card);
  const previousHigh = Math.max(...previousSales.map(sale => Number(sale.price)), 0);
  const previousLow = previousSales.length ? Math.min(...previousSales.map(sale => Number(sale.price))) : Infinity;
  const previousValue = Number(card.value) || price;
  card.sales ||= {};
  card.sales[state.country] ||= [];
  card.sales[state.country].push({ price, date, source: String(form.get("source")) });
  card.value = price;
  card.change = previousValue ? ((price - previousValue) / previousValue) * 100 : 0;
  const sales = relevantSales(card);
  let signalType = "";
  if (sales.length >= 3 && card.status === "collection" && price > previousHigh) signalType = "high";
  if (sales.length >= 3 && card.status === "watchlist" && price < previousLow) signalType = "low";
  card.signal = sales.length < 3 ? "" : card.status === "collection" && price >= Math.max(...sales.map(sale => Number(sale.price))) ? "high" : card.status === "watchlist" && price <= Math.min(...sales.map(sale => Number(sale.price))) ? "low" : "";
  closeSaleModal();
  if (signalType) addAlert(card, signalType, price);
  else {
    persist();
    render();
    toast(sales.length < 3 ? `Sale saved. ${3 - sales.length} more comparable sale${3 - sales.length === 2 ? "s" : ""} needed for alerts.` : "Sale saved to the 52-week price history.");
  }
});
document.querySelectorAll("[data-close-sale]").forEach(button => button.addEventListener("click", closeSaleModal));
$("#camera-input").addEventListener("change", event => {
  const file = event.target.files?.[0];
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    toast("Choose an image file to scan.");
    return;
  }
  if (scanImageUrl) URL.revokeObjectURL(scanImageUrl);
  scanImageUrl = URL.createObjectURL(file);
  $("#scan-image").src = scanImageUrl;
  $("#scan-preview").classList.remove("hidden");
  $("#card-modal").classList.remove("hidden");
});
$("#remove-scan").addEventListener("click", () => {
  if (scanImageUrl) URL.revokeObjectURL(scanImageUrl);
  scanImageUrl = "";
  $("#camera-input").value = "";
  $("#scan-preview").classList.add("hidden");
});
$("#notification-button").addEventListener("click", async () => {
  if (!("Notification" in window)) {
    toast("This browser does not support desktop notifications.");
    return;
  }
  const permission = await Notification.requestPermission();
  toast(permission === "granted" ? "Browser notifications enabled for price alerts." : "Notifications are off. You can enable them in browser settings.");
});
$("#card-modal").addEventListener("click", event => {
  if (event.target === $("#card-modal")) closeModal();
});
$("#sale-modal").addEventListener("click", event => {
  if (event.target === $("#sale-modal")) closeSaleModal();
});
document.addEventListener("keydown", event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    $("#search-input").focus();
  }
  if (event.key === "Escape") {
    closeModal();
    closeSaleModal();
  }
});

render();
