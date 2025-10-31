'use client';

import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { signOut } from 'next-auth/react';

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0
});

export type StudentWithRelations = {
  id: string;
  name: string;
  age: number | null;
  guardian: string | null;
  phone: string | null;
  gender: string | null;
  batchId: string | null;
  joinDate: string | null;
  status: string;
  monthlyFee: number;
  dueDay: number | null;
  batch?: { id: string; name: string; timeSlot: string } | null;
  payments: { id: string; amount: number; date: string; method: string | null; remarks: string | null }[];
  trainingLogs: { id: string; date: string; status: string; notes: string | null }[];
};

export type BatchWithCount = {
  id: string;
  name: string;
  timeSlot: string;
  students: { id: string }[];
};

export type HistoryEntry = {
  id: string;
  action: string;
  details: string | null;
  createdAt: string;
  student?: { id: string; name: string | null } | null;
  user?: { id: string; name: string | null; email: string | null } | null;
};

export function DashboardShell({
  initialStudents,
  initialBatches,
  initialHistory,
  userName
}: {
  initialStudents: StudentWithRelations[];
  initialBatches: BatchWithCount[];
  initialHistory: HistoryEntry[];
  userName?: string | null;
}) {
  const [students, setStudents] = useState(initialStudents);
  const [batches, setBatches] = useState(initialBatches);
  const [history, setHistory] = useState(initialHistory);
  const [isOffline, setIsOffline] = useState(false);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const updateOnlineStatus = () => setIsOffline(!navigator.onLine);
    updateOnlineStatus();
    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);
    return () => {
      window.removeEventListener('online', updateOnlineStatus);
      window.removeEventListener('offline', updateOnlineStatus);
    };
  }, []);

  const filteredStudents = useMemo(() => {
    if (!search.trim()) return students;
    return students.filter((student) =>
      student.name.toLowerCase().includes(search.toLowerCase()) ||
      (student.guardian ?? '').toLowerCase().includes(search.toLowerCase()) ||
      (student.phone ?? '').toLowerCase().includes(search.toLowerCase())
    );
  }, [students, search]);

  const metrics = useMemo(() => {
    const totalStudents = students.length;
    const activeStudents = students.filter((student) => student.status === 'ACTIVE').length;
    const totalOutstanding = students.reduce((acc, student) => acc + calculateOutstanding(student), 0);
    const monthlyCollection = students.reduce((acc, student) => acc + calculateMonthlyPaid(student), 0);
    return {
      totalStudents,
      activeStudents,
      totalOutstanding,
      monthlyCollection
    };
  }, [students]);

  async function refreshData() {
    setLoading(true);
    try {
      const [studentsRes, batchesRes, historyRes] = await Promise.all([
        fetch('/api/students', { cache: 'no-store' }).catch(() => undefined),
        fetch('/api/batches', { cache: 'no-store' }).catch(() => undefined),
        fetch('/api/history', { cache: 'no-store' }).catch(() => undefined)
      ]);

      if (studentsRes?.ok) {
        setStudents(await studentsRes.json());
      }
      if (batchesRes?.ok) {
        setBatches(await batchesRes.json());
      }
      if (historyRes?.ok) {
        setHistory(await historyRes.json());
      }
    } catch (error) {
      console.error('Failed to refresh data', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateStudent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const payload = Object.fromEntries(formData.entries());
    setLoading(true);
    try {
      const response = await fetch('/api/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) {
        throw new Error('Unable to create student');
      }
      event.currentTarget.reset();
      await refreshData();
    } catch (error) {
      console.error(error);
      alert('Failed to create student. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleRecordPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const payload = Object.fromEntries(formData.entries());
    setLoading(true);
    try {
      const response = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) {
        throw new Error('Unable to record payment');
      }
      event.currentTarget.reset();
      await refreshData();
    } catch (error) {
      console.error(error);
      alert('Failed to record payment.');
    } finally {
      setLoading(false);
    }
  }

  async function handleTrainingLog(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const payload = Object.fromEntries(formData.entries());
    setLoading(true);
    try {
      const response = await fetch('/api/training', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) {
        throw new Error('Unable to log training');
      }
      event.currentTarget.reset();
      await refreshData();
    } catch (error) {
      console.error(error);
      alert('Failed to log training.');
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateBatch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const payload = Object.fromEntries(formData.entries());
    setLoading(true);
    try {
      const response = await fetch('/api/batches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) {
        throw new Error('Unable to create batch');
      }
      event.currentTarget.reset();
      await refreshData();
    } catch (error) {
      console.error(error);
      alert('Failed to create batch.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
      <header className="sticky top-0 z-50 backdrop-blur border-b border-white/10 bg-slate-950/80">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-brand-300">Badminton Hub</p>
            <h1 className="text-2xl font-semibold">Training Control Center</h1>
          </div>
          <div className="flex items-center gap-3">
            {isOffline && (
              <span className="rounded-full bg-amber-500/20 px-3 py-1 text-xs font-medium text-amber-300">
                Offline mode
              </span>
            )}
            <button
              onClick={() => signOut({ callbackUrl: '/signin' })}
              className="rounded-full bg-brand-500 px-4 py-2 text-sm font-medium text-white shadow-lg shadow-brand-500/30"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 pb-24 pt-6">
        <section className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <MetricCard label="Total Students" value={metrics.totalStudents.toString()} />
          <MetricCard label="Active Students" value={metrics.activeStudents.toString()} />
          <MetricCard label="Monthly Collection" value={formatCurrency(metrics.monthlyCollection)} />
          <MetricCard label="Outstanding" value={formatCurrency(metrics.totalOutstanding)} />
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Students</h2>
            <input
              className="w-40 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm outline-none placeholder:text-slate-400"
              placeholder="Search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {filteredStudents.map((student) => (
              <StudentCard key={student.id} student={student} batches={batches} />
            ))}
            {filteredStudents.length === 0 && (
              <p className="rounded-2xl border border-dashed border-white/10 p-6 text-sm text-slate-300">
                No students found. Add a new student using the form below.
              </p>
            )}
          </div>
        </section>

        <section className="grid gap-6 md:grid-cols-2">
          <FormCard title="Add Student" description="Create a new student and assign them to a batch." onSubmit={handleCreateStudent} loading={loading}>
            <div className="grid gap-3">
              <input required name="name" placeholder="Full name" className="input" />
              <div className="grid grid-cols-2 gap-3">
                <input name="age" type="number" placeholder="Age" className="input" />
                <input name="gender" placeholder="Gender" className="input" />
              </div>
              <input name="guardian" placeholder="Guardian name" className="input" />
              <input name="phone" placeholder="Phone" className="input" />
              <select name="batchId" className="input">
                <option value="">Select batch</option>
                {batches.map((batch) => (
                  <option key={batch.id} value={batch.id}>
                    {batch.name} • {batch.timeSlot}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <input name="joinDate" type="date" className="input" />
                <input
                  name="status"
                  className="input"
                  placeholder="Status (ACTIVE/PAUSED)"
                  defaultValue="ACTIVE"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input name="monthlyFee" type="number" placeholder="Monthly fee" className="input" />
                <input name="dueDay" type="number" placeholder="Due day" className="input" />
              </div>
            </div>
          </FormCard>

          <FormCard
            title="Record Payment"
            description="Track monthly fee collection for each student."
            onSubmit={handleRecordPayment}
            loading={loading}
          >
            <div className="grid gap-3">
              <select name="studentId" required className="input">
                <option value="">Select student</option>
                {students.map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.name}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <input name="amount" required type="number" placeholder="Amount" className="input" />
                <input name="date" type="date" className="input" />
              </div>
              <input name="method" placeholder="Payment method" className="input" />
              <textarea name="remarks" placeholder="Remarks" className="input min-h-[80px]" />
            </div>
          </FormCard>
        </section>

        <section className="grid gap-6 md:grid-cols-2">
          <FormCard
            title="Log Training"
            description="Capture attendance and performance notes."
            onSubmit={handleTrainingLog}
            loading={loading}
          >
            <div className="grid gap-3">
              <select name="studentId" required className="input">
                <option value="">Select student</option>
                {students.map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.name}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <input name="date" type="date" className="input" />
                <select name="status" className="input">
                  <option value="PRESENT">Present</option>
                  <option value="ABSENT">Absent</option>
                  <option value="LATE">Late</option>
                </select>
              </div>
              <textarea name="notes" placeholder="Notes" className="input min-h-[80px]" />
            </div>
          </FormCard>

          <FormCard
            title="Create Batch"
            description="Organise training slots and assign students."
            onSubmit={handleCreateBatch}
            loading={loading}
          >
            <div className="grid gap-3">
              <input name="name" required placeholder="Batch name" className="input" />
              <input name="timeSlot" required placeholder="Time slot" className="input" />
              <div className="rounded-2xl border border-white/10 p-4 text-sm text-slate-300">
                <p className="font-medium text-slate-100">Current batches</p>
                <ul className="mt-2 space-y-1">
                  {batches.map((batch) => (
                    <li key={batch.id} className="flex items-center justify-between text-xs uppercase tracking-wide text-slate-400">
                      <span>{batch.name}</span>
                      <span>
                        {batch.timeSlot} • {batch.students.length} students
                      </span>
                    </li>
                  ))}
                  {batches.length === 0 && <li>No batches yet.</li>}
                </ul>
              </div>
            </div>
          </FormCard>
        </section>

        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Recent History</h2>
            <button
              onClick={refreshData}
              className="rounded-full border border-white/10 px-4 py-1.5 text-xs font-medium uppercase tracking-wide text-slate-200"
            >
              Refresh
            </button>
          </div>
          <div className="space-y-2 rounded-3xl border border-white/10 bg-black/20 p-4">
            {history.map((entry) => (
              <article key={entry.id} className="rounded-2xl border border-white/5 bg-white/5 px-4 py-3 text-sm">
                <div className="flex items-center justify-between">
                  <p className="font-medium text-slate-100">{entry.action}</p>
                  <span className="text-xs text-slate-400">{new Date(entry.createdAt).toLocaleString()}</span>
                </div>
                <p className="mt-1 text-slate-300">{entry.details ?? 'No description'}</p>
                <p className="mt-1 text-xs text-slate-400">
                  {entry.student?.name ? `Student: ${entry.student.name} • ` : ''}
                  {entry.user?.name ?? entry.user?.email ?? 'System'}
                </p>
              </article>
            ))}
            {history.length === 0 && (
              <p className="text-sm text-slate-300">No history recorded yet.</p>
            )}
          </div>
        </section>

        {loading && (
          <div className="fixed inset-x-0 bottom-4 mx-auto w-fit rounded-full bg-white/10 px-4 py-2 text-xs font-medium text-slate-100 shadow-lg">
            Syncing…
          </div>
        )}

        <p className="text-center text-xs text-slate-500">
          Signed in as {userName ?? 'team member'} • Powered by Next.js &amp; Prisma
        </p>
      </main>
    </div>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-3xl border border-white/10 bg-white/5 px-4 py-5">
      <p className="text-xs uppercase tracking-widest text-slate-400">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-white">{value}</p>
    </div>
  );
}

function StudentCard({
  student,
  batches
}: {
  student: StudentWithRelations;
  batches: BatchWithCount[];
}) {
  const totalPaid = student.payments.reduce((acc, payment) => acc + payment.amount, 0);
  const outstanding = calculateOutstanding(student);
  const currentBatch = batches.find((batch) => batch.id === student.batchId);

  return (
    <article className="rounded-3xl border border-white/10 bg-white/5 p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-lg font-semibold text-white">{student.name}</h3>
          <p className="text-xs uppercase tracking-widest text-slate-400">
            {student.status} • {currentBatch ? `${currentBatch.name} (${currentBatch.timeSlot})` : 'No batch'}
          </p>
        </div>
        <span className="rounded-full bg-brand-500/20 px-3 py-1 text-xs font-medium text-brand-200">
          {formatCurrency(student.monthlyFee)}
        </span>
      </div>
      <div className="mt-4 grid gap-2 text-sm text-slate-200">
        <div className="flex justify-between text-xs text-slate-400">
          <span>Guardian</span>
          <span>{student.guardian ?? '—'}</span>
        </div>
        <div className="flex justify-between text-xs text-slate-400">
          <span>Phone</span>
          <span>{student.phone ?? '—'}</span>
        </div>
        <div className="flex justify-between text-xs text-slate-400">
          <span>Joined</span>
          <span>{student.joinDate ? new Date(student.joinDate).toLocaleDateString() : '—'}</span>
        </div>
        <div className="flex justify-between text-xs text-slate-400">
          <span>Total paid</span>
          <span>{formatCurrency(totalPaid)}</span>
        </div>
        <div className="flex justify-between text-xs text-slate-400">
          <span>Outstanding</span>
          <span className={outstanding > 0 ? 'text-rose-300' : 'text-emerald-300'}>{formatCurrency(outstanding)}</span>
        </div>
      </div>
      <div className="mt-4">
        <p className="text-xs uppercase tracking-widest text-slate-400">Recent payments</p>
        <ul className="mt-2 space-y-1 text-xs text-slate-300">
          {student.payments.slice(0, 3).map((payment) => (
            <li key={payment.id} className="flex justify-between">
              <span>{new Date(payment.date).toLocaleDateString()}</span>
              <span>₹{payment.amount}</span>
            </li>
          ))}
          {student.payments.length === 0 && <li>No payments yet.</li>}
        </ul>
      </div>
      <div className="mt-4">
        <p className="text-xs uppercase tracking-widest text-slate-400">Training logs</p>
        <ul className="mt-2 space-y-1 text-xs text-slate-300">
          {student.trainingLogs.slice(0, 3).map((log) => (
            <li key={log.id} className="flex justify-between">
              <span>{new Date(log.date).toLocaleDateString()}</span>
              <span>{log.status}</span>
            </li>
          ))}
          {student.trainingLogs.length === 0 && <li>No logs yet.</li>}
        </ul>
      </div>
    </article>
  );
}

function FormCard({
  title,
  description,
  children,
  onSubmit,
  loading
}: {
  title: string;
  description: string;
  children: ReactNode;
  onSubmit: (event: FormEvent<HTMLFormElement>) => Promise<void>;
  loading: boolean;
}) {
  return (
    <form
      onSubmit={onSubmit}
      className="flex flex-col gap-4 rounded-3xl border border-white/10 bg-white/5 p-5"
    >
      <div>
        <h3 className="text-lg font-semibold text-white">{title}</h3>
        <p className="text-sm text-slate-300">{description}</p>
      </div>
      {children}
      <button
        type="submit"
        disabled={loading}
        className="rounded-full bg-brand-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-400 disabled:cursor-not-allowed disabled:bg-brand-500/50"
      >
        {loading ? 'Saving…' : 'Save'}
      </button>
    </form>
  );
}

function calculateOutstanding(student: StudentWithRelations) {
  if (!student.monthlyFee) {
    return 0;
  }
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();
  const monthlyPayments = student.payments.filter((payment) => {
    const paidDate = new Date(payment.date);
    return paidDate.getMonth() === currentMonth && paidDate.getFullYear() === currentYear;
  });
  const paidAmount = monthlyPayments.reduce((acc, payment) => acc + payment.amount, 0);
  const outstanding = student.monthlyFee - paidAmount;
  return outstanding > 0 ? outstanding : 0;
}

function calculateMonthlyPaid(student: StudentWithRelations) {
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();
  return student.payments
    .filter((payment) => {
      const paidDate = new Date(payment.date);
      return paidDate.getMonth() === currentMonth && paidDate.getFullYear() === currentYear;
    })
    .reduce((acc, payment) => acc + payment.amount, 0);
}

function formatCurrency(value: number) {
  return currencyFormatter.format(value ?? 0);
}
