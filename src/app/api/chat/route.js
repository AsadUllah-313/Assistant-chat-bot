import { GoogleGenerativeAI } from '@google/generative-ai';
import { supabase } from '@/lib/supabase';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const MODEL_NAME = 'gemini-3.1-flash-lite';


// ---------- Shopify: Store ki default language nikalna ----------
async function getStoreLocale() {
  const domain = process.env.SHOPIFY_STORE_DOMAIN;
  const token = process.env.SHOPIFY_ADMIN_ACCESS_TOKEN;

  const query = `{ shopLocales { locale primary published } }`;

  const response = await fetch(`https://${domain}/admin/api/2024-10/graphql.json`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Access-Token': token,
    },
    body: JSON.stringify({ query }),
  });

  const data = await response.json();
  const primaryLocale = data.data?.shopLocales?.find((l) => l.primary);
  return primaryLocale?.locale || 'en';
}

// ---------- NAYA: Shopify: Store ka actual naam nikalna ----------
async function getStoreName() {
  const domain = process.env.SHOPIFY_STORE_DOMAIN;
  const token = process.env.SHOPIFY_ADMIN_ACCESS_TOKEN;

  const query = `{ shop { name } }`;

  const response = await fetch(`https://${domain}/admin/api/2024-10/graphql.json`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Access-Token': token,
    },
    body: JSON.stringify({ query }),
  });

  const data = await response.json();
  return data.data?.shop?.name || 'our store';
}

// ---------- Resolved business context nikalna (manual > auto-detected > null) ----------
async function getBusinessContext() {
  const storeDomain = process.env.SHOPIFY_STORE_DOMAIN;

  const { data, error } = await supabase
    .from('store_settings')
    .select('business_context, auto_business_context')
    .eq('store_domain', storeDomain)
    .single();

  if (error || !data) return null;

  return data.business_context || data.auto_business_context || null;
}

// ---------- NAYA: Store Knowledge ab function hai, storeName dynamically inject hota hai ----------
function getStoreKnowledge(storeName) {
  return `
Store ka naam: ${storeName}
Shipping Policy: Orders 3-5 business days mein deliver hote hain. Shipping charges free hain PKR 3000+ ke order pe, warna PKR 200 flat rate.
Return Policy: Product delivery ke 7 din ke andar return kiya ja sakta hai, agar wo unused ho aur original packaging mein ho. Refund 5-7 business days mein process hota hai.
Store Timings: Customer support available hai Monday se Saturday, 10 AM se 7 PM (Pakistan Standard Time). Sunday closed.
Payment Methods: Cash on Delivery, aur online payment (credit/debit card) dono available hain.
Contact: support@asadstore.com
`;
}


// ---------- Shopify: Order status fetch karna ----------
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

// ---------- Shopify: Product search (stock info ke sath) ----------

