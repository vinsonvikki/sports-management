import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthSession } from '@/lib/auth';

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const session = await getAuthSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const student = await prisma.student.findUnique({
    where: { id: params.id },
    include: {
      batch: true,
      payments: { orderBy: { date: 'desc' } },
      trainingLogs: { orderBy: { date: 'desc' } }
    }
  });

  if (!student) {
    return NextResponse.json({ error: 'Not Found' }, { status: 404 });
  }

  return NextResponse.json(student);
}

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const body = await request.json();
  if (!body.name) {
    return NextResponse.json({ error: 'Name is required' }, { status: 400 });
  }

  try {
    const student = await prisma.student.update({
      where: { id: params.id },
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
        action: 'STUDENT_UPDATED',
        details: `Student ${student.name} updated`,
        studentId: student.id,
        userId: session.user.id
      }
    });

    return NextResponse.json(student);
  } catch (error) {
    return NextResponse.json({ error: 'Not Found' }, { status: 404 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const student = await prisma.student.findUnique({ where: { id: params.id } });
  if (!student) {
    return NextResponse.json({ error: 'Not Found' }, { status: 404 });
  }
  await prisma.payment.deleteMany({ where: { studentId: params.id } });
  await prisma.trainingLog.deleteMany({ where: { studentId: params.id } });
  await prisma.history.updateMany({ where: { studentId: params.id }, data: { studentId: null } });
  await prisma.student.delete({ where: { id: params.id } });

  await prisma.history.create({
    data: {
      action: 'STUDENT_DELETED',
      details: `Student ${student.name ?? params.id} deleted`,
      userId: session.user.id
    }
  });

  return NextResponse.json({ success: true });
}
