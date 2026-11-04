import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ authenticated: false, user: null });
  }

  let mustChangePassword = false;
  try {
    const rows: any = await prisma.$queryRawUnsafe(
      `SELECT "mustChangePassword" FROM public."User" WHERE id = $1 LIMIT 1;`,
      user.id
    );
    if (rows && rows.length > 0 && rows[0].mustChangePassword !== null && rows[0].mustChangePassword !== undefined) {
      mustChangePassword = Boolean(rows[0].mustChangePassword);
    }
  } catch {
    mustChangePassword = false;
  }

  return NextResponse.json({
    authenticated: true,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      crm: user.crm,
      specialty: user.specialty,
      cnpj: user.cnpj,
      tradeName: user.tradeName,
      phone: user.phone,
      address: user.address,
      mustChangePassword,
    }
  });
}
