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
- Use **Scan a card** to take or choose a card photo, then enter its details manually.
- Record completed sales with a date, source, and selected country.
- See a 52-week high alert for a collection card or a 52-week low buying signal for a watchlist card after at least three recent sales in the selected country.
- Enable browser notifications for alerts while the app is open.
- Filter by sport, search and sort cards, and set a preferred listing discount threshold.

## Data limitations

This is a front-end prototype. Card prices, sales history, listings, recent alerts, and new set releases shown on first launch are sample data. It does not connect to eBay, Fanatics, or other marketplaces, scan card details with OCR, or send background push notifications. The sale-entry form is for manually recording completed sales; it does not verify them with the listed source.

Live pricing and listing alerts require authorized marketplace data access and a backend to ingest, normalize, and monitor comparable sales and active listings. Background notifications also require a push-notification service.
