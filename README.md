# セルフワードウルフ LINE Bot（ワークショップ用）

JAWS-UG金沢 #113「LINE開発＆AWS入門 AIもあるよ！」（2026-12-12）のワークショップで作る、**一人で遊べるワードウルフ**の LINE Bot です。
あなたと AI のキャラクター3人（アキ・ハル・ナツ）の4人で遊びます。

```
LINE ──▶ AWS Lambda（Hono）──── Amazon DynamoDB（ゲームの状態）
              │
              ▼
         Amazon Bedrock AgentCore Runtime（Strands Agents）
              │  お題・CPU の発言・CPU の投票を作る
              ▼
         Amazon Bedrock（Claude Haiku 4.5）
```

ワークショップ本編の手順（Qiita 記事）：**https://qiita.com/kaiton-ton/items/5c1d6f1035cb884da43b**

> **当日、開始前に：** [はじめる前に：開発環境を作ろう（`setup/`）](./setup/) の手順を進めておいてください（開発環境・Bedrock・LINE チャネルの準備）。
>
> **入門編のコマンド集：** [AWS入門・LINE API入門のコマンド（`01-echo/`）](./01-echo/)。スライドに出てくるコマンドを、ここからコピーできます。

## フォルダ

| フォルダ | 中身 | 使う場面 |
|---|---|---|
| `setup/` | 開発環境（EC2 ＋ code-server）を作るテンプレートとスクリプト | 最初に1回 |
| `01-echo/` | Hello エージェント ＋ オウム返しの LINE Bot | AWS入門・LINE API入門 |
| `02-workshop/` | ワードウルフ。STEP 3〜5 が穴埋め（`TODO(STEP◯)`） | ワークショップ本編 |
| `03-complete/` | ワードウルフの完成版 | 答え合わせ・遅れたときの合流先 |

`01` → `02` → `03` は、それぞれ独立したプロジェクトです。同じサフィックスでフォルダを移動して `npx cdk deploy` すると、**同じ AWS スタックが、そのフォルダの中身で更新されます**。前のフォルダで書き換えたコードは、そのまま残ります。

`02-workshop/` は、穴が空いたままでも最後まで遊べます（AI の代わりに、固定のお題・ヒントの発言・ランダム投票が使われます）。STEP を埋めるたびに、その部分が AI に変わります。

## 同じ AWS アカウントを共用する場合

参加者やチームごとに、重複しないサフィックス（半角英数字とハイフンで1〜33文字）を決めます。CloudShell と code-server の両方で、コマンドを実行するターミナルを開くたびに同じ値を設定してください。

```bash
export WORDWOLF_SUFFIX=team01  # team01 を自分のサフィックスに置き換える
```

この例では開発環境が `wordwolf-dev-env-team01`、アプリのスタックが `WordwolfStackteam01`、AgentCore Runtime が `wordwolf_agent_team01` になります。デプロイ、状態や出力の確認、後片付けまで同じ値を使います。`cdk bootstrap` はアカウント・リージョンで共用します。

以前から `-c suffix=...` でデプロイしていた場合は、同じ値を使って更新すると AgentCore Runtime が置き換わります。ARN を直接使う場合は、更新後の `AgentRuntimeArn` を使ってください。

## 必要なもの

- **AWS アカウント**：AdministratorAccess の権限があるユーザー（またはロール）で、マネジメントコンソールにログインできること。リージョンは東京（`ap-northeast-1`）を使います
- **LINE Developers アカウント**：LINE アカウント、またはメールアドレスで作れます
- **ブラウザ**（Chrome など）

開発は、AWS の上に作る **ブラウザで使える VS Code（code-server）** で行います。手元の PC に Node.js や AWS CLI を入れる必要はありません（Windows でも Mac でも同じ手順です）。

## 事前準備

### Bedrock で Claude Haiku 4.5 を使えるようにする（アカウントごとに1回）

