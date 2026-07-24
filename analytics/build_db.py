from __future__ import annotations

import csv
import json
import sqlite3
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
PRESSURE_CSV = ROOT.parent / "pressing-trap-lab" / "artifacts" / "zone_summary.csv"
PRESSURE_EVENTS = ROOT.parent / "pressing-trap-lab" / "artifacts" / "pressure_events.csv"
SHOT_CSV = ROOT.parent / "invincibles-xg" / "artifacts" / "shot_predictions.csv"


def read_rows(path: Path) -> list[dict]:
    with path.open(newline="") as handle:
        return list(csv.DictReader(handle))


def main() -> None:
    DATA.mkdir(exist_ok=True)
    if not all(path.exists() for path in [PRESSURE_CSV, PRESSURE_EVENTS, SHOT_CSV]):
        raise SystemExit("Run the xG and pressing project CLIs before building app data.")
    zones = read_rows(PRESSURE_CSV)
    pressures = read_rows(PRESSURE_EVENTS)
    shots = read_rows(SHOT_CSV)
    database = sqlite3.connect(DATA / "analysis.sqlite")
    database.execute("DROP TABLE IF EXISTS pressure_zones")
    database.execute(
        """CREATE TABLE pressure_zones (
        third TEXT, channel TEXT, pressures INTEGER,
        actual_regain_rate REAL, predicted_regain_rate REAL, shot_rate REAL,
        productive_regains INTEGER, reliable_regain_rate REAL
        )"""
    )
    database.executemany(
        "INSERT INTO pressure_zones VALUES (:third,:channel,:pressures,:actual_regain_rate,:predicted_regain_rate,:shot_rate,:productive_regains,:reliable_regain_rate)",
        zones,
    )
    priority = database.execute(
        "SELECT third, channel FROM pressure_zones WHERE pressures >= 20 ORDER BY reliable_regain_rate DESC LIMIT 1"
    ).fetchone()
    database.commit()
    database.close()

    zone_json = []
    third_x = {"defensive": 0, "middle": 4, "attacking": 8}
    channel_y = {"left": 0, "central": 2.67, "right": 5.33}
    for row in zones:
        zone_json.append(
            {
                "third": row["third"],
                "channel": row["channel"],
                "x_bin": third_x[row["third"]],
                "y_bin": channel_y[row["channel"]],
                "pressures": int(row["pressures"]),
                "actual_regain_rate": float(row["actual_regain_rate"]),
                "predicted_regain_rate": float(row["predicted_regain_rate"]),
                "reliable_regain_rate": float(row["reliable_regain_rate"]),
                "shot_rate": float(row["shot_rate"]),
            }
        )
    regain_rate = sum(int(row["productive_regain"]) for row in pressures) / len(pressures)
    priority_label = f"{priority[0].title()} · {priority[1]}" if priority else "Review required"
    summary = {
        "pressures": len(pressures),
        "regain_rate": regain_rate,
        "shots": len(shots),
        "priority_zone": priority_label,
        "coaching_question": (
            f"What creates the high regain rate in the {priority_label.lower()} zone—and "
            "does video show a repeatable trigger or a sample artefact?"
        ),
    }
    compact_shots = [
        {
            "team": row["team"],
            "player": row["player"],
            "x": float(row["x"]),
            "y": float(row["y"]),
            "xg": float(row["model_xg"]),
            "goal": int(row["goal"]),
        }
        for row in shots
    ]
    (DATA / "pressing_zones.json").write_text(json.dumps(zone_json, indent=2) + "\n")
    (DATA / "summary.json").write_text(json.dumps(summary, indent=2) + "\n")
    (DATA / "shots.json").write_text(json.dumps(compact_shots, indent=2) + "\n")
    print(f"Built analyst data in {DATA}")


if __name__ == "__main__":
    main()
