# Cardinal

A browser-based sports card collection and price-tracking prototype for basketball, football, baseball, and soccer.

## Run locally

From this folder, run:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000`. The app stores your collection and preferences in this browser's local storage.

## Run with Docker

Build the image from this folder:

```sh
docker build -t cardinal .
```

Start the app:

```sh
docker run --rm -p 8000:80 --name cardinal cardinal
```

Then open `http://localhost:8000`.

## Prototype features

- Add cards to your collection or your want-it watchlist.
- Clearly move a tracked card between Collection and Watchlist, or remove it from the tracker.
- Use **Scan a card** to take or choose a card photo, then enter its details manually.
- Inspect recorded sale history by country; unverified and sample records are excluded from pricing and alerts.
- See a 52-week high alert for a collection card or a 52-week low buying signal for a watchlist card after at least three recent sales in the selected country.
- Enable browser notifications for alerts while the app is open.
- Filter by sport and search tracked cards. Search is not connected to a global card catalog.
- Set a preferred listing discount threshold for a future verified listings feed.

## Data limitations

This is a front-end prototype. The starter cards and new set releases shown on first launch are sample content; card prices and 30-day changes are intentionally blank rather than estimated. Adding a card does not provide a catalog lookup, scan recognition, or price.

It does not yet connect to eBay, Fanatics, SportscardsPro, CollX, Collectr, Sports Card Investor / Market Movers, or other marketplaces. Live comps, a broad searchable catalog, sales history, and listing alerts require authorized provider access and a backend to ingest and normalize card identity, grade/condition, country, date, and source. Background notifications also require a push-notification service.
