from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer


class SentimentService:

    def __init__(self):
        self.analyzer = SentimentIntensityAnalyzer()

    def analyze_sentiment(self, text):

        if not isinstance(text, str) or not text.strip():
            raise ValueError("Text cannot be empty.")

        scores = self.analyzer.polarity_scores(text)
        compound = scores["compound"]

        if compound >= 0.05:
            sentiment = "Positive"
        elif compound <= -0.05:
            sentiment = "Negative"
        else:
            sentiment = "Neutral"

        return {
            "text": text,
            "sentiment": sentiment,
            "scores": {
                "positive": round(scores["pos"], 4),
                "negative": round(scores["neg"], 4),
                "neutral": round(scores["neu"], 4),
                "compound": round(compound, 4)
            }
        }


sentiment_service = SentimentService()
sentiment_service = SentimentService()
sentiment_service = SentimentService()