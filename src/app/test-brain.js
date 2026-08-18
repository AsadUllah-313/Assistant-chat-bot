require('dotenv').config({ path: '.env.local' });
const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// ---------- FUNCTION 1: Order status Shopify se fetch karna ----------
async function getOrderStatus(orderName) {
  const domain = process.env.SHOPIFY_STORE_DOMAIN;
  const token = process.env.SHOPIFY_ADMIN_ACCESS_TOKEN;

  const query = `
    {
      orders(first: 5, query: "name:${orderName}") {
        edges {
          node {
            name
            displayFulfillmentStatus
            createdAt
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
  return data.data.orders.edges;
}

// ---------- FUNCTION 2: Product search Shopify se fetch karna ----------
async function searchProducts(searchTerm) {
  const domain = process.env.SHOPIFY_STORE_DOMAIN;
  const token = process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN;

  const query = `
    {
      products(first: 5, query: "${searchTerm}") {
        edges {
          node {
            title
            priceRange {
              minVariantPrice {
                amount
                currencyCode
              }
            }
          }
        }
      }
    }
  `;

  const response = await fetch(`https://${domain}/api/2024-10/graphql.json`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Storefront-Access-Token': token,
    },
    body: JSON.stringify({ query }),
  });

  const data = await response.json();
  return data.data.products.edges;
}

// ---------- FUNCTION 3: Gemini se "decide" karwana ----------
async function decideIntent(customerMessage) {
  const model = genAI.getGenerativeModel({ model: 'gemini-3.1-flash-lite' });

  const prompt = `
Tum ek Shopify store ke customer support assistant ho.
Customer ka message padho aur decide karo ye kis type ka sawal hai.

Sirf ye JSON format mein jawab do, kuch aur mat likhna:
{
  "intent": "order_status" ya "product_search",
  "value": "order number (jaise #1001) agar order_status hai, ya search term agar product_search hai"
}

Customer ka message: "${customerMessage}"
`;

  const result = await model.generateContent(prompt);
  let text = result.response.text();

  // Gemini kabhi kabhi ```json waghera bhi likh deta hai, usko saaf karte hain
  text = text.replace(/```json/g, '').replace(/```/g, '').trim();

  return JSON.parse(text);
}

// ---------- MAIN FUNCTION: Sab kuch jodna ----------
async function handleCustomerMessage(customerMessage) {
  console.log(`\n📩 Customer ka message: "${customerMessage}"`);

  // Step A: Gemini se decide karwao
  const decision = await decideIntent(customerMessage);
  console.log('🧠 Gemini ka decision:', decision);

  // Step B: Decision ke hisaab se sahi function call karo
  if (decision.intent === 'order_status') {
    const orders = await getOrderStatus(decision.value);
    console.log('📦 Shopify se order data:', orders);
  } else if (decision.intent === 'product_search') {
    const products = await searchProducts(decision.value);
    console.log('🛒 Shopify se product data:', products);
  } else {
    console.log('❓ Samajh nahi aaya');
  }
}

// ---------- TEST: Yahan apna sample message try karo ----------
handleCustomerMessage('mera order #1001 kahan hai?');