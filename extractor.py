import re

def parse_business_card(raw_text):
    """
    Parses unstructured OCR text from a business card using Regex and heuristics.
    Returns a dictionary of categorized fields.
    """
    lines = [line.strip() for line in raw_text.split('\n') if line.strip()]
    
    parsed = {
        "name": "",
        "company": "",
        "designation": "",
        "email": "",
        "phone": "",
        "website": "",
        "address": ""
    }
    
    # 1. Extract Email
    email_pattern = r'[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+'
    emails = re.findall(email_pattern, raw_text)
    if emails:
        parsed["email"] = emails[0]
        
    # 2. Extract Phone
    # Matches international and local formats
    phone_pattern = r'(?:(?:\+|00)\d{1,3}[\s-]?)?(?:\(?\d{2,5}\)?[\s-]?)?\d{3,4}[\s-]?\d{3,4}'
    phone_matches = re.finditer(phone_pattern, raw_text)
    for match in phone_matches:
        phone_candidate = match.group()
        # Must have at least 7 digits to be a valid phone number
        if len(re.sub(r'\D', '', phone_candidate)) >= 7:
            parsed["phone"] = phone_candidate.strip()
            break
            
    # 3. Extract Website
    website_pattern = r'(?:https?:\/\/)?(?:www\.)?[a-zA-Z0-9-]+\.[a-zA-Z]{2,}(?:\.[a-zA-Z]{2,})?'
    websites = re.findall(website_pattern, raw_text)
    for w in websites:
        # Avoid treating email domains as websites
        if "@" not in w and (not emails or w not in emails[0]):
            if len(w) > 4 and "." in w:
                parsed["website"] = w.strip()
                break

    # 4. Extract Designation
    designation_keywords = ['director', 'manager', 'ceo', 'cto', 'founder', 'president', 'engineer', 'developer', 'consultant', 'officer', 'executive', 'specialist', 'head', 'lead', 'partner']
    for line in lines:
        if any(keyword in line.lower() for keyword in designation_keywords):
            parsed["designation"] = line
            break
            
    # 5. Extract Company
    company_keywords = ['ltd', 'inc', 'llc', 'corp', 'company', 'solutions', 'technologies', 'services', 'group', 'pvt', 'limited']
    for line in lines:
        if any(keyword in line.lower().split() for keyword in company_keywords):
            # Make sure it's not the email or website
            if '@' not in line and 'www' not in line.lower():
                parsed["company"] = line
                break
                
    # If no company found, try to guess from email domain
    if not parsed["company"] and parsed["email"]:
        domain = parsed["email"].split('@')[-1].split('.')[0]
        if domain not in ['gmail', 'yahoo', 'hotmail', 'outlook']:
            parsed["company"] = domain.capitalize()

    # 6. Extract Name
    # Heuristics: Usually first or second line, Title Case, not email/phone/website, not designation
    for line in lines[:4]:
        line_lower = line.lower()
        if any(char.isdigit() for char in line) or '@' in line or 'www' in line_lower or '.com' in line_lower:
            continue
        if line == parsed["company"] or line == parsed["designation"]:
            continue
        # Only accept if it has reasonable letters and no weird symbols
        if len(re.sub(r'[^a-zA-Z\s]', '', line)) > 3:
            parsed["name"] = line
            break
            
    # 7. Extract Address
    # Looking for numbers followed by words, or keywords like St, Rd, Ave, Block, Floor, Pin, Estate, Park
    address_keywords = ['st', 'rd', 'ave', 'street', 'road', 'avenue', 'blvd', 'floor', 'block', 'pin', 'estate', 'park', 'nagar', 'colony']
    for line in lines:
        if any(keyword in line.lower().split() for keyword in address_keywords) or re.search(r'\d{5,6}', line):
            # Avoid lines that are just phone numbers
            if len(re.sub(r'\D', '', line)) < 7 or len(line) > 15:
                parsed["address"] = line
                break

    # Final fallbacks
    if not parsed["name"]:
        parsed["name"] = "Unknown Name"
    if not parsed["company"]:
        parsed["company"] = "Unknown Company"
        
    return parsed
