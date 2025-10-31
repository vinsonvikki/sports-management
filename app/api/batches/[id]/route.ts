import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthSession } from '@/lib/auth';

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const body = await request.json();
  if (!body.name || !body.timeSlot) {
    return NextResponse.json({ error: 'Name and time slot are required' }, { status: 400 });
  }
  try {
    const batch = await prisma.batch.update({
      where: { id: params.id },
      data: {
        name: body.name,
        timeSlot: body.timeSlot
      }
    });

    await prisma.history.create({
      data: {
        action: 'BATCH_UPDATED',
        details: `Batch ${batch.name} updated`,
        userId: session.user.id
      }
    });

    return NextResponse.json(batch);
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

  try {
    await prisma.student.updateMany({ where: { batchId: params.id }, data: { batchId: null } });
    const batch = await prisma.batch.delete({ where: { id: params.id } });

    await prisma.history.create({
      data: {
        action: 'BATCH_DELETED',
        details: `Batch ${batch.name} removed`,
        userId: session.user.id
      }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Not Found' }, { status: 404 });
  }
}
