import { useMemo, useState } from 'react'
import raw from '../data/subscription_customers.csv?raw'
import { parseCsv, pct } from './csv.ts'
import { Bars, Card, Grid, Heat, Page, Trend, bandLabel, binEdges, inBin, points, type GridRow } from './desk.tsx'

type Customer = {
  id: string
  tenure: number
  monthly: number
  tickets: string
  contract: string
  hours: number
  churn: string
}

const rows: Customer[] = parseCsv(raw).map((row) => ({
  id: row.customer_id,
  tenure: Number(row.tenure_months),
  monthly: Number(row.monthly_charges),
  tickets: row.support_tickets,
  contract: row.contract_type,
  hours: Number(row.usage_hours),
  churn: row.churn,
}))
const contracts = ['Monthly', 'Annual', 'Two-year']
const tenures = ['0–12 mo', '13–24 mo', '25–48 mo', '49+ mo']
const ticketBands = ['0', '1', '2', '3+']
const chargeEdges = binEdges(rows.map((row) => row.monthly), 5)
const usageEdges = binEdges(rows.map((row) => row.hours), 5)
const baseRate = rows.filter((row) => row.churn === '1').length / rows.length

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
function rateOf(group: Customer[]) {
  if (!group.length) return 0
  return group.filter((row) => row.churn === '1').length / group.length
}

