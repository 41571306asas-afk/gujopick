// Run after GP_RECORD_DATES=yes npm run build. Explicit paths only.
import fs from 'node:fs'
import assert from 'node:assert/strict'
const [date,...paths]=process.argv.slice(2)
assert(/^\d{4}-\d\d-\d\d$/.test(date)&&new Date(date).toISOString().slice(0,10)===date&&date<=new Date(Date.now()+32400000).toISOString().slice(0,10))
const data=JSON.parse(fs.readFileSync('seo/dates.json'))
for(const p of paths){assert(Object.hasOwn(data,p));data[p].date=date}
fs.writeFileSync('seo/dates.json',JSON.stringify(data,null,2)+'\n')
