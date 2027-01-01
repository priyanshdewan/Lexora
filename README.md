# Lexora

Lexora answers questions about Indian legal procedure with exact quotes from the law. Each quote shows its section and page. If the library does not cover a question, Lexora says so.

It is not legal advice, and no lawyer has reviewed its answers.

## How it works

- **Website** (`src/`): React 19, Vite 6 and Tailwind CSS v4. It holds no legal text search of its own; every answer comes from the server.
- **Server** (`backend/`): FastAPI, Qdrant and BM25 search, evidence and quote checks, and a log that does not store the questions.
- **Library** (`backend/app/ingestion/official_corpus.json`): 20 sections from 6 acts, taken word for word from [India Code](https://indiacode.gov.in), with page numbers, dates and checksums. Rebuild it with `python -m scripts.build_official_corpus`.

What the library covers: consumer complaints, lease notices, trade marks, company registration, bounced cheques and right to information requests. Fees and forms are mostly set by rules that are not in the library yet, so Lexora reports them as not stated.

## Statistics of the RAG assistant

These are averages of 15 evaluation runs, measured on 1 January 2027 with the setup used in the run instructions below (`local-hash` embeddings, the built-in reranker and no language model).

- **New questions:** 66 questions (44 the library covers, 22 it does not), written after the search was finished and not used to tune it. These are the fairer numbers.
- **Known questions:** the 82 questions in `evals/dataset.json`, which were used to improve the search.

The same question always gets the same answer in this setup, so each run words the questions differently. It adds greetings, closing lines, lower case without punctuation and typing mistakes, each to about half of the questions.

### Answers

| Measure | New questions | Lowest to highest run | Known questions | What it means |
|---|---|---|---|---|
| Accuracy | **90.1%** | 86.4% to 92.4% | 90.0% | Questions handled fully right: the right act, section and words, or a correct refusal |
| Accuracy on covered questions | **87.3%** | 81.8% to 90.9% | 86.2% | The same, for questions the library can answer |
| Correct refusals | **95.8%** | 90.9% to 100.0% | 99.2% | Questions outside the library that were refused |
| Precision | **97.8%** | 95.3% to 100.0% | 99.7% | Of the questions it answered, those it should have answered |
| Recall | **93.3%** | 86.4% to 97.7% | 89.1% | Of the questions it should answer, those it did answer |
| F1 score | **95.5%** | 92.7% to 97.7% | 94.1% | Precision and recall combined |

### Search

| Measure | New questions | Lowest to highest run | Known questions | What it means |
|---|---|---|---|---|
| Hit rate at 1 | **70.3%** | 63.6% to 75.0% | 79.0% | The right section was ranked first |
| Recall at 4 | **98.0%** | 95.5% to 100.0% | 96.8% | The right section was among the first 4 results |
| Mean reciprocal rank | **0.824** | 0.782 to 0.867 | 0.870 | How high the right section was ranked; 1 is always first |

### Context and grounding

| Measure | New questions | Lowest to highest run | Known questions | What it means |
|---|---|---|---|---|
| Context recall | **87.3%** | 81.8% to 90.9% | 87.6% | The right section was among the sources used in the answer |
| Context precision | **97.7%** | 94.8% to 100.0% | 93.0% | Of the sources shown, those from the right act |
| Fact recall | **89.2%** | 84.1% to 93.2% | 89.0% | Expected facts, such as a deadline, that were in the answer |
| Faithfulness | **100.0%** | 100.0% to 100.0% | 100.0% | Statements that are word for word in the cited section |

### Accuracy in each run, new questions

| 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 86.4% | 87.9% | 92.4% | 92.4% | 89.4% | 92.4% | 89.4% | 90.9% | 89.4% | 89.4% | 90.9% | 87.9% | 92.4% | 87.9% | 92.4% |

The standard deviation between runs is 2.1 percentage points. With the original wording, accuracy is 93.9% on the new questions and 100.0% on the known ones. A typical question takes about 5 ms to answer on a laptop, without the website or network.

### How to read these numbers

- 66 questions is a small test. With this many, the true accuracy on similar questions could be anywhere from about 81% to 95%.
- Faithfulness is 100% by design, because answers are made only of exact quotes. It does not mean that the right section was quoted.
- Typing mistakes cause most of the drop, because the search compares words.
- In the original wording, 4 new questions failed: 3 answers used the wrong section of the right act, and a railway refund question was answered from consumer law instead of refused.
- The questions and expected answers were written by the developers with an AI assistant. No lawyer has checked them.
- Other embeddings, rerankers and language models were not measured.

Run it again with `.venv/bin/python -m evals.measure --save` in `backend/`. Full results are in `backend/evals/statistics.json`.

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
.venv/bin/python -m evals.measure
```

After changing the embedding or reranker, run `python -m evals.calibrate --save`. Scores from different setups are not comparable, so each needs its own minimum.

---

## License

This project is licensed under the MIT License.
