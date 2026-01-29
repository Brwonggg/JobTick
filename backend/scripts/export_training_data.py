"""
Export training data to JSONL format for OpenAI fine-tuning.

Usage:
    python -m scripts.export_training_data --output training_data.jsonl
"""
import argparse
import sys
import os

# Add parent directory to path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.db.base import SessionLocal
from app.services.training_data import (
    collect_preference_pairs,
    collect_outcome_data,
    export_jsonl,
    get_training_data_stats,
)


def main():
    parser = argparse.ArgumentParser(description="Export training data to JSONL")
    parser.add_argument("--output", default="training_data.jsonl", help="Output JSONL file path")
    parser.add_argument("--type", choices=["all", "preferences", "outcomes"], default="all",
                       help="Type of data to export")
    parser.add_argument("--stats", action="store_true", help="Print stats only, don't export")
    args = parser.parse_args()

    db = SessionLocal()

    try:
        if args.stats:
            stats = get_training_data_stats(db)
            print("Training Data Stats:")
            print(f"  Preference pairs: {stats['preference_pairs']}")
            print(f"  Outcome records: {stats['outcome_records']}")
            print(f"  Positive outcomes: {stats['positive_outcomes']}")
            print(f"  Negative outcomes: {stats['negative_outcomes']}")
            print(f"  Ready for fine-tuning: {stats['ready_for_finetuning']}")
            print(f"  Recommended threshold: {stats['recommended_threshold']}")
            return

        data = []
        if args.type in ("all", "preferences"):
            pairs = collect_preference_pairs(db)
            data.extend(pairs)
            print(f"Collected {len(pairs)} preference pairs")

        if args.type in ("all", "outcomes"):
            outcomes = collect_outcome_data(db)
            data.extend(outcomes)
            print(f"Collected {len(outcomes)} outcome records")

        if data:
            count = export_jsonl(data, args.output)
            print(f"Exported {count} records to {args.output}")
        else:
            print("No training data available yet.")

    finally:
        db.close()


if __name__ == "__main__":
    main()
