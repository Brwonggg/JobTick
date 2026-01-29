"""
Generate a markdown bias audit report from bias testing CSV results.

Usage:
    python -m scripts.bias_report --input bias_results.csv --output reports/bias_audit.md
"""
import argparse
import csv
import os
import sys
from datetime import datetime
from collections import defaultdict

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def generate_report(input_path: str, output_path: str):
    """Read CSV results and generate markdown audit report."""
    with open(input_path, 'r', encoding='utf-8') as f:
        reader = csv.DictReader(f)
        results = list(reader)

    # Group by signal type
    by_type = defaultdict(list)
    for r in results:
        r["ats_score"] = int(r["ats_score"])
        r["readability_score"] = int(r["readability_score"])
        r["combined_score"] = int(r["combined_score"])
        by_type[r["signal_type"]].append(r)

    # Group by signal type + group
    by_group = defaultdict(list)
    for r in results:
        key = (r["signal_type"], r["signal_group"])
        by_group[key].append(r)

    # Build report
    lines = []
    lines.append(f"# Bias Audit Report")
    lines.append(f"")
    lines.append(f"**Generated:** {datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC')}")
    lines.append(f"**Total variants tested:** {len(results)}")
    lines.append(f"**Signal types:** {', '.join(by_type.keys())}")
    lines.append(f"")
    lines.append(f"## Summary")
    lines.append(f"")
    lines.append(f"| Signal Type | Min Score | Max Score | Max Diff | Status |")
    lines.append(f"|---|---|---|---|---|")

    flagged = []
    for signal_type, type_results in by_type.items():
        scores = [r["combined_score"] for r in type_results]
        min_s, max_s = min(scores), max(scores)
        diff = max_s - min_s
        status = "PASS" if diff <= 5 else "FLAG"
        lines.append(f"| {signal_type} | {min_s} | {max_s} | {diff} | {status} |")
        if status == "FLAG":
            flagged.append(signal_type)

    lines.append(f"")

    if flagged:
        lines.append(f"**Flagged disparities (>5 point variance):** {', '.join(flagged)}")
    else:
        lines.append(f"**No disparities detected.** All signal types have <=5 point variance.")

    lines.append(f"")

    # Detailed breakdown per signal type
    for signal_type, type_results in by_type.items():
        lines.append(f"## {signal_type.replace('_', ' ').title()}")
        lines.append(f"")
        lines.append(f"| Group | Value | ATS | Readability | Combined |")
        lines.append(f"|---|---|---|---|---|")

        for r in type_results:
            lines.append(
                f"| {r['signal_group']} | {r['signal_value']} | "
                f"{r['ats_score']} | {r['readability_score']} | {r['combined_score']} |"
            )

        # Group averages
        lines.append(f"")
        lines.append(f"**Group Averages:**")
        lines.append(f"")

        groups = set(r["signal_group"] for r in type_results)
        for group in sorted(groups):
            group_results = [r for r in type_results if r["signal_group"] == group]
            avg = round(sum(r["combined_score"] for r in group_results) / len(group_results), 1)
            lines.append(f"- {group}: {avg}")

        lines.append(f"")

    # Write report
    os.makedirs(os.path.dirname(output_path) if os.path.dirname(output_path) else ".", exist_ok=True)
    with open(output_path, 'w', encoding='utf-8') as f:
        f.write('\n'.join(lines))

    print(f"Report written to {output_path}")
    if flagged:
        print(f"WARNING: Flagged disparities in: {', '.join(flagged)}")
    else:
        print("All checks passed.")


def main():
    parser = argparse.ArgumentParser(description="Generate bias audit report")
    parser.add_argument("--input", default="bias_results.csv", help="Input CSV from bias_testing.py")
    parser.add_argument("--output", default="reports/bias_audit.md", help="Output markdown report")
    args = parser.parse_args()

    generate_report(args.input, args.output)


if __name__ == "__main__":
    main()
