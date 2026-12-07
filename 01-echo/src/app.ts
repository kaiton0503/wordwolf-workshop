import { Hono } from "hono";
import { verifySignature } from "./line/signature.js";
import { replyText } from "./line/reply.js";

// 環境変数の読み込み
const channelSecret = process.env.LINE_CHANNEL_SECRET;
if (!channelSecret){
    throw new Error("LINE_CHANNEL_SECRET が設定されていません");
}
const channelAccessToken = process.env.LINE_CHANNEL_ACCESS_TOKEN;
if ( !channelAccessToken ){
    throw new Error("LINE_CHANNEL_ACCESS_TOKEN が設定されていません");
}

export const app = new Hono();

app.post("/webhook", async (c) => {
    const body = await c.req.text();

    // ヘッダーに付加された署名を取得
    const xLineSignature = c.req.header("x-line-signature");

    // 署名を検証（LINE から届いたものか確かめる）
    if( !verifySignature(body, xLineSignature, channelSecret)){
        return c.text("Unauthorized", 401);
    }

    const json_body = JSON.parse(body);
    console.log(JSON.stringify(json_body, null, 2));

    // events を1件ずつ取り出して処理する
    for (const event of json_body.events ){
        // テキストメッセージだけを対象にする
        if ( event.type === "message" && event.message.type === "text" ){
            // TODO(LINE): 送られてきた文（event.message.text）を、そのまま返信する
            //   使うもの：replyText(返信用のトークン, 返す文, channelAccessToken)
            //   返信用のトークンは event.replyToken に入っている
        }
    }

    return c.text("OK", 200);
});
