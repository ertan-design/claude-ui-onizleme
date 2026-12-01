(() => {
  const rules = {
    pigment: { field: 'copies', metric: 'grossM2', unit: 'm²', label: 'Eldeki tabaka alanı', action: 'Baskı adedi', higher: false, resultUnit: 'adet' },
    vav: { field: 'length', metric: 'massKg', unit: 'kg', label: 'Eldeki kumaş kütlesi', action: 'Top boyu', higher: false, resultUnit: 'm' },
    mert: { field: 'units', metric: 'areaM2', unit: 'm²', label: 'Yerleşime ayrılan alan', action: 'Modül sayısı', higher: false, resultUnit: 'modül' },
    zehra: { field: 'aperture', metric: 'openAreaM2', unit: 'm²', label: 'İstenen açık alan', action: 'Panel açıklığı', higher: true, resultUnit: '%' }
  };

  function solve(mode, state, target) {
    const rule = rules[mode];
    const definition = window.toiji.info[mode].inputs.find(input => input[0] === rule.field);
    const [min, max, step] = definition.slice(3, 6);
    const evaluate = value => window.toijiMotor.calculate(mode, { ...state, [rule.field]: value }).details[rule.metric];
    const tolerance = 1e-9;
    let best = null;

    for (let value = min; value <= max; value += step) {
      const measured = evaluate(value);
      const fits = rule.higher ? measured >= target - tolerance : measured <= target + tolerance;
      if (fits) {
        best = { value, measured };
        if (rule.higher) break;
      }
    }
    return { best, boundary: evaluate(rule.higher ? max : min) };
  }

  function mount(readState, applyState) {
    const byId = id => document.getElementById(id);
    const label = byId('target-label');
    const amount = byId('target-limit');
    const apply = byId('target-apply');
    const outcome = byId('target-outcome');
    const explanation = byId('target-explanation');
    const question = byId('target-question');
    const panel = byId('target-panel');
    let activeMode;
    let proposal = null;

    function update(resetAmount = false) {
      const { mode, state, original, wording } = readState();
      const rule = rules[mode];
      const motor = window.toijiMotor;
      const originalValue = motor.calculate(mode, original).details[rule.metric];

      if (activeMode !== mode || resetAmount) {
        activeMode = mode;
        const limit = Math.round(originalValue * (rule.higher ? .93 : .9) * 100) / 100;
        label.textContent = rule.label + ' (' + rule.unit + ')';
        amount.value = String(limit);
      }
      question.textContent = wording;
      const limit = amount.valueAsNumber;
      const ready = Number.isFinite(limit) && limit > 0 && limit <= Number(amount.max);
      const answer = ready ? solve(mode, state, limit) : null;
      proposal = answer?.best?.value ?? null;
      apply.disabled = proposal === null || proposal === state[rule.field];

      if (!answer) {
        outcome.textContent = 'Bir değer gir';
        explanation.textContent = 'Sıfırdan büyük ve en fazla 1.000.000.';
        return;
      }
      if (!answer.best) {
        outcome.textContent = 'Uygun seçenek yok';
        explanation.textContent = (rule.higher ? 'En yüksek ' : 'En düşük ') +
          motor.num(answer.boundary, 3) + ' ' + rule.unit + '. Diğer girdileri değiştirebilirsin.';
        return;
      }
      const { value, measured } = answer.best;
      outcome.textContent = rule.resultUnit === '%' ? '%' + value : value + ' ' + rule.resultUnit;
      const qualifier = rule.higher ? 'Geometrik açık alan' : 'Hesaplanan ihtiyaç';
      explanation.textContent = qualifier + ' ' + motor.num(measured, 3) + ' ' + rule.unit +
        (value === state[rule.field] ? '. Bu seçenek sahnede açık.' : '. Diğer girdiler aynı.');
    }

    amount.addEventListener('input', () => update());
    byId('target-reset').addEventListener('click', () => update(true));
    apply.addEventListener('click', () => {
      if (proposal === null) return;
      const rule = rules[readState().mode];
      applyState(rule.field, proposal);
      byId('scene-status').textContent = rule.action + ' hedefe göre güncellendi.';
    });
    byId('target-jump').hidden = false;
    panel.hidden = false;
    return { update };
  }

  window.toijiTarget = { mount };
})();

