import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthSession } from '@/lib/auth';

export async function GET() {
  const session = await getAuthSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const students = await prisma.student.findMany({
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
  });

  return NextResponse.json(students);
}

export async function POST(request: Request) {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  if (!body.name) {
    return NextResponse.json({ error: 'Name is required' }, { status: 400 });
  }
  const student = await prisma.student.create({
    data: {
      name: body.name,
      age: body.age ? Number(body.age) : null,
      guardian: body.guardian ?? null,
      phone: body.phone ?? null,
      gender: body.gender ?? null,
      batchId: body.batchId ?? null,
      joinDate: body.joinDate ? new Date(body.joinDate) : null,
      status: body.status ? String(body.status).toUpperCase() : 'ACTIVE',
      monthlyFee: body.monthlyFee ? Number(body.monthlyFee) : 0,
      dueDay: body.dueDay ? Number(body.dueDay) : null
    }
  });

  await prisma.history.create({
    data: {
      action: 'STUDENT_CREATED',
      details: `Student ${student.name} created`,
      studentId: student.id,
      userId: session.user.id
    }
  });

  return NextResponse.json(student, { status: 201 });
}
