// Playwright --list reporter. Weight whole project/file pairs so file-level
// hooks and serial suites stay together; new projects and specs enter automatically.
import { writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

export default class BrowserShards {
  onBegin(config, suite) {
    // Rounded mean test seconds from main run 48618557994 (three workers).
    const secondsPerTest = new Map([
      ['chromium', 1.5], ['chromium-tablet', 2.5], ['webkit-iphone', 4],
    ]);
    const groups = new Map();
    for (const test of suite.allTests()) {
      const project = test.parent.project().name;
      const file = relative(config.rootDir, test.location.file).split(sep).join('/');
      const selector = `[${project}] › ${file}`;
      groups.set(selector, (groups.get(selector) ?? 0) + (secondsPerTest.get(project) ?? 2));
    }

    // Shard 1 also runs the prelaunch and public checks before its browsers.
    // Convert their roughly 35s of wall time into the same worker-seconds.
    const shards = Array.from({ length: 4 }, () => ({ seconds: 0, selectors: [] }));
    shards[0].seconds = 35 * config.workers;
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
