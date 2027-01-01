# Lexora

Lexora answers questions about Indian legal procedure with exact quotes from the law. Each quote shows its section and page. If the library does not cover a question, Lexora says so.

It is not legal advice, and no lawyer has reviewed its answers.

## How it works

- **Website** (`src/`): React 19, Vite 6 and Tailwind CSS v4. It holds no legal text search of its own; every answer comes from the server.
- **Server** (`backend/`): FastAPI, Qdrant and BM25 search, evidence and quote checks, and a log that does not store the questions.
- **Library** (`backend/app/ingestion/official_corpus.json`): 20 sections from 6 acts, taken word for word from [India Code](https://indiacode.gov.in), with page numbers, dates and checksums. Rebuild it with `python -m scripts.build_official_corpus`.

What the library covers: consumer complaints, lease notices, trade marks, company registration, bounced cheques and right to information requests. Fees and forms are mostly set by rules that are not in the library yet, so Lexora reports them as not stated.

## Run it on your computer

You need Node.js 20 or later and Python 3.12 or later. Start the server first:

```bash
cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
EMBEDDING_PROVIDER=local-hash .venv/bin/uvicorn app.main:app --port 8000
```

Then, in a second terminal, the website:

```bash
npm install
npm run dev
```

Open http://localhost:3000. The website passes `/api` on to the server. To use another address, set `LEXORA_API_URL` in a `.env` file in this folder.

Without sign-in (the default), anyone who can reach the server can ask questions and add sources. Keep it on your own computer, or turn on `REQUIRE_AUTH`.

## Run it with Docker

Create a `.env` file in this folder. Make each key with `openssl rand -hex 24`:

```
API_KEYS=<website key>:viewer,<your key>:admin
LEXORA_UI_API_KEY=<website key>
```

Then run `docker compose up --build`. The website adds its key on its own server, so the browser never sees it. A `viewer` key only reads sources of tiers 1 to 4. An `analyst` key also lets every visitor add sources. Change the database and storage passwords in `docker-compose.yml` before you use it anywhere else.

## Check it

```bash
cd backend
.venv/bin/python -m pytest -q
.venv/bin/python -m evals.runner
.venv/bin/python -m evals.runner --workflow
```

After changing the embedding or reranker, run `python -m evals.calibrate --save`. Scores from different setups are not comparable, so each needs its own minimum.

---

## License

This project is licensed under the MIT License.
