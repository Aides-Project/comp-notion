import assert from 'node:assert/strict'
import {test} from 'node:test'
import manifest from '../component/component.json' with {type:'json'}
import connector from '../component/connectors/notion.json' with {type:'json'}

test('Notion is a scoped host capability with one fixed origin', () => {
  assert.equal(manifest.minAidesVersion, '0.8.6')
  assert.deepEqual(manifest.connectors, [{id:'notion', name:'Notion', entry:'connectors/notion.json'}])
  assert.deepEqual(connector.connections, [{id:'notion', origin:'https://api.notion.com'}])
  assert.deepEqual(connector.resources, [{id:'target', type:'resource'}])
  for (const op of connector.operations) {
    assert.equal(op.connection, 'notion')
    assert.deepEqual(op.resources, ['target'])
    assert.equal(op.input.properties.resource.format, 'resource')
    assert.equal(op.input.additionalProperties, false)
    assert.equal(op.output.additionalProperties, false)
    assert.deepEqual(op.execution, {adapter:'host', version:1, capability:'service',
                                   action:op.effects[0], profile:{id:'notion'}})
    assert.deepEqual(op.effects.slice(1), ['outbound'])
    assert.deepEqual(op.availability, op.id === 'query' ? ['agent','view','widget'] : ['agent','view'])
  }
})

test('Page and source inspection use resource selectors only', () => {
  for (const id of ['page','schema']) {
    const op = connector.operations.find(op => op.id === id)
    assert.deepEqual(Object.keys(op.input.properties), ['resource'])
    assert.equal(op.execution.action, 'read')
    assert.deepEqual(op.output.required, ['status','resource','source','asOf','path','version','items'])
  }
})

test('Page grants and source grants have distinct selector shapes and receipt states', () => {
  const uuid = '00000000-0000-4000-8000-000000000001'
  const page = [uuid,'page',uuid].join('/')
  const source = [uuid,'source',uuid,uuid].join('/')
  const targets = {
    page, blocks:page, createpage:page, append:page, editblock:page,
    schema:source, query:source, createrecord:source, editproperty:source
  }
  for (const op of connector.operations) {
    const size = targets[op.id].length
    const read = op.execution.action === 'read'
    const out = op.output.properties
    const summary = out.summary.items.properties
    // The host rejects an out-of-grant selector as a permission failure before any API request.
    // Keep input references opaque so the schema does not replace that denial with a format error.
    assert.deepEqual(op.input.properties.resource, {type:'string', format:'resource', minLength:1, maxLength:512})
    for (const fields of [out, summary]) {
      assert.deepEqual(fields.resource, {type:'string', format:'resource', minLength:size, maxLength:size})
    }
    assert.deepEqual(out.status, summary.status)
    if (read) {
      assert.ok(out.status.enum.includes('restricted'))
      assert.ok(!out.status.enum.includes('verified'))
      assert.ok(!op.input.required.includes('resource'))
    } else {
      assert.deepEqual(out.status.enum, ['verified'])
      assert.equal(out.items.minItems, 1)
      assert.equal(out.items.maxItems, 1)
      assert.equal(out.version.minLength, 1)
      assert.equal(summary.version.minLength, 1)
    }
  }
})