export default function App() {
  const [contract, setContract] = useState('All')
  const [tenure, setTenure] = useState('All')
  const [tickets, setTickets] = useState('All')
  const [chargeBin, setChargeBin] = useState<number | null>(null)
  const [usageBin, setUsageBin] = useState<number | null>(null)

  const pass = (row: Customer, skip: string) => (
    (skip === 'contract' || contract === 'All' || row.contract === contract) &&
    (skip === 'tenure' || tenure === 'All' || tenureName(row.tenure) === tenure) &&
    (skip === 'tickets' || tickets === 'All' || ticketBand(row.tickets) === tickets) &&
    (skip === 'charge' || inBin(row.monthly, chargeEdges, chargeBin)) &&
    (skip === 'usage' || inBin(row.hours, usageEdges, usageBin))
  )
  const filtered = useMemo(() => rows.filter((row) => pass(row, '')), [chargeBin, contract, tenure, tickets, usageBin])
  const leave = filtered.filter((row) => row.churn === '1').length
  const rate = leave / Math.max(filtered.length, 1)
  const avgTenure = filtered.reduce((sum, row) => sum + row.tenure, 0) / Math.max(filtered.length, 1)
  const contractRows = rows.filter((row) => pass(row, 'contract'))
  const tenureRows = rows.filter((row) => pass(row, 'tenure'))
  const ticketRows = rows.filter((row) => pass(row, 'tickets'))
  const chargeRows = rows.filter((row) => pass(row, 'charge'))
  const usageRows = rows.filter((row) => pass(row, 'usage'))
  const matrix = rows.filter((row) => (
    (tickets === 'All' || ticketBand(row.tickets) === tickets) &&
    inBin(row.monthly, chargeEdges, chargeBin) &&
    inBin(row.hours, usageEdges, usageBin)
  ))

  const byContract = contracts.map((name) => {
    const group = contractRows.filter((row) => row.contract === name)
    return { id: name, label: name, value: rateOf(group), hint: `${group.filter((row) => row.churn === '1').length} of ${group.length}` }
  })
  const byTenure = tenures.map((name) => {
    const group = tenureRows.filter((row) => tenureName(row.tenure) === name)
    return { id: name, label: name, value: group.length, hint: pct(rateOf(group)) }
  })
  const byTickets = ticketBands.map((name) => {
    const group = ticketRows.filter((row) => ticketBand(row.tickets) === name)
    const label = name === '1' ? '1 ticket' : name === '3+' ? '3 or more' : `${name} tickets`
    return { id: name, label, value: rateOf(group), hint: `${group.filter((row) => row.churn === '1').length} of ${group.length}` }
  })
  const byCharge = chargeEdges.slice(0, -1).map((_, index) => {
    const group = chargeRows.filter((row) => inBin(row.monthly, chargeEdges, index))
    return { id: String(index), label: bandLabel(chargeEdges, index, true), value: rateOf(group), hint: `${group.filter((row) => row.churn === '1').length} of ${group.length}` }
  })
  const byUsage = usageEdges.slice(0, -1).map((_, index) => {
    const group = usageRows.filter((row) => inBin(row.hours, usageEdges, index))
    return { id: String(index), label: `${bandLabel(usageEdges, index)} hrs`, value: group.length, hint: pct(rateOf(group)) }
  })
  const maxHeat = Math.max(...contracts.flatMap((rowName) => tenures.map((colName) => rateOf(matrix.filter((row) => row.contract === rowName && tenureName(row.tenure) === colName)))), 0.001)
  const cells = contracts.flatMap((rowName) => tenures.map((colName) => {
    const group = matrix.filter((row) => row.contract === rowName && tenureName(row.tenure) === colName)
    const left = group.filter((row) => row.churn === '1').length
    const cellRate = rateOf(group)
    return { row: rowName, col: colName, text: group.length ? pct(cellRate) : '—', title: `${left} of ${group.length} churned`, level: cellRate / maxHeat }
  }))
  const hottest = [...byContract].sort((a, b) => b.value - a.value)[0]
  const gridRows: GridRow[] = filtered.map((row) => ({
    id: row.id,
    cells: {
      id: row.id,
      tenure: String(row.tenure),
      contract: row.contract,
      monthly: row.monthly.toFixed(2),
      tickets: row.tickets,
      hours: String(row.hours),
      churn: row.churn === '1' ? 'Yes' : 'No',
    },
    detail: `Customer ${row.id} has been here ${row.tenure} months on a ${row.contract} contract, paying $${row.monthly.toFixed(2)} with ${row.tickets} tickets and ${row.hours} usage hours. Churn label: ${row.churn === '1' ? 'yes' : 'no'}.`,
  }))
  const pills = [
    contract !== 'All' ? { label: contract, clear: () => setContract('All') } : null,
    tenure !== 'All' ? { label: tenure, clear: () => setTenure('All') } : null,
    tickets !== 'All' ? { label: tickets === '1' ? '1 ticket' : tickets === '3+' ? '3 or more tickets' : `${tickets} tickets`, clear: () => setTickets('All') } : null,
    chargeBin !== null ? { label: `${bandLabel(chargeEdges, chargeBin, true)} / month`, clear: () => setChargeBin(null) } : null,
    usageBin !== null ? { label: `${bandLabel(usageEdges, usageBin)} hours`, clear: () => setUsageBin(null) } : null,
  ].filter((item) => item !== null)

  function reset() {
    setContract('All'); setTenure('All'); setTickets('All'); setChargeBin(null); setUsageBin(null)
  }

  return (
    <Page
      accent="#4338ca"
      heat="#be123c"
      eyebrow="Customer analytics"
      title="Churn analysis"
      lede="Click a contract and a tenure band together. Price, usage, and ticket filters stay in place, and every number on the page follows the slice."
      notice="A higher bar is a group difference in this synthetic file. It is not a cause, and it is not a forecast for a real customer."
      github="https://github.com/CHITRANGrai/Customer-Churn-Analysis"
      pills={pills}
      onReset={reset}
      kpis={[
        { label: 'Customers in view', value: filtered.length.toLocaleString(), hint: `${pct(filtered.length / rows.length)} of 650` },
        { label: 'Churned', value: leave.toLocaleString(), hint: '125 in the full file' },
        { label: 'Churn rate', value: pct(rate), hint: points(rate, baseRate) },
        { label: 'Average tenure', value: `${avgTenure.toFixed(1)} mo`, hint: 'Months in this slice' },
      ]}
      reading={filtered.length
        ? `This view has ${filtered.length.toLocaleString()} customers and ${leave.toLocaleString()} churned, a ${pct(rate)} rate, ${points(rate, baseRate)} (${pct(baseRate)} on the full file). Average tenure here is ${avgTenure.toFixed(1)} months. ${hottest ? `${hottest.label} is the highest contract rate still open, at ${pct(hottest.value)} (${hottest.hint}).` : ''}`
        : 'No rows match these filters. Clear a pill or reset the view.'}
    >
      <Card title="Contract × tenure" hint="Each cell is the churn rate for that pair. Click it to keep only those rows." wide>
        <Heat
          rowLabels={contracts}
          colLabels={tenures}
          cells={cells}
          active={contract !== 'All' && tenure !== 'All' ? `${contract}|${tenure}` : ''}
          onPick={(rowName, colName) => {
            if (contract === rowName && tenure === colName) { setContract('All'); setTenure('All') }
            else { setContract(rowName); setTenure(colName) }
          }}
        />
      </Card>
      <Card title="Contract" hint="Bar length is the churn rate. The count sits on the right.">
        <Bars items={byContract.map((item) => ({ ...item, hint: `${pct(item.value)} · ${item.hint}` }))} active={contract} onPick={setContract} />
      </Card>
      <Card title="Tenure band" hint="Bar length is headcount. The rate sits on the right.">
        <Trend points={byTenure.map((item) => ({ id: item.id, label: item.label.replace(' mo', ''), value: item.value, hint: `${item.label}: ${item.value} customers, ${item.hint} churned` }))} active={tenure} onPick={setTenure} />
      </Card>
      <Card title="Support tickets">
        <Bars items={byTickets.map((item) => ({ id: item.id, label: item.label, value: item.value, hint: `${pct(item.value)} · ${item.hint}` }))} active={tickets} onPick={setTickets} />
      </Card>
      <Card title="Monthly charge">
        <Bars items={byCharge.map((item) => ({ ...item, hint: item.hint }))} active={chargeBin === null ? '' : String(chargeBin)} onPick={(id) => setChargeBin(id === 'All' ? null : Number(id))} />
      </Card>
      <Card title="Usage hours" wide>
        <Bars items={byUsage.map((item) => ({ id: item.id, label: item.label, value: item.value, hint: item.hint }))} active={usageBin === null ? '' : String(usageBin)} onPick={(id) => setUsageBin(id === 'All' ? null : Number(id))} />
      </Card>
      <Card title="Customers in this view" wide>
        <Grid
          resetKey={pills.map((item) => item.label).join('|') || 'all'}
          columns={[{ key: 'id', label: 'Customer' }, { key: 'tenure', label: 'Tenure' }, { key: 'contract', label: 'Contract' }, { key: 'monthly', label: 'Monthly' }, { key: 'tickets', label: 'Tickets' }, { key: 'hours', label: 'Hours' }, { key: 'churn', label: 'Churn' }]}
          rows={gridRows}
          toneKey="churn"
        />
      </Card>
    </Page>
  )
}
