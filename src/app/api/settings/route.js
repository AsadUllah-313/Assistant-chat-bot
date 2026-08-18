import { supabase } from '@/lib/supabase';

// ---------- NAYA: Shopify se store ka apna brand color fetch karna ----------
async function getStoreBrandColor() {
  const domain = process.env.SHOPIFY_STORE_DOMAIN;
  const token = process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN;

  const query = `
    {
      shop {
        brand {
          colors {
            primary {
              background
            }
          }
        }
      }
    }
  `;

  try {
    const response = await fetch(`https://${domain}/api/2024-10/graphql.json`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Shopify-Storefront-Access-Token': token,
      },
      body: JSON.stringify({ query }),
    });

    const data = await response.json();
    const color = data?.data?.shop?.brand?.colors?.primary?.[0]?.background;

    return color || null; // agar store ne khud koi brand color set nahi kiya, ye null hoga
  } catch (err) {
    console.log('Brand color fetch error:', err);
    return null;
  }
}

// ---------- GET: Widget ke liye settings fetch karna ----------
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const storeDomain = searchParams.get('store');

  if (!storeDomain) {
    return Response.json({ error: 'store parameter zaroori hai' }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('store_settings')
    .select('*')
    .eq('store_domain', storeDomain)
    .single();

  // Admin ne khud color set kiya hai? Wahi use karo (highest priority)
  if (!error && data && data.primary_color) {
    return Response.json(data);
  }

  // Admin ne khud color set kiya hai? Wahi use karo (highest priority)
if (!error && data && data.primary_color) {
  return Response.json({ ...data, color_is_override: true }); // NAYA field
}

// Admin ne set nahi kiya — store ka apna brand color try karo
const storeBrandColor = await getStoreBrandColor();

return Response.json({
  store_domain: storeDomain,
  primary_color: storeBrandColor || '#059669',
  color_is_override: false, // NAYA field
  font: data?.font || 'Inter',
  theme: data?.theme || 'light',
  language_override: data?.language_override || null,
  business_context: data?.business_context || null,
});
}

// ---------- POST: Admin panel se settings save karna ----------
export async function POST(request) {
  const body = await request.json();
  const { store_domain, primary_color, font, theme, language_override, business_context } = body;

  if (!store_domain) {
    return Response.json({ error: 'store_domain zaroori hai' }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('store_settings')
    .upsert(
      { store_domain, primary_color, font, theme, language_override, business_context },
      { onConflict: 'store_domain' }
    )
    .select();

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  return Response.json({ success: true, data });
}