import cv2
import numpy as np

def preprocess_image(image_path):
    """
    Applies OpenCV filters to clean up a WhatsApp business card photo.
    Returns a processed numpy array ready for EasyOCR.
    """
    # Read the image
    img = cv2.imread(image_path)
    if img is None:
        return None
        
    # 1. Convert to Grayscale
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    
    # 2. Noise Reduction using Bilateral Filter
    # Removes noise but keeps text edges extremely sharp
    denoised = cv2.bilateralFilter(gray, 9, 75, 75)
    
    # 3. Adaptive Thresholding
    # Converts to pure black/white, dynamically adjusting for glare or shadows
    binary = cv2.adaptiveThreshold(
        denoised, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 15, 5
    )
    
    # 4. Slight dilation to connect broken text segments
    kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (1, 1))
    processed = cv2.morphologyEx(binary, cv2.MORPH_OPEN, kernel)
    
    return processed
