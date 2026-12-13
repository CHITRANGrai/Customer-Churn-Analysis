import { useMemo, useState } from 'react'
import raw from '../data/subscription_customers.csv?raw'
import { parseCsv, pct, type Row } from './csv.ts'

const rows = parseCsv(raw)
const buckets = [
  { name: '0–12 months', test: (n: number) => n <= 12 },
  { name: '13–24 months', test: (n: number) => n >= 13 && n <= 24 },
  { name: '25–48 months', test: (n: number) => n >= 25 && n <= 48 },
  { name: '49+ months', test: (n: number) => n >= 49 },
]

function keyOf(row: Row) {
  return row.customer_id
}

export default function App() {
  const [contract, setContract] = useState('All')
  const [bucket, setBucket] = useState('All')
  const [picked, setPicked] = useState<string | null>(null)
  const contracts = ['All', ...new Set(rows.map((row) => row.contract_type))]

  const inBucket = (row: Row) => bucket === 'All' || buckets.find((item) => item.name === bucket)?.test(Number(row.tenure_months))
  const tenureRows = useMemo(() => rows.filter((row) => inBucket(row)), [bucket])
  const contractRows = useMemo(
    () => rows.filter((row) => contract === 'All' || row.contract_type === contract),
    [contract],
  )
  const filtered = useMemo(
    () => contractRows.filter((row) => inBucket(row)),
    [bucket, contractRows],
  )

  const churned = filtered.filter((row) => row.churn === '1').length
  const rate = churned / Math.max(filtered.length, 1)
  const avgTenure = filtered.reduce((sum, row) => sum + Number(row.tenure_months), 0) / Math.max(filtered.length, 1)
  const byContract = contracts.filter((name) => name !== 'All').map((name) => {
    const group = tenureRows.filter((row) => row.contract_type === name)
    const left = group.filter((row) => row.churn === '1').length
    return { name, count: group.length, rate: group.length ? left / group.length : 0 }
  })
  const byBucket = buckets.map((item) => {
    const group = contractRows.filter((row) => item.test(Number(row.tenure_months)))
    const left = group.filter((row) => row.churn === '1').length
    return { name: item.name, count: group.length, rate: group.length ? left / group.length : 0 }
  })
  const maxRate = Math.max(...byContract.map((item) => item.rate), ...byBucket.map((item) => item.rate), 0.001)
  const chosen = filtered.find((row) => keyOf(row) === picked)

  return (
    <>
      <header className="top">
        <div>
          <p className="eyebrow">Synthetic subscription rows</p>
          <strong>Customer Churn Analysis</strong>
        </div>
        <span>Click a contract or a tenure band. The cards recount that slice.</span>
      </header>
      <main>
        <section className="kpis">
          <article><b>{filtered.length.toLocaleString()}</b><span>Customers in view</span></article>
          <article><b>{churned.toLocaleString()}</b><span>Churned in this slice</span></article>
          <article><b>{pct(rate)}</b><span>Churn rate</span></article>
          <article><b>{avgTenure.toFixed(1)}</b><span>Average tenure, months</span></article>
        </section>
        <section className="grid">
          <div className="card">
            <h2>Churn by contract</h2>
            <div className="chips">
              {contracts.map((name) => (
                <button key={name} className={contract === name ? 'on' : ''} type="button" onClick={() => { setContract(name); setPicked(null) }}>{name}</button>
              ))}
            </div>
            <div className="bars">
              {byContract.map((item) => (
                <button key={item.name} className={contract === item.name ? 'bar on' : 'bar'} type="button" onClick={() => { setContract(contract === item.name ? 'All' : item.name); setPicked(null) }}>
                  <span>{item.name}</span>
                  <span className="track"><span style={{ width: `${(item.rate / maxRate) * 100}%` }} /></span>
                  <b>{item.count ? `${pct(item.rate)} · ${item.count}` : '—'}</b>
                </button>
              ))}
            </div>
            <p className="muted">The full file is 125 of 650, or 19.2%. A higher bar is a group difference, not a cause.</p>
          </div>
          <div className="card">
            <h2>Churn by tenure</h2>
            <div className="bars">
              {byBucket.map((item) => (
                <button key={item.name} className={bucket === item.name ? 'bar on' : 'bar'} type="button" onClick={() => { setBucket(bucket === item.name ? 'All' : item.name); setPicked(null) }}>
                  <span>{item.name}</span>
                  <span className="track"><span style={{ width: `${(item.rate / maxRate) * 100}%` }} /></span>
                  <b>{item.count ? `${pct(item.rate)} · ${item.count}` : '—'}</b>
                </button>
              ))}
            </div>
          </div>
        </section>
        <section className="card">
          <h2>Rows in this view</h2>
          <table>
            <thead><tr><th>Customer</th><th>Tenure</th><th>Contract</th><th>Monthly</th><th>Tickets</th><th>Hours</th><th>Churn</th></tr></thead>
            <tbody>
              {filtered.slice(0, 8).map((row) => (
                <tr key={row.customer_id} className={picked === row.customer_id ? 'on' : ''} onClick={() => setPicked(picked === row.customer_id ? null : row.customer_id)}>
                  <td>{row.customer_id}</td>
                  <td>{row.tenure_months}</td>
                  <td>{row.contract_type}</td>
                  <td>{row.monthly_charges}</td>
                  <td>{row.support_tickets}</td>
                  <td>{row.usage_hours}</td>
                  <td className={row.churn === '1' ? 'bad' : 'ok'}>{row.churn === '1' ? 'Yes' : 'No'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="muted">Showing {Math.min(8, filtered.length)} of {filtered.length.toLocaleString()}.</p>
          {chosen && (
            <p className="detail">
              Customer {chosen.customer_id} has been here {chosen.tenure_months} months on a {chosen.contract_type} contract, with {chosen.support_tickets} tickets and {chosen.usage_hours} usage hours. Churn label: {chosen.churn === '1' ? 'yes' : 'no'}.
            </p>
          )}
        </section>
      </main>
    </>
  )
}
