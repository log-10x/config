// The ready-made field profiles in pipelines/run/fields. The engine stops at
// launch on an option no unit declares, so a profile may set only the options
// the field parser's schema.json and the timestamp unit's schema list. It must
// open with `tenx: run` to load as an @file argument.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const unitDir = join(here, '..', 'pipelines', 'run', 'transform', 'fields');
const dir = join(here, '..', 'pipelines', 'run', 'fields');
const schema = JSON.parse(readFileSync(join(unitDir, 'schema.json'), 'utf8')).properties;
const timestamp = JSON.parse(readFileSync(join(unitDir, '..', 'timestamp', 'schema.json'), 'utf8')).properties.timestamp.properties;
const profiles = readdirSync(dir).filter((f) => f.endsWith('.yaml')).sort();
const readerNames = /Possible values: \[([^\]]+)\]/.exec(schema.field.properties.readers.markdownDescription)[1].split(', ');

// A copy of the engine's label codes, which the labelled form writes in place of
// field names. It must stay byte for byte the engine's.
const codesFile = join(dir, 'codes', 'label-codes.tsv');
const codesSha256 = '2a4c948ec4ad1d56c68c3d060ff93e15a09bf3811d28fb41192c05c66ed75414';
const codedNames = new Set(readFileSync(codesFile, 'utf8').split('\n').filter(Boolean).map((line) => line.split('\t')[1]));
const formNames = /Possible values: \[([^\]]+)\]/.exec(schema.compactFieldsForm.markdownDescription)[1].split(', ');

function scalar(text) {
  if (text.startsWith('[') && text.endsWith(']')) {
    const items = text.slice(1, -1).match(/"(?:[^"\\]|\\.)*"|'(?:[^']|'')*'|[^,\s][^,]*/g) ?? [];
    return items.map((item) => scalar(item.trim()));
  }
  if (text.startsWith('"')) return JSON.parse(text);
  if (text.startsWith("'")) return text.slice(1, -1).replaceAll("''", "'");
  if (text === 'true' || text === 'false') return text === 'true';
  if (/^-?\d+$/.test(text)) return Number(text);
  return text;
}

// Reads the YAML forms a profile uses: top-level keys, one level of nested keys
// and block lists. Any other line fails the read.
function read(file) {
  const doc = {};
  let parent = null;
  readFileSync(join(dir, file), 'utf8').split('\n').forEach((line, i) => {
    if (line.trim() === '' || line.trimStart().startsWith('#')) return;
    let m;
    if ((m = /^(\w+):(?: (.+))?$/.exec(line))) {
      assert.ok(!(m[1] in doc), `${file}:${i + 1} repeats ${m[1]}`);
      doc[m[1]] = m[2] === undefined ? null : scalar(m[2]);
      parent = m[2] === undefined ? m[1] : null;
    } else if (parent && (m = /^ {2}- (.+)$/.exec(line))) {
      doc[parent] ??= [];
      assert.ok(Array.isArray(doc[parent]), `${file}:${i + 1} mixes a list into ${parent}`);
      doc[parent].push(scalar(m[1]));
    } else if (parent && (m = /^ {2}(\w+): (.+)$/.exec(line))) {
      doc[parent] ??= {};
      assert.ok(!Array.isArray(doc[parent]) && !(m[1] in doc[parent]), `${file}:${i + 1} repeats ${m[1]}`);
      doc[parent][m[1]] = scalar(m[2]);
    } else {
      assert.fail(`${file}:${i + 1} is not a form a profile uses: ${line}`);
    }
  });
  return doc;
}

function assertType(file, key, value, spec) {
  const kind = Array.isArray(value) ? 'array' : typeof value;
  assert.ok(spec.type.includes(kind), `${file}: ${key} is ${kind}, the option takes ${spec.type}`);
  if (kind === 'array') value.forEach((v) => assert.equal(typeof v, 'string', `${file}: ${key} holds ${v}`));
}

test('the folder holds profiles', () => {
  assert.ok(profiles.length > 0);
});

test('the label codes file is the engine\'s', () => {
  assert.equal(createHash('sha256').update(readFileSync(codesFile)).digest('hex'), codesSha256);
});

// Splunk indexes each term in lower case, so no two codes may be equal in any letter case. Each code is an uppercase
// letter followed by an uppercase letter or a digit.
test('no two label codes are equal in any letter case', () => {
  const codes = readFileSync(codesFile, 'utf8').split('\n').filter(Boolean).map((line) => line.split('\t')[0]);
  for (const code of codes) assert.match(code, /^[A-Z][A-Z0-9]$/);
  assert.equal(new Set(codes.map((code) => code.toLowerCase())).size, codes.length);
});

// The engine stops at launch on a listed name that has no code.
test('every field written as Name=value has a code', () => {
  const list = /^compactFieldsNamed: (\S+)$/m.exec(readFileSync(join(unitDir, 'config.yaml'), 'utf8'));
  assert.ok(list, 'compactFieldsNamed is a list');
  for (const name of list[1].split(',')) {
    assert.ok(codedNames.has(name), `${name} is in the codes file`);
  }
});

// Every run app loads each YAML file under run/transform, so a profile there
// would apply to every launch.
test('the field parser folder holds only its default config', () => {
  assert.deepEqual(readdirSync(unitDir).filter((f) => /\.ya?ml$/.test(f)), ['config.yaml']);
});

