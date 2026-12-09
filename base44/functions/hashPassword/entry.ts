import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

function toHex(buf: ArrayBuffer | Uint8Array): string {
  return Array.from(new Uint8Array(buf as any)).map(b => b.toString(16).padStart(2, '0')).join('');
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { password } = await req.json();

    if (!password) {
      return Response.json({ error: 'Password required' }, { status: 400 });
    }

    // PBKDF2 с индивидуальной случайной солью и растяжением ключа.
    // Формат: pbkdf2$<iterations>$<salt>$<hash>
    const iterations = 100000;
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(password),
      'PBKDF2',
      false,
      ['deriveBits']
    );
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
      keyMaterial,
      256
    );

    return Response.json({ hash: `pbkdf2$${iterations}$${toHex(salt)}$${toHex(bits)}` });
  } catch (error) {
    console.error('Error hashing password:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});