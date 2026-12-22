(() => {
'use strict';

const $ = id => document.getElementById(id);
const root = $('step9-tool');
if (!root) return;

const type = root.dataset.type;
let workbook = null;
let result = null;
let qrOptions = null;
let generation = 0;

function status(message, error = false) {
  $('status').textContent = message;
  $('status').style.color = error ? '#dc2626' : '#16a34a';
}

function save(data, name, mime) {
  const blob = data instanceof Blob ? data :
    new Blob([data], {type:mime});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function checkFile(file) {
  if (!file) throw new Error('Please select a file.');
  if (file.size > 10 * 1024 * 1024)
    throw new Error('Maximum file size is 10 MB.');
}

function makeWorkbook(rows) {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    wb, XLSX.utils.json_to_sheet(rows), 'Sheet1'
  );
  return XLSX.write(wb, {
    bookType:'xlsx', type:'array'
  });
}

if ($('file')) {
  $('file').addEventListener('change', async () => {
    const current = ++generation;
    workbook = null;
    result = null;
    $('sheet').replaceChildren();
    $('output').value = '';

    try {
      const file = $('file').files[0];
      checkFile(file);

      if (file.name.toLowerCase().endsWith('.xml')) {
        if (type !== 'xml') throw new Error('Unsupported file.');
        $('direction').value = 'xml-excel';
        status('XML file loaded.');
        return;
      }

      const buffer = await file.arrayBuffer();
      if (current !== generation) return;

      workbook = XLSX.read(buffer, {
        type:'array', sheetRows:50001, raw: /\.csv$/i.test(file.name)
      });

      workbook.SheetNames.forEach(name => {
        $('sheet').add(new Option(name, name));
      });

      if ($('direction'))
        $('direction').value = 'excel-xml';

      status('File loaded successfully.');
    } catch (e) {
      status(e.message, true);
    }
  });
}

$('process').addEventListener('click', async () => {
  const current = ++generation;
  result = null;
  qrOptions = null;
  $('process').disabled = true;

  try {

    if (['excel','csv','xml'].includes(type)) {
      checkFile($('file').files[0]);

      if (type === 'xml' &&
          $('direction').value === 'xml-excel') {

        const xml = await $('file').files[0].text();
        if (current !== generation) return;

        if (/<!DOCTYPE|<!ENTITY/i.test(xml))
          throw new Error('XML entities are not supported.');

        if (FXP.XMLValidator.validate(xml) !== true)
          throw new Error('Invalid XML document.');

        const parsed = new FXP.XMLParser({
          processEntities:false,
          parseTagValue:false,
          ignoreAttributes:false
        }).parse(xml);

        const records = parsed.rows?.row;
        if (!records)
          throw new Error('Expected XML format: rows containing row elements.');

        const rows = Array.isArray(records) ?
          records : [records];

        if (rows.length > 50000)
          throw new Error('Maximum 50,000 rows.');

        $('output').value = JSON.stringify(rows,null,2);
        result = {
          data:makeWorkbook(rows),
          name:'converted.xlsx',
          mime:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        };

      } else {

        if (!workbook)
          throw new Error('Please upload a valid spreadsheet.');

        const sheet = workbook.Sheets[$('sheet').value];

        const rows = XLSX.utils.sheet_to_json(sheet, {
          defval:''
        });

        if (rows.length > 50000)
          throw new Error('Maximum 50,000 rows.');

        if (type === 'excel') {
          const json = JSON.stringify(rows,null,2);
          $('output').value = json;
          result = {
            data:json, name:'converted.json',
            mime:'application/json'
          };
        }

        if (type === 'csv') {
          $('output').value = JSON.stringify(rows,null,2);
          result = {
            data:makeWorkbook(rows),
            name:'converted.xlsx',
            mime:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
          };
        }

        if (type === 'xml') {
          const xml = new FXP.XMLBuilder({
            format:true,
            ignoreAttributes:true
          }).build({rows:{row:rows}});

          if (FXP.XMLValidator.validate(xml) !== true)
            throw new Error('Column names must be valid XML tag names.');

          $('output').value = xml;
          result = {
            data:xml, name:'converted.xml',
            mime:'application/xml'
          };
        }
      }
    }

    if (type === 'qr') {
      const text = $('content').value.trim();
      if (!text) throw new Error('Enter QR content.');

      const options = {
        width:Number($('size').value),
        margin:4,
        errorCorrectionLevel:$('correction').value,
        color:{
          dark:$('foreground').value,
          light:$('background').value
        }
      };

      if (options.color.dark === options.color.light)
        throw new Error('Choose different QR colors.');

      const canvas = $('qr-preview');
      await QRCode.toCanvas(canvas,text,options);

      if (current !== generation) return;

      const logo = $('logo').files[0];

      if (logo) {
        if (logo.size > 5 * 1024 * 1024)
          throw new Error('Logo must be under 5 MB.');

        if (options.errorCorrectionLevel !== 'H')
          throw new Error('Use H correction with a logo.');

        const url = URL.createObjectURL(logo);

        try {
          const img = new Image();
          img.src = url;
          await img.decode();
          if (current !== generation) return;

          const ctx = canvas.getContext('2d');
          const s = canvas.width * 0.16;
          const ratio = Math.min(s/img.width,s/img.height);
          const w = img.width*ratio;
          const h = img.height*ratio;
          const x = (canvas.width-w)/2;
          const y = (canvas.height-h)/2;

          ctx.fillStyle = options.color.light;
          ctx.fillRect(x-4,y-4,w+8,h+8);
          ctx.drawImage(img,x,y,w,h);
        } finally {
          URL.revokeObjectURL(url);
        }
      }

      const blob = await new Promise(resolve =>
        canvas.toBlob(resolve,'image/png')
      );

      if (current !== generation) return;
      if (!blob) throw new Error('PNG export failed.');

      qrOptions = logo ? null : {text,options};
      result = {
        data:blob,name:'qrcode.png',mime:'image/png'
      };
    }

    if (type === 'barcode') {
      const text = $('content').value.trim();
      if (!text) throw new Error('Enter barcode value.');
      if (text.length > 200)
        throw new Error('Maximum 200 characters.');

      JsBarcode($('barcode-preview'),text,{
        format:$('format').value,
        lineColor:$('foreground').value,
        background:$('background').value,
        width:2,
        height:100,
        displayValue:true,
        margin:15
      });

      const svg = new XMLSerializer()
        .serializeToString($('barcode-preview'));

      result = {
        data:svg,name:'barcode.svg',
        mime:'image/svg+xml'
      };
    }

    status('Generated successfully.');

  } catch(e) {
    result = null;
    status(e.message,true);
  } finally {
    $('process').disabled = false;
  }
});

$('download').addEventListener('click', async () => {
  try {
    if (!result) throw new Error('Generate output first.');

    if (type === 'barcode') {
      const url = URL.createObjectURL(
        new Blob([result.data],{type:result.mime})
      );

      try {
        const img = new Image();
        img.src = url;
        await img.decode();

        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth * 2;
        canvas.height = img.naturalHeight * 2;
        canvas.getContext('2d').drawImage(
          img,0,0,canvas.width,canvas.height
        );

        const blob = await new Promise(resolve =>
          canvas.toBlob(resolve,'image/png')
        );

        if (!blob) throw new Error('PNG export failed.');
        save(blob,'barcode.png','image/png');
      } finally {
        URL.revokeObjectURL(url);
      }

    } else {
      save(result.data,result.name,result.mime);
    }
  } catch(e) {
    status(e.message,true);
  }
});

if ($('svg-download')) {
  $('svg-download').addEventListener('click',async () => {
    try {
      if (!result) throw new Error('Generate output first.');

      if (type === 'barcode') {
        save(result.data,'barcode.svg','image/svg+xml');
      } else {
        if (!qrOptions)
          throw new Error('SVG export requires a QR without a logo.');

        const qr = QRCode.create(
          qrOptions.text,qrOptions.options
        );
        const n = qr.modules.size;
        const total = n+8;
        const colors = qrOptions.options.color;
        let path = '';

        for(let y=0;y<n;y++)
          for(let x=0;x<n;x++)
            if(qr.modules.get(y,x))
              path += `M${x+4} ${y+4}h1v1h-1z`;

        const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="${colors.light}"/><path d="${path}" fill="${colors.dark}"/></svg>`;

        save(svg,'qrcode.svg','image/svg+xml');
      }
    } catch(e) {
      status(e.message,true);
    }
  });
}

$('reset').addEventListener('click', () => {
  location.reload();
});

})();
