// export async function POST(request) {
//   try {
//     const payload = await request.json();

//     console.log('📦 Webhook mila Shopify se:', JSON.stringify(payload, null, 2));

//     // Abhi ke liye bas receive kar rahe hain, agla step mein isse process karenge

//     return new Response('OK', { status: 200 });

//   } catch (error) {
//     console.error('Webhook error:', error);
//     return new Response('Error', { status: 500 });
//   }
// }


import { supabase } from '@/lib/supabase';
import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

// ---------- Step A: inventory_item_id se Product ID nikalna ----------
async function getProductIdFromInventoryItem(inventoryItemId) {
  const domain = process.env.SHOPIFY_STORE_DOMAIN;
  const token = process.env.SHOPIFY_ADMIN_ACCESS_TOKEN;

  const query = `
    {
      inventoryItem(id: "gid://shopify/InventoryItem/${inventoryItemId}") {
        variant {
          product {
            id
            title
          }
        }
      }
    }
  `;

  const response = await fetch(`https://${domain}/admin/api/2024-10/graphql.json`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Access-Token': token,
    },
    body: JSON.stringify({ query }),
  });

  const data = await response.json();
  return data.data.inventoryItem?.variant?.product || null;
}

// ---------- Step B: Supabase se subscribers dhoondna ----------
async function getSubscribers(productId) {
  const { data, error } = await supabase
    .from('subscriptions')
    .select('*')
    .eq('product_id', productId)
    .eq('notified', false);

  if (error) {
    console.log('Supabase select error:', error);
    return [];
  }

  return data;
}

// ---------- Step C: Email bhejna ----------
async function sendRestockEmail(toEmail, productTitle) {
  const { data, error } = await resend.emails.send({
    from: 'onboarding@resend.dev',
    to: toEmail,
    subject: `${productTitle} wapis stock mein hai!`,
    html: `
      <h2>Achi khabar! 🎉</h2>
      <p><strong>${productTitle}</strong> ab wapis stock mein available hai.</p>
      <p>Jaldi order karo, kahin stock dobara khatam na ho jaye!</p>
    `,
  });

  if (error) {
    console.log('Resend email error:', error);
    return false;
  }

  return true;
}

// ---------- Step D: Subscriber ko notified mark karna ----------
async function markAsNotified(subscriptionId) {
  const { error } = await supabase
    .from('subscriptions')
    .update({ notified: true })
    .eq('id', subscriptionId);

  if (error) {
    console.log('Supabase update error:', error);
  }
}

// ---------- Main Webhook Handler ----------
export async function POST(request) {
  try {
    const payload = await request.json();
    console.log('📦 Webhook mila Shopify se:', JSON.stringify(payload, null, 2));

    const { inventory_item_id, available } = payload;

    // Sirf tabhi aage badho jab stock 0 se zyada ho gaya ho
    if (available <= 0) {
      console.log('Stock abhi bhi 0 hai ya kam hai, kuch nahi karna.');
      return new Response('OK - no stock', { status: 200 });
    }

    // Step A: Product pata karo
    const product = await getProductIdFromInventoryItem(inventory_item_id);

    if (!product) {
      console.log('Product nahi mila is inventory item ke liye.');
      return new Response('OK - product not found', { status: 200 });
    }

    console.log('🔎 Ye product restock hua:', product.title, product.id);

    // Step B: Subscribers dhoondo
    const subscribers = await getSubscribers(product.id);
    console.log(`📧 ${subscribers.length} subscriber(s) mile is product ke liye.`);

    // Step C + D: Har subscriber ko email bhejo aur mark karo
    for (const sub of subscribers) {
      const sent = await sendRestockEmail(sub.email, product.title);
      if (sent) {
        await markAsNotified(sub.id);
        console.log(`✅ Email bheja: ${sub.email}`);
      }
    }

    return new Response('OK', { status: 200 });

  } catch (error) {
    console.error('Webhook error:', error);
    return new Response('Error', { status: 500 });
  }
}