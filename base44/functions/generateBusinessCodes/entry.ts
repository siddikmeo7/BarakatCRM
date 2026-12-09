// Генерирует уникальные коды для бизнеса
function generateUniqueCode(length = 12) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  // Криптостойкий генератор вместо Math.random
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  let code = '';
  for (let i = 0; i < length; i++) {
    code += chars.charAt(bytes[i] % chars.length);
  }
  return code;
}

Deno.serve(async (req) => {
  try {
    if (req.method !== 'POST') {
      return Response.json({ error: 'Method not allowed' }, { status: 405 });
    }

    const businessCode = generateUniqueCode(12);
    const accessCode = generateUniqueCode(8);

    return Response.json({ businessCode, accessCode });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});