import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'))
const schemaRoot = 'https://agent-plugins.org/schemas/1.0.0'

test('the Codex marketplace package declares and launches its workflow MCP server', () => {
  const marketplace = readJson(path.join(root, '.agents/plugins/marketplace.json'))
  const { source } = marketplace.plugins.find(({ name }) => name === 'sdd-kit')
  const pluginRoot = path.resolve(root, source.path)
  const manifest = readJson(path.join(pluginRoot, 'plugin.json'))
  const config = readJson(path.join(pluginRoot, 'mcp.json'))

  assert.equal(manifest.$schema, schemaRoot + '/plugin.schema.json')
  assert.equal(config.$schema, schemaRoot + '/mcp.schema.json')
  const openai = manifest.extensions['com.openai']
  const { hooks } = readJson(path.join(pluginRoot, openai.hooks))
  assert.ok(hooks.PreToolUse.length)
  const server = config.mcpServers['sdd-kit']
  assert.equal(server.type, 'stdio')
  assert.equal(server.command, 'node')

  const args = server.args.map((arg) => arg.replaceAll('${PLUGIN_ROOT}', pluginRoot))
  const requests = [
    { id: 1, method: 'initialize', params: { protocolVersion: '2024-11-05' } },
    { id: 2, method: 'tools/list' },
  ].map((request) => JSON.stringify({ jsonrpc: '2.0', ...request }))
  const result = spawnSync(process.execPath, args, {
    input: requests.join('\n') + '\n',
    encoding: 'utf8',
    timeout: 5000,
  })
  assert.ifError(result.error)
  assert.equal(result.status, 0, result.stderr)
  const [init, list] = result.stdout.trim().split('\n').map((line) => JSON.parse(line))
  assert.equal(init.result.serverInfo.name, 'sdd-kit-workflow-bridge')
  assert.ok(list.result.tools.some(({ name }) => name === 'workflow_resume'))
})
