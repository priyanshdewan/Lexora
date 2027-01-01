import argparse
import json
from datetime import date
from pathlib import Path

from app.config import Settings
from app.pipeline import BasicRAGPipeline
from app.schemas.legal import MetadataFilter


def main() -> None:
    parser = argparse.ArgumentParser(description="Lexora Legal RAG CLI")
    sub = parser.add_subparsers(dest="command", required=True)

    sub.add_parser("seed", help="Load the official library: sections of six Indian acts")

    ingest_p = sub.add_parser("ingest", help="Ingest a legal PDF into Qdrant & BM25")
    ingest_p.add_argument("pdf_path", type=Path)
    ingest_p.add_argument("--id", required=True, dest="document_id")
    ingest_p.add_argument("--title", required=True, dest="document_title")
    ingest_p.add_argument("--tier", type=int, default=1)
    ingest_p.add_argument("--authority", required=True, help="Who published the document")
    ingest_p.add_argument("--jurisdiction", default="India", help='"India", or the state it applies to')
    ingest_p.add_argument("--source-url", required=True, help="Where the PDF was downloaded from")
    ingest_p.add_argument("--edition", required=True, help='Such as "As on 1 April 2025"')
    ingest_p.add_argument("--effective-from", required=True, type=date.fromisoformat, help="YYYY-MM-DD")

    query_p = sub.add_parser("query", help="Run dense, bm25, or hybrid retrieval")
    query_p.add_argument("text")
    query_p.add_argument("--top-k", type=int, default=4)
    query_p.add_argument("--mode", choices=["dense", "bm25", "hybrid"], default="hybrid")
    query_p.add_argument("--doc-id", dest="document_id", default=None)
    query_p.add_argument("--state", default=None)
    query_p.add_argument("--date", type=date.fromisoformat, default=None, help="Date of the events, YYYY-MM-DD")
    query_p.add_argument("--max-tier", type=int, default=None)
    query_p.add_argument("--no-rerank", action="store_true")

    args = parser.parse_args()
    pipeline = BasicRAGPipeline(Settings())

    if args.command == "seed":
        count = pipeline.seed_initial_corpus()
        print(f"Seeded {count} statutory chunks into Qdrant ({pipeline.settings.qdrant_collection}).")
    elif args.command == "ingest":
        chunks = pipeline.ingest_pdf(
            pdf_path=args.pdf_path,
            document_id=args.document_id,
            document_title=args.document_title,
            tier=args.tier,
            authority=args.authority,
            jurisdiction=args.jurisdiction,
            source_url=args.source_url,
            edition=args.edition,
            effective_from=args.effective_from,
        )
        print(f"Ingested {len(chunks)} chunks from {args.pdf_path}.")
    elif args.command == "query":
        meta_filter = MetadataFilter(
            document_id=args.document_id,
            state=args.state,
            as_of=args.date or date.today(),
            max_tier=args.max_tier,
        )
        if args.mode == "dense":
            results = pipeline.retrieve(args.text, top_k=args.top_k, metadata_filter=meta_filter)
        elif args.mode == "bm25":
            results = pipeline.retrieve_bm25(args.text, top_k=args.top_k, metadata_filter=meta_filter)
        else:
            results = pipeline.retrieve_hybrid(
                args.text,
                top_k=args.top_k,
                metadata_filter=meta_filter,
                use_reranker=not args.no_rerank,
            )
        print(json.dumps([r.model_dump(mode="json") for r in results], indent=2))


if __name__ == "__main__":
    main()
