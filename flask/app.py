from flask import Flask, request, jsonify
from flask_cors import CORS
from PIL import Image
from io import BytesIO
from tensorflow.keras.models import load_model
from tensorflow.keras.preprocessing.sequence import pad_sequences

import numpy as np
import base64
import pickle
import re
import tensorflow as tf

# Loads trained models
image_model = load_model("models/cnn_model.keras")
text_model = load_model("models/lstm_model.keras")
with open("models/tokenizer.pkl", "rb") as f:
    tokenizer = pickle.load(f)
    
def cleaner(text):
    text = text.lower().strip()
    text = re.sub(r'rt @\w+', '', text) # Removes retweets
    text = re.sub(r'@\S+', '', text) # Removes tags
    text = re.sub(r'[^\w\s]', '', text) # Removes punctuation
    text = re.sub(r'http\S+|www\S+|pic.\S+', '', text) # Removes URLs and image links
    text = re.sub(r'english translation', '', text) # Removes 'english transition'
    text = re.sub(r'\d+', '', text) # Removes all numbers
    text = re.sub(r'\s+', ' ', text) # Multiple spaces to one
    
    return text.strip()

# Sets maximum sequence for padded text and enables Cross-Origin Resource Sharing
MAX_LEN = 100
app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": "*"}}, supports_credentials=True)

# Converts the base64 string image to the correct means for our model
def process_image(base64_data):
    img = Image.open(BytesIO(base64.b64decode(base64_data))).convert("RGB")
    img = img.resize((64,64))
    img_array = np.array(img) / 255.0
    return np.expand_dims(img_array, axis=0)

@app.route("/classify-image", methods=["POST", "OPTIONS"])
def classify_image():
    # Handles CORS preflight requests
    if request.method == "OPTIONS":
        return jsonify({}), 200

    # Validates the data input
    data = request.get_json(force=True)
    if not data or "image" not in data:
        return jsonify({"error": "no image given"}), 400

    # Processes image and feeds it to model, and returns prediction and confidence
    try:
        img_input = process_image(data["image"])
        pred = image_model.predict(img_input)[0][0]
        result = "Extremist" if pred >= 0.75 else "Non-Extremist"
        confidence = f"{pred*100:.2f}%" if result == "Extremist" else f"{(1 - pred)*100:.2f}%"
    
        return jsonify({"prediction": result, "confidence": confidence})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/classify-text", methods=["POST", "OPTIONS"])
def classify_text():
    # Handles CORS preflight requests
    if request.method == "OPTIONS":
        return jsonify({}), 200

    # Validates the data input
    data = request.get_json()
    if not data or "text" not in data:
        return jsonify({"error": "no text given"}), 400
    
    try:
        # Applies cleaner function
        raw_text = data.get("text", "")   
        cleaned_text = cleaner(raw_text)
    
        # Tokenizes and pads the cleaned text
        seq = tokenizer.texts_to_sequences([cleaned_text])    
        padded = pad_sequences(seq, maxlen=MAX_LEN)

        # Feeds text to model, and returns prediction and confidence
        pred = text_model(tf.constant(padded), training=False).numpy()[0][0]
        label = "Extremist" if pred >= 0.90 else "Non-Extremist"
        confidence = f"{pred*100:.2f}%" if label == "Extremist" else f"{(1 - pred)*100:.2f}%"

    
        return jsonify({"prediction": label, "confidence": confidence})
    except Exception as e:
        return jsonify({"error": str(e)}), 500
        
# Starts app
if __name__ == "__main__":
    app.run(debug=True)
