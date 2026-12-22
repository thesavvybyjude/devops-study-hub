---
module: ai-agents
title: AI Stage 11: AI Agents (Tools, Loops, Memory, MCP, Guardrails, Evaluation)
length: 115
hook_style: problem-first
character: Halima
---

**Topic tag:** MODULE 60 / AI-AGENTS

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Try one good model call first. | WORKFLOWS VERSUS AGENT | The Single call node lights up | diagram: Workflows versus agents, and when to use which | 5 |
| 2 | You describe each tool with a name, description and schema. | TOOL USE AND FUNCTION  | The Describe tools node lights up | diagram: Tool use and function calling | 5 |
| 3 | The model proposes the next action. | THE AGENT LOOP: THINK, | The Model call node lights up | diagram: The agent loop: think, act, observe, stop | 5 |
| 4 | Give each tool one clear job and a clear description. | DESIGNING TOOLS THE MO | The Name and describe node lights up | diagram: Designing tools the model can use (the agent-computer interface) | 5 |
| 5 | Drop bulky tool output once it has been used. | MEMORY, STATE AND CONT | The Trim old tool output node lights up | diagram: Memory, state and context management | 5 |
| 6 | The host app runs one client per server. | THE MODEL CONTEXT PROT | The Host app node lights up | diagram: The Model Context Protocol (MCP) | 5 |
| 7 | A lead model splits the task. | MULTI-STEP PATTERNS AN | The Orchestrator plans node lights up | diagram: Multi-step patterns and multi-agent systems | 5 |
| 8 | Every tool request goes through code-enforced rules. | GUARDRAILS, PERMISSION | The Tool request node lights up | diagram: Guardrails, permissions, approvals and injection defence | 5 |
| 9 | Build tasks with checkable success conditions, including attacks. | EVALUATING AND OBSERVI | The Task suite node lights up | diagram: Evaluating and observing agents | 5 |
| 10 | Context is a budget, so keep only high-signal tokens. | CONTEXT ENGINEERING: S | The Curate the prefix node lights up | diagram: Context engineering: spend the attention budget on purpose | 5 |
| 11 | Extraction is a filter, not a summary. | LONG-TERM MEMORY THAT  | The Extract what matters node lights up | diagram: Long-term memory that learns: extract, consolidate, retrieve | 5 |
| 12 | Coordination cost grows faster than the number of agents. | WHEN MORE AGENTS HELP  | The Try one agent first node lights up | diagram: When more agents help and when they cost more | 5 |
| 13 | A visible plan survives a context reset. | AGENT HARNESS HABITS:  | The Write the plan node lights up | diagram: Agent harness habits: a visible plan, files instead of prompts, and isolated sub-tasks | 5 |
| 14 | ReAct alternates thinking, acting and observing. | REASONING AND SELF-COR | The Plan the steps node lights up | diagram: Reasoning and self-correction patterns: chain of thought, ReAct, tree search, plan-and-execute and Reflexion | 5 |
| 15 | A handoff moves control and an agent-as-tool keeps it. | HANDOFFS, AGENTS AS TO | The Triage the request node lights up | diagram: Handoffs, agents as tools and agent-to-agent protocols | 5 |
| 16 | Every session starts with no memory, so state lives in files. | LONG-RUNNING AGENTS AN | The Initializer lists features node lights up | diagram: Long-running agents and harness engineering | 5 |
| 17 | Risk grows from reads to writes to computer use to payments. | ACTION TYPES, COMPUTER | The Classify the action node lights up | diagram: Action types, computer use and routing models by cost | 5 |
| 18 | More agency means less predictability. | FIVE LEVELS OF AGENCY, | The Pick the lowest level that works node lights up | diagram: Five levels of agency, six building blocks and three kinds of memory | 5 |
| 19 | Each conversation has its own saved history. | DURABLE SESSIONS AND T | The User message node lights up | diagram: Durable sessions and testing agents without spending tokens | 5 |
| 20 | A supervisor chooses which specialist works next. | THE SUPERVISOR PATTERN | The Question node lights up | diagram: The supervisor pattern: one coordinator, many specialists | 5 |
| 21 | Keep the latest messages word for word. | CONVERSATION MEMORY: A | The New message node lights up | diagram: Conversation memory: a recent window plus a rolling summary | 5 |

**Payoff line:** YOU CAN EXPLAIN IT, THEN YOU CAN FIX IT
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** From the Digital Study Hub: AI Stage 11: AI Agents (Tools, Loops, Memory, MCP, Guardrails, Evaluation).
**On-screen terms:** workflows versus agents, and when to use which, tool use and function calling, the agent loop: think, act, observe, stop, designing tools the model can use (the agent-computer interface), memory, state and context management, the model context protocol (mcp)
**Motion notes:**
- Each beat reuses the matching motion diagram from the module.
