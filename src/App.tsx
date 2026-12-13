import { useMemo, useState } from 'react'
import raw from '../data/subscription_customers.csv?raw'
import { parseCsv, pct } from './csv.ts'
import { Grid, Heat, Kpis, Panel, Pills, Reading, Shell, Stacks, bandLabel, binEdges, inBin, points, topStack, type GridRow } from './desk.tsx'

type Customer = {
  id: string
  customer_id: string
  tenure_months: string
  monthly_charges: string
  support_tickets: string
  contract_type: string
  usage_hours: string
  churn: string
}

const rows: Customer[] = parseCsv(raw).map((row) => ({
  id: row.customer_id,
  customer_id: row.customer_id,
  tenure_months: row.tenure_months,
  monthly_charges: row.monthly_charges,
  support_tickets: row.support_tickets,
  contract_type: row.contract_type,
  usage_hours: row.usage_hours,
  churn: row.churn,
}))
const contracts = ['Monthly', 'Annual', 'Two-year']
const tenures = ['0–12 mo', '13–24 mo', '25–48 mo', '49+ mo']
const ticketBands = ['0', '1', '2', '3+']
const chargeEdges = binEdges(rows.map((row) => Number(row.monthly_charges)), 5)
const usageEdges = binEdges(rows.map((row) => Number(row.usage_hours)), 5)
const baseLeave = rows.filter((row) => row.churn === '1').length
const baseRate = baseLeave / rows.length

function tenureName(value: number) {
  if (value <= 12) return '0–12 mo'
  if (value <= 24) return '13–24 mo'
  if (value <= 48) return '25–48 mo'
  return '49+ mo'
}
function ticketBand(value: string) {
  const count = Number(value)
  return count >= 3 ? '3+' : String(count)
}
function stack(group: typeof rows) {
  const leave = group.filter((row) => row.churn === '1').length
  return { stay: group.length - leave, leave }
}

