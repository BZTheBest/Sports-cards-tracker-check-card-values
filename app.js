const STORAGE_KEY = "cardinal-tracker-v1";
const countryNames = {
  US: "United States",
  CA: "Canada",
  GB: "United Kingdom",
  AU: "Australia"
};
const starterCards = [
  { id: "wemby", name: "Victor Wembanyama", set: "2023 Prizm Silver · #136 · PSA 10", sport: "Basketball", value: null, change: null, status: "collection", art: 1 },
  { id: "mahomes", name: "Patrick Mahomes II", set: "2017 Donruss Optic Holo · PSA 9", sport: "Football", value: null, change: null, status: "collection", art: 2 },
  { id: "ohtani", name: "Shohei Ohtani", set: "2018 Topps Update US1 · PSA 10", sport: "Baseball", value: null, change: null, status: "watchlist", art: 3 },
  { id: "messi", name: "Lionel Messi", set: "2004 Mega Cracks #71 · PSA 7", sport: "Soccer", value: null, change: null, status: "watchlist", art: 4 },
  { id: "jordan", name: "Michael Jordan", set: "1986 Fleer #57 · BGS 8.5", sport: "Basketball", value: null, change: null, status: "collection", art: 5 },
  { id: "judge", name: "Aaron Judge", set: "2017 Topps Chrome Update · PSA 10", sport: "Baseball", value: null, change: null, status: "watchlist", art: 6 },
  { id: "curry", name: "Stephen Curry", set: "2009 Topps #321 · PSA 9", sport: "Basketball", value: null, change: null, status: "collection", art: 1 },
  { id: "caleb", name: "Caleb Williams", set: "2024 Prizm Silver · #339 · PSA 10", sport: "Football", value: null, change: null, status: "watchlist", art: 2 },
  { id: "ronaldo", name: "Cristiano Ronaldo", set: "2002 Panini Sports Mega Craques · PSA 8", sport: "Soccer", value: null, change: null, status: "collection", art: 4 }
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
      alerts: Array.isArray(saved.alerts) ? saved.alerts.map(alert => ({ ...alert, verified: alert.verified === true })) : [],
      cards: saved.cards.map(card => {
        const priceVerified = card.priceVerified === true && validPrice(card.value);
        return {
          ...card,
          priceVerified,
          value: priceVerified ? Number(card.value) : null,
          change: priceVerified && card.change !== null && card.change !== "" && Number.isFinite(Number(card.change)) ? Number(card.change) : null,
          sales: normalizeSales(card.sales)
        };
      })
    };
  } catch (error) {
    console.warn("Could not load saved collection.", error);
  }
  return { cards: starterCards.map(card => ({ ...card, priceVerified: false, sales: {}, signal: "", listing: null })), country: "US", alerts: [], dealThreshold: 10 };
}

const state = loadState();
state.alerts ||= [];
let currentFilter = "all";
let currentSport = "All sports";
let currentView = "overview";
let sortDescending = true;
let scanImageUrl = "";

