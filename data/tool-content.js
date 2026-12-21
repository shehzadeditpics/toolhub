// Har tool page ke neeche dikhne wala content: How to use, Learn more, FAQs.
// Specific content jahan likha hai wahan wo use hota hai, baaki tools ke liye category ke hisaab se generic content ban jata hai.
const categories = require('./categories');
const UPDATED = 'December 21, 2026';
const s = (lead, text) => ({ lead, text });
const f = (q, a) => ({ q, a });

const specific = {
  'json-formatter': {
    steps: [s('Paste your JSON.', 'Drop raw, minified or messy JSON into the input box.'), s('Choose your options.', 'Pick 2 spaces, 4 spaces or tabs, and turn on Sort keys if you want keys in alphabetical order.'), s('Format or minify.', 'Format makes it readable, Minify strips every extra space to save bytes. Errors show the exact line and column.'), s('Copy or save.', 'Copy the result or save it as a .json file.')],
    learn: ['A JSON formatter turns compact or messy JSON into a clean, indented layout that is easy to read and debug. It also validates the data, so a missing comma or an extra bracket is pointed out right away.', 'Everything runs in your browser, so API responses and config files with private data never leave your device.'],
    faqs: [f('Is my JSON uploaded anywhere?', 'No. The JSON is parsed and formatted entirely in your browser.'), f('What is the difference between Format and Minify?', 'Format adds line breaks and indentation for reading. Minify removes all optional whitespace to make the file as small as possible.'), f('Why does my JSON show as invalid?', 'The most common causes are trailing commas, single quotes instead of double quotes, unquoted keys and comments. The error message shows where the parser stopped.')]
  },
  'base64-tool': {
    steps: [s('Enter your input.', 'Type or paste plain text to encode, or a Base64 string to decode.'), s('Pick a direction.', 'Press Encode to get Base64, or Decode to get the original text back.'), s('Use URL-safe if needed.', 'Turn on URL-safe to replace + and / with - and _ and drop the = padding.'), s('Copy the result.', 'Use Copy, or Swap to move the output back into the input.')],
    learn: ['Base64 represents binary data using 64 printable characters, which makes it safe to put inside JSON, URLs, emails and data URIs. This tool handles full Unicode, so emoji and non-Latin text such as Hindi round-trip correctly.'],
    faqs: [f('Is Base64 a form of encryption?', 'No. Base64 is only an encoding. Anyone can decode it, so never use it to protect secrets.'), f('What is URL-safe Base64?', 'It swaps + and / for - and _ so the string can be used in URLs and file names without escaping.'), f('Why does decoding fail?', 'The input may contain characters outside the Base64 alphabet, or the data may be binary rather than text.')]
  },
  'case-converter': {
    steps: [s('Paste your text.', 'Type or paste any text, one or many lines.'), s('Choose a style.', 'Pick UPPERCASE, lowercase, Title Case, Sentence case, camelCase, PascalCase, snake_case, kebab-case or CONSTANT_CASE.'), s('Check the output.', 'The result updates as you keep typing.'), s('Copy it.', 'Press Copy to use the converted text anywhere.')],
    learn: ['Case conversion saves time when you rename variables, write headings or clean up text copied from other sources. Programming styles such as camelCase and snake_case are applied line by line, so lists of names convert in one go.'],
    faqs: [f('What is the difference between camelCase and PascalCase?', 'camelCase starts with a lowercase letter (userName). PascalCase capitalizes every word, including the first (UserName).'), f('Does it work with other languages?', 'Yes for scripts that have letter case, such as Latin, Greek and Cyrillic. Scripts like Devanagari have no upper or lower case, so those letters stay the same.'), f('Are line breaks kept?', 'Yes. Each line is converted separately and the line breaks stay in place.')]
  },
  'word-counter': {
    steps: [s('Paste or type your text.', 'Counts update live as you write.'), s('Read the statistics.', 'See words, characters, characters without spaces, sentences and paragraphs.'), s('Check the timings.', 'Reading time assumes 200 words per minute and speaking time 130 words per minute.')],
    learn: ['A word counter helps you stay within limits for essays, social posts, meta descriptions and captions. Counting is Unicode aware, so Hindi and other non-English text is counted correctly.'],
    faqs: [f('How is reading time calculated?', 'We divide the word count by 200 words per minute, a typical adult reading speed.'), f('Are emoji counted as one character?', 'Yes. Each emoji counts as a single character, even though it uses more bytes internally.'), f('What counts as a paragraph?', 'A block of text separated from the next one by at least one empty line.')]
  },
  'uuid-generator': {
    steps: [s('Set how many.', 'Enter a count from 1 to 500.'), s('Choose the format.', 'Turn on Uppercase or No hyphens to match what your system expects.'), s('Generate.', 'Press Generate for a fresh batch of version 4 UUIDs.'), s('Copy the list.', 'One UUID per line, ready to paste.')],
    learn: ['A UUID is a 128-bit identifier that is practically unique without needing a central authority. Version 4 UUIDs are built from random numbers, which makes them a popular choice for database keys, file names and request IDs.'],
    faqs: [f('Can two UUIDs ever be the same?', 'It is theoretically possible but so unlikely that it can be ignored in practice. Your browser uses its secure random number generator.'), f('What is the difference between UUID v1 and v4?', 'Version 1 is based on time and device information. Version 4 is random and reveals nothing about when or where it was made.'), f('Are the UUIDs stored?', 'No. They are created in your browser and disappear when you leave the page.')]
  },
  'contrast-checker': {
    steps: [s('Pick the two colors.', 'Choose a text color and a background color, or type their HEX codes.'), s('Read the ratio.', 'The contrast ratio is shown from 1:1 (no contrast) to 21:1 (black on white).'), s('Check the results.', 'See whether the pair passes WCAG AA and AAA for normal text, large text and UI components.'), s('Adjust until it passes.', 'Use Swap to flip the colors and try again.')],
    learn: ['Good contrast makes text readable for everyone, including people with low vision. WCAG 2.1 asks for a ratio of at least 4.5:1 for normal text at level AA and 7:1 at level AAA.'],
    faqs: [f('What counts as large text?', 'Text of 24px (18pt) or larger, or 18.66px (14pt) or larger in bold.'), f('Which level should I aim for?', 'AA is the usual legal and practical target. Aim for AAA on body text where you can.'), f('Does the ratio depend on which color is the text?', 'No. The ratio is the same if you swap the two colors.')]
  },
  'lorem-ipsum': {
    steps: [s('Choose a unit.', 'Generate paragraphs, sentences or words.'), s('Set the amount.', 'Enter how many you need.'), s('Start with the classic line (optional).', 'Keep Start with "Lorem ipsum" on for the traditional opening.'), s('Copy the text.', 'Paste it into your design or layout.')],
    learn: ['Lorem ipsum is placeholder text used to fill layouts before real content is ready. Because the words carry no meaning, reviewers focus on the design instead of reading the copy.'],
    faqs: [f('What does lorem ipsum mean?', 'It is scrambled Latin adapted from a work by Cicero. It has no real meaning in this form.'), f('Is the text random each time?', 'Yes. Every click produces new text, apart from the optional classic first sentence.'), f('Should I publish placeholder text?', 'No. Replace it with real content before launch, as it can hurt both users and search results.')]
  },
  'file-size-calc': {
    steps: [s('Enter a size.', 'Type a number and choose its unit, from bytes to petabytes.'), s('Choose the standard.', 'Use 1000 for decimal units (as storage makers do) or 1024 for binary units.'), s('Read the conversions.', 'See the same size in every unit at once.'), s('Estimate download time.', 'Enter your internet speed in Mbps to see how long a transfer takes.')],
    learn: ['File sizes can be written in decimal (1 KB = 1000 bytes) or binary (1 KB = 1024 bytes) units. This calculator shows both, so you can match what your operating system, phone or hosting plan reports.'],
    faqs: [f('Why does my 1 TB drive show less space?', 'Manufacturers count 1 TB as 1000 billion bytes, while many operating systems divide by 1024 each step and show a smaller number.'), f('Is the download time exact?', 'No. It is a best-case estimate. Real speeds depend on your network, the server and protocol overhead.'), f('What is Mbps?', 'Megabits per second. Divide by 8 to get megabytes per second.')]
  },
  'css-minifier': {
    steps: [s('Paste your CSS.', 'Add a stylesheet or just a few rules.'), s('Pick an action.', 'Minify removes comments and whitespace. Beautify reformats messy CSS with consistent indentation.'), s('Check the size.', 'The status line shows the size before and after.'), s('Copy the output.', 'Use it in your project or build step.')],
    learn: ['Minified CSS loads faster because the file is smaller. This tool is careful with strings, url() values and calc() expressions, and it keeps important /*! license */ comments.'],
    faqs: [f('Will minifying change how my page looks?', 'It should not. Only comments and unnecessary whitespace are removed. The rules themselves are untouched.'), f('Are my comments kept?', 'Normal comments are removed. Comments that start with /*! are kept, as they usually hold licenses.'), f('Can I undo minification?', 'Use Beautify to get readable CSS back. Original comments cannot be restored.')]
  },
  'regex-tester': {
    steps: [s('Enter a pattern.', 'Type your regular expression without the surrounding slashes.'), s('Set the flags.', 'Toggle g (all matches), i (ignore case), m (multiline), s (dot matches newline) and u (Unicode).'), s('Add test text.', 'Matches are highlighted as you type.'), s('Inspect and replace.', 'See each match, its position and capture groups, and try a replacement such as $2-$1.')],
    learn: ['Regular expressions describe text patterns for searching, validating and replacing. This tester uses your browser\'s JavaScript engine, so what you see is exactly how the pattern behaves in JavaScript.'],
    faqs: [f('Why does my pattern find nothing?', 'Check the flags (for example i for case) and escape special characters such as . ( ) and ? with a backslash.'), f('Is this the same as PCRE or Python?', 'Mostly, but some features differ. This tool follows JavaScript regular expression rules.'), f('Why are only some matches shown?', 'Turn on the g flag to find every match. At most 1000 matches are listed.')]
  },
  'color-picker': {
    steps: [s('Pick a color.', 'Use the color selector, or type a value in any format.'), s('Read every format.', 'HEX, RGB, HSL and CMYK update together.'), s('Edit any field.', 'Typing a valid value in HEX, RGB or HSL updates the rest.'), s('Copy what you need.', 'Each format has its own Copy button.')],
    learn: ['Designers and developers use different color notations. This picker converts between them instantly, so a color from a design file can be used in CSS without manual math.'],
    faqs: [f('What is the difference between RGB and HSL?', 'RGB mixes red, green and blue light. HSL describes a color by hue, saturation and lightness, which is easier to tweak by hand.'), f('Is the CMYK value exact?', 'It is a simple mathematical conversion. Real print results depend on the printer and paper, so use it as an estimate.'), f('Which formats can I type?', 'HEX such as #f0f010 or #ff0, rgb(240, 240, 16) and hsl(60, 90%, 50%).')]
  },
  'gradient-generator': {
    steps: [s('Choose a type.', 'Pick linear, radial or conic.'), s('Set the angle.', 'Drag the angle slider for linear and conic gradients.'), s('Edit the colors.', 'Change each color and its position, or add up to six color stops.'), s('Copy the CSS.', 'Copy the ready-to-use background declaration.')],
    learn: ['CSS gradients draw smooth color transitions without images, so they load instantly and scale to any screen. Use Random to explore ideas, then fine-tune the stops.'],
    faqs: [f('What is the difference between the gradient types?', 'Linear blends along a straight line, radial spreads out from a center point, and conic sweeps around a center like a color wheel.'), f('Do gradients work in all browsers?', 'Yes, linear and radial gradients work in every modern browser, and conic gradients are supported in all current major browsers.'), f('How do I use the CSS?', 'Paste the line into a rule, for example .hero { background: linear-gradient(...); }.')]
  },
  'oklch-color-picker': {
    steps: [s('Move the sliders.', 'Adjust Lightness, Chroma and Hue to shape your color.'), s('Or start from a HEX.', 'Type a HEX color to see its OKLCH values.'), s('Watch the gamut note.', 'If the color is outside sRGB, the HEX shown is the closest color that fits.'), s('Copy the CSS.', 'Use the oklch() value directly in modern CSS.')],
    learn: ['OKLCH is a color space designed so that equal changes in its numbers look like equal changes to the eye. That makes it great for building consistent palettes, where colors with the same lightness really look equally bright.'],
    faqs: [f('What do L, C and H mean?', 'L is lightness from 0 to 1, C is chroma (how vivid the color is) and H is the hue angle from 0 to 360 degrees.'), f('Why is my color out of gamut?', 'Very vivid colors may not exist in sRGB. Modern displays can show some of them, but the HEX fallback is reduced to fit sRGB.'), f('Is oklch() supported in browsers?', 'Yes, all current major browsers support it. For older browsers, provide a HEX fallback first.')]
  },
  'text-to-speech': {
    steps: [s('Enter your text.', 'Type or paste what you want to hear.'), s('Choose a voice.', 'Voices come from your device. Those matching your language are listed first.'), s('Tune speed and pitch.', 'Slow it down for clarity or speed it up to save time.'), s('Press Speak.', 'Use Pause and Stop to control playback.')],
    learn: ['This tool uses the speech engine built into your browser and device, so it works without any account. The available voices and languages depend on your phone or computer, and long text is read in short pieces so playback does not stop halfway.'],
    faqs: [f('Why are there no voices, or no Hindi voice?', 'Voices are installed on your device. Check your system text-to-speech settings to add more languages.'), f('Can I download the audio?', 'No. Browsers play speech directly and do not give access to a recording.'), f('Does it work offline?', 'It can, if your device has offline voices installed. Some voices need an internet connection.')]
  },
  'audio-trimmer': {
    steps: [s('Choose an audio file.', 'Select an MP3, WAV, M4A or OGG file from your device.'), s('Set the start and end.', 'Drag the Start and End sliders. The highlighted area on the waveform is what you keep.'), s('Preview.', 'Play the selection to check it.'), s('Save.', 'Download the trimmed clip as a WAV file.')],
    learn: ['Trimming lets you cut ringtones, voice notes and clips without installing an app. The file is decoded in your browser and the selected part is exported as uncompressed WAV, so quality is kept but the file is larger than an MP3.'],
    faqs: [f('Is my audio uploaded?', 'No. The file is processed on your device and never leaves it.'), f('Why is the saved file a WAV?', 'WAV needs no extra encoder and keeps full quality. You can convert it to MP3 later if size matters.'), f('Why does a very long file fail?', 'The whole file is decoded in memory, so very long recordings can exceed what a phone can handle.')]
  },
  'json-to-dart': {
    steps: [s('Paste your JSON.', 'Use an object, or an array of objects.'), s('Name the root class.', 'Nested objects get class names from their keys.'), s('Generate.', 'Classes with fromJson and toJson are created, with Dart null safety.'), s('Copy or download.', 'Copy the code or save it as a .dart file.')],
    learn: ['Writing model classes by hand for API responses is slow and error prone. This tool reads your JSON, works out the field types and builds typed Dart classes with serialization methods for Flutter projects. Fields that are missing or null in the sample become nullable.'],
    faqs: [f('How are optional fields detected?', 'A key that is null or missing in at least one sample object becomes nullable (for example String?).'), f('How are numbers typed?', 'Whole numbers become int. If a field mixes whole and decimal numbers it becomes double.'), f('Does it use json_serializable?', 'No. It generates plain Dart code with no packages or build step.')]
  }
};

