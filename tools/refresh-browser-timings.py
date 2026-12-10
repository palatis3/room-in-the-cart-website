"""Refresh four-job Playwright weights from successful GitHub Actions log ZIPs."""
import argparse
from collections import defaultdict
import json
from pathlib import Path
import re
from statistics import median
from zipfile import ZipFile


def read_run(archive):
    durations = defaultdict(list)
    time_unit = {'ms': 0.001, 's': 1, 'm': 60}
    case = re.compile(r'✓\s+\d+ \[([^\]]+)\] › qa/(.+?\.spec\.mjs):\d+:\d+ › .+ \(([\d.]+)(ms|s|m)\)\s*$')
    with ZipFile(archive) as logs:
        jobs = [name for name in logs.namelist() if re.fullmatch(r'\d+_Website browser tests \([1-4]_4\)\.txt', name)]
        if len(jobs) != 4:
            raise ValueError(f'{archive}: expected four complete browser job logs')
        for job in jobs:
            lines = logs.read(job).decode().splitlines()
            passed = [int(m[1]) for line in lines if (m := re.search(r'\s(\d+) passed \(', line))]
            cases = [m for line in lines if (m := case.search(line))]
            if len(passed) != 1 or not cases or len(cases) != passed[0]:
                raise ValueError(f'{archive}: incomplete Playwright timings in {job}')
            for project, file, amount, unit in (m.groups() for m in cases):
                durations[project, file].append(float(amount) * time_unit[unit])
    return durations


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('logs', nargs='+', type=Path)
    parser.add_argument('--output', type=Path, default=Path(__file__).with_name('browser-timings.json'))
    args = parser.parse_args()
    runs = [read_run(log) for log in args.logs]
    # Normalize for faster and slower hosts before taking the per-file median.
    means = [sum(map(sum, run.values())) / sum(map(len, run.values())) for run in runs]
    typical = median(means)
    samples = defaultdict(list)
    for run, mean in zip(runs, means):
        for group, durations in run.items():
            samples[group].append(sum(durations) / len(durations) * typical / mean)
    weights = defaultdict(dict)
    for (project, file), values in sorted(samples.items()):
        weights[project][file] = max(0.01, round(median(values), 2))
    args.output.write_text(json.dumps(weights, indent=2) + '\n')


if __name__ == '__main__':
    main()
