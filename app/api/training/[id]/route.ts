import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthSession } from '@/lib/auth';

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const log = await prisma.trainingLog.delete({ where: { id: params.id } });

    await prisma.history.create({
      data: {
        action: 'TRAINING_DELETED',
        details: `Training log ${log.id} removed`,
        studentId: log.studentId,
        userId: session.user.id
      }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Not Found' }, { status: 404 });
  }
}
