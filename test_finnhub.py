import os
from dotenv import load_dotenv
from enrichment import get_company_financials

load_dotenv()

test_companies = ["Whirlpool", "concentrix", "sas", "Apple"]
for company in test_companies:
    print(f"\\n--- Testing Finnhub for: {company} ---")
    try:
        data = get_company_financials(company)
        print(data)
    except Exception as e:
        print(f"Error: {e}")
