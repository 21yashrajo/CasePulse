"""Reproduce the public case study with a second implementation of the SQL flags."""
import csv
from pathlib import Path


def measure(rows, window):
    last_seen = {}
    repeats = cases = 0
    for row in sorted(rows, key=lambda r: (int(r['day']), int(r['id']))):
        key = row['seller'], row['topic']
        day = int(row['day'])
        if day >= 0:
            cases += 1
            if key in last_seen and day - last_seen[key] <= window:
                repeats += 1
        last_seen[key] = day
    return repeats, cases


if __name__ == '__main__':
    with Path('raw.csv').open(newline='') as source:
        data = list(csv.DictReader(source))
    for days in (7, 14):
        hits, total = measure(data, days)
        print(f'{days:2} days | {hits}/{total} | {hits/total:.1%}')
    assert measure(data, 14) == (388, 1709)
    assert measure(data, 7) == (349, 1709)
