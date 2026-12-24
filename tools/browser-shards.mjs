// Playwright --list reporter. Weight whole project/file pairs so file-level
// hooks and serial suites stay together; new projects and specs enter automatically.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const fileTimings = JSON.parse(readFileSync(new URL('./browser-timings.json', import.meta.url), 'utf8'));

export default class BrowserShards {
  onBegin(config, suite) {
    // New or renamed files use the browser average until the next timing refresh.
    const secondsPerTest = new Map([
      ['chromium', 1.5], ['chromium-tablet', 2.5], ['webkit-iphone', 4],
    ]);
    const groups = new Map();
    for (const test of suite.allTests()) {
      const project = test.parent.project().name;
      const file = relative(config.rootDir, test.location.file).split(sep).join('/');
      const selector = `[${project}] › ${file}`;
      const seconds = fileTimings[project]?.[file] ?? secondsPerTest.get(project) ?? 2;
      groups.set(selector, (groups.get(selector) ?? 0) + seconds);
    }

    // Shard 1 also runs the prelaunch and public checks before its browsers.
    // Its extra setup took a median 130s across the five timing runs.
    // Charge the time before the browsers start to each available worker.
    const shards = Array.from({ length: 4 }, () => ({ seconds: 0, selectors: [] }));
    shards[0].seconds = 130 * config.workers;
    const longestFirst = [...groups].sort(([a, aSeconds], [b, bSeconds]) =>
      bSeconds - aSeconds || a.localeCompare(b, 'en'));
    for (const [selector, seconds] of longestFirst) {
      const lightest = shards.reduce((best, shard) => shard.seconds < best.seconds ? shard : best);
      lightest.selectors.push(selector);
      lightest.seconds += seconds;
    }

    for (const [index, shard] of shards.entries()) {
      writeFileSync(join(process.env.RUNNER_TEMP, `browser-shard-${index + 1}.txt`), shard.selectors.join('\n') + '\n');
    }
  }

  onError(error) {
    console.error(error.message);
  }
}
