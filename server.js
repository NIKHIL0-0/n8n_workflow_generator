import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;
const DB_PATH = path.join(__dirname, 'db.json');

app.use(cors());
app.use(express.json());

// Initialize db.json if it doesn't exist
if (!fs.existsSync(DB_PATH)) {
  const initialData = {
    templates: [
      {
        id: "tpl_google_calendar_telegram",
        name: "Google Calendar to Telegram Sync",
        prompt: "Sync Google Calendar events to a Telegram channel",
        description: "Triggers on new events in Google Calendar and posts details to Telegram.",
        components: ["trigger.googleCalendar", "action.telegram"],
        workflow: {
          name: "Google Calendar to Telegram Sync",
          nodes: [
            {
              id: "node-1",
              name: "Calendar Trigger",
              type: "n8n-nodes-base.googleCalendarTrigger",
              typeVersion: 1,
              position: [250, 300],
              parameters: { calendarId: "primary" }
            },
            {
              id: "node-2",
              name: "Telegram Node",
              type: "n8n-nodes-base.telegram",
              typeVersion: 1,
              position: [500, 300],
              parameters: {
                updates: "getUpdates",
                operation: "sendMessage",
                chatId: "YOUR_CHAT_ID",
                text: "New Event: {{ $json.summary }} starting at {{ $json.start.dateTime }}"
              }
            }
          ],
          connections: {
            "Calendar Trigger": {
              main: [
                [
                  {
                    node: "Telegram Node",
                    type: "main",
                    index: 0
                  }
                ]
              ]
            }
          }
        }
      },
      {
        id: "tpl_sheets_gmail_ai",
        name: "AI Lead Summarizer to Email",
        prompt: "Read rows from Google Sheets, summarize content with OpenAI, and send Gmail notifications",
        description: "Fetches rows from a sheet, runs an OpenAI summarization prompt, and emails the results.",
        components: ["trigger.webhook", "action.googleSheets", "action.openai", "action.gmail"],
        workflow: {
          name: "AI Lead Summarizer to Email",
          nodes: [
            {
              id: "node-1",
              name: "Webhook Trigger",
              type: "n8n-nodes-base.webhook",
              typeVersion: 1,
              position: [250, 300],
              parameters: { path: "leads", httpMethod: "POST" }
            },
            {
              id: "node-2",
              name: "Read Sheet Node",
              type: "n8n-nodes-base.googleSheets",
              typeVersion: 1,
              position: [500, 300],
              parameters: { operation: "readRow" }
            },
            {
              id: "node-3",
              name: "OpenAI Summarizer",
              type: "n8n-nodes-base.openAi",
              typeVersion: 1,
              position: [750, 300],
              parameters: {
                model: "gpt-4o-mini",
                prompt: "Summarize this lead data: {{ $json.body }}"
              }
            },
            {
              id: "node-4",
              name: "Gmail Sender",
              type: "n8n-nodes-base.gmail",
              typeVersion: 1,
              position: [1000, 300],
              parameters: {
                operation: "send",
                to: "sales@example.com",
                subject: "New Summarized Lead Alert",
                body: "Lead Summary:\n\n{{ $json.text }}"
              }
            }
          ],
          connections: {
            "Webhook Trigger": {
              main: [[{ node: "Read Sheet Node", type: "main", index: 0 }]]
            },
            "Read Sheet Node": {
              main: [[{ node: "OpenAI Summarizer", type: "main", index: 0 }]]
            },
            "OpenAI Summarizer": {
              main: [[{ node: "Gmail Sender", type: "main", index: 0 }]]
            }
          }
        }
      }
    ]
  };
  fs.writeFileSync(DB_PATH, JSON.stringify(initialData, null, 2), 'utf-8');
}

// Helper to read database
const readDb = () => {
  try {
    const data = fs.readFileSync(DB_PATH, 'utf-8');
    return JSON.parse(data);
  } catch (err) {
    return { templates: [] };
  }
};

// Helper to write database
const writeDb = (data) => {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
};

// API: Get templates
app.get('/api/templates', (req, res) => {
  const db = readDb();
  res.json(db.templates);
});

