import re
from typing import List

from pydantic import BaseModel, Field

from app.agents.runtime import AgentSpec

TOPICS = {
    "Quality and materials": ("quality", "material", "craftsmanship", "build", "finish", "sturdy", "broke", "cheap"),
    "Delivery and packaging": ("deliver", "arrived", "shipping", "packaging", "dispatch", "late"),
    "Design and looks": ("design", "aesthetic", "look", "beautiful", "clean lines", "colour", "color"),
    "Value for money": ("price", "value", "cost", "expensive", "worth"),
    "Instructions and setup": ("manual", "instruction", "setup", "assembl", "guide"),
    "Comfort and fit": ("comfort", "fit", "size", "ergonomic"),
    "Battery and power": ("battery", "charge", "power"),
    "Customer service": ("support", "customer care", "service", "return"),
    "Availability": ("restock", "wait time", "out of stock"),
}
COMPLAINT_CUES = re.compile(r"\b(but|though|however|nitpick|broke|poor|bad|disappoint\w*|too|not|slow|late)\b", re.I)
SUGGESTION_CUES = re.compile(r"\b(could|should|wish|would be better|please add|needs?)\b", re.I)


class ReviewInsights(BaseModel):
    summary: str = Field(max_length=1500)
    positive_themes: List[str] = Field(max_length=8)
    negative_themes: List[str] = Field(max_length=8)
    common_complaints: List[str] = Field(max_length=8)
    customer_suggestions: List[str] = Field(max_length=8)
    improvement_recommendations: List[str] = Field(max_length=8)


def facts(p: dict) -> dict:
    ratings = [r["rating"] for r in p.get("reviews", [])]
    total = len(ratings)
    if not total:
        return {"review_count": 0, "average_rating": None, "overall_sentiment": "No data",
                "sentiment_distribution": {"positive": 0, "neutral": 0, "negative": 0}}
    positive = round(sum(r >= 4 for r in ratings) / total * 100)
    negative = round(sum(r <= 2 for r in ratings) / total * 100)
    return {
        "review_count": total,
        "average_rating": round(sum(ratings) / total, 2),
        "overall_sentiment": "Positive" if positive >= 60 else "Negative" if negative >= 40 else "Mixed",
        "sentiment_distribution": {"positive": positive, "neutral": max(0, 100 - positive - negative),
                                   "negative": negative},
    }


def _sentences(review: dict):
    text = f"{review.get('title') or ''}. {review.get('body') or ''}"
    return [s.strip() for s in re.split(r"(?<=[.!?])\s+", text) if len(s.strip()) > 12]


def demo(p: dict, f: dict) -> dict:
    reviews = p.get("reviews", [])
    if not reviews:
        return {"summary": "No customer reviews yet, so there is nothing to analyse.", "positive_themes": [],
                "negative_themes": [], "common_complaints": [], "customer_suggestions": [],
                "improvement_recommendations": []}
    praised, criticised, complaints, suggestions = {}, {}, {}, {}
    for review in reviews:
        sentences = _sentences(review)
        for sentence in sentences:
            low = sentence.lower()
            is_complaint = bool(COMPLAINT_CUES.search(sentence)) or review["rating"] <= 2
            bucket = criticised if is_complaint else praised if review["rating"] >= 4 else None
            if bucket is not None:
                for topic, words in TOPICS.items():
                    if any(w in low for w in words):
                        bucket[topic] = bucket.get(topic, 0) + 1
            if is_complaint and review["rating"] <= 4:
                complaints[sentence[:200]] = complaints.get(sentence[:200], 0) + 1
            if SUGGESTION_CUES.search(sentence):
                suggestions[sentence[:200]] = suggestions.get(sentence[:200], 0) + 1

    def ranked(d):
        return [k for k, _ in sorted(d.items(), key=lambda kv: -kv[1])][:5]

    def counted(d):
        return [f"{k} ({d[k]} mention{'s' if d[k] != 1 else ''})" for k in ranked(d)]

    return {
        "summary": (f"{f['review_count']} review(s), average {f['average_rating']}/5. "
                    "Themes below come from keyword matching, not language understanding."),
        "positive_themes": counted(praised),
        "negative_themes": counted(criticised),
        "common_complaints": ranked(complaints),
        "customer_suggestions": ranked(suggestions),
        "improvement_recommendations": [f"Look into: {topic.lower()}" for topic in ranked(criticised)],
    }


SPEC = AgentSpec(
    key="sentiment", name="Customer Sentiment Specialist", task_type="review_sentiment_analysis",
    result_type="customer_sentiment",
    role="Customer Sentiment Analyst",
    goal="Report what customers actually say about a product.",
    backstory="You summarise reviews faithfully and never add opinions customers did not express.",
    task="Summarise the reviews: themes, complaints, suggestions and practical improvements.",
    tool_name="product_reviews", tool_description="Returns the customer reviews for the product.",
    output_model=ReviewInsights, facts=facts, demo=demo, is_empty=lambda p: not p.get("reviews"),
)
