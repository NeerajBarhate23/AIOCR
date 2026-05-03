import os
import shutil
import uuid
import time
from app import app, db, process_card_image
from models import User, Contact
from flask_bcrypt import Bcrypt

bcrypt = Bcrypt()

def populate():
    with app.app_context():
        # Reset the database so we start fresh
        print("Resetting database...")
        db.drop_all()
        db.create_all()

        # Ensure we have a user
        user = User.query.filter_by(email="admin@example.com").first()
        if not user:
            print("Creating default user admin@example.com...")
            hashed_password = bcrypt.generate_password_hash("admin").decode('utf-8')
            user = User(name="Admin", email="admin@example.com", password_hash=hashed_password)
            db.session.add(user)
            db.session.commit()
            
        cards_dir = 'cards'
        uploads_dir = app.config['UPLOAD_FOLDER']
        
        if not os.path.exists(cards_dir):
            print(f"Directory {cards_dir} not found.")
            return

        print("Starting batch processing of cards...")
        for filename in os.listdir(cards_dir):
            if filename.lower().endswith(('.png', '.jpg', '.jpeg')):
                print(f"Processing {filename}...")
                source_path = os.path.join(cards_dir, filename)
                
                # Copy file to uploads folder with unique name
                new_filename = f"{uuid.uuid4().hex}_{filename}"
                dest_path = os.path.join(uploads_dir, new_filename)
                shutil.copy(source_path, dest_path)
                
                # Run OCR and Gemini parsing
                raw_text, parsed_data = process_card_image(dest_path)
                
                # Save to database
                new_contact = Contact(
                    user_id=user.id,
                    name=parsed_data.get('name', 'Unknown Name') or 'Unknown Name',
                    company=parsed_data.get('company', 'Unknown Company') or 'Unknown Company',
                    designation=parsed_data.get('designation', ''),
                    email=parsed_data.get('email', ''),
                    phone=parsed_data.get('phone', ''),
                    website=parsed_data.get('website', ''),
                    address=parsed_data.get('address', ''),
                    extracted_text=raw_text,
                    image_path=f"/static/uploads/{new_filename}"
                )
                db.session.add(new_contact)
                db.session.commit()
                print(f"Successfully saved {parsed_data.get('name', 'Unknown Name')} from {filename}")
                
                print("Sleeping for 12 seconds to respect Gemini API limits...")
                time.sleep(12)
                
        print("Finished populating the database!")

if __name__ == '__main__':
    populate()