for (const file of profiles) {
  test(`${file} sets only declared options`, () => {
    const doc = read(file);
    assert.equal(Object.keys(doc)[0], 'tenx', 'tenx is the first key');
    assert.equal(doc.tenx, 'run');
    for (const [key, value] of Object.entries(doc)) {
      if (key === 'timestamp') {
        for (const [name, v] of Object.entries(value)) {
          assert.ok(name in timestamp, `${file}: timestamp.${name} is not a timestamp option`);
          assertType(file, `timestamp.${name}`, v, timestamp[name]);
        }
        continue;
      }
      assert.ok(key in schema, `${file}: ${key} is not an option of this unit`);
      if (key === 'tenx') continue;
      if (key === 'field') {
        for (const [name, v] of Object.entries(value)) {
          assert.ok(name in schema.field.properties, `${file}: field.${name} is not an option of this unit`);
          assertType(file, `field.${name}`, v, schema.field.properties[name]);
        }
      } else {
        assertType(file, key, value, schema[key]);
      }
    }
  });

  test(`${file} lists compact fields its readers can give`, () => {
    const doc = read(file);
    const readers = doc.field?.readers;
    assert.ok(Array.isArray(readers) && readers.length > 0, 'field.readers is set');
    readers.forEach((r) => assert.ok(readerNames.includes(r), `${r} is a reader`));
    assert.ok(Array.isArray(doc.compactFields) && doc.compactFields.length > 0, 'compactFields is set');
    const seen = new Set();
    for (const entry of doc.compactFields) {
      assert.ok(!seen.has(entry), `${entry} is listed twice`);
      seen.add(entry);
      assert.match(entry, /^[^=]+(=[^=]+)?$/, `${entry} is name or name=outputName`);
    }
  });

  // The engine stops at launch on a labelled output name it cannot write as a key.
  test(`${file} writes every output name the labelled form can carry`, () => {
    const doc = read(file);
    if (doc.compactFieldsForm === undefined) return;
    assert.ok(formNames.includes(doc.compactFieldsForm), `compactFieldsForm ${doc.compactFieldsForm} is one of ${formNames}`);
    if (doc.compactFieldsForm !== 'labelled') return;
    for (const entry of doc.compactFields) {
      if ((entry === '*') || entry.endsWith('.*')) continue;
      const out = entry.split('=')[1] ?? entry;
      assert.notEqual(out, 'tenx_sourcetype', `${entry} writes the sender's field`);
      if (codedNames.has(out)) continue;
      assert.match(out, /^[A-Za-z_][A-Za-z0-9_./-]*$/, `${entry} writes ${out}, which is not a key`);
      assert.notEqual(out, '_', `${entry} writes the slot key`);
      assert.doesNotMatch(out, /^[A-Za-z][A-Za-z0-9]$/, `${entry} writes ${out}, which has a code's shape`);
    }
  });

  // Splunk names a field inside a JSON array with {}, where the json reader writes [].
  test(`${file} writes JSON array fields under Splunk's names`, () => {
    const doc = read(file);
    if (!doc.field.readers.includes('json')) return;
    for (const entry of doc.compactFields) {
      const [name, out = name] = entry.split('=');
      assert.ok(!out.includes('[]'), `${entry} writes ${out}; Splunk names it ${out.replaceAll('[]', '{}')}`);
      assert.equal(name.includes('[]'), out.includes('{}'), `${entry} names an array field under a plain name`);
    }
  });
}

// The add-ons name every <Data Name='X'> of EventData X, so these profiles write each one under its own name.
for (const [file, wildcards] of [
  ['windows-security-xml.yaml', ['Event.EventData.*', 'Event.UserData.LogFileCleared.*']],
  ['sysmon.yaml', ['Event.EventData.*']],
]) {
  test(`${file} writes every Data name under its own name`, () => {
    const entries = read(file).compactFields;
    wildcards.forEach((w) => assert.ok(entries.includes(w), `${file} lists ${w}`));
  });
}

// A name read as a list or to the end of the text gives a value only through compactFields.
for (const file of profiles) {
  test(`${file} attaches every name it reads as a list or to the end of the text`, () => {
    const doc = read(file);
    const sources = new Set(doc.compactFields.map((entry) => entry.split('=')[0]));
    for (const key of ['lineListNames', 'lineRestNames']) {
      for (const name of doc.field[key] ?? []) {
        assert.ok(sources.has(name), `${file}: field.${key} names ${name}, which no compactFields entry attaches`);
      }
    }
  });
}

// Each key is written under its section and key, each part cleaned as Splunk cleans an extracted key.
// A dot followed by a space is part of a key, as in Min. Password Age. Logon Type has one name in every section, so
// TERM(Logon_Type=3) finds each event that has it.
test('windows-security-classic.yaml names each key by its section and key', () => {
  const clean = (part) => part.replace(/[^A-Za-z0-9]/g, '_').replace(/^[_0-9]+/, '');
  const doc = read('windows-security-classic.yaml');
  assert.equal(doc.compactFieldsForm, 'labelled');
  for (const entry of doc.compactFields) {
    if (entry.endsWith('.*')) continue;
    const [name, out = name] = entry.split('=');
    const key = name === 'Logon Information.Logon Type' ? 'Logon Type' : name;
    assert.equal(out, key.split(/\.(?! )/).map(clean).join('.'), `${entry} writes ${out}`);
  }
  for (const name of ['Logon Type', 'Logon Information.Logon Type']) {
    assert.ok(doc.compactFields.includes(`${name}=Logon_Type`), `${name} is written as Logon_Type`);
  }
});
