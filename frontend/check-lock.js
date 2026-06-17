const fs = require('fs');
const s = fs.readFileSync('package-lock.json', 'utf8');
const re = /"version"\s*:\s*"(.*?)"/g;
let m;
let count = 0;
while ((m = re.exec(s)) !== null) {
  if (m[1].trim() === '') count++;
}
console.log('empty version count=', count);
