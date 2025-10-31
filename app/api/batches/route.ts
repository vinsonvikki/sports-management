import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthSession } from '@/lib/auth';

export async function GET() {
  const session = await getAuthSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const batches = await prisma.batch.findMany({
    include: {
      students: {
        select: { id: true }
      }
    },
    orderBy: { timeSlot: 'asc' }
  });

  return NextResponse.json(batches);
}

export async function POST(request: Request) {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  if (!body.name || !body.timeSlot) {
    return NextResponse.json({ error: 'Name and time slot are required' }, { status: 400 });
  }
  const batch = await prisma.batch.create({
    data: {
      name: body.name,
      timeSlot: body.timeSlot
    }
  });

  await prisma.history.create({
    data: {
      action: 'BATCH_CREATED',
      details: `Batch ${batch.name} created`,
      userId: session.user.id
    }
  });

  return NextResponse.json(batch, { status: 201 });
}
