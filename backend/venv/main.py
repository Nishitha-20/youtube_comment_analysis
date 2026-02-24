from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import requests
import os
import re
from collections import Counter
from dotenv import load_dotenv
import nltk
from nltk.sentiment import SentimentIntensityAnalyzer

load_dotenv()

YOUTUBE_API_KEY = os.getenv("YOUTUBE_API_KEY")

if not YOUTUBE_API_KEY:
    raise Exception("YOUTUBE_API_KEY not found in .env file")

nltk.download("vader_lexicon")

sia = SentimentIntensityAnalyzer()

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class VideoRequest(BaseModel):
    url: str


def extract_video_id(url: str):
    pattern = r"(?:v=|\/)([0-9A-Za-z_-]{11}).*"
    match = re.search(pattern, url)
    return match.group(1) if match else None


def fetch_video_metadata(video_id: str):
    url = "https://www.googleapis.com/youtube/v3/videos"
    params = {
        "part": "snippet,statistics",
        "id": video_id,
        "key": YOUTUBE_API_KEY,
    }

    response = requests.get(url, params=params)

    if response.status_code != 200:
        raise HTTPException(status_code=400, detail="Error fetching video metadata")

    data = response.json()

    if not data.get("items"):
        raise HTTPException(status_code=404, detail="Video not found")

    item = data["items"][0]
    snippet = item["snippet"]
    statistics = item["statistics"]

    return {
        "title": snippet["title"],
        "channel": snippet["channelTitle"],
        "published_at": snippet["publishedAt"],
        "thumbnail": snippet["thumbnails"]["high"]["url"],
        "views": statistics.get("viewCount", "0"),
    }


def fetch_comments(video_id: str):
    comments = []
    base_url = "https://www.googleapis.com/youtube/v3/commentThreads"

    params = {
        "part": "snippet",
        "videoId": video_id,
        "key": YOUTUBE_API_KEY,
        "maxResults": 100,
        "textFormat": "plainText"
    }

    response = requests.get(base_url, params=params)

    if response.status_code != 200:
        raise HTTPException(status_code=400, detail="Error fetching comments")

    data = response.json()

    for item in data.get("items", []):
        comment = item["snippet"]["topLevelComment"]["snippet"]["textDisplay"]
        comments.append(comment)

    return comments


def analyze_comments(comments):
    sentiment_counts = {"positive": 0, "negative": 0, "neutral": 0}
    words = []
    sample_comments = []

    for comment in comments:
        score = sia.polarity_scores(comment)
        compound = score["compound"]

        if compound >= 0.05:
            sentiment = "positive"
            sentiment_counts["positive"] += 1
        elif compound <= -0.05:
            sentiment = "negative"
            sentiment_counts["negative"] += 1
        else:
            sentiment = "neutral"
            sentiment_counts["neutral"] += 1

        cleaned = re.sub(r'[^a-zA-Z ]', '', comment.lower())
        words.extend(cleaned.split())

        if len(sample_comments) < 5:
            sample_comments.append({
                "text": comment,
                "sentiment": sentiment
            })

    custom_stopwords = {
        "this", "that", "just", "from", "have", "been",
        "they", "with", "will", "would", "there",
        "their", "about", "gonna", "youtube",
        "http", "https", "www", "com",
        "what", "when", "where", "which",
        "your", "dont", "cant", "youre"
    }

    filtered_words = [
        word for word in words
        if len(word) > 3 and word not in custom_stopwords
    ]

    word_counts = Counter(filtered_words)

    top_keywords = [
        word for word, count in word_counts.most_common(10)
    ]

    return sentiment_counts, top_keywords, sample_comments


@app.post("/analyze")
def analyze_video(data: VideoRequest):
    video_id = extract_video_id(data.url)

    if not video_id:
        raise HTTPException(status_code=400, detail="Invalid YouTube URL")

    metadata = fetch_video_metadata(video_id)
    comments = fetch_comments(video_id)

    if not comments:
        raise HTTPException(status_code=404, detail="No comments found")

    sentiment_counts, keywords, samples = analyze_comments(comments)

    return {
        "video": metadata,
        "sentiment_counts": sentiment_counts,
        "keywords": keywords,
        "sample_comments": samples
    }