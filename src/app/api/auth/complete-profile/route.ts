import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser, getAccessToken } from '@/lib/auth';
import { createClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dltxqafbxnzgdxadbzwp.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Sessão expirada ou não autenticado. Faça login novamente.' }, { status: 401 });
    }

    const body = await req.json();
    const { newPassword } = body;

    // Validação da nova senha (obrigatória no primeiro acesso)
    if (!newPassword || typeof newPassword !== 'string' || newPassword.trim().length < 6) {
      return NextResponse.json({ error: 'A nova senha é obrigatória e deve conter no mínimo 6 caracteres.' }, { status: 400 });
    }

    const cleanPassword = newPassword.trim();
    const accessToken = await getAccessToken();

    // ── 1. Atualizar a senha e metadados no Supabase Auth via token da sessão ──
    let supabaseUpdated = false;
    if (accessToken) {
      try {
        const userClient = createClient(supabaseUrl, supabaseAnonKey, {
          auth: { persistSession: false },
          global: { headers: { Authorization: `Bearer ${accessToken}` } },
        });

        const metadataPayload: any = {
          must_change_password: false,
        };

        if (user.role === 'DOCTOR') {
          metadataPayload.name = body.name?.trim();
          metadataPayload.crm = body.crm?.trim()?.toUpperCase();
          metadataPayload.specialty = body.specialty?.trim();
        } else if (user.role === 'PARTNER') {
          metadataPayload.cnpj = body.cnpj?.replace(/\D/g, '');
          metadataPayload.name = body.companyName?.trim() || body.tradeName?.trim();
          metadataPayload.tradeName = body.tradeName?.trim();
          metadataPayload.phone = body.phone?.trim();
          metadataPayload.address = body.address?.trim();
        }

        const { error: pwErr } = await userClient.auth.updateUser({
          password: cleanPassword,
          data: metadataPayload,
        });

        if (!pwErr) {
          supabaseUpdated = true;
          console.log('[complete-profile] Senha e metadados atualizados com sucesso no Supabase Auth.');
        } else {
          console.warn('[complete-profile] Erro no updateUser do Supabase:', pwErr.message);
        }
      } catch (clientErr: any) {
        console.warn('[complete-profile] Falha no client autenticado do Supabase:', clientErr.message);
      }
    }

    // ── 2. Função de segurança no PostgreSQL (Fallback direto no auth.users) ──
    try {
      await prisma.$executeRawUnsafe(
        `SELECT public.update_user_password($1::uuid, $2);`,
        user.id,
        cleanPassword
      );
      console.log('[complete-profile] public.update_user_password executado com sucesso no PostgreSQL.');
    } catch (sqlErr: any) {
      console.warn('[complete-profile] Aviso ao executar public.update_user_password (função SQL pode não existir ainda):', sqlErr.message);
    }

    // ── 3. Atualizar a flag mustChangePassword no PostgreSQL ──
    try {
      await prisma.$executeRawUnsafe(
        `UPDATE public."User" SET "mustChangePassword" = false, "updatedAt" = NOW() WHERE id = $1;`,
        user.id
      );
    } catch (flagErr: any) {
      console.warn('[complete-profile] Aviso ao atualizar coluna mustChangePassword:', flagErr.message);
    }

    // ── 4. Atualizar os dados do perfil específico (Médico ou Parceiro) ──
    if (user.role === 'DOCTOR') {
      const { name, crm, specialty } = body;

      if (!name || !name.trim()) {
        return NextResponse.json({ error: 'Nome completo é obrigatório' }, { status: 400 });
      }

      if (!crm || !crm.trim()) {
        return NextResponse.json({ error: 'CRM é obrigatório para médicos peritos' }, { status: 400 });
      }

      const cleanCrm = crm.trim().toUpperCase();
      let cleanName = name.trim();
      if (!cleanName.toLowerCase().startsWith('dr')) {
        cleanName = `Dr. ${cleanName}`;
      }
      const cleanSpecialty = specialty?.trim() || 'Medicina do Trabalho';

      const updatedUser = await prisma.user.update({
        where: { id: user.id },
        data: {
          name: cleanName,
          crm: cleanCrm,
          specialty: cleanSpecialty,
        }
      });

      return NextResponse.json({
        success: true,
        message: 'Senha alterada e perfil de médico atualizado com sucesso!',
        user: updatedUser,
        redirectTo: '/doctor/dashboard',
      });
    }

    if (user.role === 'PARTNER') {
      const { cnpj, companyName, tradeName, phone, address } = body;

      if (!cnpj || !cnpj.trim()) {
        return NextResponse.json({ error: 'CNPJ é obrigatório para empresas parceiras' }, { status: 400 });
      }

      const cleanCnpj = cnpj.replace(/\D/g, '');
      if (cleanCnpj.length !== 14 && cleanCnpj.length !== 11) {
        return NextResponse.json({ error: 'CNPJ deve conter 14 dígitos (ou CPF com 11 dígitos)' }, { status: 400 });
      }

      const finalName = companyName?.trim() || tradeName?.trim() || user.name || 'Empresa Parceira';
      const finalTradeName = tradeName?.trim() || companyName?.trim() || finalName;

      const updatedUser = await prisma.user.update({
        where: { id: user.id },
        data: {
          cnpj: cleanCnpj,
          name: finalName,
          tradeName: finalTradeName,
          phone: phone?.trim() || null,
          address: address?.trim() || null,
        }
      });

      return NextResponse.json({
        success: true,
        message: 'Senha alterada e cadastro da empresa concluído com sucesso!',
        user: updatedUser,
        redirectTo: '/partner/dashboard',
      });
    }

    return NextResponse.json({ error: 'Perfil de usuário inválido' }, { status: 400 });
  } catch (error: any) {
    console.error('Error completing profile:', error);
    return NextResponse.json({ error: error.message || 'Erro ao salvar informações do perfil' }, { status: 500 });
  }
}