export default function App() {
  const [contract, setContract] = useState('All')
  const [tenure, setTenure] = useState('All')
  const [tickets, setTickets] = useState('All')
  const [chargeBin, setChargeBin] = useState<number | null>(null)
  const [usageBin, setUsageBin] = useState<number | null>(null)
  const [picked, setPicked] = useState('')
  const [pin, setPin] = useState<{ name: string; rate: number; count: number } | null>(null)

  const pass = (row: (typeof rows)[number], skip: string) => (
    (skip === 'contract' || contract === 'All' || row.contract_type === contract) &&
    (skip === 'tenure' || tenure === 'All' || tenureName(Number(row.tenure_months)) === tenure) &&
    (skip === 'tickets' || tickets === 'All' || ticketBand(row.support_tickets) === tickets) &&
    (skip === 'charge' || inBin(Number(row.monthly_charges), chargeEdges, chargeBin)) &&
    (skip === 'usage' || inBin(Number(row.usage_hours), usageEdges, usageBin))
  )
  const filtered = useMemo(() => rows.filter((row) => pass(row, '')), [chargeBin, contract, tenure, tickets, usageBin])
  const leave = filtered.filter((row) => row.churn === '1').length
  const rate = leave / Math.max(filtered.length, 1)
  const avgTenure = filtered.reduce((sum, row) => sum + Number(row.tenure_months), 0) / Math.max(filtered.length, 1)
  const contractRows = rows.filter((row) => pass(row, 'contract'))
  const tenureRows = rows.filter((row) => pass(row, 'tenure'))
  const ticketRows = rows.filter((row) => pass(row, 'tickets'))
  const chargeRows = rows.filter((row) => pass(row, 'charge'))
  const usageRows = rows.filter((row) => pass(row, 'usage'))
  const matrix = rows.filter((row) => (
    (tickets === 'All' || ticketBand(row.support_tickets) === tickets) &&
    inBin(Number(row.monthly_charges), chargeEdges, chargeBin) &&
    inBin(Number(row.usage_hours), usageEdges, usageBin)
  ))
  const byContract = contracts.map((name) => ({ id: name, label: name, ...stack(contractRows.filter((row) => row.contract_type === name)) }))
  const byTenure = tenures.map((name) => ({ id: name, label: name, ...stack(tenureRows.filter((row) => tenureName(Number(row.tenure_months)) === name)) }))
  const byTickets = ticketBands.map((name) => ({ id: name, label: name === '1' ? '1 ticket' : name === '3+' ? '3 or more' : `${name} tickets`, ...stack(ticketRows.filter((row) => ticketBand(row.support_tickets) === name)) }))
  const byCharge = chargeEdges.slice(0, -1).map((_, index) => ({ id: String(index), label: bandLabel(chargeEdges, index, true), ...stack(chargeRows.filter((row) => inBin(Number(row.monthly_charges), chargeEdges, index))) }))
  const byUsage = usageEdges.slice(0, -1).map((_, index) => ({ id: String(index), label: `${bandLabel(usageEdges, index)} hrs`, ...stack(usageRows.filter((row) => inBin(Number(row.usage_hours), usageEdges, index))) }))
  const maxHeat = Math.max(...contracts.flatMap((rowName) => tenures.map((colName) => {
    const group = matrix.filter((row) => row.contract_type === rowName && tenureName(Number(row.tenure_months)) === colName)
    return group.length ? group.filter((row) => row.churn === '1').length / group.length : 0
  })), 0.001)
  const cells = contracts.flatMap((rowName) => tenures.map((colName) => {
    const group = matrix.filter((row) => row.contract_type === rowName && tenureName(Number(row.tenure_months)) === colName)
    const left = group.filter((row) => row.churn === '1').length
    const cellRate = group.length ? left / group.length : 0
    return { row: rowName, col: colName, text: pct(cellRate), title: `${left} of ${group.length} churned`, level: cellRate / maxHeat, count: group.length }
  }))
  const best = topStack(byContract)
  const gridRows: GridRow[] = filtered.map((row) => ({
    id: row.id,
    cells: {
      id: row.customer_id,
      tenure: row.tenure_months,
      contract: row.contract_type,
      monthly: row.monthly_charges,
      tickets: row.support_tickets,
      hours: row.usage_hours,
      churn: row.churn === '1' ? 'Yes' : 'No',
    },
    detail: `Customer ${row.customer_id} has been here ${row.tenure_months} months on a ${row.contract_type} contract, with ${row.support_tickets} tickets and ${row.usage_hours} usage hours. Churn label: ${row.churn === '1' ? 'yes' : 'no'}.`,
  }))
  const pills = [
    contract !== 'All' ? { label: contract, clear: () => setContract('All') } : null,
    tenure !== 'All' ? { label: tenure, clear: () => setTenure('All') } : null,
    tickets !== 'All' ? { label: tickets === '1' ? '1 ticket' : tickets === '3+' ? '3 or more tickets' : `${tickets} tickets`, clear: () => setTickets('All') } : null,
    chargeBin !== null ? { label: `${bandLabel(chargeEdges, chargeBin, true)} / month`, clear: () => setChargeBin(null) } : null,
    usageBin !== null ? { label: `${bandLabel(usageEdges, usageBin)} hours`, clear: () => setUsageBin(null) } : null,
  ].filter((item) => item !== null)
  const reading = filtered.length
    ? `This view has ${filtered.length.toLocaleString()} customers, ${leave.toLocaleString()} churned, a ${pct(rate)} rate, ${points(rate, baseRate)} (${pct(baseRate)}, 125 of 650). Average tenure here is ${avgTenure.toFixed(1)} months. ${best ? `${best.label} is the highest contract rate still in play, at ${pct(best.leave / (best.stay + best.leave))}.` : ''} ${pin ? `Pinned slice “${pin.name}” was ${pct(pin.rate)} on ${pin.count.toLocaleString()} rows.` : ''}`
    : 'No rows match these filters. Clear a pill or reset the view.'

  function reset() {
    setContract('All'); setTenure('All'); setTickets('All'); setChargeBin(null); setUsageBin(null); setPicked('')
  }

  return (
    <Shell
      mark="Analyst console"
      title="Customer Churn Analysis"
      lede="A contract-by-tenure grid, plus charge and usage bins. Clicking one keeps the others in place."
      facts={['650 synthetic customers', '125 churned · 19.2%', 'Average tenure 36.1 months']}
      caution="A higher bar is a group difference in this file. It is not a cause, and it is not a forecast for a real customer."
      pinText={pin ? `Pinned: ${pin.name} · ${pct(pin.rate)} · ${pin.count.toLocaleString()} rows` : null}
      pinLabel={pin ? 'Clear pin' : 'Pin this slice'}
      onPin={() => setPin(pin ? null : { name: pills.map((item) => item.label).join(', ') || 'Full file', rate, count: filtered.length })}
      onReset={reset}
      powerBi="https://github.com/CHITRANGrai/Customer-Churn-Analysis/tree/main/powerbi"
    >
      <Pills items={pills} />
      <Kpis items={[
        { label: 'Customers in view', value: filtered.length.toLocaleString(), hint: `${pct(filtered.length / rows.length)} of the file` },
        { label: 'Churned', value: leave.toLocaleString(), hint: '125 in the full file' },
        { label: 'Churn rate', value: pct(rate), hint: points(rate, baseRate) },
        { label: 'Average tenure', value: avgTenure.toFixed(1), hint: 'Months in this slice' },
      ]} />
      <div className="layout">
        <Panel title="Contract × tenure" hint="Each cell is the churn rate for that pair. Click it to keep only those rows." wide>
          <Heat rowLabels={contracts} colLabels={tenures} cells={cells} active={contract !== 'All' && tenure !== 'All' ? `${contract}|${tenure}` : ''} head="96px" onPick={(rowName, colName) => {
            if (contract === rowName && tenure === colName) { setContract('All'); setTenure('All') } else { setContract(rowName); setTenure(colName) }
            setPicked('')
          }} />
        </Panel>
        <Panel title="Contract">
          <Stacks items={byContract} active={contract} leaveName="churned" stayName="stayed" onPick={(id) => { setContract(id); setPicked('') }} />
        </Panel>
        <Panel title="Tenure band">
          <Stacks items={byTenure} active={tenure} leaveName="churned" stayName="stayed" onPick={(id) => { setTenure(id); setPicked('') }} />
        </Panel>
        <Panel title="Support tickets">
          <Stacks items={byTickets} active={tickets} leaveName="churned" stayName="stayed" onPick={(id) => { setTickets(id); setPicked('') }} />
        </Panel>
        <Panel title="Monthly charge and usage">
          <Stacks items={byCharge} active={chargeBin === null ? '' : String(chargeBin)} leaveName="churned" stayName="stayed" onPick={(id) => { setChargeBin(id === 'All' ? null : Number(id)); setPicked('') }} />
          <Stacks items={byUsage} active={usageBin === null ? '' : String(usageBin)} leaveName="churned" stayName="stayed" onPick={(id) => { setUsageBin(id === 'All' ? null : Number(id)); setPicked('') }} />
        </Panel>
        <Panel title="Rows in this view" wide>
          <Grid
            key={pills.map((item) => item.label).join('|') || 'all'}
            columns={[{ key: 'id', label: 'Customer' }, { key: 'tenure', label: 'Tenure' }, { key: 'contract', label: 'Contract' }, { key: 'monthly', label: 'Monthly' }, { key: 'tickets', label: 'Tickets' }, { key: 'hours', label: 'Hours' }, { key: 'churn', label: 'Churn' }]}
            rows={gridRows}
            picked={picked}
            toneKey="churn"
            onPick={setPicked}
          />
        </Panel>
      </div>
      <Reading text={reading} />
    </Shell>
  )
}
