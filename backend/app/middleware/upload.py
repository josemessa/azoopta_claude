"""Image upload processing middleware with Pillow."""

import io
import logging
import os
import uuid
from datetime import datetime
from pathlib import Path

from fastapi import UploadFile, HTTPException
from PIL import Image, ExifTags

from app.config import get_settings

settings = get_settings()

# Define EXIF orientation tags for auto-rotation
EXIF_ORIENTATION_TAG = 0x0112  # Orientation tag ID

# File size limits
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10MB

logger = logging.getLogger(__name__)


def get_exif_orientation(image: Image.Image) -> int:
    """Get image orientation from EXIF data."""
    try:
        exif = image.getexif()
        if exif:
            return exif.get(EXIF_ORIENTATION_TAG, 1)
    except (AttributeError, KeyError, ImportError):
        pass
    return 1


def rotate_image_by_exif(image: Image.Image) -> Image.Image:
    """Auto-rotate image based on EXIF orientation data."""
    orientation = get_exif_orientation(image)

    # Map orientation values to rotation degrees
    rotations = {
        2: Image.Transpose.FLIP_LEFT_RIGHT,
        3: Image.ROTATE_180,
        4: Image.Transpose.FLIP_TOP_BOTTOM,
        5: Image.Transpose.TRANSPOSE,
        6: Image.ROTATE_270,
        7: Image.Transpose.TRANSVERSE,
        8: Image.ROTATE_90,
    }

    transform = rotations.get(orientation)
    if transform:
        image = image.transpose(transform)

    return image


def resize_if_larger(
    image: Image.Image, max_width: int = 1920, max_height: int = 1920
) -> Image.Image:
    """Resize image if larger than max dimensions, maintaining aspect ratio."""
    if image.width <= max_width and image.height <= max_height:
        return image

    # Calculate new dimensions maintaining aspect ratio
    ratio = min(max_width / image.width, max_height / image.height)
    new_width = int(image.width * ratio)
    new_height = int(image.height * ratio)

    return image.resize((new_width, new_height), Image.Resampling.LANCZOS)


async def process_animal_image(
    file: UploadFile,
    upload_dir: str = "uploads/animals"
) -> str:
    """
    Process animal image from UploadFile.

    Steps:
    1. Read image from UploadFile
    2. Auto-rotate based on EXIF orientation
    3. Resize if larger than 1920x1920
    4. Convert to WebP format
    5. Save to uploads/animals directory
    6. Return URL path

    Args:
        file: The uploaded image file
        upload_dir: Directory to save the processed image

    Returns:
        str: URL path to the saved image

    Raises:
        HTTPException: If file size exceeds MAX_FILE_SIZE
    """
    # Check file size before reading
    file_size = 0
    content = b""
    while chunk := await file.read(1024 * 1024):  # Read in 1MB chunks
        file_size += len(chunk)
        if file_size > MAX_FILE_SIZE:
            raise HTTPException(
                status_code=413,
                detail=f"File size exceeds maximum allowed size of {MAX_FILE_SIZE // (1024*1024)}MB"
            )
        content += chunk

    # Create upload directory if it doesn't exist
    upload_path = Path(settings.UPLOAD_DIR) / upload_dir
    upload_path.mkdir(parents=True, exist_ok=True)

    # Open image from bytes
    image = Image.open(io.BytesIO(content))

    # Convert to RGB if necessary (e.g., for PNG with transparency)
    if image.mode in ("RGBA", "P"):
        image = image.convert("RGB")

    # Auto-rotate based on EXIF orientation
    image = rotate_image_by_exif(image)

    # Resize if larger than 1920x1920
    image = resize_if_larger(image, max_width=1920, max_height=1920)

    # Generate unique filename
    timestamp = datetime.utcnow().strftime("%Y%m%d%H%M%S")
    unique_id = uuid.uuid4().hex[:8]
    filename = f"animal_{timestamp}_{unique_id}.webp"

    # Save as WebP
    output_path = upload_path / filename
    image.save(output_path, "WEBP", quality=85)

    # Return URL path
    return f"/{upload_dir}/{filename}"