const generic = {
  'Image Tools': { steps: (n) => [s('Add your image.', 'Choose a photo from your device or drop it into the box.'), s('Adjust the options.', `Set the options you need in ${n}.`), s('Preview the result.', 'Check the preview before you save.'), s('Download.', 'Save the finished image to your device.')], privacy: 'Your images are processed in your browser and are not uploaded to a server.' },
  'PDF Tools': { steps: (n) => [s('Add your PDF.', 'Choose a file from your device or drop it into the box.'), s('Adjust the options.', `Set what you need in ${n}.`), s('Process the file.', 'Press the main action button and wait a moment.'), s('Download.', 'Save the new PDF to your device.')], privacy: 'Your PDFs are processed in your browser and are not uploaded to a server.' },
  'Developer Tools': { steps: (n) => [s('Paste your input.', 'Add the code or data you want to work with.'), s('Choose the options.', `Set the options for ${n}.`), s('Run the tool.', 'The result appears right away.'), s('Copy the output.', 'Use Copy or download the result.')], privacy: 'Your code and data stay in your browser and are not sent to a server.' },
  'Color & Design Tools': { steps: (n) => [s('Choose your colors.', 'Pick with the selector or type a value.'), s('Fine-tune.', `Adjust the settings in ${n}.`), s('Preview.', 'See the result update live.'), s('Copy the code.', 'Copy the value or CSS you need.')], privacy: 'Everything runs in your browser.' },
  'Text & File Tools': { steps: (n) => [s('Add your text or file.', 'Paste text or choose a file.'), s('Choose the options.', `Set what you need in ${n}.`), s('Convert.', 'The result is ready in a moment.'), s('Copy or download.', 'Save the output.')], privacy: 'Your text and files are processed in your browser.' },
  'QR & Barcode Tools': { steps: (n) => [s('Enter your content.', 'Type the text, link or number.'), s('Customize.', `Choose size and colors in ${n}.`), s('Preview.', 'Check that the code looks right.'), s('Download.', 'Save the image to your device.')], privacy: 'Codes are created in your browser and nothing is uploaded.' },
  'Audio Tools': { steps: (n) => [s('Add your audio.', 'Choose a file or type your text.'), s('Adjust the options.', `Set what you need in ${n}.`), s('Preview.', 'Listen before you save.'), s('Save.', 'Download the result.')], privacy: 'Audio is processed on your device.' }
};

function contentFor(tool) {
  const cat = categories.find((c) => c.name === tool.category);
  const sp = specific[tool.slug];
  const g = generic[tool.category] || generic['Developer Tools'];
  const base = {
    steps: g.steps(tool.name),
    learn: [`${tool.description} ${g.privacy}`],
    faqs: [
      f(`Is ${tool.name} free to use?`, 'Yes. It is completely free, with no sign-up and no watermark.'),
      f('Is my data safe?', g.privacy),
      f(`Does ${tool.name} work on my phone?`, 'Yes. It works in any modern mobile or desktop browser.')
    ]
  };
  return {
    steps: sp ? sp.steps : base.steps,
    learn: sp ? sp.learn : base.learn,
    faqs: sp ? sp.faqs : base.faqs,
    updated: UPDATED,
    categorySlug: cat ? cat.slug : '',
    categoryName: tool.category
  };
}
module.exports = contentFor;
