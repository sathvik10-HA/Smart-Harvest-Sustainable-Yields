# Crop Disease AI Model Directory

Place your pre-trained TensorFlow/Keras or PyTorch model weights inside this directory.

Supported format: SavedModel folder or `.h5` file.

Default path configured in `.env`:
`MODEL_PATH=app/ml/models/crop_disease_model`

If no binary model weights file is provided, the backend seamlessly switches to an OpenCV spectral feature extraction engine to process foliage images without throwing exceptions.
