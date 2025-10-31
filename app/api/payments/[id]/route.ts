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
    const payment = await prisma.payment.delete({ where: { id: params.id } });

    await prisma.history.create({
      data: {
        action: 'PAYMENT_DELETED',
        details: `Payment ${payment.id} removed`,
        studentId: payment.studentId,
        userId: session.user.id
      }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Not Found' }, { status: 404 });
  }
}
