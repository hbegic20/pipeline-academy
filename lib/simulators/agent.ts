import type { RunEvent } from "../types";

/** The pieces of the support bot a player can add, with the TypeScript each one writes. */
export const AGENT_STEPS = {
  connect: { name: "Connect to the MCP server", code: 'const mcp = new Client({ name: "shop-bot", version: "1.0.0" });\nawait mcp.connect(new StdioClientTransport({ command: "node", args: ["orders-server.js"] }));' },
  list: { name: "List the server’s tools", code: "const { tools } = await mcp.listTools();" },
  ask: { name: "Ask Claude", code: "" }, // depends on whether tools were listed, see askCode
  call: { name: "Run the tool through MCP", code: 'const use = res.content.find((b) => b.type === "tool_use");\nconst out = await mcp.callTool({ name: use.name, arguments: use.input });' },
  reply: { name: "Send the tool result back", code: 'messages.push(\n  { role: "assistant", content: res.content },\n  { role: "user", content: [{ type: "tool_result", tool_use_id: use.id, content: out.content }] },\n);\nres = await claude.messages.create({ ...request, messages });' },
  show: { name: "Show the answer", code: 'chat.reply(res.content.find((b) => b.type === "text")?.text);' },
} as const;
export type AgentStep = keyof typeof AGENT_STEPS;
export const ALL_AGENT_STEPS = Object.keys(AGENT_STEPS) as AgentStep[];

function askCode(withTools: boolean): string {
  const tools = withTools ? ",\n  tools: tools.map((t) => ({ name: t.name, description: t.description, input_schema: t.inputSchema }))," : ",";
  return `const request = {\n  model: "claude-opus-5",\n  max_tokens: 16000${tools}\n};\nlet res = await claude.messages.create({ ...request, messages });`;
}

function stepCode(steps: AgentStep[], i: number): string {
  const s = steps[i];
  return s === "ask" ? askCode(steps.slice(0, i).includes("list")) : AGENT_STEPS[s].code;
}

export function agentCode(steps: AgentStep[]): string {
  const head = '// support-bot.ts\nimport Anthropic from "@anthropic-ai/sdk";\nimport { Client } from "@modelcontextprotocol/sdk/client/index.js";\nimport { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";\n\nconst claude = new Anthropic();\nconst messages: Anthropic.MessageParam[] = [{ role: "user", content: "Where is my order #1042?" }];\n';
  return head + steps.map((_, i) => "\n" + stepCode(steps, i)).join("\n");
}

const ANSWER = "Your order #1042 has shipped with DHL and should arrive on Thursday, 19 December.";
const SORRY = "I’m sorry, I don’t have access to order information. Please check your confirmation email.";
const DURATION: Record<AgentStep, number> = { connect: 0.1, list: 0.1, ask: 1.6, call: 0.2, reply: 1.4, show: 0.1 };

/**
 * The rules engine for the LLM + MCP lesson. The outcome is decided here, never by AI:
 * the model only sees tools it is offered, your app runs the tools, every tool_use needs a tool_result,
 * and the API is stateless, so the conversation is sent again in full.
 */
