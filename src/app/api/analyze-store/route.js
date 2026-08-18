import { GoogleGenerativeAI } from '@google/generative-ai';
import { supabase } from '@/lib/supabase';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const MODEL_NAME = 'gemini-3.1-flash-lite';

export async function POST(request) {
  try {
    const { store_domain } = await request.json();

    const domain = process.env.SHOPIFY_STORE_DOMAIN;
    const token = process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN;

    // Step A: Store ke products ka sample nikalo (sirf titles, type, tags — poora data nahi chahiye)
    const query = `
      {
        products(first: 25) {
          edges {
            node {
              title
              productType
              tags
            }
          }
        }
      }
    `;

    const shopifyResponse = await fetch(`https://${domain}/api/2024-10/graphql.json`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Shopify-Storefront-Access-Token': token,
      },
      body: JSON.stringify({ query }),
    });

    const shopifyData = await shopifyResponse.json();
    const products = shopifyData.data.products.edges.map((e) => e.node);

    if (products.length === 0) {
      return Response.json({ error: 'Store mein abhi koi products nahi hain analyze karne ke liye.' }, { status: 400 });
    }

    const productListText = products
      .map((p) => `- ${p.title} (type: ${p.productType || 'N/A'}, tags: ${p.tags.join(', ') || 'none'})`)
      .join('\n');

    // Step B: Gemini se products ki list dekh kar business summary banwao
    const model = genAI.getGenerativeModel({ model: MODEL_NAME });
    const prompt = `
Neeche ek Shopify store ke kuch products ki list hai. Is list ko dekh kar 1-2 sentences mein bataو ye store kya bechta hai (jaise "ye store garments (shirts, jeans) bechta hai" ya "ye store handmade jewelry aur accessories bechta hai"). Sirf business description do, kuch aur text nahi.

Products:
${productListText}
`;

    const result = await model.generateContent(prompt);
    const businessSummary = result.response.text().trim();

    // Step C: Database mein cache kar lo
    const { error } = await supabase
      .from('store_settings')
      .upsert({ store_domain, auto_business_context: businessSummary }, { onConflict: 'store_domain' });

    if (error) {
      return Response.json({ error: error.message }, { status: 500 });
    }

    return Response.json({ success: true, auto_business_context: businessSummary });
  } catch (err) {
    console.error('Analyze store error:', err);
    return Response.json({ error: 'Store analyze karte waqt masla hua.' }, { status: 500 });
  }
}