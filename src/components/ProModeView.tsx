import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  BookOpen,
  Briefcase,
  DollarSign,
  FlaskConical,
  Package,
  Plus,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import { saveTeamModule, subscribeTeamModule, type Team } from '../lib/dataService'
import { hasPermission } from '../lib/rbac'
import { ResearchCitationSuite, StartupExtraSuite, StudentHackathonSuite } from './MvpSuites'

interface StockItem {
  id: string
  sku: string
  name: string
  qty: number
  minQty: number
  price: number
}

interface FinanceEntry {
  id: string
  label: string
  amount: number
  type: 'revenue' | 'expense'
  date: string
}

interface DealItem {
  id: string
  client: string
  stage: 'Lead' | 'Proposal' | 'Active'
  value: number
}

interface ExperimentItem {
  id: string
  title: string
  hypothesis: string
  stage: 'Question' | 'Hypothesis' | 'Methodology' | 'Result'
}

const DEFAULT_STOCK: StockItem[] = [
  { id: 's1', sku: 'SKU-101', name: 'Hardware Sensor Kit', qty: 14, minQty: 10, price: 45 },
  { id: 's2', sku: 'SKU-102', name: 'NFC Smart Tag Pack', qty: 4, minQty: 10, price: 18 },
]

const DEFAULT_FINANCE: FinanceEntry[] = [
  { id: 'f1', label: 'Pilot Client Retainer', amount: 1200, type: 'revenue', date: 'This month' },
  { id: 'f2', label: 'Cloud & API Hosting', amount: 180, type: 'expense', date: 'This month' },
]

const DEFAULT_DEALS: DealItem[] = [
  { id: 'd1', client: 'NorthTech Labs', stage: 'Active', value: 2400 },
  { id: 'd2', client: 'GreenCampus Co.', stage: 'Proposal', value: 950 },
]

const DEFAULT_EXPERIMENTS: ExperimentItem[] = [
  {
    id: 'e1',
    title: 'Attention Pruning on Edge Devices',
    hypothesis: 'Structured 30% head pruning preserves >97% accuracy',
    stage: 'Methodology',
  },
  {
    id: 'e2',
    title: 'Bangla OCR Dataset Augmentation',
    hypothesis: 'Synthetic noise improves low-light F1 by 4.2%',
    stage: 'Result',
  },
]

