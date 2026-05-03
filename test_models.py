from dotenv import load_dotenv
import os
import google.generativeai as genai

load_dotenv()
genai.configure(api_key=os.environ.get("GEMINI_API_KEY"))

models = ['gemini-1.5-pro', 'gemini-1.5-pro-latest', 'gemini-2.5-flash-lite']

for m in models:
    try:
        model = genai.GenerativeModel(m)
        print(f"Testing {m}...")
        resp = model.generate_content("hello")
        print(f"SUCCESS {m}: {resp.text}")
    except Exception as e:
        print(f"FAILED {m}: {e}")
