import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const schemaPath = join(root, 'capture/schema/journey-v1.schema.json');
const bundlePath = join(root, 'app/public/data/fixture/journey.json');

const schema = JSON.parse(readFileSync(schemaPath, 'utf8'));
const bundle = JSON.parse(readFileSync(bundlePath, 'utf8'));

const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);
const validate = ajv.compile(schema);

if (!validate(bundle)) {
  console.error('Fixture bundle validation failed:');
  console.error(ajv.errorsText(validate.errors, { separator: '\n' }));
  process.exit(1);
}

console.log(`Validated bundle: ${bundle.bundleId}`);
