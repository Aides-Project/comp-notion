import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {test} from 'node:test'
import manifest from '../component/component.json' with {type:'json'}
import connector from '../component/connectors/notion.json' with {type:'json'}
import pages from '../component/views/pages.json' with {type:'json'}
import records from '../component/views/records.json' with {type:'json'}
import recent from '../component/widgets/recent.json' with {type:'json'}
import en from '../component/locales/en.json' with {type:'json'}
import zh from '../component/locales/zh-Hans.json' with {type:'json'}
import sample from './fixtures/preview.json' with {type:'json'}

const cli = process.env.AIDES_COMPONENT_CLI
const runtime = new URL('../component/', import.meta.url)
const controls = nodes => nodes.flatMap(node => [node,...controls(node.children ?? [])])
const action = (page,id) => page.actions.find(a => a.id === id)
const run = (...args) => JSON.parse(execFileSync(process.execPath,[cli,...args,'--json'],{encoding:'utf8'}))

test('Both languages describe native controls and the same single connector', () => {
  assert.deepEqual(Object.keys(en).sort(),Object.keys(zh).sort())
  for (const entry of [...manifest.views,...manifest.widgets,...manifest.skills]) {
    assert.deepEqual(entry.requires,['connector:notion'])
  }
  for (const page of [pages,records,recent]) {
    assert.equal(page.presentationVersion,4)
    assert.equal(page.title,page.accessibility)
    for (const node of [page,...controls(page.layout)]) {
      for (const key of [node.title,node.text,node.emptyState,node.errorState,...(node.optionLabels ?? [])].filter(Boolean)) {
        assert.ok(key.startsWith('@l10n:') && en[key.slice(6)] && zh[key.slice(6)])
      }
    }
  }
})

test('Every operation is reachable from a View and described in the Skill', () => {
  const body = readFileSync(new URL(manifest.skills[0].entry,runtime),'utf8')
  const ids = [pages,records].flatMap(page => [...page.dataSources,...page.actions].map(ref => ref.operation))
  assert.deepEqual(ids.sort(),connector.operations.map(op => op.id).sort())
  for (const id of ids) assert.ok(body.includes(id))
  assert.match(body,/Never replay a write/)
  assert.match(body,/Never ask for a token/)
  assert.match(body,/not atomic/)
})

test('Source fields and observed IDs cannot drift when a user changes a draft', () => {
  for (const [page,source,id] of [[pages,'blocks','editblock'],[records,'query','editproperty']]) {
    const edit = action(page,id)
    const row = page.layout.find(node => node.type === 'table' && node.source === source)
    const children = controls(row.children)
    const flag = children.find(node => node.id === 'allowEdit')
    assert.equal(flag.initialField,'editable')
    assert.equal(page.state[flag.visibleWhen],false)
    assert.equal(page.state.allowEdit,false)
    assert.equal(row.children.find(node => node.visibleWhen === 'allowEdit').children.at(-1).action,id)
    assert.equal(children.find(node => node.id === 'replacement').initialField,'value')
    for (const field of ['id','version','type',...(id === 'editproperty' ? ['name','property'] : [])]) {
      assert.equal(edit.input[field],'$row.'+field)
    }
    assert.equal(edit.input.old,'$row.value')
    assert.equal(edit.input.resource,'$data.'+source+'.resource')
    assert.ok(!row.reference.includes('id'))
    assert.ok(row.reference.every(field => row.fields.includes(field)))
    for (const item of page.actions) {
      assert.ok(controls(page.layout).some(node => node.action === item.id && node.type === 'button'))
      for (const key of ['summary','items']) {
        assert.ok(page.layout.some(node => node.action === item.id && node.itemsKey === key))
      }
    }
  }
  const [first,second] = sample.query.items
  assert.equal(first.title,second.title)
  assert.notEqual(first.id,second.id)
  assert.equal(sample.blocks.items.at(-1).editable,false)
})

