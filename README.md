# 兴兴麻辣香锅 | Heng Heng Kopitiam Mala

A Singapore kopitiam Mala Xiang Guo order-and-cook browser game with first-person PoV drag-and-drop, digital scale trickery, Wok Hei stir-fry timing, Uncle Muthu's Teh Peng combos, tissue-packet table chope-ing, and Gemini-powered Singlish customer reactions.

## Run Locally
```bash
npm install
npm run build
GEMINI_API_KEY=your_ai_studio_key npm start
```

## Deploy to Google Cloud Run
```bash
gcloud run deploy kopitiam-mala \
  --source . \
  --region asia-southeast1 \
  --allow-unauthenticated \
  --port 8080 \
  --set-env-vars GEMINI_API_KEY=YOUR_AI_STUDIO_API_KEY
```
