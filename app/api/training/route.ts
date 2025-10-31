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

  const logs = await prisma.trainingLog.findMany({
    where: studentId ? { studentId } : undefined,
    include: {
      student: {
        select: { id: true, name: true }
      }
    },
    orderBy: { date: 'desc' }
  });

  return NextResponse.json(logs);
}

export async function POST(request: Request) {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const body = await request.json();
  if (!body.studentId) {
    return NextResponse.json({ error: 'Student is required' }, { status: 400 });
  }
  const log = await prisma.trainingLog.create({
    data: {
      studentId: body.studentId,
      date: body.date ? new Date(body.date) : new Date(),
      status: body.status ? String(body.status).toUpperCase() : 'PRESENT',
      notes: body.notes ?? null
    }
  });

  const student = await prisma.student.findUnique({
    where: { id: log.studentId }
  });

  await prisma.history.create({
    data: {
      action: 'TRAINING_LOGGED',
      details: `Training ${log.status} for ${student?.name ?? log.studentId}`,
      studentId: log.studentId,
      userId: session.user.id
    }
  });

  return NextResponse.json(log, { status: 201 });
}
