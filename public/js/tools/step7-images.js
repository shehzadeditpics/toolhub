(function () {
  const $ = TW.$;
  const tool = $('image-tool').dataset.tool;
  const preview = $('preview');
  let image = null;
  let file = null;
  let url = null;

  const msg = text => $('status').textContent = text;
  const num = id => Number($(id).value);

  $('reset').onclick = () => location.reload();

  $('file').onchange = function () {
    image = null;
    preview.hidden = true;
    if (url) URL.revokeObjectURL(url);

    file = this.files[0];
    if (!file) return;

    if (file.size > 25 * 1024 * 1024) {
      msg('Maximum file size: 25 MB');
      return;
    }

    const selected = file;
    url = URL.createObjectURL(file);
    const img = new Image();

    img.onerror = () => msg('Unsupported image.');

    img.onload = function () {
      if (file !== selected) return;
      if (img.naturalWidth * img.naturalHeight > 16000000) {
        msg('Maximum image size: 16 megapixels.');
        return;
      }

      image = img;
      preview.src = img.src;
      preview.hidden = false;

      if ($('w')) {
        $('w').value = img.naturalWidth;
        $('h').value = img.naturalHeight;
      }

      msg(img.naturalWidth + ' × ' +
          img.naturalHeight + ' px | ' +
          (file.size / 1024).toFixed(1) + ' KB');
    };

    img.src = url;
  };

  if ($('quality')) {
    $('quality').oninput = function () {
      $('quality-label').textContent = this.value + '%';
    };
  }

  function download(blob, ext) {
    const link = document.createElement('a');
    const href = URL.createObjectURL(blob);
    link.href = href;
    link.download = 'toolhub-' + tool + '.' + ext;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(href), 3000);

    msg('Output: ' + (blob.size / 1024).toFixed(1) + ' KB');
  }

  async function setDPI(blob, dpi) {
    const bytes = new Uint8Array(await blob.arrayBuffer());

    if (bytes[0] !== 255 || bytes[1] !== 216)
      throw new Error('Invalid JPEG');

    if (bytes[2] === 255 && bytes[3] === 224 &&
        bytes[6] === 74 && bytes[7] === 70 &&
        bytes[8] === 73 && bytes[9] === 70) {
      bytes[13] = 1;
      bytes[14] = dpi >> 8;
      bytes[15] = dpi & 255;
      bytes[16] = dpi >> 8;
      bytes[17] = dpi & 255;
      return new Blob([bytes], {type:'image/jpeg'});
    }

    const jfif = new Uint8Array([
      255,224,0,16,74,70,73,70,0,1,1,1,
      dpi >> 8,dpi & 255,
      dpi >> 8,dpi & 255,0,0
    ]);

    return new Blob([
      bytes.slice(0,2), jfif, bytes.slice(2)
    ], {type:'image/jpeg'});
  }

  if (tool === 'color-extractor') {
    preview.onclick = function (e) {
      if (!image) return;

      const rect = preview.getBoundingClientRect();
      const x = Math.max(0, Math.min(image.naturalWidth-1,
        Math.floor((e.clientX-rect.left) *
        image.naturalWidth/rect.width)));

      const y = Math.max(0, Math.min(image.naturalHeight-1,
        Math.floor((e.clientY-rect.top) *
        image.naturalHeight/rect.height)));

      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(image,x,y,1,1,0,0,1,1);

      const p = ctx.getImageData(0,0,1,1).data;
      const hex = '#' + Array.from(p.slice(0,3))
        .map(v => v.toString(16).padStart(2,'0')).join('');

      $('swatch').style.background = hex;
      $('color-result').value = hex.toUpperCase();
    };

    $('copy-color').onclick = () =>
      TW.copy($('color-result').value, () => msg('Copied!'));

    return;
  }

  $('process').onclick = async function () {
    if (!image) {
      msg('Upload an image first.');
      return;
    }

    try {
      let sx = 0, sy = 0;
      let sw = image.naturalWidth;
      let sh = image.naturalHeight;
      let w = sw, h = sh;
      let dpi = 0;
      let quality = 0.95;
      let format = 'image/jpeg';

      if (tool === 'image-compressor') {
        quality = num('quality') / 100;
      }

      if (tool === 'image-cropper') {
        sx = num('x');
        sy = num('y');
        w = sw = num('w');
        h = sh = num('h');
        format = 'image/png';

        if (sx < 0 || sy < 0 ||
            sx + sw > image.naturalWidth ||
            sy + sh > image.naturalHeight)
          throw new Error('Crop exceeds image boundaries.');
      }

      if (tool === 'dpi-changer') {
        dpi = num('dpi');
        if (!Number.isInteger(dpi) || dpi < 1 || dpi > 2400)
          throw new Error('Enter DPI between 1 and 2400.');

        if (file.type === 'image/jpeg') {
          download(await setDPI(file,dpi),'jpg');
          return;
        }
      }

      if (tool === 'passport-photo-maker') {
        dpi = num('pdpi');

        if (!Number.isInteger(dpi) || dpi < 1 || dpi > 2400)
          throw new Error('Invalid DPI.');

        w = Math.round(num('pw') / 25.4 * dpi);
        h = Math.round(num('ph') / 25.4 * dpi);

        if (w > 0 && h > 0) {
          const ratio = w / h;
          if (sw / sh > ratio) {
            sw = sh * ratio;
            sx = (image.naturalWidth - sw) / 2;
          } else {
            sh = sw / ratio;
            sy = (image.naturalHeight - sh) / 2;
          }
        }
      }

      if (![w,h].every(Number.isInteger) ||
          w < 1 || h < 1 ||
          w > 8192 || h > 8192 ||
          w*h > 16000000)
        throw new Error('Invalid output dimensions.');

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;

      const ctx = canvas.getContext('2d');

      if (format === 'image/jpeg') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0,0,w,h);
      }

      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(image,sx,sy,sw,sh,0,0,w,h);

      let blob = await new Promise(resolve =>
        canvas.toBlob(resolve,format,quality));

      if (!blob) throw new Error('Processing failed.');

      if (dpi) blob = await setDPI(blob,dpi);

      if (tool === 'image-compressor' && blob.size >= file.size) {
        msg('Output is not smaller. Try lower quality.');
        return;
      }

      download(blob,format === 'image/png' ? 'png' : 'jpg');

    } catch(e) {
      msg(e.message);
    }
  };
})();