Anthropic のモデル（Claude Haiku 4.5 を含む）は、アカウントで初めて使う前に、**利用目的（ユースケース）の入力**が必要です。

1. マネジメントコンソールで **Amazon Bedrock** を開く（リージョンは東京）
2. 左のメニュー →「モデルカタログ」→ **Claude Haiku 4.5** を選び、プレイグラウンドで開く
3. ユースケースの入力を求められたら、入力して送信する（Web サイトの欄には、GitHub のプロフィールなどでも大丈夫です）
4. プレイグラウンドで「こんにちは」と送り、返事が来れば OK

すでにこのアカウント（または組織の管理アカウント）で Anthropic のモデルを使ったことがあれば、入力は求められません。

### LINE の Messaging API チャネルを作る

Messaging API のチャネルは、**LINE 公式アカウントを作ってから、Messaging API を有効にする**ことで作ります（LINE Developers コンソールから直接は作れません）。詳しくは [Messaging APIを始めよう（LINE Developers）](https://developers.line.biz/ja/docs/messaging-api/getting-started/) を見てください。

1. [LINE 公式アカウントの作成ページ](https://developers.line.biz/ja/docs/messaging-api/getting-started/)から、LINE 公式アカウントを作る
2. [LINE Official Account Manager](https://manager.line.biz/) で作ったアカウントを開き、「設定」→「Messaging API」→「Messaging APIを利用する」。プロバイダーを選ぶ（なければ新しく作る）
3. LINE Official Account Manager の「応答設定」で、**応答メッセージをオフ**、**Webhook をオン**にする
4. [LINE Developers コンソール](https://developers.line.biz/console/)で、作ったチャネルを開き、次の2つを控える（LINE API入門で `.env` に書きます）
   - **チャネルシークレット**：「チャネル基本設定」タブ
   - **チャネルアクセストークン（長期）**：「Messaging API設定」タブのいちばん下で「発行」

2つの鍵は、画面に映さない・GitHub に載せない・人に見せないでください。

## 開発環境を作る（全員）

1. AWS マネジメントコンソールにログインし、右上のリージョンが **東京** になっていることを確認する
2. 画面上部の **CloudShell** のアイコン（`>_`）を押して、CloudShell を開く
3. CloudShell で、次のコマンドを実行する

   ```bash
   git clone https://github.com/kaiton0503/wordwolf-workshop.git
   cd wordwolf-workshop/setup
   ./deploy.sh
   ```

4. code-server のパスワード（英数字8文字以上）を決めて入力する
5. 3〜5分待つと `code-server の URL: http://xx.xx.xx.xx:8080` が表示されるので、ブラウザの新しいタブで開き、パスワードでログインする（すぐに開けないときは、1〜2分待って再読み込み）

ここから先のコマンドは、すべて **code-server のターミナル**（左上のメニュー →「Terminal」→「New Terminal」）で実行します。

```bash
ls ~                                 # SETUP_DONE があれば、準備完了
aws sts get-caller-identity          # 自分のアカウントが表示されれば OK（ログインは不要）
git clone https://github.com/kaiton0503/wordwolf-workshop.git
```

code-server の左上のメニュー →「File」→「Open Folder...」で `/home/ec2-user/wordwolf-workshop` を開くと、ファイルを編集できます。

## AWS入門：エージェントを AgentCore にデプロイする（`01-echo`）

```bash
cd ~/wordwolf-workshop/01-echo
npm install
npx cdk bootstrap                    # そのアカウント・リージョンで初めて CDK を使うときだけ
npm run build:agent                  # エージェントを agent-dist/ に1ファイルでまとめる
npx cdk deploy
```

まだ `.env` がないので、エージェントだけが作られます。最後に表示される `Outputs` の `AgentRuntimeArn` を使って呼んでみます。

```bash
aws bedrock-agentcore invoke-agent-runtime \
  --agent-runtime-arn "<表示された AgentRuntimeArn>" \
  --runtime-session-id "hello-session-00000000000000000000001" \
  --payload '{"prompt":"こんにちは"}' \
  --cli-binary-format raw-in-base64-out \
  out.json
```

```bash
cat out.json
```

`{"result":"…"}` が表示されれば成功です。

## LINE API入門：オウム返し Bot を動かす（`01-echo`）

1. `.env` を作り、事前準備で控えたチャネルシークレットとチャネルアクセストークンを書く

   ```bash
   cd ~/wordwolf-workshop/01-echo
   cp .env.example .env
   ```

   code-server の左のファイル一覧から `01-echo/.env` を開いて、`=` の後ろに貼ります。

2. `01-echo/src/app.ts` の `TODO(LINE)` の下にある `// await replyText(…)` の行の、先頭の `// ` を消して保存する（送られてきた文を、そのまま返信するようになる）
3. デプロイする（今度は Lambda も作られる）

   ```bash
   npx cdk deploy
   ```

4. 表示された `WebhookUrl` を、LINE Developers コンソールの「Messaging API設定」→「Webhook URL」に登録し、「検証」で「成功」になることを確かめる。「Webhookの利用」をオンにする
5. 「Messaging API設定」の QR コードで友だち追加して話しかけ、同じ文が返ってくれば成功

## ワークショップ本編（`02-workshop`）

```bash
cd ~/wordwolf-workshop/02-workshop
cp ../01-echo/.env .env              # LINE の鍵を持ってくる
npm install
npm run build:agent
npx cdk deploy
```

エージェントは同じ名前のまま、中身がワードウルフに置き換わり、DynamoDB のテーブルが足されます。Webhook URL は変わりません。LINE で「スタート」と送ると遊べます。

埋める場所は次のとおりです。各 STEP の詳しい手順と例は、[Qiita 記事](https://qiita.com/kaiton-ton/items/5c1d6f1035cb884da43b)を見てください。

| STEP | ファイル | 埋めるもの |
|---|---|---|
| 3 | `02-workshop/src/agent/topic.ts` | お題の形（`topicSchema`） |
| 4 | `02-workshop/src/agent/talk.ts` | 発言の形（`speechSchema`）と、3人のキャラクター |
| 4 | `02-workshop/src/app.ts` | `sender`（CPU ごとに名前を出す） |
| 5 | `02-workshop/src/agent/vote.ts` | 投票の形（`voteSchema`） |

code-server の検索（左の虫めがねのアイコン）で `TODO(STEP` を検索しても見つかります。

エージェントのコード（`src/agent/`）を変えたら、**`npm run build:agent` してから** `npx cdk deploy` してください。

### 遅れてしまったら

完成版のフォルダからデプロイすれば、完成版に追いつけます。

```bash
cd ~/wordwolf-workshop/03-complete
cp ../01-echo/.env .env
npm install
npm run build:agent
npx cdk deploy
```

## 遊び方

- 「スタート」と送るとゲーム開始。あなたのお題が届きます
- まずはあなたから、お題の特徴を送ります。4人のうち1人だけ、違うお題を持った「ウルフ」がいます。あなたがウルフかもしれません
- あなたが何か送るたびに、CPU 3人が話します。これを3ラウンド
- 最後にボタンで投票。ウルフに票が集まれば多数派の勝ち、逃げきったらウルフの勝ち（同数ならウルフの勝ち）

## 後片付け

使い終わったら、AWS のリソースを消してください（消さないと、少しずつ料金がかかります。特に開発環境の EC2 は、起動している間ずっと課金されます）。**この順番**で消します。

1. code-server のターミナルで、アプリを消す（最後にデプロイしたフォルダで実行）

   ```bash
   cd ~/wordwolf-workshop/02-workshop     # 03-complete からデプロイした人は 03-complete
   npx cdk destroy
   ```

2. CloudShell で、開発環境（EC2）を消す

   ```bash
   cd ~/wordwolf-workshop/setup
   ./deploy.sh delete
   ```

先に開発環境を消した場合は、CloudFormation のコンソールから自分のアプリのスタック（例 `WordwolfStackteam01`）を削除してください。

`cdk bootstrap` で作られた `CDKToolkit` スタックは、そのアカウント・リージョンで使う人やアプリがなくなったら、S3 バケット（`cdk-` で始まるもの）を空にしてから削除できます。

## よくあるつまずき

| 場面 | 症状 | 対処 |
|---|---|---|
| 開発環境を作る | code-server の URL が開けない | 作ってから3〜5分は準備中。CloudShell で `./deploy.sh outputs` を実行して URL を確かめ、少し待ってから再読み込み |
| 開発環境を作る | code-server のターミナルで `node` が見つからない | 準備がまだ終わっていない（`ls ~` に `SETUP_DONE` がない）。数分待ってから、ターミナルを開き直す |
| AWS入門 | `invoke-agent-runtime` で `Invalid service name in ARN` | `cdk deploy` の `Stack ARN`（`arn:aws:cloudformation:…`）を使っている。`Outputs` の `AgentRuntimeArn`（`arn:aws:bedrock-agentcore:…`）を使う |
| AWS入門・本編 | エージェントが `AccessDeniedException` を返す | 事前準備の「Bedrock で Claude Haiku 4.5 を使えるようにする」が済んでいるか確かめる |
| LINE API入門 | Webhook の「検証」が失敗する | `.env` の鍵の貼り間違い・前後の空白。直して `npx cdk deploy` |
| LINE API入門 | LINE から返事がない | 「Webhookの利用」がオンか、「応答メッセージ」がオフか確かめる |
| 本編 | エージェントのコードを直したのに、動きが変わらない | `npm run build:agent` を忘れている。ビルドしてから `npx cdk deploy` |
| 本編 | LINE から返事がない・AI の返事にならない | Lambda のログを見る：`aws logs tail /aws/lambda/<関数名> --since 10m`（関数名は CloudFormation で自分のアプリのスタックのリソースから確認） |

## 手元の PC で進める場合

code-server を使わずに、手元の PC で進めることもできます。次のものを入れてください。

- Node.js 22 以上（24 推奨）
- AWS CLI v2（`aws login` を使うので、**2.32.0 以降**）
- Git

「開発環境を作る」の代わりに、次を実行します。

```bash
aws login --region ap-northeast-1
aws sts get-caller-identity
git clone https://github.com/kaiton0503/wordwolf-workshop.git
```

- リージョンを東京にするため、`aws` のコマンドには `--region ap-northeast-1` を付けてください（または `aws configure set region ap-northeast-1`）
- 普段 `--profile` を使っている人は、`aws` と `cdk` のコマンドに同じ `--profile <名前>` を付けてください
- このリポジトリのコマンドは bash（Mac・Linux のターミナル）向けです。Windows では、PowerShell ではなく **WSL** で実行するか、code-server の手順をおすすめします

## ファイル構成（`03-complete`）

```
src/
├── app.ts          # LINE の Webhook を受けて、ゲームを進める（Lambda で動く）
├── lambda.ts       # Lambda 用の入り口
├── local.ts        # 手元で動かす用の入り口
├── line/           # 署名検証、返信、ローディング
├── game/           # ゲームのルール（LINE に依存しない）とテスト、DynamoDB への保存
├── ai/             # Lambda 側：エージェントに頼んで、返事の形を確かめる
└── agent/          # AgentCore 側：Strands Agents でお題・発言・投票を作る
infra/              # CDK（エージェント、Lambda、DynamoDB）
```

`setup/` は [Miura55/ec2-code-server](https://github.com/Miura55/ec2-code-server)（MIT License, Copyright (c) 2025 Koki Miura）を元に、このワークショップ用に調整したものです（Node.js 24、最新の Amazon Linux 2023、SSH なし）。
