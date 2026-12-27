import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {cpSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {test} from 'node:test'
import manifest from '../component/component.json' with {type:'json'}
import pages from '../component/views/pages.json' with {type:'json'}
import records from '../component/views/records.json' with {type:'json'}
import recent from '../component/widgets/recent.json' with {type:'json'}
import cases from './fixtures/contracts-chat.json' with {type:'json'}
import en from '../component/locales/en.json' with {type:'json'}
import zh from '../component/locales/zh-Hans.json' with {type:'json'}

const cli = process.env.AIDES_COMPONENT_CLI
const result = (operation, status) => cases.find(c => c.operation === operation &&
  c.expect === 'accept' && c.caller === 'agent' && c.output.status === status).output

test('Read-only summaries keep selectors, cursors and edit authority out of Chat', () => {
  assert.equal(recent.chat, undefined)
  for (const [view, operation, layout, keys] of [
    [pages, 'page', 'text', ['title','version']],
    [records, 'query', 'table', ['title','name','value','version']]
  ]) {
    assert.deepEqual(view.chat, [{mode:'summary', connector:'notion', operation, layout,
      fields:keys.map(key => 'items.' + key)}])
    assert.ok(view.dataSources.some(s => s.operation === operation))
    const rows = result(operation, 'ok').items
    assert.ok(rows.length && rows.every(row => keys.every(key => typeof row[key] === 'string')))
    assert.deepEqual(result(operation, 'restricted').items, [])
    for (const locale of [en, zh]) {
      for (const key of keys) assert.ok(locale['field.' + key])
      assert.ok(locale[view.emptyState.slice(6)])
      assert.notEqual(locale[pages.emptyState.slice(6)], locale[records.emptyState.slice(6)])
    }
  }
})

test('Paginated results can contain duplicate titles and edits use only the observed row', () => {
  const first = result('query', 'ok')
  assert.ok(first.next)
  assert.deepEqual(result('query', 'empty').items, [])
  const partial = result('query', 'partial')
  assert.ok(partial.items.length && !partial.next)
  const [a,b] = first.items
  assert.equal(a.title, b.title)
  for (const key of ['id','version','value']) assert.notEqual(a[key], b[key])
  const edit = records.actions.find(a => a.operation === 'editproperty')
  assert.deepEqual(edit.input, {
    resource:'$data.query.resource', id:'$row.id', version:'$row.version', old:'$row.value',
    property:'$row.property', name:'$row.name', type:'$row.type', value:'$state.replacement'
  })
})

test('The CLI requires Chat support and rejects cross-binding reads and private fields',
  {skip:!cli}, t => {
    const dir = mkdtempSync(join(tmpdir(), 'notion-chat-'))
    t.after(() => rmSync(dir, {recursive:true, force:true}))
    const root = join(dir, 'component')
    cpSync(new URL('../component/', import.meta.url), root, {recursive:true})
    function inspect(expectedStatus) {
      const run = spawnSync(process.execPath, [cli, 'inspect', root, '--json'], {encoding:'utf8'})
      assert.equal(run.status, expectedStatus, run.stderr)
      return JSON.parse(run.status ? run.stderr : run.stdout)
    }
    const valid = inspect(0)
    assert.deepEqual(valid.chatPages, ['views/pages.json','views/records.json'])
    assert.deepEqual(valid.hostRequirements, {service:1, chatSummary:1, widgetPresentation:1})
    const path = join(root, 'views/records.json')
    for (const [patch, code] of [
      [{fields:['resource']}, 'chat'],
      [{fields:['items.unexpected']}, 'chat'],
      [{connector:'other'}, 'dependency'],
      [{action:'editblock'}, 'dependency'],
      [{autoRun:true}, 'unknownField']
    ]) {
      writeFileSync(path, JSON.stringify({...records, chat:[{...records.chat[0], ...patch}]}))
      const failure = inspect(1)
      assert.match(failure.field, /views\/records\.json.*chat/)
      assert.equal(failure.code, code)
    }
    writeFileSync(path, JSON.stringify(records))
    for (const minAidesVersion of ['0.8.2','0.8.5']) {
      writeFileSync(join(root, 'component.json'), JSON.stringify({...manifest, minAidesVersion}))
      const failure = inspect(1)
      assert.equal(failure.code, 'version')
      assert.equal(failure.field, 'component.json#/minAidesVersion')
    }
})
