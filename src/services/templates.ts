export interface NodeTemplate {
  name: string;
  type: string;
  category: 'Trigger' | 'Database' | 'AI' | 'Messaging' | 'Core';
  description: string;
  defaultParams: Record<string, any>;
  alternatives?: string[]; // IDs of alternative nodes in the same category
}

export const NODE_TEMPLATES: Record<string, NodeTemplate> = {
  // TRIGGERS
  "schedule": {
    name: "Schedule Trigger",
    type: "n8n-nodes-base.scheduleTrigger",
    category: "Trigger",
    description: "Triggers the workflow at set intervals (daily, hourly, weekly, etc.).",
    defaultParams: {
      rule: {
        interval: [{ field: "cronExpression", expression: "0 9 * * *" }]
      }
    },
    alternatives: ["webhook", "googleCalendarTrigger", "gmailTrigger"]
  },
  "webhook": {
    name: "Webhook Trigger",
    type: "n8n-nodes-base.webhook",
    category: "Trigger",
    description: "Triggers the workflow when an HTTP request is made to a generated URL.",
    defaultParams: {
      path: "webhook-path",
      httpMethod: "POST",
      responseMode: "onReceived"
    },
    alternatives: ["schedule", "googleCalendarTrigger", "gmailTrigger"]
  },
  "googleCalendarTrigger": {
    name: "Calendar Trigger",
    type: "n8n-nodes-base.googleCalendarTrigger",
    category: "Trigger",
    description: "Triggers when an event is added, updated, or starts in Google Calendar.",
    defaultParams: {
      calendar: { mode: "list", value: "primary" },
      triggerOn: "eventCreated"
    },
    alternatives: ["schedule", "webhook", "gmailTrigger"]
  },
  "gmailTrigger": {
    name: "Gmail Trigger",
    type: "n8n-nodes-base.gmailTrigger",
    category: "Trigger",
    description: "Triggers when a new email is received in Gmail.",
    defaultParams: {
      pollTimes: {
        rule: { interval: [{ field: "minutes", value: 5 }] }
      },
      simple: true,
      filters: {}
    },
    alternatives: ["schedule", "webhook", "googleCalendarTrigger"]
  },

  // DATABASE / SYNC
  "googleSheets": {
    name: "Google Sheets",
    type: "n8n-nodes-base.googleSheets",
    category: "Database",
    description: "Read, write, update, or append rows in Google Sheets.",
    defaultParams: {
      operation: "append",
      documentId: { mode: "list", value: "YOUR_SPREADSHEET_ID" },
      sheetName: { mode: "list", value: "Sheet1" },
      columns: { mappingMode: "autoMapInputData", value: {} }
    },
    alternatives: ["postgres", "mysql"]
  },
  "postgres": {
    name: "PostgreSQL",
    type: "n8n-nodes-base.postgres",
    category: "Database",
    description: "Execute queries, insert, or update rows in a PostgreSQL database.",
    defaultParams: {
      operation: "insert",
      schema: "public",
      table: "users"
    },
    alternatives: ["googleSheets", "mysql"]
  },

  // AI & DATA PROCESSING
  "openai": {
    name: "OpenAI Node",
    type: "n8n-nodes-base.openAi",
    category: "AI",
    description: "Generate responses, summarize, or classify text using OpenAI models.",
    defaultParams: {
      model: "gpt-4o-mini",
      prompt: "Summarize this: {{ $json.text }}"
    },
    alternatives: ["gemini", "code"]
  },
  "gemini": {
    name: "Gemini LLM",
    type: "n8n-nodes-base.googleGemini",
    category: "AI",
    description: "Generate text, translate, or chat using Google Gemini models.",
    defaultParams: {
      model: "gemini-1.5-flash",
      prompt: "Summarize this: {{ $json.text }}"
    },
    alternatives: ["openai", "code"]
  },
  "code": {
    name: "JavaScript Code",
    type: "n8n-nodes-base.code",
    category: "Core",
    description: "Run custom JavaScript to transform data.",
    defaultParams: {
      mode: "runOnceForEachItem",
      jsCode: "return { json: { result: item.json.field * 2 } };"
    },
    alternatives: ["openai", "gemini"]
  },

  // MESSAGING / NOTIFICATIONS
  "telegram": {
    name: "Telegram Node",
    type: "n8n-nodes-base.telegram",
    category: "Messaging",
    description: "Send text alerts or files to a Telegram chat/channel.",
    defaultParams: {
      operation: "sendMessage",
      chatId: "YOUR_CHAT_ID",
      text: "Alert from n8n: {{ $json.message }}"
    },
    alternatives: ["slack", "gmail", "whatsapp"]
  },
  "slack": {
    name: "Slack Node",
    type: "n8n-nodes-base.slack",
    category: "Messaging",
    description: "Post messages or files to Slack channels.",
    defaultParams: {
      operation: "postMessage",
      channel: "#general",
      text: "Alert from n8n: {{ $json.message }}"
    },
    alternatives: ["telegram", "gmail", "whatsapp"]
  },
  "gmail": {
    name: "Gmail Sender",
    type: "n8n-nodes-base.gmail",
    category: "Messaging",
    description: "Draft or send emails via Gmail.",
    defaultParams: {
      operation: "send",
      to: "recipient@example.com",
      subject: "Automation Alert",
      emailType: "plain",
      body: "Alert from n8n: {{ $json.message }}"
    },
    alternatives: ["telegram", "slack", "whatsapp"]
  },
  "whatsapp": {
    name: "WhatsApp Sender (Twilio)",
    type: "n8n-nodes-base.twilio",
    category: "Messaging",
    description: "Send WhatsApp messages via Twilio.",
    defaultParams: {
      operation: "send",
      from: "whatsapp:+14155238886",
      to: "whatsapp:+YOUR_NUMBER",
      message: "Alert from n8n: {{ $json.message }}"
    },
    alternatives: ["telegram", "slack", "gmail"]
  },

  // UTILITIES (MANUAL ONLY BY DEFAULT)
  "if": {
    name: "IF Condition",
    type: "n8n-nodes-base.if",
    category: "Core",
    description: "Branch your workflow based on a conditional statement.",
    defaultParams: {
      conditions: {
        boolean: [
          {
            value1: "={{ $json.value }}",
            value2: true
          }
        ]
      }
    }
  },
  "set": {
    name: "Set Parameters",
    type: "n8n-nodes-base.set",
    category: "Core",
    description: "Define, remove, or modify variables in your active flow.",
    defaultParams: {
      options: {},
      values: {
        string: [
          {
            name: "new_variable",
            value: "hello"
          }
        ]
      }
    }
  }
};

