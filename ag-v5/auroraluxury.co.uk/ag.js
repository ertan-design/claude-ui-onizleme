(() => {
  const pickers = [...document.querySelectorAll('[data-action]')];
  const name = document.querySelector('h1').textContent.trim();
  const title = document.getElementById('choice-title');
  const next = document.getElementById('choice-next');
  const choice = document.querySelector('.choice');
  const caption = document.getElementById('stage-caption');
  const download = document.getElementById('download');
  const canvas = document.getElementById('stage');
  const painter = canvas.getContext('2d');
  const palette = ['#FFB673', '#7FFFD4', '#FF6F61'];
  const kind = document.body.dataset.kind;

  function draw(selected) {
    if (!painter) return;
    const width = canvas.width;
    const height = canvas.height;
    painter.clearRect(0, 0, width, height);
    const base = painter.createLinearGradient(0, 0, width, height);
    base.addColorStop(0,'#0d1b32');
    base.addColorStop(1,'#254975');
    painter.fillStyle = base;
    painter.fillRect(0,0,width,height);
    painter.strokeStyle = 'rgba(187, 225, 245, .17)';
    painter.lineWidth = 1;

    for (let i = 0; i <= 10; i++) {
      painter.beginPath();
      painter.moveTo(0, height - i * 36);
      painter.lineTo(width, height - i * 36 - 55);
      painter.stroke();
    }
    if (kind === 'sehir') {
      const blocks = [[160, 420], [440, 368], [720, 316]];
      for (const [i,[x,y]] of blocks.entries()) {
        painter.fillStyle = i === selected ? palette[i] : '#4b7099';
        painter.fillRect(x,y-135,120,135);
        painter.fillStyle = '#233957';
        painter.beginPath();
        painter.moveTo(x+120,y);painter.lineTo(x+176,y-37);painter.lineTo(x+176,y-172);painter.lineTo(x+120,y-135);painter.fill();
        painter.strokeStyle = palette[i];
        painter.lineWidth = i === selected ? 12 : 3;
        painter.beginPath();
        painter.moveTo(x+60,y-135);
        painter.quadraticCurveTo(x+160,85,x+150,145);
        painter.stroke();
      }
    } else {
      for (let i = 0; i < pickers.length; i++) {
        const x = 210+i*290;
        const y = 355-i*52;
        const color = palette[i];
        if (i) {
          painter.strokeStyle = '#bdd5eb';
          painter.lineWidth = 4;
          painter.beginPath();
          painter.moveTo(x-288,y+52);painter.lineTo(x,y);painter.stroke();
        }
        painter.fillStyle = color;
        painter.globalAlpha = i === selected ? 1 : .6;
        painter.beginPath();
        if (kind === 'atolye') painter.roundRect(x-97,y-75,194,150,12);
        else if (kind === 'saha') painter.ellipse(x,y,79,59,0,0,2*Math.PI);
        else {
          painter.moveTo(x-93,y);painter.lineTo(x,y-76);painter.lineTo(x+93,y);painter.lineTo(x,y+76);painter.closePath();
        }
        painter.fill();
        painter.globalAlpha = 1;
      }
    }
  }

  function select(button) {
    const selected = pickers.indexOf(button);
    for (const item of pickers) item.setAttribute('aria-pressed', String(item === button));
    title.textContent = button.textContent;
    next.textContent = button.dataset.action;
    caption.textContent = button.textContent + ' · ' + button.dataset.action;
    choice.classList.remove('updated');
    requestAnimationFrame(() => choice.classList.add('updated'));
    draw(selected);
  }

  for (const button of pickers) button.addEventListener('click', () => select(button));
  download.addEventListener('click', () => {
    const brief = ['Toplantı taslağı', name, document.body.dataset.domain, title.textContent, next.textContent].join('\n');
    const objectUrl = URL.createObjectURL(new Blob([brief + '\n'], {type:'text/plain;charset=utf-8'}));
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = document.body.dataset.domain + '-is-taslagi.txt';
    link.click();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  });
  document.getElementById('choices').hidden = false;
  download.hidden = false;
  select(pickers[0]);
})();

