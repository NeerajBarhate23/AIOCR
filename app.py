import os
import json
from flask import Flask, render_template, request, redirect, url_for, flash, jsonify
from flask_login import LoginManager, login_user, login_required, logout_user, current_user
from flask_bcrypt import Bcrypt
from werkzeug.utils import secure_filename
import uuid
from PIL import Image
from dotenv import load_dotenv
import google.generativeai as genai

from models import db, User, Contact
from enrichment import get_company_news, get_company_jobs, get_company_financials

load_dotenv()
genai.configure(api_key=os.environ.get("GEMINI_API_KEY"))

app = Flask(__name__)
app.config['SECRET_KEY'] = 'your_secret_key_here'
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///aiocr.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
UPLOAD_FOLDER = os.path.join('static', 'uploads')
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER

# Ensure upload directory exists
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

db.init_app(app)
bcrypt = Bcrypt(app)
login_manager = LoginManager()
login_manager.init_app(app)
login_manager.login_view = 'login'

@login_manager.user_loader
def load_user(user_id):
    return User.query.get(int(user_id))

# Create tables within app context
with app.app_context():
    db.create_all()

@app.route('/')
def index():
    if current_user.is_authenticated:
        return redirect(url_for('dashboard'))
    return redirect(url_for('login'))

@app.route('/register', methods=['GET', 'POST'])
def register():
    if current_user.is_authenticated:
        return redirect(url_for('dashboard'))
    
    if request.method == 'POST':
        name = request.form.get('name')
        email = request.form.get('email')
        password = request.form.get('password')
        
        user_exists = User.query.filter_by(email=email).first()
        if user_exists:
            flash('Email address already exists', 'danger')
            return redirect(url_for('register'))
            
        hashed_password = bcrypt.generate_password_hash(password).decode('utf-8')
        new_user = User(name=name, email=email, password_hash=hashed_password)
        db.session.add(new_user)
        db.session.commit()
        
        flash('Registration successful! Please log in.', 'success')
        return redirect(url_for('login'))
        
    return render_template('register.html')

@app.route('/login', methods=['GET', 'POST'])
def login():
    if current_user.is_authenticated:
        return redirect(url_for('dashboard'))
        
    if request.method == 'POST':
        email = request.form.get('email')
        password = request.form.get('password')
        
        user = User.query.filter_by(email=email).first()
        
        if user and bcrypt.check_password_hash(user.password_hash, password):
            login_user(user)
            flash('Logged in successfully!', 'success')
            return redirect(url_for('dashboard'))
        else:
            flash('Login unsuccessful. Please check email and password', 'danger')
            
    return render_template('login.html')

@app.route('/logout')
@login_required
def logout():
    logout_user()
    flash('You have been logged out.', 'info')
    return redirect(url_for('login'))

@app.route('/dashboard')
@login_required
def dashboard():
    contacts = Contact.query.filter_by(user_id=current_user.id).order_by(Contact.created_at.desc()).all()
    return render_template('dashboard.html', contacts=contacts)

def process_card_image(file_path):
    """Extracts text and parses it via Gemini Vision."""
    parsed_data = {
        "name": "Unknown Name",
        "company": "Unknown Company",
        "designation": "",
        "email": "",
        "phone": "",
        "website": "",
        "address": ""
    }
    extracted_text = "Extracted via Gemini Vision API."

    try:
        img = Image.open(file_path)
    except Exception as e:
        print(f"Image Load Error: {e}")
        return "Error loading image", parsed_data

    prompt = """
    You are an AI that extracts business card information directly from images.
    Read the provided business card image and extract the following fields. 
    Return ONLY a valid JSON object. If a field is not found, leave it as an empty string.
    
    Fields: "name", "company", "designation", "email", "phone", "website", "address"
    """
    
    try:
        model = genai.GenerativeModel('gemini-2.5-flash-lite')
        response = model.generate_content([prompt, img])
        # Strip markdown code blocks if any
        response_text = response.text.replace('```json', '').replace('```', '').strip()
        
        # Merge parsed data over defaults
        ai_data = json.loads(response_text)
        parsed_data.update(ai_data)
    except Exception as e:
        print(f"Gemini Vision API Error: {e}")
        extracted_text = f"Error running Gemini API: {str(e)}"

    return extracted_text, parsed_data

