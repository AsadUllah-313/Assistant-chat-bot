Assistant-chat-bot (orderbot) — Technical Documentation
Audit Scope: This document was produced through a strictly read-only code audit of Assistant-chat-bot/. Where database schemas or external Shopify theme code (theme.liquid) are not present in the repository, they are explicitly marked as inferred or unclear from code.

1. Project Overview
Assistant-chat-bot (package name orderbot) is an AI-powered customer support chatbot built with Next.js for a Shopify store as a private/custom app.
Who Uses It
- Store Customers: Interact with the floating chat widget (ChatWidget.js / /widget) embedded on the storefront to ask questions, search products, request a limited order-status lookup, upload product images, use voice chat, and subscribe to restock alerts. Order lookup is currently partial and has no customer ownership verification.
- Store Admins: Use the settings dashboard (/admin) to customize widget appearance (primary color, font, theme), set a language override, configure the store's business description, or auto-detect it from the Shopify catalog.
Current Capabilities
- Order Status Lookup (Partial): The AI can route an order-status request to a Shopify Admin API lookup by order number. The current implementation returns only the order name, fulfillment status, and creation date. It does not verify that the requester owns the order and is not a complete or secure tracking flow.
- Natural-Language Product Search: Searches the Shopify Storefront catalog, asking clarifying questions when a request is vague.
- Price-Range Filtering: Extracts minPrice and maxPrice from natural language and filters Shopify Storefront queries.
- Size/Fit Hints: Gives soft size suggestions when a customer provides body measurements or build info.
- FAQ / Store Knowledge Answers: Answers shipping, return, support hours, payment, and contact questions from an in-code knowledge block.
- Multi-Language Replies: Detects the store's primary locale from Shopify and adapts to the customer's dominant conversation language.
- Business-Context Awareness & Guardrail: Uses manual or AI-detected store context to keep tone aligned and reject clearly unrelated product requests.
- Out-of-Stock Email Subscription & Restock Alerts: Captures customer emails for out-of-stock items in Supabase and sends restock emails via Resend when Shopify fires an inventory webhook.
- Image-Based Product Search: Uses Gemini Vision to identify a product from a customer-uploaded image and search the catalog.
- Voice Input & Spoken Replies: Uses the browser's Web Speech API (SpeechRecognition and speechSynthesis).
- Proactive Engagement Nudge: Shows a bounce-animated nudge bubble after 30 seconds if the chat is closed.
- Clickable Product Cards: Renders product cards with image, title, stock/price, and a link to the Shopify product page.
- Admin Dashboard: Manages store appearance/behavior settings in Supabase with live preview and catalog auto-analysis.
2. Local Development Setup
Prerequisites
- Node.js and npm
- Access to the Shopify store and the required Admin/Storefront API credentials
- A Google Gemini API key
- A Supabase project
- A Resend API key for restock notification emails
Run Locally
# Clone the repository
git clone <repository-url>
cd Assistant-chat-bot

# Install dependencies
npm install

# Create a local environment file
# Add the environment variables listed in Section 9 (.env.local)
# Do not commit .env.local or expose server-side secrets in browser code.

# Start the Next.js development server
npm run dev
Open http://localhost:3000 in your browser. The exact available npm scripts should be checked in package.json before running other commands.
Shopify Storefront Embedding
The /widget route is intended to be loaded from the Shopify storefront through an iframe. The production iframe URL and any webhook callback URL must point to the currently deployed application. Do not copy an old temporary Pinggy URL into a production theme or webhook registration.

Important: The project contains privileged Shopify Admin and Supabase credentials. Keep them server-side, rotate any credential that has been exposed, and never commit real secrets to Git.
3. Architecture
High-Level System Diagram
```mermaid
flowchart LR
    subgraph Customer["Customer Browser (Shopify Storefront)"]
        Iframe["Shopify theme.liquid iframe\n(resizes via postMessage)"]
        Widget["ChatWidget.js\n(/widget)"]
        Iframe --- Widget
    end

    subgraph AdminBrowser["Admin Browser"]
        AdminUI["Admin Dashboard\n(/admin)"]
    end

    subgraph NextApp["Next.js App (Vercel / Local + Pinggy)"]
        ChatAPI["POST /api/chat"]
        SettingsAPI["GET/POST /api/settings"]
        AnalyzeAPI["POST /api/analyze-store"]
        WebhookAPI["POST /api/webhooks/inventory-update"]
    end

    subgraph External["External Services"]
        Gemini["Google Gemini\n(gemini-3.1-flash-lite)"]
        ShopifyAdmin["Shopify Admin API\n(2024-10 GraphQL)"]
        ShopifyStore["Shopify Storefront API\n(2024-10 GraphQL)"]
        Supabase["Supabase\n(store_settings, subscriptions)"]
        Resend["Resend Email API"]
    end

    Widget -->|"POST message / history / image"| ChatAPI
    Widget -->|"GET ?store=..."| SettingsAPI
    AdminUI -->|"GET/POST"| SettingsAPI
    AdminUI -->|"POST"| AnalyzeAPI

    ChatAPI -->|"decideAction / composeReply / Vision"| Gemini
    ChatAPI -->|"locale, store name, orders"| ShopifyAdmin
    ChatAPI -->|"product search"| ShopifyStore
    ChatAPI -->|"read context / save subscription"| Supabase

    SettingsAPI -->|"read/upsert"| Supabase
    SettingsAPI -->|"shop.brand.colors"| ShopifyStore

    AnalyzeAPI -->|"first 25 products"| ShopifyStore
    AnalyzeAPI -->|"summarize catalog"| Gemini
    AnalyzeAPI -->|"upsert auto_business_context"| Supabase

    ShopifyAdmin -->|"INVENTORY_LEVELS_UPDATE webhook"| WebhookAPI
    WebhookAPI -->|"inventoryItem -> product"| ShopifyAdmin
    WebhookAPI -->|"lookup & mark notified"| Supabase
    WebhookAPI -->|"send restock email"| Resend
```
The Decide → Fetch → Reply Pattern (/api/chat)
For text messages (non-image requests), POST /api/chat in src/app/api/chat/route.js follows a three-stage pipeline:
1. Decide (decideAction): Sends the conversation history, storeLocale, businessContext, storeName, and Store Knowledge to Gemini (gemini-3.1-flash-lite). Gemini returns a strict JSON object with an action (ask_clarifying_question, search_products, check_order, reply_directly, or subscribe_email) plus extracted parameters (searchQuery, minPrice, maxPrice, sizeInfo, orderNumber, email, productId, question, or directReply).
2. Fetch / Act: Based on decision.action:
   - ask_clarifying_question or reply_directly: No external fetch; uses decision.question or decision.directReply directly.
   - check_order: Calls getOrderStatus(decision.orderNumber) against the Shopify Admin API. This branch currently retrieves only order name, fulfillment status, and creation date; it does not verify customer ownership.
   - search_products: Calls searchProducts(decision.searchQuery, decision.minPrice, decision.maxPrice) against the Shopify Storefront API.
   - subscribe_email: Validates email format with regex and calls saveSubscription(decision.email, decision.productId) to insert into Supabase.
