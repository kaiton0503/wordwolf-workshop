# はじめる前に：開発環境を作ろう

JAWS-UG金沢 #113 ワークショップの、**開始前の準備**です。受付のあいだに進めておくと、AWS入門がスムーズです。
わからないところは、そのままにして大丈夫です。AWS入門の中でも同じ手順を一緒にやります。

必要なもの：PC（ブラウザが使えれば OK）、AWS アカウント、LINE Developers アカウント

## 1. 開発環境を作る（5分）

ブラウザで使える VS Code（code-server）を、自分の AWS の中に作ります。手元の PC には何も入れません。

同じ AWS アカウントを共用する場合は、CloudShell で次のコマンドを実行してから開発環境を作ります。`team01` は参加者やチームごとに異なる値に置き換えてください（半角英数字とハイフンで1〜33文字）。

```bash
export WORDWOLF_SUFFIX=team01
```

新しい CloudShell で `deploy.sh` を実行するときや、code-server のターミナルでアプリをデプロイするときも、同じサフィックスを設定します。

1. [AWS マネジメントコンソール](https://console.aws.amazon.com/)にログインする（**AdministratorAccess** の権限があるユーザー）
2. 右上のリージョンを **アジアパシフィック（東京）** にする
3. 画面上部の **CloudShell** のアイコン（`>_`）を押す
4. 開いた CloudShell に、次の3行を貼り付けて実行する

   ```bash
   git clone https://github.com/kaiton0503/wordwolf-workshop.git
   cd wordwolf-workshop/setup
   ./deploy.sh
   ```

5. code-server のパスワードを決めて入力する（**英数字8文字以上**。あとで使うので忘れずに）
6. 3〜5分待つと、最後にこう表示されます

   ```text
   [INFO] code-server の URL: http://xx.xx.xx.xx:8080
   ```

7. その URL をブラウザの新しいタブで開き、パスワードでログインする
   - 「このサイトにアクセスできません」と出たら、まだ準備中です。1〜2分待って再読み込みしてください

## 2. Bedrock で Claude Haiku 4.5 を使えるようにする（3分）

Anthropic のモデルは、アカウントで初めて使う前に、利用目的（ユースケース）の入力が必要です（アカウントごとに1回）。開発環境ができるのを待つあいだに進めましょう。

1. マネジメントコンソールで **Amazon Bedrock** を開く（リージョンは東京のまま）
2. 左のメニュー →「モデルカタログ」→ **Claude Haiku 4.5** を選び、プレイグラウンドで開く
3. ユースケースの入力を求められたら、入力して送信する（Web サイトの欄は、GitHub のプロフィールなどでも大丈夫です）
4. プレイグラウンドで「こんにちは」と送り、返事が来れば OK

入力を求められなければ、すでに済んでいます。

## 3. LINE の Messaging API チャネルを作る（10分・まだの人だけ）

LINE API入門で使います。時間があれば進めておいてください（入門の中でもフォローします）。

1. [Messaging APIを始めよう](https://developers.line.biz/ja/docs/messaging-api/getting-started/) から、LINE 公式アカウントを作る
2. [LINE Official Account Manager](https://manager.line.biz/) で、作ったアカウントの「設定」→「Messaging API」→「Messaging APIを利用する」。プロバイダーを選ぶ（なければ新しく作る）
3. LINE Official Account Manager の「応答設定」で、**応答メッセージをオフ**、**Webhook をオン**にする
4. [LINE Developers コンソール](https://developers.line.biz/console/) で作ったチャネルを開き、2つの鍵がどこにあるか確かめておく
   - **チャネルシークレット**：「チャネル基本設定」タブ
   - **チャネルアクセストークン（長期）**：「Messaging API設定」タブのいちばん下で「発行」

2つの鍵は、画面に映さない・人に見せないでください。

## うまくいかないとき

| 症状 | 対処 |
|---|---|
| CloudShell のアイコンが見つからない | 画面上部の検索窓で「CloudShell」と検索する |
| `./deploy.sh` で「AWS にログインできていません」 | CloudShell を閉じて、開き直す |
| `./deploy.sh` が `CREATE_FAILED` などで止まる | 運営に声をかけてください。権限が足りない（AdministratorAccess がない）ことが多いです |
| URL を閉じてしまった | CloudShell で `cd ~/wordwolf-workshop/setup && ./deploy.sh outputs` |
| パスワードを忘れた | CloudShell で `./deploy.sh delete` で消してから、もう一度 `./deploy.sh` |

## 使い終わったら

ワークショップの最後に、作ったものを消します（手順は当日ご案内します）。開発環境の EC2 は、起動している間ずっと料金がかかります。

```bash
# CloudShell で
cd ~/wordwolf-workshop/setup
./deploy.sh delete
```

---

このフォルダのテンプレートは [Miura55/ec2-code-server](https://github.com/Miura55/ec2-code-server)（MIT License, Copyright (c) 2025 Koki Miura）を元に、このワークショップ用に調整したものです（Node.js 24、最新の Amazon Linux 2023、SSH なし）。
