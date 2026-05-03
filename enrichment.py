import os
import requests

def get_company_news(company_name):
    api_key = os.environ.get("NEWSAPI_API_KEY")
    if not api_key:
        return []
        
    url = f"https://newsapi.org/v2/everything?q={company_name}&sortBy=publishedAt&pageSize=5&language=en&apiKey={api_key}"
    try:
        response = requests.get(url)
        data = response.json()
        if data.get("status") == "ok":
            return data.get("articles", [])
    except Exception as e:
        print(f"NewsAPI Error: {e}")
    return []

def get_company_jobs(company_name):
    app_id = os.environ.get("ADZUNA_APP_ID")
    app_key = os.environ.get("ADZUNA_APP_KEY")
    if not app_id or not app_key:
        return []
        
    # Defaulting to 'in' (India) as per the plan, grabbing 5 jobs
    url = f"https://api.adzuna.com/v1/api/jobs/in/search/1?app_id={app_id}&app_key={app_key}&what={company_name}&results_per_page=5"
    try:
        response = requests.get(url, headers={'Accept': 'application/json'})
        data = response.json()
        return data.get("results", [])
    except Exception as e:
        print(f"Adzuna Error: {e}")
    return []

def get_company_financials(company_name):
    api_key = os.environ.get("FINNHUB_API_KEY")
    if not api_key:
        return None
        
    try:
        # First search for the symbol
        search_url = f"https://finnhub.io/api/v1/search?q={company_name}&token={api_key}"
        search_resp = requests.get(search_url).json()
        
        if search_resp.get("count", 0) > 0:
            # Get the best match ticker
            best_match = search_resp["result"][0]
            symbol = best_match.get("symbol")
            
            # Fetch the quote
            quote_url = f"https://finnhub.io/api/v1/quote?symbol={symbol}&token={api_key}"
            quote_resp = requests.get(quote_url).json()
            
            # If the quote is missing or 0, it's likely a private company or invalid symbol
            if not quote_resp or not quote_resp.get("c") or quote_resp.get("c") == 0:
                return None
                
            return {
                "symbol": symbol,
                "description": best_match.get("description"),
                "current_price": quote_resp.get("c"),
                "high_price": quote_resp.get("h"),
                "low_price": quote_resp.get("l"),
                "open_price": quote_resp.get("o"),
                "prev_close": quote_resp.get("pc")
            }
    except Exception as e:
        print(f"Finnhub Error: {e}")
    
    return None
