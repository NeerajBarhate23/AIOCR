from app import app, db
from models import Contact

with app.app_context():
    contacts = Contact.query.all()
    found_any = False
    for c in contacts:
        if c.name != 'Unknown Name' or c.company != 'Unknown Company':
            found_any = True
            print(f"\\n--- ID: {c.id} ---")
            print(f"NAME: {c.name}")
            print(f"COMPANY: {c.company}")
            print(f"EMAIL: {c.email}")
            print(f"PHONE: {c.phone}")
            print(f"ADDRESS: {c.address}")
            print(f"DESIGNATION: {c.designation}")
            
    if not found_any:
        print("Everything is Unknown Name/Unknown Company.")
