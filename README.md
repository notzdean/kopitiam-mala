# 兴兴麻辣香锅 | Heng Heng Kopitiam Mala

A Singapore kopitiam Mala Xiang Guo order-and-cook browser game with first-person PoV drag-and-drop, digital scale trickery, Wok Hei stir-fry timing, Uncle Muthu's Teh Peng combos, and tissue-packet table chope-ing.

## Run Locally
```bash
npm install
npm run dev
```

## Deploy to Google Cloud Run
```bash
gcloud run deploy kopitiam-mala \
  --source . \
  --region asia-southeast1 \
  --allow-unauthenticated \
  --port 8080
```
