import { STAGE_1_SYSTEM_PROMPT, STAGE_2_SYSTEM_PROMPT } from './templates';

export interface LLMConfig {
  provider: 'ollama' | 'gemini' | 'openai' | 'mock';
  apiKey?: string;
  url?: string;
  model?: string;
}

export class LLMService {
  private config: LLMConfig;

  constructor(config: LLMConfig) {
    this.config = config;
  }

  // Stage 1: Call LLM to detect abstract components
  async identifyComponents(prompt: string): Promise<any> {
    if (this.config.provider === 'mock') {
      return this.callMockGenerator(prompt, 1);
    }

    const systemPrompt = STAGE_1_SYSTEM_PROMPT;
    const userPrompt = `User Prompt: "${prompt}"\n\nIdentify the workflow steps and output strict JSON matching the instructions.`;

    try {
      const text = await this.queryLLM(systemPrompt, userPrompt);
      const json = this.cleanAndParseJSON(text);
      return json;
    } catch (err) {
      console.warn("LLM generation failed, falling back to mock pipeline:", err);
      return this.callMockGenerator(prompt, 1);
    }
  }

  // Stage 2: Call LLM to generate n8n JSON schema
  async generateWorkflowSchema(prompt: string, components: any[], variableOverrides: Record<string, any> = {}): Promise<any> {
    if (this.config.provider === 'mock') {
      return this.callMockGenerator(prompt, 2, components, variableOverrides);
    }

    const systemPrompt = STAGE_2_SYSTEM_PROMPT;
    const userPrompt = `
Generate the n8n JSON workflow schema for the user's idea: "${prompt}".
The selected components and properties sequence:
${JSON.stringify(components, null, 2)}

User Variable/Param Overrides (override the default parameters with these values):
${JSON.stringify(variableOverrides, null, 2)}

Provide strict n8n workflow JSON structure. Ensure nodes are connected and position coordinates are correctly offset horizontally.
`;

    try {
      const text = await this.queryLLM(systemPrompt, userPrompt);
      const json = this.cleanAndParseJSON(text);
      return json;
    } catch (err) {
      console.warn("LLM generation failed, falling back to mock schema:", err);
      return this.callMockGenerator(prompt, 2, components, variableOverrides);
    }
  }

  // Stage 3: Call LLM to modify/refine existing workflow
  async refineWorkflowSchema(prompt: string, currentWorkflow: any, modificationRequest: string): Promise<any> {
    if (this.config.provider === 'mock') {
      // Simulate refinement by adding a mock code node or modifying the name
      const refined = JSON.parse(JSON.stringify(currentWorkflow));
      refined.name = `${refined.name} (Refined)`;
      
      // Add a simple filter node if requested
      if (modificationRequest.toLowerCase().includes('filter') || modificationRequest.toLowerCase().includes('if')) {
        const lastIdx = refined.nodes.length;
        const lastNode = refined.nodes[lastIdx - 1];
        
        const filterNode = {
          id: `node-${lastIdx + 1}`,
          name: "Refinement Filter",
          type: "n8n-nodes-base.if",
          typeVersion: 1,
          position: [lastNode.position[0], lastNode.position[1] + 100],
          parameters: { conditions: { boolean: [{ value1: "={{ $json.item }}", value2: true }] } }
        };
        refined.nodes.push(filterNode);
      }
      return refined;
    }

    const systemPrompt = `
You are the n8n Workflow Refinement Agent.
You will receive an existing n8n JSON workflow and a request to modify it (e.g., add filters, change parameters, insert logic).
Modify the JSON and output the updated, syntactically-correct n8n workflow JSON.
`;

    const userPrompt = `
Original Prompt Idea: "${prompt}"
Current n8n Workflow JSON:
${JSON.stringify(currentWorkflow, null, 2)}

Refinement Request: "${modificationRequest}"

Return only the updated JSON object. Ensure nodes remain fully connected.
`;

    try {
      const text = await this.queryLLM(systemPrompt, userPrompt);
      return this.cleanAndParseJSON(text);
    } catch (err) {
      console.warn("LLM refinement failed, returning current workflow:", err);
      return currentWorkflow;
    }
  }

  // Proxy to mock API backend
  private async callMockGenerator(prompt: string, stage: number, components?: any[], params?: any): Promise<any> {
    const response = await fetch('/api/mock-generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, stage, components, params })
    });
    if (!response.ok) throw new Error("Mock generation endpoint failed.");
    return await response.json();
  }

  // Abstract query parser to call Ollama/Gemini/OpenAI
  private async queryLLM(systemPrompt: string, userPrompt: string): Promise<string> {
    const provider = this.config.provider;

    if (provider === 'ollama') {
      const url = this.config.url || 'http://localhost:11434';
      const model = this.config.model || 'qwen2.5-coder:7b';
      
      const response = await fetch(`${url}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
          ],
          stream: false,
          options: { temperature: 0.1 }
        })
      });

      if (!response.ok) throw new Error("Ollama connection failed.");
      const data = await response.json();
      return data.message?.content || '';
    }

    if (provider === 'gemini') {
      const apiKey = this.config.apiKey;
      if (!apiKey) throw new Error("Gemini API key is not configured.");

      const model = this.config.model || 'gemini-1.5-flash';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }]
            }
          ],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: "application/json"
          }
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`Gemini API Error: ${errorData.error?.message || response.statusText}`);
      }
      
      const data = await response.json();
      return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    }

    if (provider === 'openai') {
      const apiKey = this.config.apiKey;
      if (!apiKey) throw new Error("OpenAI API key is not configured.");

      const model = this.config.model || 'gpt-4o-mini';
      const url = 'https://api.openai.com/v1/chat/completions';

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
          ],
          temperature: 0.1,
          response_format: { type: "json_object" }
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`OpenAI API Error: ${errorData.error?.message || response.statusText}`);
      }

      const data = await response.json();
      return data.choices?.[0]?.message?.content || '';
    }

    throw new Error(`Unsupported LLM provider: ${provider}`);
  }

  // Parse string and filter out markdown backticks if returned
  private cleanAndParseJSON(text: string): any {
    let cleaned = text.trim();
    if (cleaned.startsWith('```')) {
      cleaned = cleaned.replace(/^```[a-zA-Z]*/, '').replace(/```$/, '').trim();
    }
    return JSON.parse(cleaned);
  }
}