const $ = selector => document.querySelector(selector);
const escapeHTML = value => String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
const currency = value => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);
const validPrice = value => value !== null && value !== "" && Number.isFinite(Number(value)) && Number(value) > 0;
const hasVerifiedPrice = card => card.priceVerified === true && validPrice(card.value);
const regionName = () => countryNames[state.country] || state.country;
const relevantSales = card => (card.sales?.[state.country] || []).filter(sale => {
  const soldAt = Date.parse(`${sale.date}T12:00:00`);
  return sale.verified === true && Number.isFinite(soldAt) && soldAt <= Date.now() && soldAt >= Date.now() - 365 * 86400000 && Number(sale.price) > 0;
});
const qualifies = card => relevantSales(card).length >= 3;
const listingMatches = card => hasVerifiedPrice(card) && card.listing?.verified === true && Number(card.listing.price) <= Number(card.value) * (1 - state.dealThreshold / 100);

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
  $("#alert-count").textContent = state.alerts.filter(alert => alert.verified === true).length;
  $("#tracking-count").textContent = state.cards.length;
  $("#owned-count").textContent = `${owned.length} owned`;
  $("#watch-count").textContent = `${watching.length} watched`;
  const pricedCards = owned.filter(hasVerifiedPrice);
  $("#collection-value").textContent = pricedCards.length ? currency(pricedCards.reduce((total, card) => total + Number(card.value), 0)) : "—";
  $("#collection-change").textContent = pricedCards.length ? `${pricedCards.length} verified comps` : "No verified comps";
  const hasPrices = state.cards.some(hasVerifiedPrice);
  $("#sort-button").disabled = !hasPrices;
  $("#sort-button").title = hasPrices ? "Sort by verified comp" : "Sorting is unavailable until verified prices are connected";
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
  const priceAvailable = hasVerifiedPrice(card);
  const changeAvailable = priceAvailable && card.change !== null && Number.isFinite(Number(card.change));
  const changeClass = changeAvailable ? Number(card.change) >= 0 ? "change-up" : "change-down" : "";
  const changePrefix = changeAvailable && Number(card.change) >= 0 ? "+" : "";
  const priceText = priceAvailable ? currency(card.value) : "Unavailable";
  const changeText = changeAvailable ? `${changePrefix}${Number(card.change).toFixed(1)}%` : "—";
  const tag = signal === "high" ? '<span class="card-ribbon ribbon-high">↗ 52-WEEK HIGH</span>' : signal === "low" ? '<span class="card-ribbon ribbon-low">↘ 52-WEEK LOW</span>' : !qualifies(card) ? '<span class="card-ribbon ribbon-new">BUILDING HISTORY</span>' : "";
  const dealMet = listingMatches(card);
  const saleText = sales ? `${sales} verified sales · History` : "No verified sales · History";
  const liveListing = card.listing?.verified === true ? card.listing : null;
  return `<article class="card-tile" data-card-id="${escapeHTML(card.id)}">
    <div class="card-art art-${((Number(card.art) + index) % 6) + 1}">${tag}<span class="art-initial">${escapeHTML(card.name.split(/\s+/).map(part => part[0]).slice(0, 2).join(""))}</span></div>
    <div class="card-details"><div class="card-sport">${escapeHTML(card.sport)}</div><h3 title="${escapeHTML(card.name)}">${escapeHTML(card.name)}</h3><div class="card-set">${escapeHTML(card.set)}</div>
      <div class="card-value-row"><div><div class="value-label">Verified comp</div><div class="card-value ${priceAvailable ? "" : "unavailable-value"}">${priceText}</div></div><div style="text-align:right"><div class="value-label">30-day</div><span class="value-change ${changeClass}">${changeText}</span></div></div>
    </div>
    <div class="card-meter"></div><div class="card-meta">
      <button class="sales-history-button" data-action="show-sales" data-id="${escapeHTML(card.id)}" aria-label="View recorded sales for ${escapeHTML(card.name)}"><span class="sales-check">${qualifies(card) ? "✓" : "○"}</span>${saleText}</button>
      <div class="card-list-controls"><label class="sr-only" for="list-${escapeHTML(card.id)}">Track ${escapeHTML(card.name)} in</label><select class="placement-select" id="list-${escapeHTML(card.id)}" data-action="set-status" data-id="${escapeHTML(card.id)}"><option value="collection" ${card.status === "collection" ? "selected" : ""}>Collection</option><option value="watchlist" ${card.status === "watchlist" ? "selected" : ""}>Watchlist</option></select><button class="remove-card-button" data-action="remove-card" data-id="${escapeHTML(card.id)}" aria-label="Remove ${escapeHTML(card.name)} from tracker" title="Remove from tracker">×</button></div>
    </div>
    <div class="marketplace-row"><span>${liveListing ? `${escapeHTML(liveListing.source)} · ${escapeHTML(liveListing.type)}` : "No live listing feed"}</span><strong>${liveListing ? currency(liveListing.price) : "—"} ${dealMet ? '<span class="buy-tag">DEAL</span>' : ""}</strong></div>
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
  }).sort((a, b) => sortDescending ? Number(hasVerifiedPrice(b) ? b.value : 0) - Number(hasVerifiedPrice(a) ? a.value : 0) : Number(hasVerifiedPrice(a) ? a.value : 0) - Number(hasVerifiedPrice(b) ? b.value : 0));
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
    collection: "Cards you own; 52-week high alerts require verified sales data.",
    watchlist: "Cards you want to buy; 52-week low signals require verified sales data."
  };
  $("#cards-description").textContent = descriptions[currentView] || descriptions.overview;
}

function renderAlerts() {
  const alerts = state.alerts.filter(alert => alert.verified === true).slice(0, 4);
  $("#recent-alerts").innerHTML = alerts.length ? alerts.map(alert => `<div class="alert-item"><span class="alert-icon ${escapeHTML(alert.type)}">${alert.type === "low" ? "↘" : "↗"}</span><div class="alert-copy"><strong>${escapeHTML(alert.title)}</strong><small>${escapeHTML(alert.detail)} · ${escapeHTML(alert.time || "Just now")}</small></div><span class="alert-price">${escapeHTML(alert.price)}</span></div>`).join("") : '<p class="alert-empty">Verified sale feeds are not connected yet. Alerts will appear here when trusted marketplace data is available.</p>';
}

function renderSets() {
  $("#sets-list").innerHTML = starterSets.map(set => `<div class="set-item"><div class="set-art">${escapeHTML(set.mark)}</div><div class="set-info"><strong>${escapeHTML(set.title)}</strong><small>${escapeHTML(set.note)}</small></div><span class="set-release">${escapeHTML(set.date)}</span></div>`).join("");
}

function openSalesHistory(card) {
  const sales = card.sales?.[state.country] || [];
  const recentSales = new Set(relevantSales(card).map(sale => `${sale.date}|${sale.price}|${sale.source}`));
  const sortedSales = [...sales].filter(sale => sale && Number(sale.price) > 0).sort((a, b) => Date.parse(`${b.date}T12:00:00`) - Date.parse(`${a.date}T12:00:00`));
  $("#sales-history-title").textContent = "Recorded sales";
  $("#sales-history-card").textContent = `${card.name} · ${card.set}`;
  $("#history-region").textContent = regionName().toUpperCase();
  const verifiedCount = relevantSales(card).length;
  $("#sales-history-summary").textContent = `${verifiedCount} verified sales from ${regionName()} in the last 52 weeks.${sortedSales.length > verifiedCount ? ` ${sortedSales.length - verifiedCount} older or unverified records are excluded from alerts.` : ""}`;
  $("#sales-history-list").innerHTML = sortedSales.length ? sortedSales.map(sale => {
    const key = `${sale.date}|${sale.price}|${sale.source}`;
    const isVerified = sale.verified === true;
    const isRecent = isVerified && recentSales.has(key);
    const date = new Date(`${sale.date}T12:00:00`);
    const formattedDate = Number.isNaN(date.getTime()) ? "Unknown date" : date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
    const ageLabel = !isVerified ? "Unverified" : isRecent ? "In 52 weeks" : "Older than 52 weeks";
    return `<article class="history-row"><div><strong>${currency(sale.price)}</strong><small>${escapeHTML(formattedDate)} · ${escapeHTML(sale.source || "Unspecified source")}</small></div><span class="history-age ${isRecent ? "in-range" : ""}">${ageLabel}</span></article>`;
  }).join("") : '<p class="history-empty">No verified sales are available for this card in your selected region. Connect an authorized sales feed to populate its history.</p>';
  $("#sales-history-modal").classList.remove("hidden");
}

function updateCardStatus(card, status) {
  if (!["collection", "watchlist"].includes(status) || card.status === status) return;
  card.status = status;
  card.signal = "";
  persist();
  render();
  toast(`${card.name} moved to your ${status === "collection" ? "collection" : "want-it watchlist"}.`);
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

function setView(view) {
  currentView = view;
  currentFilter = "all";
  document.querySelectorAll(".nav-link").forEach(button => button.classList.toggle("active", button.dataset.view === view));
  document.querySelectorAll(".filter-tab").forEach(tab => tab.classList.toggle("active", tab.dataset.filter === "all"));
  $("#breadcrumb-current").textContent = view === "overview" ? "Overview" : view === "collection" ? "My collection" : view === "watchlist" ? "Watchlist" : "Price alerts";
  $("#page-title").innerHTML = view === "collection" ? 'What you own,<br /><span>all in one place.</span>' : view === "watchlist" ? 'Your next great find,<br /><span>starts here.</span>' : view === "alerts" ? 'The moments that<br /><span>matter.</span>' : 'Your collection,<br /><span>at a glance.</span>';
  $("#page-subtitle").textContent = view === "watchlist" ? "Your want-it list; 52-week low signals require a verified sales feed." : view === "collection" ? "Track cards you own; 52-week high alerts require a verified sales feed." : view === "alerts" ? "Price milestones need verified market data before alerts can trigger." : "Organize your cards while verified market data is not connected.";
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
  if (button.dataset.action === "show-sales") {
    openSalesHistory(card);
  } else if (button.dataset.action === "remove-card") {
    if (!window.confirm(`Remove ${card.name} from your tracker? This also removes its recorded sales.`)) return;
    state.cards = state.cards.filter(item => item.id !== card.id);
    state.alerts = state.alerts.filter(alert => alert.cardId !== card.id && !alert.title.startsWith(`${card.name} ·`));
    persist();
    render();
    toast(`${card.name} removed from your tracker.`);
  }
});
document.addEventListener("change", event => {
  const select = event.target.closest("[data-action='set-status']");
  if (!select) return;
  const card = state.cards.find(item => item.id === select.dataset.id);
  if (card) updateCardStatus(card, select.value);
});
$("#card-form").addEventListener("submit", event => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const name = String(form.get("name")).trim();
  if (!name) {
    toast("Enter a card name.");
    return;
  }
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const card = {
    id,
    name,
    set: `${String(form.get("set")).trim()}${form.get("grade") ? ` · ${String(form.get("grade")).trim()}` : ""}`,
    sport: String(form.get("sport")),
    value: null,
    priceVerified: false,
    change: null,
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
document.querySelectorAll("[data-close-history]").forEach(button => button.addEventListener("click", () => $("#sales-history-modal").classList.add("hidden")));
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
  toast(permission === "granted" ? "Notifications enabled. Price alerts will start when verified sales feeds are connected." : "Notifications are off. You can enable them in browser settings.");
});
$("#card-modal").addEventListener("click", event => {
  if (event.target === $("#card-modal")) closeModal();
});
$("#sales-history-modal").addEventListener("click", event => {
  if (event.target === $("#sales-history-modal")) $("#sales-history-modal").classList.add("hidden");
});
document.addEventListener("keydown", event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    $("#search-input").focus();
  }
  if (event.key === "Escape") {
    closeModal();
    $("#sales-history-modal").classList.add("hidden");
  }
});

render();
