# WhatsApp AI Automation Backend

A production-ready Node.js backend for WhatsApp automation using Meta's Cloud API, OpenAI GPT-4o, and Supabase (PostgreSQL + pgvector).

## Tech Stack
- **Runtime**: Node.js 20+
- **Framework**: Express.js
- **AI**: OpenAI GPT-4o
- **Memory**: Redis (Conversation history)
- **Database**: Supabase (Client config, RAG context, and logs)
- **Vector Search**: Supabase pgvector

## Setup Instructions

### 1. Prerequisites
- Node.js 20 or higher installed.
- A Supabase account and project.
- A Redis instance (e.g., Upstash or local).
- A Meta Developer account with WhatsApp Cloud API setup.
- An OpenAI API key.

### 2. Installation
```bash
npm install
```

### 3. Environment Variables
Copy `.env.example` to `.env` and fill in the values:
```bash
cp .env.example .env
```

### 4. Database Schema
Run the SQL found in `db/schema.sql` in your Supabase SQL Editor. This will:
1. Enable the `vector` extension.
2. Create the `clients`, `knowledge_base`, and `conversation_logs` tables.
3. Create a similarity search function (`match_knowledge_base`).
4. Create an IVFFlat index for performance.

### 5. Running Locally
```bash
npm start
```

## Adding a New Client

### 1. Insert Client Configuration
Insert a row into the `clients` table:
```sql
INSERT INTO clients (
  phone_number_id, 
  business_name, 
  language, 
  tone, 
  services, 
  working_hours, 
  booking_url, 
  escalation_keywords, 
  human_handover_number
) VALUES (
  '1234567890', 
  'Elite Salon', 
  'bilingual', 
  'friendly', 
  '[{"name": "Haircut", "price": "150 AED", "duration": "45 min"}]', 
  '{"mon-fri": "9am-9pm"}', 
  'https://calendly.com/elitesalon', 
  '{"refund", "complaint", "manager"}', 
  '971500000000'
);
```

### 2. Add Knowledge Base (FAQ)
For each FAQ chunk, generate an embedding (using `openai.embeddings.create` with `text-embedding-3-small`) and insert:
```sql
INSERT INTO knowledge_base (client_id, content, embedding)
VALUES ('CLIENT_UUID', 'We offer premium haircuts starting from 150 AED.', '[0.1, 0.2, ...]');
```

## Local Testing with ngrok
1. Start your server: `npm start` (usually port 3000).
2. Start ngrok: `ngrok http 3000`.
3. Copy the ngrok URL (e.g., `https://xyz.ngrok-free.app`).
4. In Meta Developer Portal:
   - **Webhook URL**: `https://xyz.ngrok-free.app/webhook`
   - **Verify Token**: (Matches `WEBHOOK_VERIFY_TOKEN` in `.env`)

## Test Message Command
You can simulate a Meta message with this curl command (ensure your server is running):
```bash
curl -X POST http://localhost:3000/webhook \
  -H "Content-Type: application/json" \
  -H "x-hub-signature-256: sha256=VALID_SIGNATURE" \
  -d '{
    "object": "whatsapp_business_account",
    "entry": [
      {
        "id": "WHATSAPP_BUSINESS_ACCOUNT_ID",
        "changes": [
          {
            "value": {
              "messaging_product": "whatsapp",
              "metadata": {
                "display_phone_number": "15550000000",
                "phone_number_id": "1234567890"
              },
              "contacts": [{ "wa_id": "971500000000", "profile": { "name": "Customer" } }],
              "messages": [
                {
                  "from": "971500000000",
                  "id": "wamid.HBgLOTcxNTAwMDAwMDAwFQIAERgSQ0Y0M0Y0Q0Y0Q0Y0Q0Y0Q0Y0AA==",
                  "timestamp": "1625841000",
                  "text": { "body": "Hello, how much for a haircut?" },
                  "type": "text"
                }
              ]
            },
            "field": "messages"
          }
        ]
      }
    ]
  }'
```
*(Note: To test signature verification locally, you can temporarily disable it in `routes/webhook.js` or compute the HMAC-SHA256 of the body using your `WEBHOOK_SECRET`.)*
