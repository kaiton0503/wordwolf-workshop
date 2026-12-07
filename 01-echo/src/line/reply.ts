// LINEに送るテキストメッセージの形
export type TextMessage = {
    type: "text";
    text: string;
};

// 複数のメッセージをまとめて返信する（最大5件）
export const replyMessages = async (replyToken: string, messages: TextMessage[], channelAccessToken: string): Promise<void> => {
    const response = await fetch("https://api.line.me/v2/bot/message/reply", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${channelAccessToken}`,
        },
        body: JSON.stringify({ replyToken: replyToken, messages: messages }),
    });

    if( !response.ok ){
        console.error( `error: ${await response.text()}`);
    }
};

// テキストを1件返信する
export const replyText = async (replyToken: string, text: string, channelAccessToken: string): Promise<void> => {
    await replyMessages(replyToken, [{ type: "text", text: text }], channelAccessToken );
};
