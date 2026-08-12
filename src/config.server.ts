/**
 * ═════════════════════════════════════════════════════════════
 *  CONFIGURAÇÃO DO SERVIDOR  —  CONTÉM SENHAS
 * ═════════════════════════════════════════════════════════════
 *
 *  Este arquivo só é lido no servidor. Nunca importe ele em um
 *  componente com "use client" — a checagem abaixo derruba na
 *  hora se isso acontecer, para a senha não vazar pro navegador.
 *
 *  ⚠  MANTENHA O REPOSITÓRIO PRIVADO.
 *     Quem tiver acesso a este arquivo tem acesso total ao banco
 *     e consegue se passar por administrador no painel.
 *
 *  Cada valor aceita variável de ambiente por cima. Se um dia
 *  quiser tirar os segredos do código, basta criar a variável
 *  na Vercel com o mesmo nome — ela ganha do valor daqui.
 * ═════════════════════════════════════════════════════════════
 */

if (typeof window !== 'undefined') {
  throw new Error(
    'config.server.ts foi importado no navegador. Isso vazaria a senha do banco — ' +
      'use config.public.ts em componentes com "use client".',
  );
}

export const configServidor = {
  /**
   * ── 1. CONEXÃO COM O BANCO (Supabase) ─────────────────────
   *
   *  Onde pegar: Supabase → seu projeto → botão **Connect** →
   *  aba **Transaction pooler** → copie a URI inteira e troque
   *  [YOUR-PASSWORD] pela senha do banco.
   *
   *  Use a porta 6543 (transaction pooler). É a que funciona
   *  bem em serverless como a Vercel.
   *
   *  Fica parecido com isto:
   *  postgresql://postgres.kwtmwjaavgoywwxhtzba:SUA_SENHA@aws-0-sa-east-1.pooler.supabase.com:6543/postgres
   * https://pyelyjnimlqllclozhli.supabase.co/auth/v1/.well-known/jwks.json
   * postgresql://postgres:bNSTLbfBiU11Wilm@db.pyelyjnimlqllclozhli.supabase.co:5432/postgres
   * 
   * postgresql://postgres.pyelyjnimlqllclozhli:bNSTLbfBiU11Wilm@aws-0-us-east-2.pooler.supabase.com:6543/postgres
   */
  databaseUrl:
    process.env.DATABASE_URL ||
    'postgresql://postgres.pyelyjnimlqllclozhli:bNSTLbfBiU11Wilm@aws-0-us-east-2.pooler.supabase.com:6543/postgres',

  /**
   * ── 2. SEGREDO DA SESSÃO ──────────────────────────────────
   *  Assina o cookie de login. Já gerado aleatoriamente.
   *  Se trocar, todo mundo é deslogado (o que é útil se vazar).
   */
  authSecret:
    process.env.AUTH_SECRET || '0YlJGR2pQ9F2ol2oAeJzSvNpZRrOQt1x/fguYm7UIUE=',

  /**
   * ── 3. NOTIFICAÇÕES PUSH ──────────────────────────────────
   *  A chave privada assina cada notificação. Não compartilhe.
   *  A pública correspondente está em config.public.ts.
   */
  vapidPrivateKey:
    process.env.VAPID_PRIVATE_KEY || 'DndH4Exuas1wotPcpDWwu_SzjhKZjyoHvBO3iV5bWW0',
  vapidSubject: process.env.VAPID_SUBJECT || 'mailto:carlos.henriques720s@gmail.com',

  /**
   * ── 4. INSTALAÇÃO (opcional) ───────────────────────────────
   *  Só usado pela página /instalar. O banco já está criado,
   *  então normalmente você não precisa disso.
   */
  setupSecret: process.env.SETUP_SECRET || 'poL0f_JS7fPMiqLr',
  admin: {
    username: process.env.ADMIN_USER || 'carlos',
    name: process.env.ADMIN_NAME || 'Carlos',
    password: process.env.ADMIN_PASSWORD || 'GotaFlex2147@',
  },
};

/** true quando a connection string ainda não foi preenchida. */
export const bancoConfigurado =
  configServidor.databaseUrl.startsWith('postgres') &&
  !configServidor.databaseUrl.includes('COLE_AQUI');
