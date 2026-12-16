const fs = require('node:fs');

const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const cargoTomlPath = 'apps/habit-maker-desktop/src-tauri/Cargo.toml';
const cargoToml = fs.readFileSync(cargoTomlPath, 'utf8');
const lines = cargoToml.split(/(?<=\n)/);
const packageSectionStart = lines.findIndex(
  (line) => line.trim() === '[package]',
);

if (packageSectionStart === -1) {
  throw new Error(`${cargoTomlPath} is missing its [package] section`);
}

const nextSectionStart = lines.findIndex(
  (line, index) => index > packageSectionStart && line.trim().startsWith('['),
);
const packageSectionEnd =
  nextSectionStart === -1 ? lines.length : nextSectionStart;
const versionLineIndex = lines.findIndex(
  (line, index) =>
    index > packageSectionStart &&
    index < packageSectionEnd &&
    /^version\s*=/.test(line),
);
const versionMatch =
  versionLineIndex === -1
    ? null
    : lines[versionLineIndex].match(/^version\s*=\s*"([^"]+)"\s*(?:\r?\n)?$/);

if (!versionMatch) {
  throw new Error(`${cargoTomlPath} is missing package.version`);
}

if (process.argv.includes('--check')) {
  if (versionMatch[1] !== packageJson.version) {
    throw new Error(
      `Desktop Cargo version (${versionMatch[1]}) does not match package.json (${packageJson.version})`,
    );
  }

  console.log(
    `Desktop Cargo version matches package.json (${packageJson.version})`,
  );
  process.exit(0);
}

lines[versionLineIndex] = lines[versionLineIndex].replace(
  /"[^"]+"/,
  `"${packageJson.version}"`,
);

fs.writeFileSync(cargoTomlPath, lines.join(''));
console.log(`Updated desktop Cargo version to ${packageJson.version}`);