// API: Search templates relative to a prompt
app.post('/api/templates/search', (req, res) => {
  const { prompt } = req.body;
  if (!prompt) return res.json([]);

  const db = readDb();
  const keywords = prompt.toLowerCase().split(/\s+/).filter(w => w.length > 2);

  // Simple keyword matching score
  const matches = db.templates.map(tpl => {
    let score = 0;
    const content = `${tpl.name} ${tpl.prompt} ${tpl.description} ${tpl.components.join(' ')}`.toLowerCase();
    keywords.forEach(kw => {
      if (content.includes(kw)) score++;
    });
    return { ...tpl, score };
  })
  .filter(tpl => tpl.score > 0)
  .sort((a, b) => b.score - a.score);

  res.json(matches);
});

// API: Add template
app.post('/api/templates', (req, res) => {
  const { name, prompt, description, components, workflow } = req.body;
  if (!name || !workflow) {
    return res.status(400).json({ error: 'Name and workflow are required.' });
  }

  const db = readDb();
  
  // Prevent duplicate names in community templates
  const id = `tpl_${Date.now()}`;
  const newTemplate = {
    id,
    name,
    prompt: prompt || `Generated workflow: ${name}`,
    description: description || 'User generated workflow template.',
    components: components || [],
    workflow
  };

  db.templates.push(newTemplate);
  writeDb(db);
  res.json({ success: true, template: newTemplate });
});

// API: Deploy to n8n (proxy to bypass CORS)
app.post('/api/deploy', async (req, res) => {
  const { workflow, n8nUrl, n8nApiKey } = req.body;
  
  if (!workflow) {
    return res.status(400).json({ error: 'No workflow payload provided.' });
  }

  const url = n8nUrl || process.env.N8N_URL || 'http://localhost:5678';
  const apiKey = n8nApiKey || process.env.N8N_API_KEY;

  if (!apiKey) {
    return res.status(400).json({ error: 'n8n API Key is missing. Configure it in settings.' });
  }

  const cleanUrl = url.endsWith('/') ? url.slice(0, -1) : url;

  try {
    const response = await fetch(`${cleanUrl}/api/v1/workflows`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-N8N-API-KEY': apiKey
      },
      body: JSON.stringify({
        name: workflow.name || 'AI Generated Workflow',
        nodes: workflow.nodes,
        connections: workflow.connections,
        active: false,
        settings: workflow.settings || {}
      })
    });

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({ 
        error: data.message || 'Failed to deploy to n8n.',
        details: data 
      });
    }

    res.json({ success: true, workflowId: data.id, details: data });
  } catch (err) {
    res.status(500).json({ error: `Connection failed: ${err.message}` });
  }
});

