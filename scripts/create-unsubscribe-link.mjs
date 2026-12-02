import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { unsubscribeScriptURL } from '../src/lib/unsubscribe.ts';
import { createSheetsSuppressionStore } from '../src/server/unsubscribe/sheets.ts';

const args = process.argv.slice(2);
if (args.length && (args.length !== 1 || args[0] !== '--query')) {
  console.error(
    'Usage: node --experimental-strip-types scripts/create-unsubscribe-link.mjs [--query]',
  );
  process.exitCode = 1;
} else {
  const input = createInterface({ input: stdin, output: process.stderr, terminal: false });
  try {
    const store = createSheetsSuppressionStore(
      process.env.UNSUBSCRIBE_SCRIPT_URL || unsubscribeScriptURL,
      process.env.UNSUBSCRIBE_SCRIPT_SECRET ?? '',
    );
    const email = await input.question('Recipient email: ');
    stdout.write((await store.createLink(email, args[0] ? 'query' : 'fragment')) + '\n');
  } catch {
    console.error(
      'Could not register the link. Check the recipient address and Apps Script configuration.',
    );
    process.exitCode = 1;
  } finally {
    input.close();
  }
}
