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
- Inspect recorded sale history by country; sales are not manually entered and must come from a verified marketplace feed to count toward alerts.
- See a 52-week high alert for a collection card or a 52-week low buying signal for a watchlist card after at least three recent sales in the selected country.
- Enable browser notifications for alerts while the app is open.
- Filter by sport, search and sort cards, and set a preferred listing discount threshold.

## Data limitations

This is a front-end prototype. Card estimates and new set releases shown on first launch are sample data. It does not yet connect to eBay, Fanatics, or other marketplaces, scan card details with OCR, or send background push notifications. Historical sales from older versions of the prototype are marked unverified and excluded from alerts.

Live pricing and listing alerts require authorized marketplace data access and a backend to ingest, normalize, and monitor comparable sales and active listings. Background notifications also require a push-notification service.
