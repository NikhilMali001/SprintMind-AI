const fs = require('fs');
const semver = require('semver');
const s = fs.readFileSync('package-lock.json', 'utf8');
const re = /"version"\s*:\s*"(.*?)"/g;
let m;
let invalid = [];
while ((m = re.exec(s)) !== null) {
  const v = m[1].trim();
  if (v === '') continue;
  if (!semver.valid(v) && !semver.validRange(v)) {
    invalid.push(v);
    if (invalid.length >= 20) break;
  }
}
console.log('invalid count=', invalid.length);
if (invalid.length) console.log(invalid.join('\n'));
