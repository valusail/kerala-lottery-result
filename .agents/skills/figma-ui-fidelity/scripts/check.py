"""Compare an approved design checklist with observations from the final render."""

import argparse
import json
import sys
from decimal import Decimal
from fractions import Fraction
from pathlib import Path

WEIGHTS = {"layout": 30, "text": 20, "effects": 20, "assets": 20, "state": 10}


def index(rows):
    result = {}
    for row in rows:
        key = row["id"]
        if not isinstance(key, str) or not key or key in result:
            raise ValueError(f"Invalid or duplicate ID: {key!r}")
        result[key] = row
    return result


def score(rule, expected, actual):
    if rule == "exact":
        return 2 if type(expected) is type(actual) and expected == actual else 0
    if rule == "visual":
        if expected != "match" or actual not in ("match", "minor", "mismatch"):
            raise ValueError("Visual checks require a match baseline and a valid rating")
        return {"match": 2, "minor": 1, "mismatch": 0}[actual]
    if rule == "geometry":
        if any(type(value) not in (int, Decimal) or not Decimal(value).is_finite()
               for value in (expected, actual)):
            raise ValueError("Geometry requires finite numeric values")
        delta = abs(expected - actual)
        return 2 if delta <= 2 else 1 if delta <= 4 else 0
    if rule == "rgb":
        for color in (expected, actual):
            if not isinstance(color, list) or len(color) != 3 or any(
                type(value) is not int or not 0 <= value <= 255 for value in color
            ):
                raise ValueError("RGB requires three integer channels in 0–255")
        delta = max(abs(a - b) for a, b in zip(expected, actual))
        return 2 if delta <= 5 else 1 if delta <= 10 else 0
    raise ValueError(f"Unknown comparison rule: {rule}")


def check(design, render):
    for key in ("frame", "route", "platform", "viewport", "state"):
        if not design[key] or design[key] != render[key]:
            raise ValueError(f"Missing or mismatched render scope: {key}")
    expected = index(design["items"])
    observed = index(render["items"])
    excluded = design["not_applicable"]
    applicable = {item["category"] for item in expected.values()}
    if not expected or not isinstance(excluded, dict) or set(excluded) & applicable or (
        applicable | set(excluded) != WEIGHTS.keys()
    ) or any(not isinstance(reason, str) or not reason.strip() for reason in excluded.values()):
        raise ValueError("Every category needs checks or a reason for exclusion")
    missing = sorted(expected.keys() - observed.keys())
    unexpected = sorted(observed.keys() - expected.keys())
    pending = list(render["pending"])
    points = {category: [] for category in applicable}
    differences = []
    for key, item in expected.items():
        if key not in observed:
            continue
        evidence = observed[key]["evidence"]
        if not evidence or observed[key]["actual"] is None:
            pending.append(key)
            continue
        value = score(item["rule"], item["expected"], observed[key]["actual"])
        points[item["category"]].append(value)
        if value < 2:
            differences.append({
                "id": key, "expected": item["expected"], "actual": observed[key]["actual"],
                "score": value / 2, "critical": item.get("critical") is True,
            })
    if missing or unexpected or pending:
        return {"status": "unverified", "missing": missing, "unexpected": unexpected,
                "pending": pending, "differences": differences}
    weighted = {name: WEIGHTS[name] * Fraction(sum(values), 2 * len(values))
                for name, values in points.items()}
    total = 100 * sum(weighted.values()) / sum(WEIGHTS[name] for name in applicable)
    critical = any(diff["critical"] for diff in differences)
    return {"status": "pass" if total >= 90 and not critical else "fail",
            "score": float(total), "weighted_points": {k: float(v) for k, v in weighted.items()},
            "differences": differences}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("design", type=Path)
    parser.add_argument("render", type=Path)
    args = parser.parse_args()
    try:
        design = json.loads(args.design.read_text(), parse_float=Decimal)
        render = json.loads(args.render.read_text(), parse_float=Decimal)
        result = check(design, render)
    except (OSError, ValueError, KeyError, TypeError, ArithmeticError) as exc:
        print(f"Invalid verification input: {exc}", file=sys.stderr)
        return 2
    print(json.dumps(result, ensure_ascii=False, indent=2, default=str))
    return {"pass": 0, "fail": 1, "unverified": 2}[result["status"]]


if __name__ == "__main__":
    sys.exit(main())
