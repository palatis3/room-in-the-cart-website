"""Render the same localized menu and shopping list used in the browser."""
from pathlib import Path
import subprocess


def render(locale):
    directory = Path(__file__).resolve().parent
    return subprocess.run(
        [
            "node", "--input-type=module", "--eval",
            "import {render} from './assets/weekly-menu.js';"
            "process.stdout.write(render(process.argv[1]));",
            locale,
        ],
        cwd=directory, check=True, capture_output=True, text=True,
    ).stdout