3. Reply (composeReply): For check_order, search_products, and successful subscribe_email, Gemini is called a second time with the fetched data (orders, products, sizeInfo, or subscriptionStatus) to generate a natural-language response in the customer's language.
How the Widget Is Embedded in Shopify
- A standalone route at /widget (src/app/widget/page.js) renders <ChatWidget /> with html, body { background: transparent !important; margin: 0; padding: 0; }.
- In the live Shopify store, theme.liquid injects an <iframe> pointing to the deployed /widget URL on Vercel (inferred from comments in ChatWidget.js lines 67–70; theme.liquid itself is not in this repository).
- To prevent an invisible full-size iframe from blocking clicks on the underlying store page, ChatWidget.js sends window.parent.postMessage({ type: 'orderbot-resize', state }, '*') whenever isOpen or showNudge changes (state is 'open', 'nudge', or 'closed').
Tech Stack
Technology	Version / Model	Purpose
Next.js	16.2.11 (App Router)	Full-stack framework for pages (/admin, /widget) and API route handlers (/api/*).
React	19.2.4	UI library for ChatWidget.js and admin/page.js.
Tailwind CSS	^4 (@tailwindcss/postcss)	Utility-first styling for the widget and admin dashboard.
Google Gemini	@google/generative-ai ^0.24.1 (gemini-3.1-flash-lite)	Intent/action routing, natural-language reply generation, catalog summarization, and image-to-product analysis.
Shopify Admin API	2024-10 GraphQL	Fetches store locale, store name, order status, inventory-to-product mapping, and registers webhooks.
Shopify Storefront API	2024-10 GraphQL	Searches products with price filters, checks availableForSale, fetches brand colors, and samples catalog products.
Supabase	@supabase/supabase-js ^2.110.8	PostgreSQL database storing store_settings and subscriptions.
Resend	resend ^6.18.0	Sends transactional restock notification emails.
Web Speech API	Browser native	SpeechRecognition / webkitSpeechRecognition for voice input and speechSynthesis for spoken replies.
Pinggy	Free tunnel (*.run.pinggy-free.link)	Local development tunneling for Shopify webhook callbacks and allowedDevOrigins.
Vercel	Hosting platform (inferred)	Hosts the Next.js app and /widget iframe target.


4. Folder & File Structure
Assistant-chat-bot/
├── .gitignore                        # Standard Next.js/Node gitignore rules
├── AGENTS.md                         # Next.js agent rules notice
├── CLAUDE.md                         # Points to AGENTS.md
├── eslint.config.mjs                 # ESLint configuration (eslint-config-next)
├── jsconfig.json                     # Path alias config (@/* -> ./src/*)
├── next.config.mjs                   # Next.js config with Pinggy allowedDevOrigins
├── package.json                      # Project metadata (name: "orderbot") and dependencies
├── postcss.config.mjs                # PostCSS config for Tailwind CSS v4
├── README.md                         # Default create-next-app README
├── public/                           # Default static SVG assets (file, globe, next, vercel, window)
└── src/
    ├── lib/
    │   └── supabase.js               # Initializes and exports the server-side Supabase client
    └── app/
        ├── favicon.ico               # App icon
        ├── globals.css               # Global Tailwind v4 import and base CSS variables
        ├── layout.js                 # Root layout (loads Geist fonts and globally mounts <ChatWidget />)
        ├── page.js                   # Default create-next-app home page
        ├── admin/
        │   └── page.js               # Store Admin settings dashboard (/admin)
        ├── widget/
        │   └── page.js               # Standalone transparent-background widget page (/widget)
        ├── components/
        │   └── ChatWidget.js         # Client-side chat widget UI, voice, image upload, and API calls
        ├── api/
        │   ├── analyze-store/
        │   │   └── route.js          # POST: scans 25 products via Storefront API + summarizes with Gemini
        │   ├── chat/
        │   │   ├── route.js          # POST: main Decide -> Fetch -> Reply chat engine + Vision search
        │   │   └── webhooks/
        │   │       └── inventory-update/
        │   │           └── route.js  # POST: stub/dead webhook route (only logs payload)
        │   ├── settings/
        │   │   └── route.js          # GET/POST: reads/upserts store_settings with layered color fallback
        │   └── webhooks/
        │       └── inventory-update/
        │           └── route.js      # POST: real Shopify inventory restock webhook handler
        ├── register-webhook.js       # Standalone Node script to register INVENTORY_LEVELS_UPDATE webhook
        ├── test-brain.js             # Standalone Node script to test Decide -> Fetch with Gemini + Shopify
        ├── test-gemini.js            # Standalone Node script to test Gemini API connectivity
        ├── test-locale.js            # Standalone Node script to test Shopify shopLocales query
        ├── test-shopify-order.js     # Standalone Node script to test Shopify Admin orders query
        └── test-shopify-product.js   # Standalone Node script to test Shopify Storefront products query
5. API Endpoints (Complete Reference)
1. POST /api/chat
- File: src/app/api/chat/route.js
- Purpose: Processes a customer chat message or uploaded product image and returns the bot's reply, matched products, order info, and updated conversation history.
- Request Body (JSON):
  - message (string, required if image is not provided): Customer's text message.
  - history (Array<{ role: 'user' | 'assistant', content: string }>, optional, defaults to []): Previous conversation turns.
  - image (string, optional): Base64 data URL (e.g., data:image/jpeg;base64,...) of an uploaded product image.
- Response Shape (200 OK):
{
  "reply": "Here are the shirts we found in stock...",
  "products": [
    {
      "id": "gid://shopify/Product/123456",
      "title": "Classic Polo Shirt",
      "handle": "classic-polo-shirt",
      "inStock": true,
      "price": "2500.00",
      "currency": "PKR",
      "image": "https://cdn.shopify.com/..."
    }
  ],
  "orderInfo": null,
  "updatedHistory": [
    { "role": "user", "content": "I want a polo shirt" },
    { "role": "assistant", "content": "[System Note - customer ko nahi dikhega] Ye products dikhaye gaye:\n- Classic Polo Shirt (id: gid://shopify/Product/123456, stock: available)" },
    { "role": "assistant", "content": "Here are the shirts we found in stock..." }
  ]
}
  (Note: products is null unless product/image search ran. orderInfo is null unless check_order ran, in which case it contains the Shopify order edges. The current ChatWidget.js displays data.reply and does not render data.orderInfo as a structured order card. The lookup requests only order name, displayFulfillmentStatus, and createdAt.)
- Side Effects:
  - Calls Shopify Admin API (shopLocales, shop.name, and optionally orders).
  - Calls Shopify Storefront API (products) on product/image search.
  - Reads store_settings from Supabase.
  - Inserts into subscriptions in Supabase when decision.action === 'subscribe_email' and email passes regex validation.
  - Calls Google Gemini API (decideAction, composeReply, analyzeProductImage).
- Error Cases:
  - Any unhandled exception returns 500 with { "error": "Kuch masla ho gaya, dobara try karo." }.
  - Invalid email on subscribe_email returns 200 with a prompt asking for a valid email.
  - Supabase insert failure returns 200 with { "reply": "Maazrat, email save nahi ho saka. Dobara try karo.", ... }.
2. GET /api/settings
- File: src/app/api/settings/route.js
- Purpose: Fetches widget customization settings for a given store, applying a layered color fallback (admin override → Shopify brand color → #059669).
- Query Parameters:
  - store (string, required): Shopify store domain (e.g., pink-lake-design.myshopify.com).
- Response Shape (200 OK):
  - When primary_color is set in DB (actual current behavior due to duplicate if block — see Known Issues):
{
  "store_domain": "pink-lake-design.myshopify.com",
  "primary_color": "#111827",
  "font": "Inter",
  "theme": "light",
  "language_override": null,
  "business_context": "We sell...",
  "auto_business_context": "..."
}
- When primary_color is null or row does not exist:
{
  "store_domain": "pink-lake-design.myshopify.com",
  "primary_color": "#059669",
  "color_is_override": false,
  "font": "Inter",
  "theme": "light",
  "language_override": null,
  "business_context": null
}
- Side Effects: Queries Supabase store_settings; if primary_color is not set, queries Shopify Storefront API (shop.brand.colors.primary).
- Error Cases:
  - Missing store query param returns 400 with { "error": "store parameter zaroori hai" }.
  - Shopify brand color fetch failure is caught and falls back to null (then #059669).
3. POST /api/settings
- File: src/app/api/settings/route.js
- Purpose: Creates or updates a store's widget and behavior settings in Supabase.
- Request Body (JSON):
  - store_domain (string, required)
  - primary_color (string | null, optional)
  - font (string, optional)
  - theme (string, optional)
  - language_override (string | null, optional)
  - business_context (string | null, optional)
- Response Shape (200 OK):
{
  "success": true,
  "data": [
    {
      "store_domain": "pink-lake-design.myshopify.com",
      "primary_color": null,
      "font": "Inter",
      "theme": "light",
      "language_override": null,
      "business_context": null
    }
  ]
}
- Side Effects: Upserts into Supabase store_settings with { onConflict: 'store_domain' }.
- Error Cases:
  - Missing store_domain returns 400 with { "error": "store_domain zaroori hai" }.
  - Supabase error returns 500 with { "error": "<supabase error message>" }.
4. POST /api/analyze-store
- File: src/app/api/analyze-store/route.js
- Purpose: Scans up to 25 products from Shopify, generates a 1–2 sentence business summary with Gemini, and caches it in Supabase.
- Request Body (JSON):
  - store_domain (string, required for DB upsert)
- Response Shape (200 OK):
{
  "success": true,
  "auto_business_context": "This store sells casual garments including polo shirts and jeans."
}
- Side Effects:
  - Queries Shopify Storefront API (products(first: 25)).
  - Calls Gemini (gemini-3.1-flash-lite) to summarize the product list.
  - Upserts auto_business_context into Supabase store_settings (onConflict: 'store_domain').
- Error Cases:
  - Empty catalog (products.length === 0) returns 400 with { "error": "Store mein abhi koi products nahi hain analyze karne ke liye." }.
  - Supabase error returns 500 with { "error": "<supabase error message>" }.
  - Other exceptions return 500 with { "error": "Store analyze karte waqt masla hua." }.
5. POST /api/webhooks/inventory-update
- File: src/app/api/webhooks/inventory-update/route.js
- Purpose: Receives Shopify INVENTORY_LEVELS_UPDATE webhooks, finds unnotified subscribers for restocked products, sends email alerts via Resend, and marks them notified.
- Request Body (JSON — Shopify webhook payload):
  - inventory_item_id (number | string, required)
  - available (number, required)
- Response Shape: Plain text ('OK', 'OK - no stock', or 'OK - product not found') with status 200.
- Side Effects:
  - Queries Shopify Admin API (inventoryItem → variant.product).
  - Queries Supabase subscriptions where product_id = product.id and notified = false.
  - Sends email via Resend (from: 'onboarding@resend.dev').
  - Updates subscriptions.notified = true in Supabase for each successfully emailed subscriber.
- Error Cases:
  - available <= 0: returns 200 ('OK - no stock').
  - Product not found: returns 200 ('OK - product not found').
  - Unhandled exception: returns 500 ('Error').
6. POST /api/chat/webhooks/inventory-update (Stub / Dead Code)
- File: src/app/api/chat/webhooks/inventory-update/route.js
- Purpose: Early placeholder webhook route that only logs the incoming JSON payload and returns 200 OK.
- Request Body: Any JSON payload.
- Response Shape: Plain text 'OK' (200) or 'Error' (500).
- Side Effects: Console logging only; no DB, Shopify, or Resend calls.
- Status: Stub / dead code — superseded by src/app/api/webhooks/inventory-update/route.js.
6. Feature-by-Feature Flow
#	Feature	Status
1	Order status lookup	Partially Implemented
2	Product search (natural language, with clarifying questions)	Working
3	Price-range filtering	Working
4	Size/fit hint	Working
5	FAQ / store knowledge answers	Working
6	Multi-language replies (from Shopify locale)	Working
7	Business-context awareness (manual or auto-detected)	Working
8	Unrelated-product rejection (business-context guard)	Working
9	Out-of-stock email subscription	Working
10	Restock notification (webhook → Resend → mark notified)	Working
11	Image-based product search (Gemini Vision)	Working
12	Voice input and spoken replies (Web Speech API)	Working
13	Proactive engagement nudge	Working
14	Product cards with click-through	Working
15	Admin settings dashboard	Partial
16	Layered color defaults	Partial
17	Store-name injection into prompts	Working


1. Order Status Lookup (Partially Implemented)
- What exists: The generic chat flow can identify an order-status request and retrieve limited order information from Shopify Admin API when an order number is supplied.
- Flow: Customer sends a normal chat message → decideAction() may return action: "check_order" and an orderNumber → the POST /api/chat handler calls getOrderStatus(orderNumber) → Shopify Admin GraphQL queries orders(first: 5, query: "name:...") → composeReply() creates a natural-language response → the API returns reply and orderInfo.
- Returned fields: Order name, displayFulfillmentStatus, and createdAt only.
- Frontend behavior: ChatWidget.js displays data.reply; it does not use data.orderInfo to render a structured order card or tracking panel.
- Important limitations: There is no customer identity or order-ownership verification. The lookup does not return tracking number, carrier, shipping address, or payment/financial status. The inspected flow also lacks explicit missing-order-number handling, and the order name is interpolated into the GraphQL query instead of being passed as a GraphQL variable.
- Security note: Anyone who knows or guesses an order number may be able to retrieve the limited order information. Do not describe this feature as secure, complete, or production-ready until ownership verification, input validation, and safe GraphQL variables are implemented.
- Files / Services: src/app/components/ChatWidget.js, src/app/api/chat/route.js (decideAction, getOrderStatus, composeReply), Gemini, Shopify Admin API.
2. Product Search with Clarifying Questions (Working)
- What it does: Searches products for specific requests, or asks narrowing questions (style, color, occasion, material) if the request is vague.
- Flow: Request → decideAction() checks specificity: if vague, returns ask_clarifying_question and replyText = decision.question directly; if specific, returns search_products + searchQuery → searchProducts() queries Shopify Storefront API (products(first: 5)) → maps products and appends a hidden [System Note] to updatedHistory → composeReply() writes the reply → JSON response.
- Files / Services: src/app/api/chat/route.js, Gemini, Shopify Storefront API.
3. Price-Range Filtering (Working)
- What it does: Filters product search results by minimum and/or maximum price mentioned by the customer.
- Flow: Request → decideAction() extracts minPrice and maxPrice numbers (or null) → searchProducts() appends AND variants.price:>=${minPrice} / AND variants.price:<=${maxPrice} to the Storefront query → composeReply() → JSON response.
- Files / Services: src/app/api/chat/route.js, Gemini, Shopify Storefront API.
4. Size / Fit Hint (Working)
- What it does: Gives a soft, non-guaranteed size suggestion when the customer shares height, weight, or build details.
- Flow: Request → decideAction() extracts sizeInfo → passed into composeReply(updatedHistory, { products, sizeInfo }, ...) → Gemini includes a general fit suggestion in the reply → JSON response.
- Files / Services: src/app/api/chat/route.js, Gemini.
5. FAQ / Store Knowledge Answers (Working)
- What it does: Answers store policy questions (shipping, returns, timings, payment methods, contact email) without hallucinating.
- Flow: Request → decideAction() reads getStoreKnowledge(storeName) embedded in the prompt → returns action: "reply_directly" with directReply translated into the customer's language → JSON response.
- Files / Services: src/app/api/chat/route.js (getStoreKnowledge), Gemini.
6. Multi-Language Replies (Working)
- What it does: Defaults to the Shopify store's primary locale for greetings/unclear messages, or matches the customer's dominant language across the conversation history.
- Flow: Request → getStoreLocale() queries Shopify Admin shopLocales for primary: true → storeLocale is passed to decideAction() and composeReply() → Gemini replies in storeLocale or customer's language → JSON response.
- Files / Services: src/app/api/chat/route.js (getStoreLocale), Shopify Admin API, Gemini.
7. Business-Context Awareness (Working)
- What it does: Keeps the bot's tone and decisions aligned with what the store actually sells, using either the admin's manual description or the AI-generated catalog summary.
- Flow: Request → getBusinessContext() queries Supabase store_settings and resolves data.business_context || data.auto_business_context || null → passed to decideAction() and composeReply() → JSON response.
- Files / Services: src/app/api/chat/route.js (getBusinessContext), src/app/api/analyze-store/route.js, Supabase, Gemini.
8. Unrelated-Product Rejection (Working)
- What it does: Stops the bot from searching or asking follow-up questions when a customer asks for something clearly outside the store's business (e.g., asking a watch store for a football).
- Flow: Request → decideAction() Rule 0 evaluates businessContext before product search → returns action: "reply_directly" politely stating the store does not sell that item → JSON response.
- Files / Services: src/app/api/chat/route.js (decideAction), Gemini.
9. Out-of-Stock Email Subscription (Working)
- What it does: When a customer provides an email for an out-of-stock product, validates it and saves it for restock alerts.
- Flow: Request → composeReply() previously asked for email on inStock: false items and saved [System Note] with product IDs → Customer sends email → decideAction() returns action: "subscribe_email", email, and productId → route.js validates email with regex → saveSubscription() inserts { email, product_id, notified: false } into Supabase subscriptions → composeReply() confirms subscription → JSON response.
- Files / Services: src/app/api/chat/route.js (saveSubscription), Supabase, Gemini.
10. Restock Notification (Working)
- What it does: Automatically emails waiting subscribers when an out-of-stock item is restocked in Shopify.
- Flow: Shopify sends INVENTORY_LEVELS_UPDATE webhook to POST /api/webhooks/inventory-update → checks available > 0 → getProductIdFromInventoryItem() queries Shopify Admin API for product.id & title → getSubscribers() queries Supabase subscriptions (notified = false) → sendRestockEmail() sends email via Resend → markAsNotified() updates notified = true → returns 200 OK.
- Files / Services: src/app/api/webhooks/inventory-update/route.js, Shopify Admin API, Supabase, Resend.
11. Image-Based Product Search (Working)
- What it does: Lets customers upload an image to find matching products in the store.
- Flow: Customer selects image in ChatWidget.js (FileReader.readAsDataURL) → POST /api/chat with image → analyzeProductImage(image) sends base64 image to Gemini Vision → returns { searchQuery, description } → searchProducts(imageResult.searchQuery, null, null) queries Shopify Storefront API → composeReply() → JSON response with reply and products.
- Files / Services: src/app/components/ChatWidget.js, src/app/api/chat/route.js (analyzeProductImage), Gemini Vision, Shopify Storefront API.
12. Voice Input and Spoken Replies (Working)
- What it does: Allows customers to speak their message and hear the bot's reply read aloud.
- Flow: ChatWidget.js detects SpeechRecognition || webkitSpeechRecognition → user clicks mic (startListening) → recognition.onresult calls sendMessage(transcript, true) → lastInputViaVoiceRef.current = true → after typeOutMessage completes, speakText(replyText) uses window.speechSynthesis.
- Files / Services: src/app/components/ChatWidget.js, Browser Web Speech API.
13. Proactive Engagement Nudge (Working)
- What it does: Shows a "Hello! May I help you? 👋" tooltip above the chat bubble after 30 seconds if the widget is still closed.
- Flow: ChatWidget.js useEffect sets a 30000 ms setTimeout → sets showNudge(true) → triggers postMessage resize to 'nudge' → clicking the nudge opens the chat; clicking ✕ dismisses it.
- Files / Services: src/app/components/ChatWidget.js.
14. Product Cards with Click-Through (Working)
- What it does: Displays matched products inside the chat as clickable cards linking to the live Shopify product page.
- Flow: POST /api/chat returns products array → ChatWidget.js renders <a href="https://${storeDomain}/products/${p.handle}" target="_blank"> with thumbnail, title, and price (or 'Out of stock').
- Files / Services: src/app/components/ChatWidget.js.
15. Admin Settings Dashboard (Partial)
- What it does: Lets admins configure store domain, primary color, font, theme, language override, business description, and run catalog auto-detection.
- Flow: admin/page.js loads via GET /api/settings?store=... on mount/blur → admin edits fields or clicks "Auto-detect from my catalog" (POST /api/analyze-store) → clicks "Save Settings" (POST /api/settings) → reloads settings.
- Why Partial: theme and language_override are saved to DB but never used by ChatWidget.js or /api/chat; the "Business description" textarea is duplicated in the UI; and color_is_override is broken by an unreachable code block in GET /api/settings.
- Files / Services: src/app/admin/page.js, src/app/api/settings/route.js, src/app/api/analyze-store/route.js, Supabase.
16. Layered Color Defaults (Partial)
- What it does: Intended priority: Admin custom color override → Shopify store brand color → hardcoded #059669.
- Flow: GET /api/settings checks data.primary_color in Supabase; if absent, calls getStoreBrandColor() (Shopify Storefront shop.brand.colors.primary[0].background), falling back to '#059669'.
- Why Partial: Due to a duplicate if (!error && data && data.primary_color) block in src/app/api/settings/route.js (lines 58–65), color_is_override: true is never returned, causing admin/page.js to treat an admin-set color as "Use store default" on reload.
- Files / Services: src/app/api/settings/route.js, src/app/admin/page.js, src/app/components/ChatWidget.js, Shopify Storefront API.
17. Store-Name Injection into Prompts (Working)
- What it does: Dynamically fetches the store's actual name from Shopify and injects it into Gemini prompts and Store Knowledge so the bot never uses a generic or outdated name.
- Flow: POST /api/chat calls getStoreName() (Shopify Admin { shop { name } }) → passes storeName into getStoreKnowledge(storeName), decideAction(), and composeReply().
- Files / Services: src/app/api/chat/route.js (getStoreName), Shopify Admin API, Gemini.
7. Database Schema (Inferred)
Note: There are no SQL migration or schema files in this repository. All table names, columns, types, and constraints below are inferred from Supabase queries in src/app/api/chat/route.js, src/app/api/settings/route.js, src/app/api/analyze-store/route.js, and src/app/api/webhooks/inventory-update/route.js.

Table: store_settings
Stores per-store widget appearance and AI behavior configuration.
Column	Inferred Type	Nullable	Default	Constraints / Notes	Purpose
store_domain	text	No	—	Unique / PK (onConflict: 'store_domain')	Shopify store domain identifier
primary_color	text	Yes	null	—	Admin color override (hex); null means use store brand color
font	text	Yes	'Inter' (app-level)	—	Font family for the chat widget
theme	text	Yes	'light' (app-level)	—	'light' or 'dark' (saved, not yet applied in widget)
language_override	text	Yes	null	—	Optional language code (saved, not yet read by /api/chat)
business_context	text	Yes	null	—	Admin-written store business description
auto_business_context	text	Yes	null	—	Gemini-generated catalog summary cached by /api/analyze-store


Table: subscriptions
Stores customer email subscriptions for out-of-stock products.
Column	Inferred Type	Nullable	Default	Constraints / Notes	Purpose
id	bigint or uuid	No	Auto-generated	Primary Key (used in .eq('id', subscriptionId))	Unique subscription record ID
email	text	No	—	—	Customer's notification email address
product_id	text	No	—	—	Shopify Product GID (e.g., gid://shopify/Product/123)
notified	boolean	No	false	—	false until restock email is sent, then updated to true


8. External Integrations
Service	Purpose	Endpoints / Queries Used	Auth Token / Env Var
Shopify Admin API (2024-10)	Store locale, store name, limited order-status lookup, inventory-to-product lookup, webhook registration	https://{domain}/admin/api/2024-10/graphql.json
Queries: shopLocales, shop { name }, orders, inventoryItem
Mutation: webhookSubscriptionCreate	X-Shopify-Access-Token header from SHOPIFY_ADMIN_ACCESS_TOKEN (and SHOPIFY_STORE_DOMAIN)
Shopify Storefront API (2024-10)	Product search with price filters, brand color lookup, catalog sampling	https://{domain}/api/2024-10/graphql.json
Queries: products, shop { brand { colors { primary { background } } } }	X-Shopify-Storefront-Access-Token header from SHOPIFY_STOREFRONT_ACCESS_TOKEN
Google Gemini (gemini-3.1-flash-lite)	Intent routing, reply composition, vision product identification, catalog summarization	@google/generative-ai SDK model.generateContent(...)	GEMINI_API_KEY
Supabase	Persistent storage for store_settings and subscriptions	@supabase/supabase-js .from('store_settings') & .from('subscriptions')	SUPABASE_URL, SUPABASE_SECRET_KEY
Resend	Sending restock notification emails	resend.emails.send({ from: 'onboarding@resend.dev', ... })	RESEND_API_KEY
Pinggy	Exposing local dev server over HTTPS for Shopify webhooks and dev testing	Configured in next.config.mjs (allowedDevOrigins) and register-webhook.js (callbackUrl)	None (free Pinggy URLs)
Vercel	Intended/observed deployment target for the Next.js app and /widget iframe endpoint; confirm the active deployment in the project dashboard	Deployed Next.js app URL	N/A


9. Environment Variables
Name	Service	Scope	Purpose
GEMINI_API_KEY	Google Gemini	Server-only	Authenticates @google/generative-ai calls in /api/chat and /api/analyze-store.
SHOPIFY_STORE_DOMAIN	Shopify	Server-only	Target Shopify store domain for Admin & Storefront API calls and DB lookups.
SHOPIFY_ADMIN_ACCESS_TOKEN	Shopify Admin API	Server-only	Authenticates Admin GraphQL requests (shopLocales, shop, orders, inventoryItem, webhooks).
SHOPIFY_STOREFRONT_ACCESS_TOKEN	Shopify Storefront API	Server-only	Authenticates Storefront GraphQL requests (products, shop.brand.colors).
SUPABASE_URL	Supabase	Server-only	Supabase project URL used in src/lib/supabase.js.
SUPABASE_SECRET_KEY	Supabase	Server-only	Supabase service/secret key used in src/lib/supabase.js.
RESEND_API_KEY	Resend	Server-only	Authenticates Resend email sending in api/webhooks/inventory-update.
NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN	Shopify	Exposed to browser	Used in ChatWidget.js to fetch /api/settings?store=... and build product card links (https://${storeDomain}/products/${p.handle}).


10. Frontend Components
ChatWidget.js (src/app/components/ChatWidget.js)
- State & Refs:
  - isOpen (false): Controls chat window vs. floating bubble.
  - messages: Array of { role, content, products, typed, previewImage }, initialized with "Hi! Main aapki kaise madad kar sakta hoon?".
  - history / historyRef: Synced conversation history passed to /api/chat.
  - input (''), loading (false), typingText (''), showNudge (false), selectedImage (null).
  - voiceSupported (false), isListening (false), recognitionRef, lastInputViaVoiceRef.
  - settings: { primary_color: '#059669', font: 'inherit' }.
  - scrollRef: Auto-scrolls message list.
- Effects:
  1. Fetches /api/settings?store=${storeDomain} on mount.
  2. Scrolls scrollRef when messages or typingText changes.
  3. Starts 30-second timer for showNudge when !isOpen.
  4. Posts { type: 'orderbot-resize', state } ('open', 'nudge', or 'closed') to window.parent when inside an iframe.
  5. Initializes SpeechRecognition / webkitSpeechRecognition (lang = 'en-US') once on mount.
- Handlers: startListening, speakText, typeOutMessage (18ms interval), sendMessage, handleKeyDown (Enter), handleImageSelect (FileReader.readAsDataURL).
- Rendered Sections: Root container with --primary-color CSS variable → Closed state (nudge tooltip + 💬 bubble) → Open state (Header, Scrollable Messages + Product Cards + Typewriter + Loading dots, Image Preview bar, Input bar with 📷 upload, text input, 🎤 mic, and ➤ send).
Admin Page (src/app/admin/page.js)
- State: storeDomain (default "pink-lake-design.myshopify.com"), primaryColor ("#059669"), useStoreDefault (true), font ("Inter"), theme ("light"), languageOverride (""), businessContext (""), status, loading, analyzing, autoDetected.
- Sections:
  1. Top bar: Bot icon + "Bot Settings" title.
  2. Store: Store domain input (triggers loadSettings on blur).
  3. Appearance: "Use my store's default brand color" checkbox, color picker + hex input (disabled when checkbox is checked), Theme select (Light/`Dark`), Font input.
  4. Behavior: Language override input, Business description textarea (rendered twice — see Known Issues), "Auto-detect from my catalog" button (POST /api/analyze-store).
  5. Save Button & Status (Saving..., ✓ Saved, Error saving, try again).
  6. Right Column Live Preview: Sticky preview card showing header, sample message, and floating bubble styled with primaryColor and font.
Standalone Widget Page (src/app/widget/page.js) & Root Layout Overlap
- src/app/widget/page.js renders <ChatWidget /> with an inline <style> forcing html, body { background: transparent !important; margin: 0; padding: 0; } so it blends seamlessly inside the Shopify storefront iframe.
- Double-Mounting / Overlap Issue: src/app/layout.js globally mounts <ChatWidget /> inside <body> for every route. As a result:
  - On /widget, <ChatWidget /> is mounted twice (once from widget/page.js and once from layout.js).
  - On /admin and /, <ChatWidget /> also floats over the bottom-right corner of the page.
11. Shopify Webhook & Registration
- Real Webhook Handler: src/app/api/webhooks/inventory-update/route.js (endpoint: POST /api/webhooks/inventory-update). Processes INVENTORY_LEVELS_UPDATE payloads, maps inventory_item_id → Shopify product, queries Supabase subscriptions, sends Resend emails, and sets notified = true.
- Stub / Stale Webhook Handler: src/app/api/chat/webhooks/inventory-update/route.js (endpoint: POST /api/chat/webhooks/inventory-update). Only logs the payload and returns 200 OK; it is not wired to Supabase or Resend.
- Registration Script (src/app/register-webhook.js):
  - Runs as a standalone Node script (dotenv loading .env.local).
  - Executes Shopify Admin GraphQL mutation webhookSubscriptionCreate for topic INVENTORY_LEVELS_UPDATE (format: JSON).
  - Exact Callback URL in code (line 8):
    <deployed-app-url>/api/webhooks/inventory-update (use the current deployed URL; temporary tunnel URLs expire)
12. Known Issues & Code Smells
#	File & Line Area	What's Wrong	Why It Matters
1	src/app/api/settings/route.js (L57–65)	Duplicate if (!error && data && data.primary_color) block. The first block returns Response.json(data) without color_is_override: true, making lines 63–65 unreachable.	admin/page.js relies on data.color_is_override to set useStoreDefault; because it's missing, reloading /admin resets the checkbox to checked (true), and saving again overwrites the custom color with null.
2	src/app/admin/page.js (L217–255)	Duplicate "Business description" <textarea> rendered back-to-back, both bound to businessContext.	Confusing UI; typing in either box updates both, and one has English placeholder while the other has Roman Urdu placeholder.
3	src/app/api/chat/route.js & src/app/api/settings/route.js	language_override is saved in store_settings via /admin, but /api/chat never reads language_override and always uses getStoreLocale() from Shopify.	The admin's language override setting has no effect on bot replies.
4	src/app/components/ChatWidget.js (L26–41)	theme ('light' / 'dark') is saved in store_settings and returned by GET /api/settings, but ChatWidget.js ignores it completely.	Selecting Dark theme in /admin does nothing in the widget.
5	src/app/api/settings/route.js (L70–78) & src/app/admin/page.js	GET /api/settings fallback object omits auto_business_context, and admin/page.js never populates autoDetected on loadSettings().	Previously auto-detected business context is invisible when revisiting /admin.
6	src/app/api/chat/route.js (L328–330)	getStoreLocale(), getBusinessContext(), and getStoreName() are awaited sequentially on every request.	Adds unnecessary latency (~2–3 round-trips) before Gemini is even called; these could run in parallel via Promise.all.
7	src/app/layout.js (L28)	<ChatWidget /> is mounted globally in RootLayout.	Causes double-mounting of <ChatWidget /> on /widget and overlays the widget on /admin and /.
8	src/app/api/chat/webhooks/inventory-update/route.js	Stub webhook route exists alongside src/app/api/webhooks/inventory-update/route.js.	Dead/confusing code that could mislead developers about which webhook URL to register.
9	src/app/api/webhooks/inventory-update/route.js (L104–109)	No Shopify HMAC signature (X-Shopify-Hmac-Sha256) verification on incoming webhook requests.	Any external caller could POST fake restock payloads and trigger spam emails to subscribers.
10	src/app/api/chat/route.js (L84, L128) & src/app/register-webhook.js (L15)	Direct string interpolation inside GraphQL queries (orderName, fullQuery, callbackUrl) without escaping or GraphQL variables.	Special characters or quotes in user input (e.g., ") can break the GraphQL query syntax.
11	Multiple files	Hardcoded values that should be configuration:
• pink-lake-design.myshopify.com in admin/page.js (L7)
• support@asadstore.com and shipping/return/timing FAQ text in api/chat/route.js (getStoreKnowledge, L65–74)
• onboarding@resend.dev in api/webhooks/inventory-update/route.js (L73)
• Hardcoded Pinggy URLs in next.config.mjs (L4) and register-webhook.js (L8)
• Hardcoded en-US in ChatWidget.js (recognition.lang, L93)	Tightly couples the codebase to one store/environment and prevents multi-store or non-English voice recognition without code edits.
12	src/app/admin/page.js	No authentication or authorization guard on /admin, /api/settings, or /api/analyze-store.	Anyone who knows the URL can view or overwrite store settings and trigger Gemini/Shopify calls.
13	src/app/api/settings/route.js (L4–6)	getStoreBrandColor() uses process.env.SHOPIFY_STORE_DOMAIN instead of the store query parameter.	In a multi-store setup, it would fetch the env store's brand color regardless of ?store=....
14	src/app/test-*.js & src/app/register-webhook.js	Standalone Node CLI scripts are placed inside src/app/.	Clutters the Next.js App Router directory; belongs in a root scripts/ folder.
15	src/app/components/ChatWidget.js (L122–133)	setInterval in typeOutMessage is not cleared on component unmount; also font defaults to 'inherit' in ChatWidget.js vs 'Inter' in api/settings/route.js.	Minor memory leak / state update warning if unmounted mid-typing, and minor font default mismatch.
16	src/app/api/chat/route.js (getOrderStatus, order branch)	Order lookup does not verify customer identity or order ownership; order name is directly interpolated into the GraphQL query; missing order number is not explicitly guarded.	A person who knows or guesses an order number may retrieve limited order information. Add ownership verification, explicit input validation, and GraphQL variables before exposing this as a customer-facing feature.
17	src/app/components/ChatWidget.js (sendMessage)	The frontend sends order requests through the generic chat input and displays data.reply; it does not consume data.orderInfo as structured data.	There is no dedicated order lookup UI or structured tracking view.


13. Current Status Summary
Implemented & Planned Feature Matrix
Feature	Status	Notes
Order status lookup	Partially Implemented	AI-routed generic chat lookup; returns order name, fulfillment status, and creation date only. No customer ownership verification or tracking details.
Product search (NL + clarifying questions)	Working	Uses decideAction + Storefront API products
Price-range filtering	Working	Extracts minPrice/`maxPrice` into Storefront query
Size / fit hint	Working	Soft suggestion from customer-provided measurements
FAQ / store knowledge answers	Working	Hardcoded Roman Urdu knowledge block translated by Gemini
Multi-language replies	Working	Uses Shopify shopLocales + conversation history
Business-context awareness	Working	Manual or auto-detected via /api/analyze-store
Unrelated-product rejection	Working	Guard rule in decideAction Rule 0
Out-of-stock email subscription	Working	Regex-validated email saved to Supabase subscriptions
Restock notification	Working	Webhook → Shopify product lookup → Resend → mark notified
Image-based product search	Working	Gemini Vision → Storefront search
Voice input & spoken replies	Working	Web Speech API (en-US input, browser TTS output)
Proactive engagement nudge	Working	30-second timer when chat is closed
Product cards with click-through	Working	Links to https://${storeDomain}/products/${p.handle}
Store-name injection into prompts	Working	Fetches shop.name from Shopify Admin API
Admin settings dashboard	Partial	theme & language_override unused; duplicate textarea
Layered color defaults	Partial	Broken color_is_override flag due to duplicate if in GET /api/settings
Stub webhook route (/api/chat/webhooks/inventory-update)	Stub	Logs payload only; superseded by /api/webhooks/inventory-update
Custom Product Configurator	Not started	Planned feature; no code exists in the repo


Planned Feature (Not Started): Custom Product Configurator
No code for this feature exists in the repository yet. The planned phases are:
1. Requirement Gathering: Conversational collection of custom product specifications from the customer.
2. Admin Pricing Rules: Admin configuration for base prices, material/size/option markups.
3. Price Calculation: Deterministic server-side calculation of the custom item's price.
4. Summary Approval: Presenting the full custom spec and price to the customer for confirmation.
5. AI Image Generation: Generating a visual preview of the configured custom product.
6. Real Shopify Product Creation: Creating the custom product and variant in Shopify via Admin API mutations productCreate and productVariantsBulkCreate (will require the write_products OAuth/Admin scope).
7. Widget Product Card: Displaying the newly created custom product card in the chat widget for direct checkout.
14. Verification Notes & Security Boundaries
Manually Confirmed by the Project Owner
The following checks were reported as manually tested by the project owner. They are not represented as independent third-party or automated test results:
- Local development tunnel (Pinggy): Tunnel was started and manually confirmed to be reachable.
- Resend email delivery: A test email was manually sent and delivery was confirmed.
- Shopify API connectivity: The project owner confirmed that the bot can exchange data with Shopify Admin/Storefront APIs and that the connection is working in the tested setup.
Not Yet Established by Those Checks
- Inventory webhook delivery: Successful Shopify API requests do not prove that INVENTORY_LEVELS_UPDATE webhook registration and callback delivery work end-to-end. Treat webhook delivery as unverified until an inventory change is triggered and the real callback is observed.
- Webhook signature security: The inspected webhook handler does not verify Shopify's X-Shopify-Hmac-Sha256 signature.
- Custom sender domain: The current code uses onboarding@resend.dev; custom sender-domain verification has not been established by the available evidence.
- Concurrent webhook safety: Duplicate-email behavior under concurrent webhook deliveries has not been runtime-tested.
Supabase Database & RLS Verification
The project owner ran SQL checks in the Supabase SQL Editor and supplied the results:
- Tables confirmed: store_settings and subscriptions.
- Row Level Security (RLS) is enabled on both tables.
- No custom RLS policies were returned by the policy query.
- anon and authenticated were reported with RLS bypass disabled; service_role and postgres were reported with RLS bypass enabled.
- Table-level grants for anon and authenticated were broad and included operations such as INSERT, UPDATE, DELETE, and TRUNCATE. These grants should be reviewed and reduced to least privilege.
- The backend uses the server-side SUPABASE_SECRET_KEY, which must never be exposed to browser code.
Security status: RLS being enabled does not, by itself, establish that the application is fully hardened. The absence of custom policies, broad table grants, privileged server credentials, unauthenticated admin/settings endpoints, and missing webhook HMAC verification require a deliberate security review before production use.
15. Glossary
- Webhook: An automated HTTP POST request sent by an external service (like Shopify) to your server when an event happens (like an inventory level changing).
- GraphQL Query vs. Mutation: A query reads data (like fetching orders or products); a mutation writes or changes data (like webhookSubscriptionCreate or productCreate).
- Storefront API vs. Admin API: Shopify's Storefront API is designed for customer-facing actions (browsing/searching products, brand colors); the Admin API is privileged and handles back-office data (orders, locales, inventory items, webhooks, creating products).
- Embedding / iframe (postMessage): Loading /widget inside an HTML <iframe> on the Shopify store page. Because an iframe is sandboxed from the parent page, window.parent.postMessage is used to tell the Shopify theme when to resize the iframe.
- CSS Custom Property: A CSS variable (here --primary-color) set on a parent element so all child Tailwind classes (bg-[var(--primary-color)]) update dynamically.
- RLS / Secret Key: Row-Level Security (RLS) controls database access in Supabase. Using SUPABASE_SECRET_KEY on the server bypasses RLS, so it must never be exposed to the browser.
- Idempotency: Ensuring an operation can be safely retried without duplicate side effects (e.g., marking notified = true after sending an email so the same subscriber isn't emailed twice).
- Base64 Data URL: A text-encoded representation of an image file (data:image/jpeg;base64,...) created by FileReader.readAsDataURL so it can be sent inside a JSON POST body.
- Web Speech API: Built-in browser APIs (SpeechRecognition for speech-to-text and speechSynthesis for text-to-speech) that work without external audio servers.