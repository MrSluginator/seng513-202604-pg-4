#!/bin/sh
set -e

if [ "${SCRAPE_ON_STARTUP:-true}" = "true" ]; then
  SITEMAP="${SCRAPE_SITEMAP:-https://www.visitcalgary.com/sitemap.xml}"
  PREFIX="${SCRAPE_PREFIX:-https://www.visitcalgary.com/events/}"
  MAX_PAGES="${SCRAPE_MAX_PAGES:-5}"

  (
    echo "[startup-scraper] Running scraper (max-pages=${MAX_PAGES})..."
    if python -m scraper.run \
      --sitemap "${SITEMAP}" \
      --prefix "${PREFIX}" \
      --max-pages "${MAX_PAGES}"; then
      echo "[startup-scraper] Done."
    else
      echo "[startup-scraper] Scraper exited with an error (API will keep running)."
    fi
  ) &
fi

exec uvicorn main:app --host 0.0.0.0 --port 8000
