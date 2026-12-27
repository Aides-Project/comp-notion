import assert from 'node:assert/strict'
import {test} from 'node:test'
import connector from '../component/connectors/notion.json' with {type:'json'}
import cases from './fixtures/contracts.json' with {type:'json'}

const operation = id => connector.operations.find(o => o.id === id)

test('Search stays in a page and exposes depth with immutable block identity', () => {
  const blocks = operation('blocks')
  assert.deepEqual(Object.keys(blocks.input.properties), ['resource','search'])
  assert.deepEqual(blocks.output.properties.items.items.properties.depth, {type:'integer',minimum:0})
  const rows = cases.filter(c => c.operation === 'blocks' && c.expect === 'accept')
    .flatMap(c => c.output.items)
  assert.ok(rows.some(r => r.editable && r.depth > 0 && r.version && r.id))
  assert.ok(rows.some(r => !r.editable && r.type === 'unsupported'))
})

test('Source queries report the applied field and preserve pagination and availability', () => {
  const query = operation('query')
  assert.deepEqual(query.input.properties.type.enum, ['', 'title', 'rich_text', 'checkbox'])
  const {items,next,status,retryAfter} = query.output.properties
  for (const field of ['property','name','type','version','value','id','editable']) {
    assert.ok(items.items.required.includes(field))
  }
  assert.equal(next.type,'string')
  assert.equal(retryAfter.type,'integer')
  for (const state of ['empty','restricted','rateLimited','unavailable','partial']) assert.ok(status.enum.includes(state))
  const pages = cases.filter(c => c.operation === 'query' && c.output?.items[0]?.type === 'checkbox')
  assert.deepEqual(pages[1].input,{...pages[0].input, cursor:pages[0].output.next})
})
