"""Rank first-P-frame P_L0_16x16 macroblock candidates."""
from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path
from typing import Any


@dataclass
class Candidate:
    mb_address: int
    mb_x: int
    mb_y: int
    mv_x: int
    mv_y: int
    mvd_x: int
    mvd_y: int
    sad: int
    score: float
    eligibility: list[str]
    skipped_neighbor: int | None


def _residual_sad(luma_source: list[int], luma_pred: list[int] | None) -> int:
    if not luma_pred:
        return 1 << 30
    return sum(abs(s - p) for s, p in zip(luma_source, luma_pred, strict=True))


def load_trace_rows(trace_path: Path, p_frame: int = 1) -> list[dict[str, Any]]:
    rows_by_addr: dict[int, dict[str, Any]] = {}
    with trace_path.open() as f:
        for line in f:
            row = json.loads(line)
            if row.get("frame") == p_frame:
                rows_by_addr[row["mbAddress"]] = row
    return list(rows_by_addr.values())


def rank_candidates(trace_path: Path, mb_width: int = 22) -> list[Candidate]:
    rows = load_trace_rows(trace_path)
    by_addr = {r["mbAddress"]: r for r in rows}
    candidates: list[Candidate] = []

    for row in rows:
        reasons: list[str] = []
        if row.get("sliceType") != "P":
            reasons.append("not P slice")
        if row.get("mbTypeName") != "P_L0":
            reasons.append(f"type {row.get('mbTypeName')}")
        if row.get("partitionName") != "D_16x16":
            reasons.append(f"partition {row.get('partitionName')}")

        mv = row.get("mv", [0, 0])
        mvd = row.get("mvd", [0, 0])
        mv_mag = abs(mv[0]) + abs(mv[1])
        if mv_mag == 0:
            reasons.append("zero MV (skip-like)")

        sad = _residual_sad(row.get("lumaSource", []), row.get("lumaPred"))
        if sad < 400:
            reasons.append("residual too flat")

        skipped_neighbor = None
        left = row["mbAddress"] - 1
        if left >= 0 and left in by_addr and by_addr[left].get("mbTypeName") == "P_SKIP":
            skipped_neighbor = left

        # Higher score = better teaching protagonist
        score = 0.0
        if not reasons:
            score += 100
        score += min(mv_mag / 4.0, 25)
        score += min(sad / 200.0, 25)
        if skipped_neighbor is not None:
            score += 15
        if 6 <= row["mbY"] <= 14 and 6 <= row["mbX"] <= 15:
            score += 10  # central face-ish region for foreman CIF

        candidates.append(
            Candidate(
                mb_address=row["mbAddress"],
                mb_x=row["mbX"] * 16,
                mb_y=row["mbY"] * 16,
                mv_x=mv[0],
                mv_y=mv[1],
                mvd_x=mvd[0],
                mvd_y=mvd[1],
                sad=sad,
                score=score,
                eligibility=reasons or ["eligible"],
                skipped_neighbor=skipped_neighbor,
            )
        )

    candidates.sort(key=lambda c: c.score, reverse=True)
    return candidates


def write_scout_report(candidates: list[Candidate], out_path: Path, top_n: int = 15) -> Candidate:
    lines = ["# P_L0_16x16 protagonist scout (deterministic ranking)", ""]
    lines.append("| rank | mb | pos | MV | MVD | residual SAD | score | notes |")
    lines.append("|------|-----|-----|----|-----|--------------|-------|-------|")
    for i, c in enumerate(candidates[:top_n], 1):
        notes = ", ".join(c.eligibility)
        if c.skipped_neighbor is not None:
            notes += f"; skip neighbor {c.skipped_neighbor}"
        lines.append(
            f"| {i} | {c.mb_address} | ({c.mb_x},{c.mb_y}) | ({c.mv_x},{c.mv_y}) | "
            f"({c.mvd_x},{c.mvd_y}) | {c.sad} | {c.score:.1f} | {notes} |"
        )
    out_path.write_text("\n".join(lines) + "\n")
    winner = next((c for c in candidates if c.eligibility == ["eligible"]), candidates[0])
    return winner