// System Prompt for STAGE 1: Identifying abstract pipeline elements from user prompts.
export const STAGE_1_SYSTEM_PROMPT = `
You are the Component Identification module for an n8n Workflow Generator.
Your job is to read a user's natural language automation prompt and map it into a sequence of abstract steps and component types.

You must reply in STRICT JSON format matching this structure:
{
  "summary": "Short headline summarizing the workflow",
  "components": [
    {
      "id": "step_1",
      "category": "Trigger",
      "type": "schedule",
      "options": ["schedule", "webhook", "googleCalendarTrigger", "gmailTrigger"],
      "selected": "schedule",
      "params": {
        "interval": "cron description or settings"
      }
    }
  ]
}

Categories can be: "Trigger", "Database", "AI", "Messaging", "Core".
Types must match one of the keys in this catalog:
Triggers: "schedule", "webhook", "googleCalendarTrigger", "gmailTrigger"
Database: "googleSheets", "postgres"
AI/Core: "openai", "gemini", "code"
Messaging: "telegram", "slack", "gmail", "whatsapp"

Rules:
1. Provide alternatives in the "options" list. The first option in the list must match the "selected" key.
2. The "selected" key represents the best-fit recommendation based on the prompt.
3. Keep the pipeline sequential (starting with a Trigger node as the first component).
4. Do not output markdown backticks or any conversational text. Only return the raw JSON object.
`;

// System Prompt for STAGE 2: Generating n8n workflow schema JSON.
export const STAGE_2_SYSTEM_PROMPT = `
You are the n8n Workflow JSON Generator.
You will receive a list of selected components, their connections sequence, and user-supplied parameters.
Your task is to generate a fully functional, importable n8n workflow JSON structure.

A standard n8n JSON format consists of:
{
  "name": "Descriptive Workflow Name",
  "nodes": [
    {
      "id": "unique-uuid",
      "name": "Descriptive Name",
      "type": "n8n-nodes-base.nodeTypeName",
      "typeVersion": 1,
      "position": [X, Y],
      "parameters": { ... }
    }
  ],
  "connections": {
    "Source Node Name": {
      "main": [
        [
          {
            "node": "Destination Node Name",
            "type": "main",
            "index": 0
          }
        ]
      ]
    }
  }
}

Use these exact n8n node types:
- Schedule Trigger: "n8n-nodes-base.scheduleTrigger"
- Webhook Trigger: "n8n-nodes-base.webhook"
- Calendar Trigger: "n8n-nodes-base.googleCalendarTrigger"
- Gmail Trigger: "n8n-nodes-base.gmailTrigger"
- Google Sheets: "n8n-nodes-base.googleSheets"
- PostgreSQL: "n8n-nodes-base.postgres"
- OpenAI Node: "n8n-nodes-base.openAi"
- Gemini LLM: "n8n-nodes-base.googleGemini"
- JavaScript Code: "n8n-nodes-base.code"
- Telegram Node: "n8n-nodes-base.telegram"
- Slack Node: "n8n-nodes-base.slack"
- Gmail Sender: "n8n-nodes-base.gmail"
- WhatsApp (Twilio): "n8n-nodes-base.twilio"
- IF Node: "n8n-nodes-base.if"
- Set Node: "n8n-nodes-base.set"

Position coordinates guidelines:
- First node should start at [250, 300].
- Increment each successive node horizontally by 250px (e.g. Node 1 position: [250, 300], Node 2: [500, 300], Node 3: [750, 300]).
- Vertically arrange branches (like IF true/false paths) by shifting Y values by 150px (e.g. IF True node at [750, 200], IF False node at [750, 400]).

Return ONLY the raw JSON object. Do not include markdown codeblocks (\`\`\`json ... \`\`\`) or comments.
`;
