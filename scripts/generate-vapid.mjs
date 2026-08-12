#!/usr/bin/env node
/**
 * Gera o par de chaves VAPID usado pelas notificações push.
 * Uso:  npm run genkeys
 */
import webpush from 'web-push';

const keys = webpush.generateVAPIDKeys();

console.log('\n Chaves VAPID geradas. Cole no .env (local) e nas');
console.log('   Environment Variables da Vercel:\n');
console.log(`NEXT_PUBLIC_VAPID_PUBLIC_KEY="${keys.publicKey}"`);
console.log(`VAPID_PRIVATE_KEY="${keys.privateKey}"`);
console.log(`VAPID_SUBJECT="mailto:voce@seudominio.com"\n`);
console.log('  Guarde a chave privada. Se ela mudar, todos os');
console.log('   celulares precisam ativar a notificação de novo.\n');
