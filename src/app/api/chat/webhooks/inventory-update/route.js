export async function POST(request) {
  try {
    const payload = await request.json();

    console.log('📦 Webhook mila Shopify se:', JSON.stringify(payload, null, 2));

    // Abhi ke liye bas receive kar rahe hain, agla step mein isse process karenge

    return new Response('OK', { status: 200 });

  } catch (error) {
    console.error('Webhook error:', error);
    return new Response('Error', { status: 500 });
  }
}