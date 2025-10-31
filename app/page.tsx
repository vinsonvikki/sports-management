import { redirect } from 'next/navigation';
import { getAuthSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { DashboardShell, type BatchWithCount, type HistoryEntry, type StudentWithRelations } from '@/components/dashboard/dashboard-shell';

export default async function HomePage() {
  const session = await getAuthSession();
  if (!session) {
    redirect('/signin');
  }

  const [students, batches, history] = await Promise.all([
    prisma.student.findMany({
      include: {
        batch: true,
        payments: {
          orderBy: { date: 'desc' }
        },
        trainingLogs: {
          orderBy: { date: 'desc' }
        }
      },
      orderBy: { name: 'asc' }
    }),
    prisma.batch.findMany({
      include: { students: { select: { id: true } } },
      orderBy: { timeSlot: 'asc' }
    }),
    prisma.history.findMany({
      include: {
        student: { select: { id: true, name: true } },
        user: { select: { id: true, name: true, email: true } }
      },
      orderBy: { createdAt: 'desc' },
      take: 25
    })
  ]);

  const plainStudents = students.map((student) => ({
    id: student.id,
    name: student.name,
    age: student.age,
    guardian: student.guardian,
    phone: student.phone,
    gender: student.gender,
    batchId: student.batchId,
    joinDate: student.joinDate ? student.joinDate.toISOString() : null,
    status: student.status,
    monthlyFee: student.monthlyFee,
    dueDay: student.dueDay,
    batch: student.batch
      ? {
          id: student.batch.id,
          name: student.batch.name,
          timeSlot: student.batch.timeSlot
        }
      : null,
    payments: student.payments.map((payment) => ({
      id: payment.id,
      amount: payment.amount,
      date: payment.date.toISOString(),
      method: payment.method,
      remarks: payment.remarks
    })),
    trainingLogs: student.trainingLogs.map((log) => ({
      id: log.id,
      date: log.date.toISOString(),
      status: log.status,
      notes: log.notes
    }))
  }));

  const plainBatches = batches.map((batch) => ({
    id: batch.id,
    name: batch.name,
    timeSlot: batch.timeSlot,
    students: batch.students
  }));

  const plainHistory = history.map((entry) => ({
    ...entry,
    createdAt: entry.createdAt.toISOString()
  }));

  return (
    <DashboardShell
      initialStudents={plainStudents as unknown as StudentWithRelations[]}
      initialBatches={plainBatches as unknown as BatchWithCount[]}
      initialHistory={plainHistory as unknown as HistoryEntry[]}
      userName={session.user?.name ?? session.user?.email}
    />
  );
}
