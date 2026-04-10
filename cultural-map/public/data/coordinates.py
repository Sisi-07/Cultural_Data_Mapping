

import time
import pandas as pd
import requests

# ── Configuration ────────────────────────────────────────────────────────────
INPUT_FILE   = "./events.csv"   
OUTPUT_FILE  = "historical_events_geocoded.csv"
LOCATION_COL = "Place Name"               # ← change to your column name
# ─────────────────────────────────────────────────────────────────────────────

NOMINATIM_URL = "https://nominatim.openstreetmap.org/search"
HEADERS = {"User-Agent": "historical-events-geocoder/1.0"}


def geocode(place: str) -> tuple[float | None, float | None]:
    """Return (latitude, longitude) for a place name, or (None, None)."""
    if not place or pd.isna(place):
        return None, None
    try:
        response = requests.get(
            NOMINATIM_URL,
            params={"q": place, "format": "json", "limit": 1},
            headers=HEADERS,
            timeout=10,
        )
        response.raise_for_status()
        results = response.json()
        if results:
            return float(results[0]["lat"]), float(results[0]["lon"])
    except Exception as e:
        print(f"  ⚠  Error geocoding '{place}': {e}")
    return None, None


def main():
    print(f"Reading '{INPUT_FILE}' ...")
    df = pd.read_csv(INPUT_FILE)

    if LOCATION_COL not in df.columns:
        available = ", ".join(df.columns.tolist())
        raise ValueError(
            f"Column '{LOCATION_COL}' not found.\n"
            f"Available columns: {available}\n"
            f"Update LOCATION_COL in the script."
        )

    total = len(df)
    print(f"Found {total} rows. Geocoding column '{LOCATION_COL}' ...\n")

    latitudes, longitudes = [], []

    for i, place in enumerate(df[LOCATION_COL], start=1):
        print(f"  [{i}/{total}] {place}", end=" ... ", flush=True)
        lat, lon = geocode(str(place))
        latitudes.append(lat)
        longitudes.append(lon)
        status = f"({lat:.4f}, {lon:.4f})" if lat is not None else "not found"
        print(status)
        time.sleep(1)   # Nominatim rate-limit: max 1 request/second

    df["latitude"]  = latitudes
    df["longitude"] = longitudes

    df.to_csv(OUTPUT_FILE, index=False)

    found   = sum(1 for lat in latitudes if lat is not None)
    missing = total - found
    print(f"\n✓ Done! {found}/{total} locations geocoded.")
    if missing:
        print(f"  {missing} location(s) could not be resolved — check for typos or try more specific names.")
    print(f"  Output saved to '{OUTPUT_FILE}'")


if __name__ == "__main__":
    main()