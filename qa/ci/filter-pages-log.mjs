import { createInterface } from 'node:readline';

// Filter before the readiness helper or artifact uploader can see the line.
// Drop complete header lines, including serialized JSON with escaped quotes.
const lines = createInterface({ input: process.stdin, crlfDelay: Infinity });
for await (const line of lines) {
  if (/proxy[-_ ]?shared[-_ ]?secret|proxyToUserWorkerAuthenticationSecret/i.test(line)) {
    console.log('[redacted local proxy credentials]');
    continue;
  }
  console.log(line
    .replace(/(?:[a-z]:[\\/]+Users|\/Users|\/home)[\\/]+[^\\/\s"']+/gi, '<home>')
    .replace(/[\w.+%-]+@[\w.-]+\.[a-z]{2,}/gi, '<email>'));
}
