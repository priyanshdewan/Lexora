FROM python:3.12-slim

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

COPY requirements.txt .
RUN pip install --no-cache-dir --upgrade pip \
    && pip install --no-cache-dir \
       fastapi uvicorn pydantic pydantic-settings sqlalchemy psycopg[binary] \
       langchain langchain-core langchain-text-splitters langchain-community \
       langchain-openai langchain-qdrant langgraph qdrant-client pymupdf \
       rank-bm25 boto3

COPY app ./app
COPY evals ./evals

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
