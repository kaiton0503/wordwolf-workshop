import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { Agent } from "@strands-agents/sdk";
import { model } from "./model.js";

// Hello エージェント（AWS入門用）。受け取った文に、Strands のエージェントが返事をするだけ

const app = new Hono();

// 死活監視。AgentCore が「生きてる？」と確かめに来る
app.get("/ping", (c) => c.json({ status: "Healthy" }));

// 本体。invoke-agent-runtime の --payload がここに届く
app.post("/invocations", async (c) => {
    const body = await c.req.json();

    // Agent は会話を中に貯めるので、リクエストのたびに作る
    const agent = new Agent({
        model,
        systemPrompt: "あなたは JAWS-UG 金沢のワークショップを手伝う、明るいアシスタントです。短く答えてください。",
        printer: false,
    });
    const result = await agent.invoke(String(body.prompt ?? ""));
    return c.json({ result: result.toString() });
});

serve({ fetch: app.fetch, port: 8080 });
console.log("agent listening on 8080");