async function searchProducts(searchTerm, minPrice, maxPrice) {
  const domain = process.env.SHOPIFY_STORE_DOMAIN;
  const token = process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN;

  let fullQuery = searchTerm;

  if (minPrice) {
    fullQuery += ` AND variants.price:>=${minPrice}`;
  }
  if (maxPrice) {
    fullQuery += ` AND variants.price:<=${maxPrice}`;
  }

  console.log('🛒 Shopify ko bheja gaya search query:', fullQuery);

  const query = `
    {
      products(first: 5, query: "${fullQuery}") {
        edges {
          node {
            id
            title
            handle
            availableForSale
            priceRange {
              minVariantPrice {
                amount
                currencyCode
              }
            }
            images(first: 1) {
              edges {
                node {
                  url
                }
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

  console.log('🛒 Shopify se raw response:', JSON.stringify(data, null, 2));

  return data.data.products.edges;
}

// ---------- Supabase: Email subscription save karna ----------
async function saveSubscription(email, productId) {
  const { data, error } = await supabase
    .from('subscriptions')
    .insert([{ email: email, product_id: productId, notified: false }]);

  if (error) {
    console.log('Supabase insert error:', error);
    return { success: false, error: error.message };
  }

  return { success: true };
}

// ---------- Gemini Vision: Image se product pehchanna ----------
async function analyzeProductImage(base64Image) {
  const model = genAI.getGenerativeModel({ model: MODEL_NAME });

  const mimeType = base64Image.match(/data:(.*);base64,/)[1];
  const rawBase64 = base64Image.split(',')[1];

  const prompt = `
Ye image ek customer ne bheji hai kisi product ki (jaise clothing item). Is image ko dekho aur:
1. Product ka type identify karo (jaise "shirt", "shoes", "jacket")
2. Uski key visual features note karo (color, style, pattern)

Sirf ye JSON format mein jawab do, kuch aur text mat likhna:
{
  "searchQuery": "product type ka simple English keyword jo Shopify store search mein use ho sake (jaise sirf 'shirt' ya 'sneakers' — extra adjectives mat daalo)",
  "description": "chhota sa description jo customer ko dikhaya ja sake (jaise 'blue collared shirt')"
}
`;

  const result = await model.generateContent([
    prompt,
    {
      inlineData: {
        mimeType: mimeType,
        data: rawBase64,
      },
    },
  ]);

  let text = result.response.text();
  text = text.replace(/```json/g, '').replace(/```/g, '').trim();
  return JSON.parse(text);
}


// ---------- Gemini: Decide kya karna hai (memory ke sath) ----------
async function decideAction(conversationHistory, storeLocale, businessContext, storeName) {
  const model = genAI.getGenerativeModel({ model: MODEL_NAME });

  const historyText = conversationHistory
    .map((msg) => `${msg.role === 'user' ? 'Customer' : 'Bot'}: ${msg.content}`)
    .join('\n');

  const prompt = `
Tum ek Shopify store ke customer support assistant ho. Tumhara kaam hai customer ki madad karna:

${businessContext ? `Is store ka business: ${businessContext}. Apne saare responses aur decisions isi business ke context mein rakho. ZAROORI: Agar customer koi aisa product maange jo is business se CLEARLY unrelated ho (jaise agar ye watches ka store hai aur customer football maange, ya shoes store hai aur customer jewelry maange), to search_products action HARGIZ mat lo — chahe Shopify search mein koi loosely-matching product mil bhi jaye. Iske bajaye "reply_directly" action lo aur honestly bata do ke "${storeName}" is tarah ke products nahi bechta, balke [business ka type] mein specialize karta hai. Sirf tab search karo jab customer ka manga hua product store ke business se genuinely related ho.` : ''}

Store ki default language "${storeLocale}" hai (jaise "en" = English, "ar" = Arabic, "ur" = Urdu). Agar customer ki apni language clear na ho (jaise ye pehla message ho, ya bohat generic ho jaise "hi"/"hello"), to isi default language mein reply do. Agar customer khud kisi aur language mein baat kare, to customer ki language ko hamesha priority do.

ZAROORI: Jo bhi text tum generate karo (question, directReply, waghera), poori conversation history dekho aur customer ki dominant/consistent language pehchano (jaise pure English, Roman Urdu, waghera) — sirf sabse aakhri message pe mat jao, kyunke chote/generic messages jaise "ok", "yes", "thanks" se language pata nahi chalti; aisi halat mein customer ke pichle messages ki language continue karo. Store Knowledge Roman Urdu mein likha hua hai — agar customer ki language English (ya koi aur) ho, to Store Knowledge ka MATLAB translate karke usi language mein jawab do, uski original language copy mat karo.

0. SABSE PEHLE ye check karo: agar business context diya gaya hai, to customer ka manga hua product us business se genuinely related hai ya nahi. Agar CLEARLY unrelated hai (jaise watches store se football manga gaya), to "reply_directly" action lo aur bata do ye store aisi cheezein nahi bechta — is case mein aage koi follow-up sawal, search, ya clarification kabhi mat poocho, seedha reject karo. Ye check baaki sab rules (point 2 ka "specific product = seedha search karo" wala rule) se PEHLE aata hai — agar product hi unrelated hai, to "specific hai ya vague hai" wala sawal irrelevant ho jata hai.
1. Order status batana
2. Products dhoondna — is decision ko samajhdari se lo:
   - Agar customer ne SPECIFIC/exact product bataya ho (jaise product ka naam, ya clear category jese "snowboard", "gift card", "polo shirt"), to FORAN search_products action lo — koi follow-up sawal mat poocho, seedha search karo, chahe wo product ke bare mein zyada detail na di ho.
   - Agar customer ka message vague/general ho (jaise sirf "shirt chahiye" ya "mujhe kuch casual chahiye"), to utne follow-up sawal poocho jitne is specific product ko sahi tareeqe se dhoondne ke liye zaroori hon — koi fixed limit nahi hai, sawal utne hi poochो jitni customer ki request vague hai. Har sawal customer ki request ko narrow karne mein madad karna chahiye (jaise style, color, occasion, material) — irrelevant ya zyada personal sawal (jaise age, budget) mat poocho jab tak customer khud na maange.
   - Jaise hi customer ne itni detail de di ho ke ek meaningful search ho sake, turant search_products action lo — zyada sawal poochte rehne ki zaroorat nahi.
   - Agar customer price range bhi bataye (jaise "500 se 1000 ke beech", "1000 se kam"), to minPrice/maxPrice fields mein extract karo.
   - Agar customer apni body measurements, height, weight, ya size-related info de (jaise "meri height 5'8 hai", "medium build hoon", "US size 10"), to ye info yaad rakho aur "sizeInfo" field mein daal do — taake baad mein reply banate waqt size recommend kiya ja sake. Agar customer khud size na bataye, to size ke bare mein zabardasti mat poocho — sirf tab poocho jab wo khud size/fit ko le kar confused lage.
3. Agar customer ke ISI (aakhri) message mein ek clear, valid email address ho (jisme @ aur domain ho, jaise example@gmail.com) AUR wo kisi out-of-stock product ke liye subscribe karna chahta ho, tabhi action "subscribe_email" lo. Agar customer ka aakhri message koi email nahi rakhta — chahe pichli conversation mein out-of-stock product discuss hua ho — to email ka context bhool jao aur customer ke NAYE message ke hisaab se normal action lo (search_products, check_order, reply_directly, waghera jo bhi sahi ho). Purani baat ko dobara subscribe_email samajhne ki galti mat karo.

Jab subscribe_email action lo, Product ID ke liye: conversation history mein "[System Note]" wale messages dhoondo — wahan har product ka real ID diya hota hai (jaise "id: gid://shopify/Product/123"). Wahi EXACT ID copy karo — khud se koi ID mat banao. Agar history mein sirf ek out-of-stock product ho, to wahi use karo. Agar multiple ho aur customer ne specify na kiya ho ke kaunsa, to action "ask_clarifying_question" lo aur pooch lo "kaunsa product?".
Ab tak ki conversation:
${historyText}
4. Agar customer koi general sawal poochay store ke bare mein (shipping, return policy, timings, payment methods, contact info, waghera), to action "reply_directly" lo aur neeche diye gaye "Store Knowledge" se hi jawab do — apni taraf se koi info mat banao. Agar sawal ka jawab knowledge mein na ho, to honestly bata do ke ye info abhi available nahi hai, guess mat karo.

Store Knowledge (sirf ismein se hi FAQ jawab do):
${getStoreKnowledge(storeName)}

Neeche diye JSON format mein hi jawab do, kuch aur text mat likhna:
{
  "action": "ask_clarifying_question" | "search_products" | "check_order" | "reply_directly" | "subscribe_email",
  "question": "agar action ask_clarifying_question hai to yahan sawal likho",
  "orderNumber": "agar action check_order hai to order number yahan (jaise #1001)",
  "searchQuery": "agar action search_products hai to Shopify search ke liye best keywords yahan (English mein, jaise 'polo shirt'). SIRF product type ka core keyword do (jaise sirf 'snowboard' ya 'shirt') - extra adjectives (beginner, all-mountain, casual) mat daalo kyunke wo store search mein match nahi karte.",
  "minPrice": "agar customer ne price range bataya ho, minimum price yahan (number, jaise 500). Agar na bataya ho to null.",
  "maxPrice": "agar customer ne price range bataya ho, maximum price yahan (number, jaise 1000). Agar sirf 'X se kam' bataya ho to sirf maxPrice do, minPrice null rakho. Agar na bataya ho to null.",
  "sizeInfo": "agar customer ne apni body measurements/size info di ho to yahan likho (jaise 'height 5.8, medium build'). Agar nahi di to null.",
  "directReply": "agar action reply_directly hai...",
  "email": "agar action subscribe_email hai to customer ka email yahan likho",
  "productId": "agar action subscribe_email hai to jis product ke liye subscribe ho raha hai uska ID yahan"
}
`;

  const result = await model.generateContent(prompt);
  let text = result.response.text();
  text = text.replace(/```json/g, '').replace(/```/g, '').trim();
  const parsed = JSON.parse(text);

  console.log('🧠 Gemini decision:', parsed);

  return parsed;
}

// ---------- Gemini: Final natural-language jawab banana (data ke sath) ----------
async function composeReply(conversationHistory, contextData, storeLocale, businessContext, storeName) {
  const model = genAI.getGenerativeModel({ model: MODEL_NAME });

  const historyText = conversationHistory
    .map((msg) => `${msg.role === 'user' ? 'Customer' : 'Bot'}: ${msg.content}`)
    .join('\n');

  const prompt = `
Tum ek friendly Shopify store customer support bot ho. Neeche conversation aur real data diya hai — is data ke base pe customer ko ek natural, dosti wala jawab do.

Store ka naam "${storeName}" hai — jab bhi store ka naam mention karna ho, hamesha ye asal naam use karo, koi generic ya purana naam kabhi mat likho.

${businessContext ? `Is store ka business: ${businessContext}. Apna tone aur phrasing isi business ke mutabiq rakho.` : ''}

Store ki default language "${storeLocale}" hai (jaise "en" = English, "ar" = Arabic, "ur" = Urdu). Agar customer ki apni language clear na ho (jaise ye pehla message ho, ya bohat generic ho jaise "hi"/"hello"), to isi default language mein reply do. Agar customer khud kisi aur language mein baat kare, to customer ki language ko hamesha priority do.


ZAROORI: Poori conversation history dekho aur customer ki dominant/consistent language pehchano (jaise pure English, Roman Urdu, Urdu script, ya koi aur language) — sirf sabse aakhri message pe mat jao, kyunke chote/generic messages jaise "ok", "yes", "thanks" se language pata nahi chalti; aisi halat mein pichle messages ki language continue karo. Usi language aur usi script mein jawab do, khud se switch mat karo.

Agar data mein "subscriptionStatus": "success" ho, to customer ko sirf itna confirm karo ke unka email save ho gaya hai aur jaise hi product restock hoga, unhe automatically email mil jayegi — koi specific date, time-frame, ya estimate mat batana, kyunke wo pata nahi hai.

Agar data mein "sizeInfo" mojood ho (null nahi), to products suggest karte waqt customer ki di gayi body info ke hisaab se ek size recommendation bhi naturally mention karo (jaise "aapki height/build ke hisaab se Medium size sahi rahega") — lekin ye ek general suggestion ke tor pe do, guarantee ke tor pe nahi, kyunke exact fit brand/style pe depend karta hai.

Agar data ke "products" array mein koi product "inStock": false ho, to customer ko batao ke wo abhi available nahi hai, aur unse EXPLICITLY unka email address maango taake restock hote hi unhe notify kiya ja sake (jaise "Kya aap apna email de sakte hain, taake stock aane par aapko bata sakein?"). Kabhi ye mat kaho ke "aapka email save ho gaya" ya "notify kar denge" jab tak customer ne actually email diya na ho — email sirf tab confirm karo jab data mein "subscriptionStatus": "success" ho.

ZAROORI: Apne text reply mein kabhi koi product URL/link khud se mat banao ya likho (jaise "yourstore.com/products/...") — links sirf frontend product cards mein already dikhte hain, tumhe unhe text mein repeat/invent nahi karna. Sirf product ka naam, price, stock status mention karo jawab mein.




Conversation:
${historyText}

Data:
${JSON.stringify(contextData)}

Sirf jawab ka text do, kuch aur nahi.
`;

  const result = await model.generateContent(prompt);
  return result.response.text().trim();
}

// ---------- Main API Route ----------
export async function POST(request) {
  try {
    const body = await request.json();
    const { message, history = [], image } = body;
    const storeLocale = await getStoreLocale();
    const businessContext = await getBusinessContext();
    const storeName = await getStoreName(); // NAYA

    // Agar customer ne image bheji hai, use image search treat karo
    if (image) {
      const imageResult = await analyzeProductImage(image);

      const updatedHistoryWithImage = [
        ...history,
        { role: 'user', content: `[Image bheji: ${imageResult.description}]` },
      ];

      const rawProducts = await searchProducts(imageResult.searchQuery, null, null);
      const products = rawProducts.map((edge) => ({
        id: edge.node.id,
        title: edge.node.title,
        handle: edge.node.handle,
        inStock: edge.node.availableForSale,
        price: edge.node.priceRange.minVariantPrice.amount,
        currency: edge.node.priceRange.minVariantPrice.currencyCode,
        image: edge.node.images.edges[0]?.node.url || null,
      }));

      const replyText = await composeReply(
        updatedHistoryWithImage,
        { products, imageDescription: imageResult.description },
        storeLocale,
        businessContext,
        storeName
      );

      return Response.json({
        reply: replyText,
        products,
        orderInfo: null,
        updatedHistory: [...updatedHistoryWithImage, { role: 'assistant', content: replyText }],
      });
    }

    const updatedHistory = [...history, { role: 'user', content: message }];

    const decision = await decideAction(updatedHistory, storeLocale, businessContext, storeName);

    let replyText = '';
    let products = null;
    let orderInfo = null;

    if (decision.action === 'ask_clarifying_question') {
      replyText = decision.question;

    } else if (decision.action === 'check_order') {
      const orders = await getOrderStatus(decision.orderNumber);
      orderInfo = orders;
      replyText = await composeReply(updatedHistory, { orders }, storeLocale, businessContext, storeName);

    } else if (decision.action === 'search_products') {
      const rawProducts = await searchProducts(decision.searchQuery, decision.minPrice, decision.maxPrice);
      products = rawProducts.map((edge) => ({
        id: edge.node.id,
        title: edge.node.title,
        handle: edge.node.handle,
        inStock: edge.node.availableForSale,
        price: edge.node.priceRange.minVariantPrice.amount,
        currency: edge.node.priceRange.minVariantPrice.currencyCode,
        image: edge.node.images.edges[0]?.node.url || null,
      }));
      replyText = await composeReply(updatedHistory, { products, sizeInfo: decision.sizeInfo || null }, storeLocale, businessContext, storeName);

      const productListText = products
        .map((p) => `- ${p.title} (id: ${p.id}, stock: ${p.inStock ? 'available' : 'out of stock'})`)
        .join('\n');

      updatedHistory.push({
        role: 'assistant',
        content: `[System Note - customer ko nahi dikhega] Ye products dikhaye gaye:\n${productListText}`,
      });

    } else if (decision.action === 'subscribe_email') {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      const isValidEmail = decision.email && emailRegex.test(decision.email);

      if (!isValidEmail) {
        console.log('⚠️ subscribe_email action liya gaya lekin valid email nahi mila:', decision.email);
        replyText = 'Mujhe aapka email samajh nahi aaya. Kya aap apna email dobara bata sakte hain?';
      } else {
        const result = await saveSubscription(decision.email, decision.productId);

        if (result.success) {
          replyText = await composeReply(updatedHistory, {
            subscriptionStatus: 'success',
            email: decision.email,
          }, storeLocale, businessContext, storeName);
        } else {
          replyText = 'Maazrat, email save nahi ho saka. Dobara try karo.';
        }
      }

    } else {
      replyText = decision.directReply;
    }

    return Response.json({
      reply: replyText,
      products,
      orderInfo,
      updatedHistory: [...updatedHistory, { role: 'assistant', content: replyText }],
    });

  } catch (error) {
    console.error('API error:', error);
    return Response.json({ error: 'Kuch masla ho gaya, dobara try karo.' }, { status: 500 });
  }
}