export function simulateAgent(steps: AgentStep[]): RunEvent[] {
  let clock = 0;
  const t = () => `${clock.toFixed(1)}s`;
  const ev: RunEvent[] = [
    { node: "user", title: "Customer asks", ok: 1, t: t(), log: 'Customer: "Where is my order #1042?"', why: "A customer types into the support chat on your shop." },
    { node: "app", title: "Your app receives it", ok: 1, t: t(), log: "POST /api/chat  { message: \"Where is my order #1042?\" }", why: "Your server owns the conversation. Claude and the MCP server only see what your app sends them." },
  ];
  let connected = false, listed = false;
  let state: "none" | "text" | "tool_use" | "result" | "answer" = "none";
  const noResponse = { ok: 0 as const, log: "TypeError: Cannot read properties of undefined (reading 'content')", why: "There is no response from Claude yet. Add “Ask Claude” before this step." };

  for (let i = 0; i < steps.length; i++) {
    const s = steps[i];
    clock += DURATION[s];
    const e: RunEvent = { node: "app", title: AGENT_STEPS[s].name, ok: 1, t: t(), log: "", why: "", code: stepCode(steps, i) };

    if (s === "connect") {
      connected = true;
      Object.assign(e, { node: "mcp", log: "→ initialize { protocolVersion, clientInfo: shop-bot }\n← orders-server 1.2.0 · capabilities: { tools }\n→ notifications/initialized\n✓ Connected over stdio", why: "The MCP client and server shake hands: they agree on a protocol version and the server says what it offers (tools, resources, prompts)." });
    } else if (s === "list") {
      if (!connected) Object.assign(e, { node: "mcp", ok: 0, log: "McpError: Not connected", why: "The client has no open connection to the server yet. Add “Connect to the MCP server” first." });
      else { listed = true; Object.assign(e, { node: "mcp", log: '→ tools/list\n← get_order_status(order_id: string)\n  "Shipping status of one order."', why: "Each tool has a name, a description written for the model and a JSON Schema for its inputs. Claude decides whether to use a tool from this description alone." }); }
    } else if (s === "ask") {
      if (listed) {
        state = "tool_use";
        Object.assign(e, { node: "model", log: 'POST /v1/messages  (1 message, 1 tool)\n← stop_reason: "tool_use"\n  tool_use get_order_status { "order_id": "1042" }', why: "Claude can’t reach your database. It read the tool description and replied with a request for your app to run the tool. stop_reason tool_use means it is your app’s turn." });
      } else {
        state = "text";
        Object.assign(e, { node: "model", ok: 2, log: `POST /v1/messages  (1 message, 0 tools)\n← stop_reason: "end_turn"\n  "${SORRY}"`, why: connected ? "You connected to the server but never listed its tools, so the request offered Claude none. It can only use what it is given." : "An LLM only knows its training data and what is in the request. Nothing in the request mentions order #1042, so it can’t answer. Offer it a tool." });
      }
    } else if (s === "call") {
      if (state === "none") Object.assign(e, { node: "mcp", ...noResponse });
      else if (state !== "tool_use") Object.assign(e, { node: "mcp", ok: 0, log: "TypeError: Cannot read properties of undefined (reading 'name')", why: "Claude answered in plain text and never asked for a tool, so there is nothing to run. It needs to be offered the tools first." });
      else if (!connected) Object.assign(e, { node: "mcp", ok: 0, log: "McpError: Not connected", why: "Claude asked for the tool, but your app has no connection to the server that runs it." });
      else {
        state = "result";
        Object.assign(e, { node: "mcp", log: '→ tools/call get_order_status { order_id: "1042" }', why: "Your app runs the tool, not Claude. The MCP client forwards the call to the server." });
        ev.push(e);
        clock += 0.1;
        ev.push({ node: "db", title: "Server queries the orders DB", ok: 1, t: t(), log: "SELECT status, carrier, eta FROM orders WHERE id = 1042\n✓ shipped · DHL · arrives Thu 19 Dec", why: "The MCP server does the real work and returns a short text result. Claude never touches the database." });
        continue;
      }
    } else if (s === "reply") {
      if (state === "none") Object.assign(e, { node: "model", ...noResponse });
      else if (state === "text") Object.assign(e, { node: "model", ok: 0, log: "TypeError: Cannot read properties of undefined (reading 'id')", why: "Claude never asked for a tool, so there is no tool_use id to answer." });
      else if (state === "tool_use") Object.assign(e, { node: "model", ok: 0, log: "400 invalid_request_error: messages.2: `tool_use` ids were found\nwithout `tool_result` blocks immediately after: toolu_01A9", why: "Every tool_use must be answered by a tool_result with the same id in the next message. Run the tool before you send its result back." });
      else {
        state = "answer";
        Object.assign(e, { node: "model", log: `POST /v1/messages  (3 messages: question, tool_use, tool_result)\n← stop_reason: "end_turn"\n  "${ANSWER}"`, why: "The API is stateless, so your app sends the whole conversation again: the question, Claude’s tool request and the result. Now Claude can write a real answer." });
      }
    } else if (s === "show") {
      if (state === "none") Object.assign(e, { node: "user", ...noResponse });
      else if (state === "tool_use" || state === "result") Object.assign(e, { node: "user", ok: 0, log: "chat.reply(undefined)\nError: reply text is required", why: "The last response stopped with stop_reason tool_use. It holds a tool request, not text. Run the tool and send the result back to get an answer." });
      else if (state === "text") Object.assign(e, { node: "user", ok: 2, log: `Bot: "${SORRY}"`, why: "Nothing crashed, but the customer got a polite dead end." });
      else Object.assign(e, { node: "user", log: `✓ Bot: "${ANSWER}"`, why: "A real answer from real data. Claude wrote it; your app and the MCP server fetched the facts." });
    }
    ev.push(e);
    if (e.ok === 0) return ev;
  }
  if (!steps.includes("show")) ev.push({ node: "app", title: "Warning", ok: 2, t: t(), log: "⚠ Nothing was sent back to the customer.", why: "Your app has a response but never shows it in the chat." });
  return ev;
}
