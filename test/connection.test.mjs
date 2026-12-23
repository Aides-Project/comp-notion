import assert from 'node:assert/strict'
import {test} from 'node:test'
import manifest from '../component/component.json' with {type:'json'}
import connector from '../component/connector/notion.json' with {type:'json'}

test('Notion is a scoped host capability with one fixed origin', () => {
  assert.equal(manifest.minAidesVersion, '0.8.0')
  assert.deepEqual(manifest.connectors, [{id:'notion', name:'Notion', entry:'connector/notion.json'}])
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
