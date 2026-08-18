require('dotenv').config({ path: '.env.local' });

async function registerWebhook() {
  const domain = process.env.SHOPIFY_STORE_DOMAIN;
  const token = process.env.SHOPIFY_ADMIN_ACCESS_TOKEN;

  // ⚠️ Apna current Pinggy URL yahan daalo (jo abhi active hai)
 const callbackUrl = 'https://eqaly-2401-ba80-ac0b-4fca-4482-b1b8-d918-a9e4.run.pinggy-free.link/api/webhooks/inventory-update';

  const mutation = `
    mutation {
      webhookSubscriptionCreate(
        topic: INVENTORY_LEVELS_UPDATE
        webhookSubscription: {
          callbackUrl: "${callbackUrl}"
          format: JSON
        }
      ) {
        webhookSubscription {
          id
          callbackUrl
        }
        userErrors {
          field
          message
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
    body: JSON.stringify({ query: mutation }),
  });

  const data = await response.json();
  console.log(JSON.stringify(data, null, 2));
}

registerWebhook();