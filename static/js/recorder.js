/* ===== مِداد — التسجيل الحي (MediaRecorder) + المؤشر الموجي + رفع الصوت ===== */
(function () {
  const root = document.getElementById('recorder'); if (!root) return;
  const $ = (id) => document.getElementById(id);
  const startBtn = $('startBtn'), stopBtn = $('stopBtn'), saveBtn = $('saveBtn'), redoBtn = $('redoBtn'),
        retryBtn = $('retryBtn'), review = $('review'), preview = $('preview'), timerEl = $('timer'),
        hint = $('hint'), canvas = $('viz'), ctx2d = canvas.getContext('2d'),
        processing = $('processing'), retryRow = $('retryRow'), bar = $('progressBar'),
        steps = [...document.querySelectorAll('#stepper li')];
  const processUrl = root.dataset.processUrl, summaryUrl = root.dataset.summaryUrl;

  let stream, recorder, chunks = [], blob = null, mime = '', ext = 'webm';
  let audioCtx, analyser, raf, tick, t0, wakeLock, transcribed = false, busy = false, totalChunks = 1;

  const setState = (s) => (root.dataset.state = s);
  const fmt = (ms) => {
    const t = Math.floor(ms / 1000), h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60;
    const p = (n) => String(n).padStart(2, '0');
    return (h ? p(h) + ':' : '') + p(m) + ':' + p(s);
  };
  const pickMime = () => ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus']
    .find((m) => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || '';

  // المؤشر الموجي + مستوى الصوت (AnalyserNode)
  function sizeCanvas() {
    const r = devicePixelRatio || 1;
    canvas.width = canvas.clientWidth * r; canvas.height = 70 * r;
  }
  function draw() {
    const data = new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteFrequencyData(data);
    const W = canvas.width, H = canvas.height, n = 40, w = W / n;
    ctx2d.clearRect(0, 0, W, H);
    const g = ctx2d.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, '#1e4b8f'); g.addColorStop(1, '#0e8a7d');
    ctx2d.fillStyle = g;
    let sum = 0;
    for (let i = 0; i < n; i++) {
      const v = data[Math.floor(i * data.length * 0.6 / n)] / 255; sum += v;
      const h = Math.max(4, v * H);
      ctx2d.fillRect(i * w + w * .2, (H - h) / 2, w * .6, h);
    }
    root.style.setProperty('--lvl', Math.min(1, sum / n * 2.2).toFixed(2));
    raf = requestAnimationFrame(draw);
  }

  async function start() {
    if (!navigator.mediaDevices || !window.MediaRecorder) {
      return toast('متصفحك لا يدعم التسجيل. استخدم Chrome أو Edge أو Safari حديث.', 'error');
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    } catch (e) {
      return toast(e.name === 'NotAllowedError' ? 'تم رفض إذن الميكروفون. فعّله من إعدادات المتصفح.' : 'تعذّر الوصول إلى الميكروفون.', 'error');
    }
    mime = pickMime();
    ext = mime.includes('mp4') ? 'mp4' : mime.includes('ogg') ? 'ogg' : 'webm';
    try {
      recorder = new MediaRecorder(stream, Object.assign({ audioBitsPerSecond: 32000 }, mime ? { mimeType: mime } : {}));
    } catch (e) { stream.getTracks().forEach((t) => t.stop()); return toast('تعذّر بدء التسجيل في هذا المتصفح.', 'error'); }
    chunks = []; blob = null; transcribed = false;
    recorder.ondataavailable = (e) => e.data && e.data.size && chunks.push(e.data);
    recorder.onstop = onStopped;
    recorder.start(1000);

    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    analyser = audioCtx.createAnalyser(); analyser.fftSize = 256;
    audioCtx.createMediaStreamSource(stream).connect(analyser);
    sizeCanvas(); draw();
    try { wakeLock = await navigator.wakeLock?.request('screen'); } catch (e) {}

    t0 = Date.now(); timerEl.textContent = '00:00';
    tick = setInterval(() => (timerEl.textContent = fmt(Date.now() - t0)), 250);
    setState('recording'); startBtn.hidden = true; stopBtn.hidden = false; review.hidden = true;
    hint.textContent = 'جاري التسجيل… لا تغلق الصفحة.';
    toast('بدأ التسجيل', 'success', 1800);
  }

  function stop() { if (recorder && recorder.state !== 'inactive') recorder.stop(); }

  function onStopped() {
    clearInterval(tick); cancelAnimationFrame(raf);
    stream.getTracks().forEach((t) => t.stop());
    audioCtx && audioCtx.close(); wakeLock && wakeLock.release().catch(() => {});
    root.style.setProperty('--lvl', 0); ctx2d.clearRect(0, 0, canvas.width, canvas.height);
    blob = new Blob(chunks, { type: recorder.mimeType || mime || 'audio/webm' });
    if (blob.size < 2000) { toast('التسجيل فارغ تقريباً. أعد المحاولة.', 'error'); return reset(); }
    preview.src = URL.createObjectURL(blob);
    setState('recorded'); stopBtn.hidden = true; review.hidden = false;
    hint.textContent = 'استمع للتسجيل ثم اضغط «حفظ وتلخيص» (' + (blob.size / 1048576).toFixed(1) + ' MB).';
    if (blob.size > 25 * 1048576) {
      saveBtn.disabled = true;
      toast('حجم التسجيل يتجاوز 25MB. سجّل المحاضرة على أجزاء أقصر.', 'error', 8000);
    } else saveBtn.disabled = false;
  }

  function reset() {
    setState('idle'); startBtn.hidden = false; stopBtn.hidden = true; review.hidden = true;
    timerEl.textContent = '00:00'; hint.textContent = 'اضغط «ابدأ التسجيل» وتحدّث بصوت واضح قرب الميكروفون.';
    blob = null; transcribed = false;
  }

  // ===== الرفع والمعالجة =====
  function setStep(n, failed) {
    steps.forEach((li, i) => {
      li.className = i + 1 < n ? 'done' : i + 1 === n ? (failed ? 'fail' : n === 4 ? 'done' : 'active') : '';
    });
  }
  function post(url, form, onProgress) {
    return new Promise((resolve, reject) => {
      const x = new XMLHttpRequest();
      x.open('POST', url); x.responseType = 'json'; x.timeout = 175000;
      if (onProgress) {
        x.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
        x.upload.onload = () => onProgress(1);
      }
      x.onload = () => {
        const d = x.response || {};
        (x.status >= 200 && x.status < 300 && d.ok) ? resolve(d) : reject(new Error(d.error || 'حدث خطأ غير متوقع.'));
      };
      x.onerror = () => reject(new Error('تعذّر الاتصال بالخادم. تحقق من الإنترنت.'));
      x.ontimeout = () => reject(new Error('انتهت مهلة المعالجة. حاول مرة أخرى.'));
      x.send(form);
    });
  }

  async function run() {
    if (busy) return; busy = true;
    setState('processing'); processing.hidden = false; retryRow.hidden = true;
    review.hidden = true; startBtn.hidden = true; stopBtn.hidden = true;
    let step = 1;
    try {
      if (!transcribed) {
        setStep(1); bar.style.width = '0%';
        const fd = new FormData(); fd.append('audio', blob, 'lecture.' + ext);
        const up = post(processUrl + '?stage=transcribe', fd, (p) => {
          bar.style.width = Math.round(p * 100) + '%';
          if (p === 1) { step = 2; setStep(2); }
        });
        const t = await up; transcribed = true;
        totalChunks = t.total_chunks || 1;
      }
      step = 3; setStep(3);
      let res;
      for (let i = 0; i < totalChunks; i++) {
        if (totalChunks > 1) hint.textContent = 'جاري التلخيص… مقطع ' + (i + 1) + ' من ' + totalChunks;
        bar.style.width = Math.round((i / totalChunks) * 100) + '%';
        res = await post(processUrl + '?stage=summarize&chunk=' + i, new FormData());
      }
      bar.style.width = '100%';
      setStep(4); toast('اكتمل الملخص!', 'success');
      setTimeout(() => (location.href = res.redirect || summaryUrl), 900);
    } catch (err) {
      setStep(step, true); toast(err.message, 'error', 8000);
      retryRow.hidden = false; busy = false;
    }
  }

  startBtn.addEventListener('click', start);
  stopBtn.addEventListener('click', stop);
  saveBtn.addEventListener('click', run);
  retryBtn.addEventListener('click', run);
  redoBtn.addEventListener('click', () => { if (!blob || confirm('سيُحذف هذا التسجيل. متأكد؟')) reset(); });
  window.addEventListener('resize', () => { if (analyser) sizeCanvas(); });
  window.addEventListener('beforeunload', (e) => {
    if (root.dataset.state === 'recording' || (root.dataset.state === 'recorded')) { e.preventDefault(); e.returnValue = ''; }
  });
})();