export function ProModeView({
  team,
  uid,
  onToast,
}: {
  team: Team
  uid: string | null
  onToast: (msg: string) => void
}) {
  const mode = team.mode ?? 'student'
  const canEdit = hasPermission(team.role, 'edit_item')

  const [stock, setStock] = useState<StockItem[]>(DEFAULT_STOCK)
  const [skuName, setSkuName] = useState('')
  const [skuQty, setSkuQty] = useState('10')

  const [finance, setFinance] = useState<FinanceEntry[]>(DEFAULT_FINANCE)
  const [finLabel, setFinLabel] = useState('')
  const [finAmount, setFinAmount] = useState('')
  const [finType, setFinType] = useState<'revenue' | 'expense'>('revenue')

  const [deals, setDeals] = useState<DealItem[]>(DEFAULT_DEALS)

  const [experiments, setExperiments] = useState<ExperimentItem[]>(DEFAULT_EXPERIMENTS)
  const [expTitle, setExpTitle] = useState('')
  const [expHyp, setExpHyp] = useState('')

  useEffect(() => {
    const unsubs = [
      subscribeTeamModule<StockItem[]>(team.id, 'startup_stock', uid, DEFAULT_STOCK, setStock),
      subscribeTeamModule<FinanceEntry[]>(team.id, 'startup_finance', uid, DEFAULT_FINANCE, setFinance),
      subscribeTeamModule<DealItem[]>(team.id, 'startup_deals', uid, DEFAULT_DEALS, setDeals),
      subscribeTeamModule<ExperimentItem[]>(team.id, 'research_experiments', uid, DEFAULT_EXPERIMENTS, setExperiments),
    ]
    return () => unsubs.forEach((fn) => fn())
  }, [team.id, uid])

  function updateStock(next: StockItem[]) {
    setStock(next)
    saveTeamModule(team.id, 'startup_stock', next, uid).catch(() => onToast('Could not sync inventory'))
  }

  function updateFinance(next: FinanceEntry[]) {
    setFinance(next)
    saveTeamModule(team.id, 'startup_finance', next, uid).catch(() => onToast('Could not sync finance'))
  }

  function updateDeals(next: DealItem[]) {
    setDeals(next)
    saveTeamModule(team.id, 'startup_deals', next, uid).catch(() => onToast('Could not sync CRM'))
  }

  function updateExperiments(next: ExperimentItem[]) {
    setExperiments(next)
    saveTeamModule(team.id, 'research_experiments', next, uid).catch(() => onToast('Could not sync experiments'))
  }

  if (mode === 'student') {
    return (
      <div style={{ display: 'grid', gap: 16 }}>
        <div className="pro-upgrade-card">
          <div className="pro-badge-row">
            <span className="pill">Student &amp; Club · Free Forever</span>
          </div>
          <h2>Student &amp; Hackathon Suite</h2>
          <p className="muted">
            Student teams, clubs, and classrooms are <strong>100% free</strong>—including leading one
            team and joining others. Create a <strong>Startup (Pro)</strong> or{' '}
            <strong>Professional Research (Pro)</strong> workspace to unlock Stock &amp; Inventory,
            Cap-Table &amp; Runway, Client Portal, and Literature &amp; Citation Manager.
          </p>
        </div>
        <StudentHackathonSuite teamId={team.id} uid={uid} onToast={onToast} />
      </div>
    )
  }

  if (mode === 'research') {
    return (
      <>
        <div className="pro-grid">
          <section className="panel-card">
            <div className="card-head">
              <h3>
                <FlaskConical size={16} /> Experiment &amp; Hypothesis Board
              </h3>
              <span className="pill">Research Pro</span>
            </div>
            <div className="pro-form-row">
              <input
                className="input"
                placeholder="Experiment title"
                value={expTitle}
                onChange={(e) => setExpTitle(e.target.value)}
              />
              <input
                className="input"
                placeholder="Core hypothesis"
                value={expHyp}
                onChange={(e) => setExpHyp(e.target.value)}
              />
              <button
                className="btn-primary"
                onClick={() => {
                  if (!expTitle.trim()) return
                  updateExperiments([
                    {
                      id: crypto.randomUUID(),
                      title: expTitle.trim(),
                      hypothesis: expHyp.trim() || 'Pending hypothesis',
                      stage: 'Question',
                    },
                    ...experiments,
                  ])
                  setExpTitle('')
                  setExpHyp('')
                  onToast('Experiment added')
                }}
              >
                <Plus size={14} /> Add
              </button>
            </div>
            <div className="pro-list">
              {experiments.map((ex) => (
                <div key={ex.id} className="pro-row">
                  <div>
                    <strong>{ex.title}</strong>
                    <small>{ex.hypothesis}</small>
                  </div>
                  <span className="pill">{ex.stage}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="panel-card">
            <div className="card-head">
              <h3>
                <BookOpen size={16} /> Paper &amp; Citation Pipeline
              </h3>
              <span className="pill">Lab Sync</span>
            </div>
            <p className="muted">
              Track DOIs, datasets, and peer-review notes in your team&apos;s Research tab with full
              citation metadata and team upvotes.
            </p>
          </section>
        </div>
        <ResearchCitationSuite teamId={team.id} uid={uid} onToast={onToast} />
      </>
    )
  }

  // Startup Pro Mode
  const totalRevenue = finance
    .filter((f) => f.type === 'revenue')
    .reduce((acc, f) => acc + f.amount, 0)
  const totalExpense = finance
    .filter((f) => f.type === 'expense')
    .reduce((acc, f) => acc + f.amount, 0)
  const lowStockCount = stock.filter((s) => s.qty <= s.minQty).length

  return (
    <>
      <div className="pro-grid">
        <section className="panel-card">
          <div className="card-head">
            <h3>
              <Package size={16} /> Stock &amp; Inventory
            </h3>
            {lowStockCount > 0 ? (
              <span className="pill role-badge-owner">
                <AlertTriangle size={12} /> {lowStockCount} Low Stock
              </span>
            ) : (
              <span className="pill">Healthy</span>
            )}
          </div>
          <div className="pro-form-row">
            <input
              className="input"
              placeholder="Product / SKU name"
              value={skuName}
              onChange={(e) => setSkuName(e.target.value)}
            />
            <input
              className="input"
              type="number"
              style={{ maxWidth: 90 }}
              value={skuQty}
              onChange={(e) => setSkuQty(e.target.value)}
            />
            <button
              className="btn-primary"
              onClick={() => {
                if (!canEdit) {
                  onToast('Leader or Co-Leader access required')
                  return
                }
                if (!skuName.trim()) return
                updateStock([
                  {
                    id: crypto.randomUUID(),
                    sku: `SKU-${100 + stock.length + 1}`,
                    name: skuName.trim(),
                    qty: Number(skuQty) || 0,
                    minQty: 10,
                    price: 25,
                  },
                  ...stock,
                ])
                setSkuName('')
                onToast('Stock item added')
              }}
            >
              <Plus size={14} /> Add
            </button>
          </div>
          <div className="pro-list">
            {stock.map((item) => (
              <div key={item.id} className="pro-row">
                <div>
                  <strong>
                    {item.name} <small>({item.sku})</small>
                  </strong>
                  <small>
                    Qty: {item.qty} {item.qty <= item.minQty ? '· Restock needed' : ''}
                  </small>
                </div>
                <div className="pro-actions">
                  <button
                    className="btn-ghost"
                    onClick={() =>
                      updateStock(
                        stock.map((s) => (s.id === item.id ? { ...s, qty: Math.max(0, s.qty - 1) } : s)),
                      )
                    }
                  >
                    -1
                  </button>
                  <button
                    className="btn-ghost"
                    onClick={() =>
                      updateStock(
                        stock.map((s) => (s.id === item.id ? { ...s, qty: s.qty + 1 } : s)),
                      )
                    }
                  >
                    +1
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="panel-card">
          <div className="card-head">
            <h3>
              <DollarSign size={16} /> Business Finance
            </h3>
            <span className="pill">
              <TrendingUp size={12} /> Net ${totalRevenue - totalExpense}
            </span>
          </div>
          <div className="pro-form-row">
            <input
              className="input"
              placeholder="Entry label"
              value={finLabel}
              onChange={(e) => setFinLabel(e.target.value)}
            />
            <input
              className="input"
              type="number"
              placeholder="$"
              style={{ maxWidth: 90 }}
              value={finAmount}
              onChange={(e) => setFinAmount(e.target.value)}
            />
            <select
              className="input"
              style={{ maxWidth: 110 }}
              value={finType}
              onChange={(e) => setFinType(e.target.value as 'revenue' | 'expense')}
            >
              <option value="revenue">Revenue</option>
              <option value="expense">Expense</option>
            </select>
            <button
              className="btn-primary"
              onClick={() => {
                if (!hasPermission(team.role, 'delete_item')) {
                  onToast('Only Startup Owner (Leader) can record finance entries')
                  return
                }
                if (!finLabel.trim() || !finAmount) return
                updateFinance([
                  {
                    id: crypto.randomUUID(),
                    label: finLabel.trim(),
                    amount: Number(finAmount) || 0,
                    type: finType,
                    date: 'Today',
                  },
                  ...finance,
                ])
                setFinLabel('')
                setFinAmount('')
                onToast('Finance entry recorded')
              }}
            >
              <Plus size={14} /> Add
            </button>
          </div>
          <div className="pro-list">
            {finance.map((f) => (
              <div key={f.id} className="pro-row">
                <div>
                  <strong>{f.label}</strong>
                  <small>{f.date}</small>
                </div>
                <span className="pill">
                  {f.type === 'revenue' ? '+' : '-'}${f.amount}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="panel-card">
          <div className="card-head">
            <h3>
              <Briefcase size={16} /> Mini CRM &amp; Client Pipeline
            </h3>
            <span className="pill">
              <Sparkles size={12} /> {deals.length} Deals
            </span>
          </div>
          <div className="pro-list">
            {deals.map((d) => (
              <div key={d.id} className="pro-row">
                <div>
                  <strong>{d.client}</strong>
                  <small>Est. ${d.value}</small>
                </div>
                <button
                  className="btn-ghost"
                  onClick={() =>
                    updateDeals(
                      deals.map((item) =>
                        item.id === d.id
                          ? {
                              ...item,
                              stage:
                                item.stage === 'Lead'
                                  ? 'Proposal'
                                  : item.stage === 'Proposal'
                                    ? 'Active'
                                    : 'Lead',
                            }
                          : item,
                      ),
                    )
                  }
                >
                  {d.stage}
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
      <StartupExtraSuite teamId={team.id} teamName={team.name} uid={uid} onToast={onToast} />
    </>
  )
}
