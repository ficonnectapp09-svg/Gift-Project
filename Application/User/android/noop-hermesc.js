const fs = require('fs');
const args = process.argv.slice(2);
const outIdx = args.indexOf('-out');
if (outIdx !== -1 && args[outIdx + 1] && args[outIdx + 2]) {
  fs.copyFileSync(args[outIdx + 2], args[outIdx + 1]);
} else {
  process.exit(1);
}
