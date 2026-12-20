(function () {
  const $ = TW.$;
  const status = $('status');
  const result = $('result');

  function msg(text) {
    status.textContent = text;
  }

  if ($('copy')) {
    $('copy').onclick = () =>
      TW.copy(result.value, () => msg('Copied!'));
  }

  $('reset').onclick = () => location.reload();

  // COLOR PICKER
  if ($('cp-color')) {
    function update() {
      const hex = $('cp-color').value;
      const n = parseInt(hex.slice(1), 16);
      const r = (n >> 16) & 255;
      const g = (n >> 8) & 255;
      const b = n & 255;

      $('cp-preview').style.background = hex;
      result.value =
        'HEX: ' + hex.toUpperCase() +
        '\nRGB: rgb(' + r + ', ' + g + ', ' + b + ')';
    }

    $('cp-color').oninput = update;
    update();
  }

  // MARKDOWN TO HTML
  if ($('md-input')) {
    if (!window.markdownit) {
      msg('Markdown engine failed to load.');
      return;
    }

    const md = window.markdownit({
      html: false,
      linkify: true
    });

    $('md-input').oninput = () => {
      result.value = md.render($('md-input').value);
    };
  }

  // IMAGE TOOLS
  const fileInput = $('image-file');
  if (!fileInput) return;

  const preview = $('preview');
  let image = null;
  let sourceName = 'image';

  fileInput.onchange = function () {
    const file = fileInput.files[0];
    image = null;
    preview.hidden = true;
    preview.removeAttribute('src');
    if (result) result.value = '';

    if (!file) return;

    if (!file.type.startsWith('image/')) {
      msg('Please select a valid image.');
      return;
    }

    if (file.size > 25 * 1024 * 1024) {
      msg('Maximum file size is 25 MB.');
      return;
    }

    sourceName = file.name.replace(/\.[^.]+$/, '');
    const reader = new FileReader();

    reader.onerror = () => msg('Unable to read image.');

    reader.onload = function () {
      const img = new Image();

      img.onerror = () => msg('Unsupported image.');

      img.onload = function () {
        image = img;
        preview.src = reader.result;
        preview.hidden = false;

        if (result) result.value = reader.result;

        if ($('width')) {
          $('width').value = img.naturalWidth;
          $('height').value = img.naturalHeight;
        }

        msg(img.naturalWidth + ' × ' +
            img.naturalHeight + ' pixels');
      };

      img.src = reader.result;
    };

    reader.readAsDataURL(file);
  };

  if ($('width')) {
    $('width').oninput = function () {
      if (image && $('ratio').checked) {
        $('height').value = Math.max(1, Math.round(
          Number(this.value) *
          image.naturalHeight / image.naturalWidth
        ));
      }
    };

    $('height').oninput = function () {
      if (image && $('ratio').checked) {
        $('width').value = Math.max(1, Math.round(
          Number(this.value) *
          image.naturalWidth / image.naturalHeight
        ));
      }
    };
  }

  if ($('convert')) {
    $('convert').onclick = function () {
      if (!image) {
        msg('Please upload an image first.');
        return;
      }

      const width = $('width')
        ? Number($('width').value)
        : image.naturalWidth;

      const height = $('height')
        ? Number($('height').value)
        : image.naturalHeight;

      if (!Number.isInteger(width) ||
          !Number.isInteger(height) ||
          width < 1 || height < 1 ||
          width > 8192 || height > 8192 ||
          width * height > 16000000) {
        msg('Invalid dimensions or image too large.');
        return;
      }

      const format = $('format')
        ? $('format').value : 'image/png';

      try {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');

        if (format === 'image/jpeg') {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, width, height);
        }

        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(image, 0, 0, width, height);

        canvas.toBlob(function (blob) {
          if (!blob || blob.type !== format) {
            msg('This output format is unsupported.');
            return;
          }

          const ext = {
            'image/png': 'png',
            'image/jpeg': 'jpg',
            'image/webp': 'webp'
          }[format];

          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = sourceName + '-toolhub.' + ext;
          document.body.appendChild(a);
          a.click();
          a.remove();

          setTimeout(() => URL.revokeObjectURL(url), 3000);
          msg('Image ready: ' + width + ' × ' + height);
        }, format, 0.92);

      } catch (e) {
        msg('Image processing failed: ' + e.message);
      }
    };
  }
})();
