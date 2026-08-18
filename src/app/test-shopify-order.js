require('dotenv').config({ path: '.env.local' });

async function testOrderFetch() {
  const domain = process.env.SHOPIFY_STORE_DOMAIN;
  const token = process.env.SHOPIFY_ADMIN_ACCESS_TOKEN;

  const query = `
    {
      orders(first: 5) {
        edges {
          node {
            id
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
  console.log(JSON.stringify(data, null, 2));
}

testOrderFetch();