@app.route('/scan', methods=['GET', 'POST'])
@login_required
def scan():
    if request.method == 'POST':
        if 'file' not in request.files:
            flash('No file part', 'danger')
            return redirect(request.url)
            
        file = request.files['file']
        if file.filename == '':
            flash('No selected file', 'danger')
            return redirect(request.url)
            
        if file:
            filename = secure_filename(f"{uuid.uuid4().hex}_{file.filename}")
            file_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
            file.save(file_path)
            
            # Process OCR and AI categorization
            raw_text, parsed_data = process_card_image(file_path)
            
            new_contact = Contact(
                user_id=current_user.id,
                name=parsed_data.get('name', 'Unknown Name') or 'Unknown Name',
                company=parsed_data.get('company', 'Unknown Company') or 'Unknown Company',
                designation=parsed_data.get('designation', ''),
                email=parsed_data.get('email', ''),
                phone=parsed_data.get('phone', ''),
                website=parsed_data.get('website', ''),
                address=parsed_data.get('address', ''),
                extracted_text=raw_text,
                image_path=f"/static/uploads/{filename}"
            )
            
            db.session.add(new_contact)
            db.session.commit()
            
            flash('Card scanned and categorized! Please review the details.', 'success')
            return redirect(url_for('card_detail', contact_id=new_contact.id))
            
    return render_template('scan.html')

@app.route('/company/<path:company_name>')
@login_required
def company_profile(company_name):
    # Search local DB for contacts at this company
    # Simple ILIKE search (case-insensitive for SQLite using like)
    local_contacts = Contact.query.filter(Contact.user_id == current_user.id, Contact.company.ilike(f'%{company_name}%')).all()
    
    # Fetch enrichment data
    financials = get_company_financials(company_name)
    news = get_company_news(company_name)
    jobs = get_company_jobs(company_name)
    
    return render_template('company_profile.html', 
                           company_name=company_name, 
                           local_contacts=local_contacts,
                           financials=financials,
                           news=news,
                           jobs=jobs)

@app.route('/search')
@login_required
def search():
    query = request.args.get('q', '').strip()
    if query:
        return redirect(url_for('company_profile', company_name=query))
    return redirect(url_for('dashboard'))

@app.route('/card/<int:contact_id>', methods=['GET', 'POST'])
@login_required
def card_detail(contact_id):
    contact = Contact.query.get_or_404(contact_id)
    
    # Ensure the current user owns this contact
    if contact.user_id != current_user.id:
        flash('Unauthorized access', 'danger')
        return redirect(url_for('dashboard'))
        
    if request.method == 'POST':
        contact.name = request.form.get('name', contact.name)
        contact.designation = request.form.get('designation', contact.designation)
        contact.company = request.form.get('company', contact.company)
        contact.email = request.form.get('email', contact.email)
        contact.phone = request.form.get('phone', contact.phone)
        contact.website = request.form.get('website', contact.website)
        contact.address = request.form.get('address', contact.address)
        
        db.session.commit()
        flash('Contact details updated successfully!', 'success')
        return redirect(url_for('dashboard'))
        
    return render_template('card_detail.html', contact=contact)

@app.route('/card/<int:contact_id>/delete', methods=['POST'])
@login_required
def delete_card(contact_id):
    contact = Contact.query.get_or_404(contact_id)
    if contact.user_id == current_user.id:
        db.session.delete(contact)
        db.session.commit()
        flash('Contact deleted.', 'info')
    else:
        flash('Unauthorized access', 'danger')
    return redirect(url_for('dashboard'))

if __name__ == '__main__':
    app.run(debug=True)
