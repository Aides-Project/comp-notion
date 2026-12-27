import assert from 'node:assert/strict'
import {test} from 'node:test'
import connector from '../component/connectors/notion.json' with {type:'json'}
import cases from './fixtures/contracts.json' with {type:'json'}

const writes = connector.operations.filter(op => !op.effects.includes('read'))

test('Mutations require the selected resource and observed version', () => {
  assert.deepEqual(writes.map(op => op.id),['createpage','createrecord','append','editblock','editproperty'])
  for (const op of writes) {
    assert.equal(op.execution.action,op.id.startsWith('create') ? 'create':'update')
    assert.deepEqual(op.input.required,Object.keys(op.input.properties))
    for (const field of ['resource','version']) assert.ok(op.input.required.includes(field))
    const key = op.id.startsWith('create') ? 'title' : op.id === 'editproperty' ? 'value' : 'text'
    assert.deepEqual(op.input.properties[key],{type:'string',minLength:1,maxLength:2000})
  }
})

test('An edit is a compare against one observed block or property', () => {
  for (const op of writes.filter(op => op.id.startsWith('edit'))) {
    const fields = op.input.properties
    assert.equal(fields.id.format,'uuid')
    assert.equal(fields.old.type,'string')
    assert.deepEqual(fields.type.enum,op.id === 'editblock' ? ['paragraph','to_do'] : ['title','rich_text','checkbox'])
    const edit = cases.find(c => c.operation === op.id && c.expect === 'accept').input
    const read = op.id === 'editblock' ? 'blocks' : 'query'
    const source = cases.find(c => c.operation === read && c.output?.items?.[0]?.editable && c.expect === 'accept')
    const row = source.output.items[0]
    assert.equal(edit.resource,source.output.resource)
    assert.equal(edit.old,row.value)
    for (const field of ['id','version','type','property','name']) assert.equal(edit[field],row[field])
  }
})