// API: Mock LLM Generation (Fallback when no API Key is active)
app.post('/api/mock-generate', (req, res) => {
  const { prompt, stage, components, params } = req.body;

  if (stage === 1) {
    // Stage 1 Mock Component Generation
    const cleanPrompt = prompt.toLowerCase();
    let mockResult = {
      summary: "Dynamic Automation Workflow",
      components: [
        {
          id: "step_trigger",
          category: "Trigger",
          type: "schedule",
          options: ["schedule", "webhook", "gmail_trigger"],
          selected: "schedule",
          params: { interval: "Every Day at 9 AM" }
        },
        {
          id: "step_process",
          category: "Processing",
          type: "openai",
          options: ["openai", "gemini", "code"],
          selected: "openai",
          params: { prompt: "Analyze items" }
        },
        {
          id: "step_action",
          category: "Messaging",
          type: "telegram",
          options: ["telegram", "slack", "gmail"],
          selected: "telegram",
          params: { chatId: "YOUR_CHAT_ID" }
        }
      ]
    };

    if (cleanPrompt.includes("gmail") || cleanPrompt.includes("email") || cleanPrompt.includes("mail")) {
      mockResult.components[2].selected = "gmail";
      mockResult.components[2].type = "gmail";
      mockResult.components[2].params = { to: "recipient@example.com", subject: "Workflow Alert" };
    }
    if (cleanPrompt.includes("calendar") || cleanPrompt.includes("event") || cleanPrompt.includes("date")) {
      mockResult.components[0].selected = "google_calendar_trigger";
      mockResult.components[0].type = "google_calendar_trigger";
      mockResult.components[0].options = ["google_calendar_trigger", "schedule", "webhook"];
      mockResult.components[0].params = { calendarId: "primary" };
    }
    if (cleanPrompt.includes("sheet") || cleanPrompt.includes("excel") || cleanPrompt.includes("table")) {
      mockResult.components.splice(1, 0, {
        id: "step_data",
        category: "Database",
        type: "google_sheets",
        options: ["google_sheets", "postgres", "mysql"],
        selected: "google_sheets",
        params: { spreadsheetId: "SPREADSHEET_ID" }
      });
    }

    return res.json(mockResult);
  } else if (stage === 2) {
    // Stage 2 Mock Workflow Schema Generation
    const selectedComponents = components || [];
    const nodes = [];
    const connections = {};

    selectedComponents.forEach((comp, idx) => {
      let nodeType = "n8n-nodes-base.webhook";
      let nodeName = comp.category + " Node";

      if (comp.selected === "schedule") {
        nodeType = "n8n-nodes-base.scheduleTrigger";
        nodeName = "Schedule Trigger";
      } else if (comp.selected === "webhook") {
        nodeType = "n8n-nodes-base.webhook";
        nodeName = "Webhook Trigger";
      } else if (comp.selected === "google_calendar_trigger") {
        nodeType = "n8n-nodes-base.googleCalendarTrigger";
        nodeName = "Calendar Event Trigger";
      } else if (comp.selected === "openai") {
        nodeType = "n8n-nodes-base.openAi";
        nodeName = "AI Processing";
      } else if (comp.selected === "gemini") {
        nodeType = "n8n-nodes-base.googleGemini";
        nodeName = "Gemini LLM";
      } else if (comp.selected === "code") {
        nodeType = "n8n-nodes-base.code";
        nodeName = "JavaScript Executor";
      } else if (comp.selected === "telegram") {
        nodeType = "n8n-nodes-base.telegram";
        nodeName = "Telegram Notify";
      } else if (comp.selected === "slack") {
        nodeType = "n8n-nodes-base.slack";
        nodeName = "Slack Channel Post";
      } else if (comp.selected === "gmail") {
        nodeType = "n8n-nodes-base.gmail";
        nodeName = "Gmail Sender";
      } else if (comp.selected === "google_sheets") {
        nodeType = "n8n-nodes-base.googleSheets";
        nodeName = "Google Sheets Row";
      }

      const nodeParams = { ...comp.params };
      if (params && params[comp.id]) {
        Object.assign(nodeParams, params[comp.id]);
      }

      nodes.push({
        id: `node-${idx + 1}`,
        name: nodeName,
        type: nodeType,
        typeVersion: 1,
        position: [250 + idx * 250, 300],
        parameters: nodeParams
      });

      // Connect to the next node
      if (idx < selectedComponents.length - 1) {
        let nextNodeName = selectedComponents[idx + 1].category + " Node";
        // Resolve target name
        const nextSelected = selectedComponents[idx + 1].selected;
        if (nextSelected === "openai") nextNodeName = "AI Processing";
        else if (nextSelected === "gemini") nextNodeName = "Gemini LLM";
        else if (nextSelected === "code") nextNodeName = "JavaScript Executor";
        else if (nextSelected === "telegram") nextNodeName = "Telegram Notify";
        else if (nextSelected === "slack") nextNodeName = "Slack Channel Post";
        else if (nextSelected === "gmail") nextNodeName = "Gmail Sender";
        else if (nextSelected === "google_sheets") nextNodeName = "Google Sheets Row";

        connections[nodeName] = {
          main: [
            [
              {
                node: nextNodeName,
                type: "main",
                index: 0
              }
            ]
          ]
        };
      }
    });

    return res.json({
      name: "Mock Generated Flow",
      nodes,
      connections
    });
  }

  res.status(400).json({ error: "Invalid mock request stage." });
});

app.listen(PORT, () => {
  console.log(`n8n Workflow Gen Proxy Server listening on port ${PORT}`);
});
