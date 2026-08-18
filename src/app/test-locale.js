require('dotenv').config({ path: '.env.local' });

async function testLocale() {
  const domain = process.env.SHOPIFY_STORE_DOMAIN;
  const token = process.env.SHOPIFY_ADMIN_ACCESS_TOKEN;

  const query = `
    {
      shopLocales {
        locale
        primary
        published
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

testLocale();

// require('dotenv').config({ path: '.env.local' });

// async function checkScopes() {
//   const domain = process.env.SHOPIFY_STORE_DOMAIN;
//   const token = process.env.SHOPIFY_ADMIN_ACCESS_TOKEN;

//   const response = await fetch(`https://${domain}/admin/oauth/access_scopes.json`, {
//     headers: {
//       'X-Shopify-Access-Token': token,
//     },
//   });

//   const data = await response.json();
//   console.log(JSON.stringify(data, null, 2));
// }

// checkScopes();