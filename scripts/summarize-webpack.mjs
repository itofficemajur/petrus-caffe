import { readFile, writeFile } from 'node:fs/promises';

const [statsPath, profilePath, output] = process.argv.slice(2);
if (!statsPath || !profilePath || !output) {
  throw new Error(
    'Usage: node scripts/summarize-webpack.mjs client-stats.json homepage-profile.json output.json',
  );
}
const stats = JSON.parse(await readFile(statsPath, 'utf8'));
const profile = JSON.parse(await readFile(profilePath, 'utf8'));
const scriptAssets = new Set(
  profile.results[0].requests
    .filter((request) => request.phase === 'idle' && request.type === 'Script')
    .map((request) => decodeURIComponent(new URL(request.url).pathname.replace('/_next/', ''))),
);
const initialChunkIds = new Set(
  stats.chunks
    .filter((chunk) => chunk.files.some((file) => scriptAssets.has(file)))
    .map((chunk) => chunk.id),
);
const modules = new Map();
function visit(entry, inheritedChunks = []) {
  const chunks = entry.chunks?.length ? entry.chunks : inheritedChunks;
  if (entry.modules?.length) {
    for (const child of entry.modules) {
      visit(child, chunks);
    }
  } else if (chunks.some((chunk) => initialChunkIds.has(chunk))) {
    modules.set(entry.name, {
      name: entry.name,
      bytes: entry.size,
      chunks,
      reasons: entry.reasons?.map((reason) => ({
        from: reason.moduleName,
        request: reason.userRequest,
        type: reason.type,
      })),
    });
  }
}
for (const entry of stats.modules ?? []) {
  visit(entry);
}
const optional = [...modules.values()].filter((entry) =>
  /(@zag-js\/(date-picker|number-input|popover|radio-group)|@ark-ui\/react\/.*(date-picker|number-input|popover|radio-group)|@internationalized\/date|components\/(reservations|gallery)|components\/ui\/chakra)/.test(
    entry.name,
  ),
);
const summary = {
  initialAssets: [...scriptAssets],
  matchedInitialChunks: [...initialChunkIds],
  moduleCount: modules.size,
  optionalModuleCount: optional.length,
  optionalSourceBytes: optional.reduce((sum, entry) => sum + entry.bytes, 0),
  optionalModules: optional,
  largestModules: [...modules.values()].sort((a, b) => b.bytes - a.bytes).slice(0, 30),
};
await writeFile(output, JSON.stringify(summary, null, 2));
console.log(
  JSON.stringify(
    {
      initialAssets: scriptAssets.size,
      matchedInitialChunks: initialChunkIds.size,
      moduleCount: modules.size,
      optionalModuleCount: optional.length,
      optionalSourceBytes: summary.optionalSourceBytes,
      optionalNames: optional.map((entry) => entry.name),
    },
    null,
    2,
  ),
);
