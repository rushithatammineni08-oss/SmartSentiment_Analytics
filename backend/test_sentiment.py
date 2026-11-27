from backend.services.sentiment_service import sentiment_service

print("SMART SENTIMENT ANALYTICS - TEST")
print("=" * 50)

test_sentences = [
    "I absolutely love this product! It is amazing.",
    "This is the worst experience. I hate it.",
    "The product arrived today.",
    "The service is excellent and the staff are very helpful."
]

for sentence in test_sentences:
    result = sentiment_service.analyze_sentiment(sentence)

    print("\nText:", result["text"])
    print("Sentiment:", result["sentiment"])
    print("Scores:", result["scores"])
    print("-" * 50)

print("\nSentiment testing completed!")
