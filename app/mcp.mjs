#!/usr/bin/env node
// DOC.LAB MCP server (stdio). The tools work on the project's files directly (app/tools.mjs, app/trang.mjs);
// this process starts nothing by itself. Only the open_viewer tool starts the app, when an agent calls it.
//   env DOCLAB_PORT     port of the app server (8161)
//   env DOCLAB_ROOTS    folders a project may live in, separated like PATH: ":" (";" on Windows). Default: the home folder
//   env DOCLAB_DATA     where the app keeps its list of projects (default: ~/DataRam/doc-lab, else ~/.doc-lab)
//   env DOCLAB_LAUNCH   launcher that starts the app and opens its window (default on Linux: the doc-lab command)
//   env DOCLAB_BROWSER  command that opens a URL, used when there is no launcher (default: the system's default browser)
import readline from 'node:readline';

const send = m => process.stdout.write(JSON.stringify(m) + '\n');
let tools; // loaded on first use, so an idle session keeps this process small
const load = async () => (tools ??= await import('./tools.mjs'));

async function handle(m) {
  if (m.method === 'initialize') { const t = await load(); return { protocolVersion: m.params?.protocolVersion || '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'doc-lab', version: t.VERSION }, instructions: t.INSTRUCTIONS }; }
  if (m.method === 'ping') return {};
  if (m.method === 'tools/list') return { tools: (await load()).TOOLS };
  if (m.method === 'tools/call') return (await load()).callTool(m.params?.name, m.params?.arguments || {});
  if (m.method === 'resources/list') return { resources: [] };
  if (m.method === 'prompts/list') return { prompts: [] };
  const e = new Error('method not found'); e.code = -32601; throw e;
}

const rl = readline.createInterface({ input: process.stdin });
let running = 0, closed = false; // a call that is still running when the client hangs up gets to finish its write
const done = () => { if (closed && !running) process.exit(0); };
rl.on('line', async line => {
  if (!line.trim()) return;
  let m; try { m = JSON.parse(line); } catch { return send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'parse error' } }); }
  if (m.id === undefined || m.id === null) return; // a notification needs no answer
  running++;
  try { send({ jsonrpc: '2.0', id: m.id, result: await handle(m) }); }
  catch (e) { send({ jsonrpc: '2.0', id: m.id, error: { code: e.code || -32603, message: String(e.message || e) } }); }
  finally { running--; done(); }
});
rl.on('close', () => { closed = true; done(); });
