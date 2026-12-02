# Loudd scraper worker. Builds and runs standalone:
#   docker build -t loudd-scraper .
#   docker run --rm --env-file .env loudd-scraper              # long-running loop
#   docker run --rm --env-file .env -e RUN_ONCE=1 loudd-scraper  # one pass, then exit
FROM python:3.11-slim

# Unbuffered stdout so the loop's logs stream live; no .pyc files in the image.
ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1

WORKDIR /app

# Dependencies first for layer caching.
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Run as an unprivileged user. HOME is needed because rdt-cli (opt-in) reads its
# credential from ~/.config/rdt-cli.
RUN useradd --create-home --home-dir /home/worker worker && chown -R worker /app
USER worker
ENV HOME=/home/worker

# Loops forever by default (RUN_INTERVAL_SECONDS between passes). Set RUN_ONCE=1
# to run a single pass and exit, for use with an external scheduler.
CMD ["python", "main.py"]
