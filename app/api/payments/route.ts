import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthSession } from '@/lib/auth';

export async function GET(request: Request) {
  const session = await getAuthSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const studentId = searchParams.get('studentId');

  const payments = await prisma.payment.findMany({
    where: studentId ? { studentId } : undefined,
    include: {
      student: {
        select: {
          id: true,
          name: true
        }
      }
    },
    orderBy: { date: 'desc' }
  });

  return NextResponse.json(payments);
}

export async function POST(request: Request) {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  if (!body.studentId || body.amount === undefined || body.amount === null) {
    return NextResponse.json({ error: 'Student and amount are required' }, { status: 400 });
  }
  const amount = Number(body.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json({ error: 'Amount must be greater than zero' }, { status: 400 });
  }
  const payment = await prisma.payment.create({
    data: {
      studentId: body.studentId,
      amount,
      date: body.date ? new Date(body.date) : new Date(),
      method: body.method ?? null,
      remarks: body.remarks ?? null
    }
  });

  const student = await prisma.student.findUnique({
    where: { id: payment.studentId }
  });

  await prisma.history.create({
    data: {
      action: 'PAYMENT_RECORDED',
      details: `Payment of ${payment.amount} recorded for ${student?.name ?? payment.studentId}`,
      studentId: payment.studentId,
      userId: session.user.id
    }
  });

  return NextResponse.json(payment, { status: 201 });
}
