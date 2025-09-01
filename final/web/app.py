import os
import cv2
import cv2.ximgproc
import numpy as np
from flask import Flask, render_template, request, send_from_directory, jsonify
from rembg import remove
from PIL import Image
import base64
import io
import uuid

app = Flask(__name__)
UPLOAD_FOLDER = 'uploads'
RESULT_FOLDER = 'results'
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
os.makedirs(RESULT_FOLDER, exist_ok=True)

@app.route('/', methods=['GET'])
def index():
    return render_template('index.html', filename=None)

@app.route('/results/<filename>')
def result_file(filename):
    return send_from_directory(RESULT_FOLDER, filename)

def process_img(input_path, xuan_paper_path, line_deepest_color, kernel_size, radius, eps):
    img = cv2.imread(input_path)
    matted = remove(img)

    alpha = matted[:, :, 3]
    Igray = cv2.cvtColor(matted, cv2.COLOR_RGBA2GRAY)
    Iinv = 255 - Igray
    Iblur = cv2.GaussianBlur(Iinv, (21, 21), 0)
    denom = np.where((255 - Iblur) == 0, 1, 255 - Iblur)
    Ids = np.minimum(Igray + (Igray * Iblur) // denom, 255).astype(np.uint8)
    Ids = np.where(alpha < 150, 255, Ids)

    img_float = img.astype(np.float32)
    h, w, _ = img.shape
    grad_total = np.zeros((h, w), dtype=np.float32)
    for c in range(3):
        ch = img_float[..., c]
        dx = np.zeros_like(ch)
        dy = np.zeros_like(ch)
        dx[:-1, :] = ch[1:, :] - ch[:-1, :]
        dy[:, :-1] = ch[:, 1:] - ch[:, :-1]
        grad = 2 * np.sqrt(dx**2 + dy**2)
        grad_total += grad
    Igrad = grad_total / 3
    Iinv_c = 255 - np.clip(Igrad, 0, 255).astype(np.uint8)
    Ics = np.clip(Iinv_c, line_deepest_color, 255).astype(np.uint8)

    Itmp = 255 - ((255 - Ids).astype(np.int32) + (255 - Ics).astype(np.int32)).astype(np.int32)
    Ifusion = (((Itmp - Itmp.min()) * 255) / (Itmp.max() - Itmp.min())).astype(np.uint8)

    Igray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    Igray_adjust = cv2.erode(Igray, np.ones((kernel_size, kernel_size), np.uint8))
    Igray_adjust = np.clip(Igray_adjust, 0, 255).astype(np.uint8)

    Itmp_sdm = 255 - ((255 - Ifusion).astype(np.int32) + (255 - Igray_adjust).astype(np.int32)).astype(np.int32)
    I_sdm_init = (((Itmp_sdm - Itmp_sdm.min()) * 255) / (Itmp_sdm.max() - Itmp_sdm.min())).astype(np.uint8)
    Isdm = cv2.ximgproc.guidedFilter(src=I_sdm_init, guide=I_sdm_init, radius=radius, eps=eps)

    stroke_img = Image.fromarray(Isdm).convert("L")
    xuan_color = np.array([234, 220, 200], dtype=np.uint8)
    xuan_texture = Image.open(xuan_paper_path).resize(stroke_img.size).convert("RGB")
    xuan_texture_np = np.array(xuan_texture)
    ratio = 0.1
    xuan_bg = (ratio * xuan_texture_np + (1 - ratio) * xuan_color).astype(np.uint8)
    alpha = np.array(stroke_img) / 255.0
    alpha = 1 - alpha
    stroke_rgb = np.array(stroke_img.convert("RGB"))
    out = stroke_rgb * alpha[:, :, None] + xuan_bg * (1 - alpha[:, :, None])
    out = out.astype(np.uint8)
    return Image.fromarray(out)

@app.route('/generate_base64', methods=['POST'])
def generate_base64():
    data = request.json
    base64_img = data['base64_img']
    # 取得參數
    line_deepest_color = int(data.get('line_deepest_color', 150))
    kernel_size = int(data.get('kernel_size', 4))
    radius = int(float(data.get('radius', 4)))
    eps = float(data.get('eps', 1))
    # 儲存臨時檔
    img_bytes = base64.b64decode(base64_img.split(',')[-1])
    img = Image.open(io.BytesIO(img_bytes)).convert("RGB")
    tmp_filename = f"tmp_{uuid.uuid4().hex}.jpg"
    tmp_path = os.path.join(UPLOAD_FOLDER, tmp_filename)
    img.save(tmp_path)
    # 跑效果
    xuan_paper_path = 'xuan_texture.jpg'  # 你需自行準備
    out_img = process_img(tmp_path, xuan_paper_path,
                         line_deepest_color, kernel_size, radius, eps)
    out_filename = f'result_{uuid.uuid4().hex}.jpg'
    out_path = os.path.join(RESULT_FOLDER, out_filename)
    out_img.save(out_path)
    # 移除臨時檔
    os.remove(tmp_path)
    # 回傳檔名
    return jsonify({'result_filename': out_filename})

if __name__ == '__main__':
    app.run(debug=True)
