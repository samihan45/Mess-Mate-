import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

type Expense = { id: string; amount: number; note: string; date: string; category: string };

const BUDGET_KEY = 'messmate.food-budget.v1';
const EXPENSE_KEY = 'messmate.food-expenses.v1';
const today = () => new Date().toISOString().slice(0, 10);
const monthKey = (date: string) => date.slice(0, 7);
const money = (value: number) => `₹${Math.round(value)}`;

function readExpenses(): Expense[] {
  try {
    const value = JSON.parse(localStorage.getItem(EXPENSE_KEY) || '[]');
    return Array.isArray(value) ? value : [];
  } catch { return []; }
}

export default function Budget() {
  const [budget, setBudget] = useState(() => {
    try { return Number(localStorage.getItem(BUDGET_KEY)) || 3000; } catch { return 3000; }
  });
  const [expenses, setExpenses] = useState<Expense[]>(readExpenses);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [category, setCategory] = useState('Meal');
  const [date, setDate] = useState(today());
  const [month, setMonth] = useState(monthKey(today()));

  const saveBudget = (value: number) => {
    const safe = Math.max(0, Math.min(100000, value || 0));
    setBudget(safe);
    try { localStorage.setItem(BUDGET_KEY, String(safe)); } catch { /* storage unavailable */ }
  };

  const monthExpenses = useMemo(() => expenses.filter((item) => monthKey(item.date) === month), [expenses, month]);
  const spent = monthExpenses.reduce((sum, item) => sum + item.amount, 0);
  const remaining = budget - spent;
  const dailyAverage = monthExpenses.length ? spent / Math.max(1, new Date().getDate()) : 0;
  const progress = budget > 0 ? Math.min(100, (spent / budget) * 100) : spent > 0 ? 100 : 0;

  const addExpense = (event: React.FormEvent) => {
    event.preventDefault();
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0 || value > 100000) return;
    const next = [{ id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, amount: value, note: note.trim() || category, date, category }, ...expenses];
    setExpenses(next);
    try { localStorage.setItem(EXPENSE_KEY, JSON.stringify(next)); } catch { /* storage unavailable */ }
    setAmount('');
    setNote('');
  };

  const removeExpense = (id: string) => {
    const next = expenses.filter((item) => item.id !== id);
    setExpenses(next);
    try { localStorage.setItem(EXPENSE_KEY, JSON.stringify(next)); } catch { /* storage unavailable */ }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-beet">Student tools</p>
          <h1 className="mt-1 text-3xl font-bold">Food budget tracker</h1>
          <p className="mt-2 max-w-xl text-muted">Keep your mess, snacks and eating-out expenses in one simple monthly view.</p>
        </div>
        <Link to="/messes" className="btn-quiet">Find affordable messes</Link>
      </div>

      <section className="plate grid gap-5 p-5 sm:grid-cols-[1fr_auto] sm:items-end">
        <label className="block max-w-xs">
          <span className="mb-2 block text-sm font-semibold">Monthly food budget</span>
          <div className="relative">
            <span className="absolute left-3.5 top-2.5 text-muted">₹</span>
            <input className="field !pl-8" type="number" min="0" max="100000" step="50" value={budget} onChange={(e) => saveBudget(Number(e.target.value))} />
          </div>
        </label>
        <label className="block">
          <span className="mb-2 block text-sm font-semibold">View month</span>
          <input className="field" type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
        </label>
      </section>

      <section className="grid gap-3 sm:grid-cols-3" aria-live="polite">
        <div className="plate p-4"><p className="text-sm text-muted">Spent this month</p><p className="mt-1 text-2xl font-bold">{money(spent)}</p></div>
        <div className="plate p-4"><p className="text-sm text-muted">Budget remaining</p><p className={`mt-1 text-2xl font-bold ${remaining < 0 ? 'text-crowd-high' : 'text-leaf'}`}>{money(remaining)}</p></div>
        <div className="plate p-4"><p className="text-sm text-muted">Average per day</p><p className="mt-1 text-2xl font-bold">{money(dailyAverage)}</p></div>
      </section>

      <section className="plate space-y-3 p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-bold">Monthly budget usage</h2>
          <span className="text-sm font-semibold">{Math.round(progress)}%</span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100} aria-label="Monthly budget used">
          <div className={`h-full rounded-full ${remaining < 0 ? 'bg-crowd-high' : 'bg-leaf'}`} style={{ width: `${progress}%` }} />
        </div>
        <p className="text-sm text-muted">{remaining < 0 ? `You are ${money(Math.abs(remaining))} over budget. Consider setting a lower daily limit.` : `${money(remaining)} left for the rest of the month.`}</p>
      </section>

      <section className="plate space-y-4 p-5">
        <h2 className="text-lg font-bold">Add an expense</h2>
        <form onSubmit={addExpense} className="grid gap-3 sm:grid-cols-2">
          <label className="block"><span className="mb-1.5 block text-sm font-medium">Amount (₹)</span><input className="field" type="number" min="1" max="100000" step="1" required value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="e.g. 60" /></label>
          <label className="block"><span className="mb-1.5 block text-sm font-medium">Category</span><select className="field" value={category} onChange={(e) => setCategory(e.target.value)}><option>Meal</option><option>Breakfast</option><option>Snacks</option><option>Drinks</option><option>Other</option></select></label>
          <label className="block"><span className="mb-1.5 block text-sm font-medium">Description</span><input className="field" maxLength={80} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Mess lunch, chai, etc." /></label>
          <label className="block"><span className="mb-1.5 block text-sm font-medium">Date</span><input className="field" type="date" required value={date} onChange={(e) => setDate(e.target.value)} /></label>
          <div className="sm:col-span-2"><button className="btn-accent" type="submit">Add expense</button></div>
        </form>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between"><h2 className="text-lg font-bold">Expense history</h2><span className="text-sm text-muted">{monthExpenses.length} entries</span></div>
        {monthExpenses.length === 0 ? <div className="rounded-2xl border border-dashed border-line p-8 text-center text-sm text-muted">No expenses for this month yet. Add your first meal above.</div> : (
          <ul className="divide-y divide-line rounded-2xl border border-line bg-white px-4">
            {monthExpenses.map((item) => <li key={item.id} className="flex items-center justify-between gap-3 py-3"><div className="min-w-0"><p className="truncate font-semibold">{item.note}</p><p className="text-xs text-muted">{item.category} · {item.date}</p></div><div className="flex shrink-0 items-center gap-3"><span className="font-bold">{money(item.amount)}</span><button className="text-xs font-semibold text-crowd-high hover:underline" onClick={() => removeExpense(item.id)} aria-label={`Delete ${item.note}`}>Delete</button></div></li>)}
          </ul>
        )}
        <p className="text-xs text-muted">Your budget and expenses are saved in this browser only. They are not synced to your account or shared with mess owners.</p>
      </section>
    </div>
  );
}
