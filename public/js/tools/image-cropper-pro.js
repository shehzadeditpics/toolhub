(function () {
  const $ = id => document.getElementById(id);
  const image = $('crop-image');
  const editor = $('crop-editor');
  const fileInput = $('crop-file');

  let cropper = null;
  let objectURL = null;
  let sx = 1;
  let sy = 1;
  let ready = false;
  let frame = 0;
  let generation = 0;

  const status = text =>
    $('crop-status').textContent = text;

  function cleanup() {
    ready = false;
    cancelAnimationFrame(frame);

    if (cropper) {
      cropper.destroy();
      cropper = null;
    }

    if (objectURL) {
      URL.revokeObjectURL(objectURL);
      objectURL = null;
    }

    image.removeAttribute('src');
  }

  function updatePreview() {
    if (!ready || !cropper) return;

    cancelAnimationFrame(frame);

    frame = requestAnimationFrame(() => {
      if (!ready || !cropper) return;

      const data = cropper.getData(true);

      $('crop-size').textContent =
        data.width + ' × ' + data.height + ' px';

      const cropped = cropper.getCroppedCanvas({
        maxWidth: 480,
        maxHeight: 480,
        imageSmoothingEnabled: true,
        imageSmoothingQuality: 'high'
      });

      if (!cropped) return;

      const canvas = $('crop-preview');
      canvas.width = cropped.width;
      canvas.height = cropped.height;

      canvas.getContext('2d')
        .drawImage(cropped, 0, 0);
    });
  }

  function selectRatio(button) {
    document.querySelectorAll('[data-ratio]')
      .forEach(b => {
        b.classList.toggle('bg-primary', b === button);
        b.classList.toggle('bg-background-light', b !== button);
        b.classList.toggle('dark:bg-background-dark', b !== button);
      });
  }

  fileInput.onchange = function () {
    const file = this.files[0];
    const current = ++generation;

    cleanup();
    editor.hidden = true;

    if (!file) return;

    if (file.size > 25 * 1024 * 1024) {
      status('Maximum file size is 25 MB.');
      return;
    }

    if (!['image/jpeg','image/png','image/webp']
      .includes(file.type)) {
      status('Select a JPG, PNG or WebP image.');
      return;
    }

    objectURL = URL.createObjectURL(file);

    image.onerror = function () {
      if (current !== generation) return;
      cleanup();
      status('Unable to open image.');
    };

    image.onload = function () {
      if (current !== generation) return;

      image.onload = null;

      if (image.naturalWidth *
          image.naturalHeight > 24000000) {
        cleanup();
        status('Maximum image size is 24 megapixels.');
        return;
      }

      editor.hidden = false;
      sx = sy = 1;

      selectRatio(
        document.querySelector('[data-ratio="free"]')
      );

      cropper = new Cropper(image, {
        viewMode: 1,
        dragMode: 'move',
        aspectRatio: NaN,
        autoCropArea: 0.8,
        responsive: true,
        background: true,
        movable: true,
        zoomable: true,
        zoomOnTouch: true,
        zoomOnWheel: true,
        rotatable: true,
        scalable: true,
        cropBoxMovable: true,
        cropBoxResizable: true,
        toggleDragModeOnDblclick: false,

        ready() {
          ready = true;
          updatePreview();
          status('Drag the crop box to adjust your image.');
        },

        crop() {
          updatePreview();
        }
      });
    };

    image.src = objectURL;
  };

  document.querySelectorAll('[data-ratio]')
    .forEach(button => {
      button.onclick = function () {
        if (!ready) return;

        const ratio = this.dataset.ratio;

        cropper.setAspectRatio(
          ratio === 'free' ? NaN : Number(ratio)
        );

        selectRatio(this);
        updatePreview();
      };
    });

  $('rotate-left').onclick = () => {
    if (ready) cropper.rotate(-90);
  };

  $('rotate-right').onclick = () => {
    if (ready) cropper.rotate(90);
  };

  $('flip-x').onclick = () => {
    if (ready) {
      sx *= -1;
      cropper.scaleX(sx);
    }
  };

  $('flip-y').onclick = () => {
    if (ready) {
      sy *= -1;
      cropper.scaleY(sy);
    }
  };

  $('zoom-in').onclick = () => {
    if (ready) cropper.zoom(0.1);
  };

  $('zoom-out').onclick = () => {
    if (ready) cropper.zoom(-0.1);
  };

  $('crop-reset').onclick = () => {
    if (!ready) return;

    sx = sy = 1;
    cropper.reset();
    cropper.setAspectRatio(NaN);

    selectRatio(
      document.querySelector('[data-ratio="free"]')
    );

    updatePreview();
  };

  $('crop-new').onclick = () => {
    fileInput.value = '';
    fileInput.click();
  };

  $('crop-download').onclick = function () {
    if (!ready) return;

    const format = $('crop-format').value;
    const button = this;

    button.disabled = true;
    status('Preparing image...');

    try {
      const canvas = cropper.getCroppedCanvas({
        maxWidth: 4096,
        maxHeight: 4096,
        fillColor: format === 'image/jpeg'
          ? '#ffffff' : 'transparent',
        imageSmoothingEnabled: true,
        imageSmoothingQuality: 'high'
      });

      if (!canvas) throw new Error('Crop failed.');

      canvas.toBlob(blob => {
        button.disabled = false;

        if (!blob || blob.type !== format) {
          status('Output format unsupported.');
          return;
        }

        const ext = {
          'image/png': 'png',
          'image/jpeg': 'jpg',
          'image/webp': 'webp'
        }[format];

        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');

        link.href = url;
        link.download = 'toolhub-cropped.' + ext;

        document.body.appendChild(link);
        link.click();
        link.remove();

        setTimeout(() =>
          URL.revokeObjectURL(url), 3000);

        status('Downloaded: ' +
          canvas.width + ' × ' +
          canvas.height + ' px');

      }, format, 0.95);

    } catch (error) {
      button.disabled = false;
      status(error.message);
    }
  };

  window.addEventListener('pagehide', cleanup);
})();
