import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const schemaPath = join(root, 'capture/schema/journey-v1.schema.json');
const bundles = [
  join(root, 'app/public/data/fixture/journey.json'),
  join(root, 'app/public/data/captured/journey.json'),
].filter((path) => existsSync(path));

const schema = JSON.parse(readFileSync(schemaPath, 'utf8'));
const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);
const validate = ajv.compile(schema);

let failed = false;
for (const bundlePath of bundles) {
  const bundle = JSON.parse(readFileSync(bundlePath, 'utf8'));
  if (!validate(bundle)) {
    console.error(`Bundle validation failed: ${bundlePath}`);
    console.error(ajv.errorsText(validate.errors, { separator: '\n' }));
    failed = true;
    continue;
  }
  console.log(`Validated bundle: ${bundle.bundleId} (${bundlePath})`);
}

if (failed) process.exit(1);