test('Create and append use the latest observed parent version', () => {
  for (const [page,op,parent] of [[pages,'createpage','page'],[pages,'append','page'],[records,'createrecord','schema']]) {
    const input = action(page,op).input
    assert.equal(input.resource,'$data.'+parent+'.resource')
    assert.equal(input.version,'$data.'+parent+'.version')
  }
  assert.deepEqual(controls(pages.layout).find(n => n.id === 'blockType').options,['paragraph','to_do'])
})

test('Widget requests one bounded source read and discloses its scope and age', () => {
  assert.deepEqual(recent.actions,[])
  assert.equal(recent.refresh,undefined)
  assert.equal(recent.target,'records')
  assert.deepEqual(recent.dataSources.map(s => [s.operation,s.input]),[['query',{}]])
  const keys = controls(recent.layout).flatMap(n => n.fields ?? [])
  for (const key of ['path','status','source','asOf','retryAfter','title','version']) assert.ok(keys.includes(key))
})

test('Recent edits previews show localized titles and descending edit times in three sizes', () => {
  assert.equal(recent.size, 'medium')
  const {version, variants, sample:{rows}} = recent.widgetPresentation
  assert.equal(version, 1)
  assert.deepEqual(variants, {small:{maxRows:1}, medium:{maxRows:3}, large:{maxRows:6}})
  assert.ok(rows.length > variants.medium.maxRows && rows.length <= variants.large.maxRows)
  for (const locale of [en, zh]) {
    let previous = '24:00'
    for (const {title, value} of rows) {
      assert.match(title, /^@l10n:widget\.recent\.sample\.[a-z]+\.title$/)
      assert.equal(value, title.replace(/\.title$/, '.time'))
      assert.ok(locale[title.slice(6)]?.trim())
      const time = locale[value.slice(6)]
      assert.match(time, /^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/)
      assert.ok(time < previous)
      previous = time
    }
  }
})

test('Archive contains only declared runtime files and a partial third locale falls back to English',
  {skip:!cli}, t => {
    const dir=mkdtempSync(join(tmpdir(),'notion-test-'))
    t.after(() => rmSync(dir,{recursive:true,force:true}))
    const root=join(dir,'component')
    cpSync(runtime,root,{recursive:true})
    const checked=run('validate',root)
    assert.deepEqual(checked.files.sort(),['component.json','connectors/notion.json','locales/en.json',
      'locales/zh-Hans.json','skills/notion/SKILL.md','views/pages.json','views/records.json','widgets/recent.json'])
    assert.deepEqual(checked.locales.unused,[])
    writeFileSync(join(root,'locales/fr.json'),JSON.stringify({'widget.recent.name':'Modifications récentes'}))
    const {locales}=run('locales',root)
    assert.equal(locales.coverage.fr.translated,1)
    assert.ok(locales.coverage.fr.missing.includes('field.path'))
    const result=run('package',root,dir)
    const zip=join(dir,result.filename)
    assert.equal(run('verify',zip,zip+'.sha256').sha256,result.sha256)
})

test('Setup distinguishes Notion sharing from Area grants and keeps credentials out of Chat', () => {
  const body = readFileSync(new URL(manifest.skills[0].entry,runtime),'utf8')
  for (const phrase of ['workspace-owned bot', 'Read content', 'Personal access tokens',
                        'Never accept them in Chat', 'explicitly share', 'child pages',
                        'content.insert only for createpage, createrecord or append',
                        'content.update only for editblock or editproperty']) {
    assert.ok(body.includes(phrase), phrase)
  }
  for (const [page,key,english,chinese] of [
    [pages,'select.page','child pages','子页面'],
    [records,'select.schema','Share the database','共享指定数据库'],
    [recent,'recent.tip','Query records','查询记录']
  ]) {
    assert.ok(page.layout.some(node => node.text === '@l10n:'+key))
    assert.ok(en[key].includes(english) && zh[key].includes(chinese))
    assert.equal(page.errorState,'@l10n:error')
    assert.ok(page.layout.some(node => node.text === '@l10n:states'))
  }
  assert.match(en.error,/internal connection/)
  assert.match(zh.error,/内部连接/)
  assert.match(en.states,/restricted.*Read content/)
  assert.match(zh.states,/restricted.*读取内容/)
})
