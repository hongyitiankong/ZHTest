import {Buffer} from 'node:buffer'

const configuredBase=process.env.WTA_BASE_URL||''
let baseUrl
try{baseUrl=new URL(configuredBase)}catch{throw Error('请配置 WTA_BASE_URL')}
const host=baseUrl.hostname.replace(/^\[|\]$/g,'').toLowerCase()
const loopback=['localhost','127.0.0.1','::1'].includes(host)
if(!['http:','https:'].includes(baseUrl.protocol)||baseUrl.username||baseUrl.password||baseUrl.search||baseUrl.hash||baseUrl.protocol==='http:'&&!loopback)throw Error('工作台地址必须使用 HTTPS；HTTP 仅允许本机回环地址')
const base=baseUrl.href.replace(/\/$/,'')
const taskId=process.env.WTA_TASK_ID||''
if(!/^[a-f0-9-]{36}$/.test(taskId))throw Error('请配置有效的 WTA_TASK_ID')
if(!process.env.WTA_USERNAME||!process.env.WTA_TOKEN)throw Error('请配置 WTA_USERNAME 与 WTA_TOKEN secrets')
const headers={'Content-Type':'application/json',Authorization:'Basic '+Buffer.from(process.env.WTA_USERNAME+':'+process.env.WTA_TOKEN).toString('base64')}
const ciContext={provider:'GitHub Actions',repository:process.env.GITHUB_REPOSITORY||'',commitSha:process.env.GITHUB_SHA||'',runId:process.env.GITHUB_RUN_ID||'',runUrl:`${process.env.GITHUB_SERVER_URL||'https://github.com'}/${process.env.GITHUB_REPOSITORY||''}/actions/runs/${process.env.GITHUB_RUN_ID||''}`}
if(!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(ciContext.repository)||!/^[a-f0-9]{7,64}$/i.test(ciContext.commitSha)||!/^\d{1,30}$/.test(ciContext.runId))throw Error('GitHub Actions 未提供有效的仓库、commit 或运行编号')
async function request(path,body){
 const response=await fetch(base+path,{method:body?'POST':'GET',redirect:'error',headers,body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(15000)})
 const data=await response.json().catch(()=>({error:'工作台未返回 JSON'}))
 if(!response.ok)throw Error(data.error||`HTTP ${response.status}`)
 return data
}
const task=await request('/flow/task/'+taskId)
if(task.pendingRun)throw Error('此任务已有执行批次在排队或运行')
if(!task.cases.length||task.cases.some(test=>!test.vote))throw Error('任务尚未完成逐条用例评审，CI 不会绕过人工审核')
const ids=task.cases.flatMap((test,index)=>test.vote==='采纳'?[index]:[])
if(!ids.length)throw Error('任务没有已采纳用例')
const queued=await request('/flow/run/'+taskId,{ids,reviewRevision:task.reviewRevision,ciContext})
const batchId=queued.pendingRun?.id
if(!batchId)throw Error('工作台未返回执行批次编号')
console.log(`已排队：${task.project} / ${task.name} · ${ids.length} 条 · ${ciContext.commitSha} · ${ciContext.runUrl}`)
const deadline=Date.now()+Number(process.env.WTA_TIMEOUT_MS||1800000)
while(Date.now()<deadline){
 await new Promise(resolve=>setTimeout(resolve,2000))
 const current=await request('/flow/task/'+taskId)
 if(current.pendingRun?.id===batchId)continue
 const result=current.runs.find(run=>run.id===batchId)
 if(!result)throw Error('执行批次结束但没有归档结果，请检查工作台日志')
 if(result.interrupted)throw Error('执行已中断或取消')
 console.log(`完成：${result.results.length} 条；通过 ${result.results.filter(row=>row.status==='通过').length}；失败 ${result.results.filter(row=>row.status==='失败').length}；阻塞 ${result.results.filter(row=>row.status==='阻塞').length}`)
 if(result.results.some(row=>row.status==='失败'||row.status==='阻塞'))process.exitCode=1
 process.exit()
}
throw Error('等待执行结果超时；请到工作台查看队列状态')
