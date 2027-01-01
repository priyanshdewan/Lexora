import argparse
import json
from pathlib import Path

from app.config import Settings
from app.pipeline import BasicRAGPipeline
from app.schemas.legal import MetadataFilter


def main() -> None:
    parser = argparse.ArgumentParser(description="Lexora Legal RAG CLI (Phase 1 & 2)")
    sub = parser.add_subparsers(dest="command", required=True)

    sub.add_parser("seed", help="Seed Qdrant & BM25 with the 6 initial Indian statutory acts")

    ingest_p = sub.add_parser("ingest", help="Ingest a legal PDF into Qdrant & BM25")
    ingest_p.add_argument("pdf_path", type=Path)
    ingest_p.add_argument("--id", required=True, dest="document_id")
    ingest_p.add_argument("--title", required=True, dest="document_title")
    ingest_p.add_argument("--tier", type=int, default=1)
    ingest_p.add_argument("--authority", default="Designated Statutory Authority")
    ingest_p.add_argument("--jurisdiction", default="National")

    query_p = sub.add_parser("query", help="Run dense, bm25, or hybrid retrieval")
    query_p.add_argument("text")
    query_p.add_argument("--top-k", type=int, default=4)
    query_p.add_argument("--mode", choices=["dense", "bm25", "hybrid"], default="hybrid")
    query_p.add_argument("--doc-id", dest="document_id", default=None)
    query_p.add_argument("--jurisdiction", default=None)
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
        )
        print(f"Ingested {len(chunks)} chunks from {args.pdf_path}.")
    elif args.command == "query":
        meta_filter = MetadataFilter(
            document_id=args.document_id,
            jurisdiction=args.jurisdiction,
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
        print(json.dumps([r.model_dump() for r in results], indent=2))


if __name__ == "__main__":
    main()
