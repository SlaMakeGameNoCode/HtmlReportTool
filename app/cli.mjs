#!/usr/bin/env node
// DOC.LAB from the command line: the same tools the MCP server gives, for agents and scripts that have no MCP.
//   doc-lab goi                                   lists the tools
//   doc-lab goi <tool> '<json arguments>'         e.g. doc-lab goi list_jobs '{"project":"/path/to/project"}'
//   doc-lab goi <tool> --tep <file.json>          arguments read from a JSON file (the way that works in every shell: PowerShell
//                                                 and cmd do not pass a JSON text through whole)
// (Without the launcher: node app/cli.mjs <tool> ...)  Exit code 0: done, the result is on stdout. 1: the tool refused,
// the reason is on stderr. 2: the arguments are not JSON.
import fs from 'node:fs';
import { TOOLS, callTool } from './tools.mjs';

const [name, a, b] = process.argv.slice(2);
if (!name || name === '--help' || name === '-h') {
  console.log('doc-lab goi <tool> [\'{"json": "arguments"}\' | --tep <file.json>]\n\n' + TOOLS.map(t => `${t.name}\n    ${t.description}`).join('\n'));
  process.exit(0);
}
let args = {};
try { args = a === '--tep' ? JSON.parse(fs.readFileSync(b, 'utf8').replace(/^\uFEFF/, '')) : a ? JSON.parse(a) : {}; }
catch (e) { console.error(`arguments: not JSON (${e.message})`); process.exit(2); }
const r = await callTool(name, args);
const text = r.content.map(c => c.text).join('\n');
if (r.isError) { console.error(text); process.exitCode = 1; } else console.log(text);
