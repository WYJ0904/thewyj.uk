import { t } from "../core/i18n.js?release=20261219-aeris-task62-fluid-navigation";
import { iconSvg } from "./catalog.js?release=20261219-aeris-task62-fluid-navigation";
import { HALF_PERCENT_MAX, computeCoinTargetAngle, computeDiceTargetTransform, computeWeightedSectors, computeWheelNextRotation, drawWeightedSector, formatWeightPercent, parseWeightedEntries, randomToolResult, renderDicePolyhedronSvg, renderRmbOneYuanCoinSvg, renderWheelPointerSvg, renderWheelSvg, serializeWeightedEntries } from "./random.js?release=20261219-aeris-task62-fluid-navigation";

export function createRandomView({
  byId, setMessage, escapeHtml, copyText, renderConfigControls, bindConfigControls,
}) {
  let activeRandomTimer = 0;
  let activeRandomInterval = 0;
  let activeRandomTransitionCleanup = null;

  function stopRandomAnimation() {
    if (activeRandomTimer) {
      window.clearTimeout(activeRandomTimer);
      activeRandomTimer = 0;
    }
    if (activeRandomInterval) {
      window.clearInterval(activeRandomInterval);
      activeRandomInterval = 0;
    }
    if (typeof activeRandomTransitionCleanup === "function") {
      try { activeRandomTransitionCleanup(); } catch (_) {}
      activeRandomTransitionCleanup = null;
    }
  }

  function scheduleAnimatedSettlement(element, durationMs, onSettle) {
    stopRandomAnimation();
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      stopRandomAnimation();
      onSettle();
    };
    const handleTransitionEnd = (event) => {
      if (event.target !== element || (event.propertyName && event.propertyName !== "transform")) return;
      finish();
    };
    if (element && !isReducedMotion()) {
      element.addEventListener("transitionend", handleTransitionEnd);
      activeRandomTransitionCleanup = () => element.removeEventListener("transitionend", handleTransitionEnd);
    }
    activeRandomTimer = window.setTimeout(finish, durationMs + 70);
  }

  function isReducedMotion() {
    return window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches === true;
  }

  function setRandomState(workspaceEl, state, resultEl) {
    if (workspaceEl) workspaceEl.dataset.randomState = state;
    if (resultEl) resultEl.dataset.randomState = state;
  }

  function mountMultiOptionList({
    listEl,
    addBtn,
    hiddenEntriesEl,
    legacyNoticeEl,
    isWeighted = false,
    defaultItems = [],
    itemPlaceholder = t('toolsUI.name'),
    addLabelPrefix = t('toolsUI.option'),
    onRowsChange = () => {},
  }) {
    let rows = defaultItems.map((item) => ({ ...item }));
    let syncingHidden = false;
    let legacyMeta = { convertedFromLegacy: false, precisionPreserved: false };

    const updateNotice = () => {
      if (!legacyNoticeEl) return;
      let text = "";
      if (legacyMeta.precisionPreserved) {
        text = t('toolRun.precise');
      } else if (legacyMeta.convertedFromLegacy) {
        text = t('toolRun.normalized');
      }
      legacyNoticeEl.textContent = text;
      legacyNoticeEl.classList.toggle("hidden", !text);
    };

    const syncHidden = () => {
      if (!hiddenEntriesEl || syncingHidden) return;
      syncingHidden = true;
      try {
        hiddenEntriesEl.value = isWeighted
          ? serializeWeightedEntries(rows)
          : rows.map((r) => String(r.name || "").trim()).filter(Boolean).join("\n");
      } finally {
        syncingHidden = false;
      }
    };

    const renderRows = () => {
      if (!listEl) return;
      const effectiveRows = isWeighted ? rows : rows.map((r) => ({ name: r.name, halfUnits: 50 }));
      const model = computeWeightedSectors(effectiveRows);
      listEl.innerHTML = model.rows.map((item, idx) => `
        <div class="weight-option-row${item.excluded ? " is-zero-weight" : ""}" data-weight-row="${idx}" role="listitem">
          <div class="weight-option-top">
            <span class="weight-option-swatch" data-swatch-index="${idx % 8}" aria-hidden="true"></span>
            <input class="weight-option-name" type="text" maxlength="60" value="${escapeHtml(rows[idx].name)}" placeholder="${escapeHtml(itemPlaceholder)}" aria-label="${escapeHtml(t('toolsUI.itemName',{kind:addLabelPrefix,index:idx+1}))}" data-option-name="${idx}" />
            <button class="button-ghost weight-option-delete" type="button" data-option-delete="${idx}" aria-label="${escapeHtml(t('toolsUI.itemDelete',{name:rows[idx].name || `${addLabelPrefix} ${idx + 1}`}))}" ${rows.length <= 1 ? "disabled" : ""}>${iconSvg("delete")}</button>
          </div>
          ${isWeighted ? `
          <div class="weight-option-slider-bar">
            <input class="aeris-weight-slider" type="range" min="0" max="${HALF_PERCENT_MAX}" step="1" value="${item.halfUnits}" aria-label="${escapeHtml(t('toolsUI.weight',{name:rows[idx].name || `${addLabelPrefix} ${idx + 1}`}))}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${item.weightPercent}" aria-valuetext="${formatWeightPercent(item.halfUnits)}" data-option-slider="${idx}" />
            <div class="weight-option-metrics">
              <strong class="weight-metric-value" data-weight-display>${typeof rows[idx].exactWeight === "number" ? `${rows[idx].exactWeight}` : formatWeightPercent(item.halfUnits)}</strong>
              <small class="weight-metric-prob${item.excluded ? " is-excluded" : ""}" data-prob-display>${item.excluded ? t('toolsUI.excluded') : t('toolsUI.prob',{p:item.probabilityPercent.toFixed(1)})}</small>
            </div>
          </div>` : ""}
        </div>`).join("");
      syncHidden();
      updateNotice();
      onRowsChange(rows, model);
    };

    const syncRowsFromHidden = () => {
      if (!hiddenEntriesEl || syncingHidden) return;
      const raw = String(hiddenEntriesEl.value || "");
      const lines = raw.split(/\r?\n|,/).map((s) => s.trim()).filter(Boolean);
      if (isWeighted) {
        const parsed = lines.length
          ? parseWeightedEntries(raw)
          : { items: [], convertedFromLegacy: false, precisionPreserved: false };
        rows = parsed.items;
        legacyMeta = {
          convertedFromLegacy: parsed.convertedFromLegacy,
          precisionPreserved: Boolean(parsed.precisionPreserved),
        };
      } else {
        rows = lines.map((name) => ({ name, halfUnits: 50 }));
        legacyMeta = { convertedFromLegacy: false, precisionPreserved: false };
      }
      if (!rows.length) rows = [{ name: "", halfUnits: 50 }];
      renderRows();
    };

    listEl?.addEventListener("input", (event) => {
      const nameInput = event.target.closest("[data-option-name]");
      if (nameInput) {
        const idx = Number(nameInput.dataset.optionName);
        if (rows[idx]) {
          rows[idx].name = nameInput.value;
          const model = computeWeightedSectors(isWeighted ? rows : rows.map((r) => ({ name: r.name, halfUnits: 50 })));
          syncHidden();
          onRowsChange(rows, model, { namesOnly: true });
        }
        return;
      }
      const sliderInput = event.target.closest("[data-option-slider]");
      if (sliderInput) {
        const idx = Number(sliderInput.dataset.optionSlider);
        if (rows[idx]) {
          delete rows[idx].exactWeight;
          rows[idx].halfUnits = Math.max(0, Math.min(HALF_PERCENT_MAX, Math.round(Number(sliderInput.value) || 0)));
          if (!rows.some((r) => typeof r.exactWeight === "number")) {
            legacyMeta.precisionPreserved = false;
            updateNotice();
          }
          const model = computeWeightedSectors(rows);
          syncHidden();
          onRowsChange(rows, model, { sliderOnly: true });
        }
      }
    });

    listEl?.addEventListener("click", (event) => {
      const deleteBtn = event.target.closest("[data-option-delete]");
      if (!deleteBtn || rows.length <= 1) return;
      const idx = Number(deleteBtn.dataset.optionDelete);
      rows.splice(idx, 1);
      renderRows();
    });

    addBtn?.addEventListener("click", () => {
      rows.push({ name: `${addLabelPrefix} ${rows.length + 1}`, halfUnits: 50 });
      renderRows();
      const lastInput = listEl?.querySelector(`[data-option-name="${rows.length - 1}"]`);
      lastInput?.focus({ preventScroll: true });
      lastInput?.select?.();
    });

    hiddenEntriesEl?.addEventListener("change", syncRowsFromHidden);
    hiddenEntriesEl?.addEventListener("input", syncRowsFromHidden);
    renderRows();

    return {
      getRows: () => rows,
      setRows: (next) => {
        rows = next.length ? next : [{ name: "", halfUnits: 50 }];
        renderRows();
      },
    };
  }

  function renderWheelRandomTool(tool) {
    const isWeighted = tool.id === "weighted-wheel";
    const defaultItems = isWeighted
      ? [
        { name: t('toolsUI.planA'), halfUnits: 80 },
        { name: t('toolsUI.planB'), halfUnits: 60 },
        { name: t('toolsUI.planC'), halfUnits: 40 },
        { name: t('toolsUI.planD'), halfUnits: 20 },
      ]
      : [
        { name: t('toolsUI.optionA'), halfUnits: 50 },
        { name: t('toolsUI.optionB'), halfUnits: 50 },
        { name: t('toolsUI.optionC'), halfUnits: 50 },
        { name: t('toolsUI.optionD'), halfUnits: 50 },
      ];
    let currentRotation = 0;
    let spinning = false;
    let winnerIndex = -1;

    byId("toolWorkbenchBody").innerHTML = `<div class="tool-form random-tool-form random-wheel-workspace" data-workspace-kind="random-wheel" data-random-state="idle">
      <div class="wheel-workspace-grid">
        <div class="wheel-controls-card">
          <div class="wheel-controls-head">
            <h3>${isWeighted ? t('toolsUI.weights') : t('toolsUI.wheelOptions')}</h3>
            <span class="wheel-weight-summary" id="wheelWeightSummary"></span>
          </div>
          <p class="wheel-legacy-notice hidden" id="wheelLegacyNotice" role="status"></p>
          <div class="weight-slider-list" id="weightSliderList" role="list"></div>
          <div class="wheel-controls-actions">
            <button class="button-secondary" id="addWeightOptionBtn" type="button" data-msg="toolsUI.addOption">${escapeHtml(t('toolsUI.addOption'))}</button>
          </div>
          <textarea class="hidden" data-config="entries" id="randomEntries"></textarea>
          <div class="wheel-stage-footer">
            <output class="random-result wheel-result-banner" id="randomResult" data-random-state="idle" data-msg="toolsUI.spinHint">${escapeHtml(t('toolsUI.spinHint'))}</output>
            <div class="tool-command-row">
              <button class="primary" id="runRandomToolBtn" type="button" data-msg="toolsUI.startSpin">${escapeHtml(t('toolsUI.startSpin'))}</button>
              <button class="button-secondary" id="copyRandomResultBtn" type="button" data-msg="workflow.copyOutput">${escapeHtml(t('workflow.copyOutput'))}</button>
            </div>
          </div>
        </div>
        <div class="wheel-stage-card">
          <div class="wheel-stage-shell">
            <div class="wheel-rotor" id="wheelRotor"></div>
            ${renderWheelPointerSvg()}
            <button class="wheel-center-trigger" id="wheelCenterSpinBtn" type="button" aria-label="${escapeHtml(t('toolsUI.spinWheel'))}" data-msg="toolsUI.spin">${escapeHtml(t('toolsUI.spin'))}</button>
          </div>
          <p class="wheel-stage-caption" data-msg="toolsUI.pointer">${escapeHtml(t('toolsUI.pointer'))}</p>
        </div>
      </div>
      ${renderConfigControls(tool.id)}
    </div>`;

    const workspaceEl = byId("toolWorkbenchBody")?.querySelector("[data-workspace-kind='random-wheel']");
    const rotorEl = byId("wheelRotor");
    const listEl = byId("weightSliderList");
    const summaryEl = byId("wheelWeightSummary");
    const legacyNoticeEl = byId("wheelLegacyNotice");
    const hiddenEntriesEl = byId("randomEntries");
    const spinBtn = byId("runRandomToolBtn");
    const centerSpinBtn = byId("wheelCenterSpinBtn");
    const resultEl = byId("randomResult");

    const updateWheelVisual = (rows, modelOverride = null) => {
      const effectiveRows = isWeighted ? rows : rows.map((r) => ({ name: r.name, halfUnits: 50 }));
      const model = modelOverride || computeWeightedSectors(effectiveRows);
      const validCount = rows.filter((r) => String(r.name || "").trim()).length;
      if (rotorEl) rotorEl.innerHTML = renderWheelSvg(validCount ? model.activeSectors : [], winnerIndex);
      if (summaryEl) {
        if (!isWeighted) {
          summaryEl.classList.remove("is-warning");
          summaryEl.textContent = t('toolsUI.equal',{count:validCount});
        } else if (model.totalDrawWeight === 0 || !validCount) {
          summaryEl.textContent = t('toolsUI.weightZero');
          summaryEl.classList.add("is-warning");
        } else {
          summaryEl.classList.remove("is-warning");
          summaryEl.textContent = model.precisionPreserved
            ? t('toolRun.weights',{a:model.activeSectors.length})
            : model.totalWeightPercent === 100
              ? t('toolsUI.totalWeight')
              : t('toolRun.weightTotal',{a:formatWeightPercent(model.totalHalfUnits)});
        }
      }
      const blocked = !validCount || (isWeighted && model.totalDrawWeight === 0);
      if (spinBtn && !spinning) spinBtn.disabled = blocked;
      if (centerSpinBtn && !spinning) centerSpinBtn.disabled = blocked;
      listEl?.querySelectorAll("[data-weight-row]").forEach((rowNode) => {
        const idx = Number(rowNode.dataset.weightRow);
        const info = model.rows[idx];
        const rawRow = rows[idx];
        if (!info || !rawRow) return;
        const weightOut = rowNode.querySelector("[data-weight-display]");
        const probOut = rowNode.querySelector("[data-prob-display]");
        const rangeInput = rowNode.querySelector('input[type="range"]');
        if (weightOut) {
          weightOut.textContent = typeof rawRow.exactWeight === "number"
            ? String(rawRow.exactWeight)
            : formatWeightPercent(info.halfUnits);
        }
        if (probOut) {
          probOut.textContent = info.excluded ? t('toolsUI.excluded') : t('toolsUI.prob',{p:info.probabilityPercent.toFixed(1)});
          probOut.classList.toggle("is-excluded", info.excluded);
        }
        if (rangeInput) {
          const pct = info.weightPercent;
          rangeInput.setAttribute("aria-valuenow", String(pct));
          rangeInput.setAttribute("aria-valuetext", t('toolsUI.value',{weight:formatWeightPercent(info.halfUnits),p:info.probabilityPercent.toFixed(1)}));
          rangeInput.style.setProperty("--slider-fill", `${(info.halfUnits / HALF_PERCENT_MAX) * 100}%`);
        }
        rowNode.classList.toggle("is-zero-weight", info.excluded);
      });
    };

    const optionController = mountMultiOptionList({
      listEl,
      addBtn: byId("addWeightOptionBtn"),
      hiddenEntriesEl,
      legacyNoticeEl,
      isWeighted,
      defaultItems,
      onRowsChange: (rows, model) => {
        if (!spinning) winnerIndex = -1;
        updateWheelVisual(rows, model);
      },
    });

    const triggerSpin = () => {
      if (spinning) return;
      try {
        const rows = optionController.getRows();
        const namedRows = rows.filter((r) => String(r.name || "").trim());
        if (!namedRows.length) throw new Error(t('toolsUI.atLeast'));
        const effectiveRows = isWeighted ? namedRows : namedRows.map((r) => ({ name: r.name, halfUnits: 50 }));
        const draw = drawWeightedSector(effectiveRows);
        spinning = true;
        winnerIndex = -1;
        setRandomState(workspaceEl, "running", resultEl);
        updateWheelVisual(rows);
        if (spinBtn) spinBtn.disabled = true;
        if (centerSpinBtn) centerSpinBtn.disabled = true;
        setMessage(t('toolsUI.spinBusy'));
        const nextRotation = computeWheelNextRotation(currentRotation, draw.pointerAlignedMod, 6);
        currentRotation = nextRotation;
        const reduced = isReducedMotion();
        const durationMs = reduced ? 60 : 3400;
        if (rotorEl) {
          rotorEl.style.transition = reduced ? "none" : `transform ${durationMs}ms cubic-bezier(0.14, 0.85, 0.22, 1)`;
          rotorEl.style.transform = `rotate(${nextRotation.toFixed(3)}deg)`;
        }
        scheduleAnimatedSettlement(rotorEl, durationMs, () => {
          spinning = false;
          winnerIndex = draw.sector.index;
          updateWheelVisual(optionController.getRows());
          if (spinBtn) spinBtn.disabled = false;
          if (centerSpinBtn) centerSpinBtn.disabled = false;
          if (resultEl) {
            resultEl.textContent = draw.winner;
            resultEl.dataset.winnerIndex = String(draw.sector.index);
            resultEl.classList.remove("is-fresh");
            void resultEl.offsetWidth;
            resultEl.classList.add("is-fresh");
          }
          setRandomState(workspaceEl, "settled", resultEl);
          setMessage(t('toolRun.winner',{a:draw.winner,b:draw.sector.probabilityPercent.toFixed(1)}));
        });
      } catch (error) {
        spinning = false;
        setRandomState(workspaceEl, "idle", resultEl);
        if (spinBtn) spinBtn.disabled = false;
        if (centerSpinBtn) centerSpinBtn.disabled = false;
        setMessage(error.message, true);
      }
    };

    spinBtn?.addEventListener("click", triggerSpin);
    centerSpinBtn?.addEventListener("click", triggerSpin);
    byId("copyRandomResultBtn")?.addEventListener("click", (event) => copyText(resultEl?.textContent || "", event.currentTarget));
    bindConfigControls();
  }

  function renderDiceFacePips(count) {
    const pipPositions = {
      1: [5],
      2: [1, 9],
      3: [1, 5, 9],
      4: [1, 3, 7, 9],
      5: [1, 3, 5, 7, 9],
      6: [1, 3, 4, 6, 7, 9],
    };
    const active = new Set(pipPositions[count] || [5]);
    return Array.from({ length: 9 }, (_, i) => `<span class="dice-pip${active.has(i + 1) ? " is-on" : ""}${count === 1 || count === 4 ? " is-accent" : ""}"></span>`).join("");
  }

  function renderDiceRandomTool(tool) {
    const isD6 = tool.id === "dice-d6";
    const isCustom = tool.id === "custom-dice";
    const sidesLabel = isCustom ? t('toolsUI.die') : t('toolsUI.dice',{type:tool.id.slice(5).toUpperCase()});
    let rx = 0;
    let ry = 0;
    let rz = 0;
    let rolling = false;

    byId("toolWorkbenchBody").innerHTML = `<div class="tool-form random-tool-form random-dice-workspace" data-workspace-kind="random-dice" data-random-state="idle">
      <div class="random-stage-grid random-stage-grid-40-60">
        <div class="random-controls-card">
          <div class="random-controls-head">
            <h3>${escapeHtml(sidesLabel)}</h3>
            <span class="random-mode-pill">${isD6 ? t('toolsUI.cube') : isCustom ? t('toolsUI.exact') : t('toolsUI.geometry')}</span>
          </div>
          ${isCustom ? `<div class="tool-options"><label class="tool-wide"><span data-msg="toolsUI.faces">${escapeHtml(t('toolsUI.faces'))}</span><input data-config="sides" id="randomSides" type="number" min="2" max="1000000" value="6" /></label></div>` : ""}
          <div class="dice-stage-footer">
            <output class="random-result" id="randomResult" data-random-state="idle" data-msg="toolsUI.diceHint">${escapeHtml(t('toolsUI.diceHint'))}</output>
            <div class="tool-command-row">
              <button class="primary" id="runRandomToolBtn" type="button" data-msg="toolsUI.roll">${escapeHtml(t('toolsUI.roll'))}</button>
              <button class="button-secondary" id="copyRandomResultBtn" type="button" data-msg="workflow.copyOutput">${escapeHtml(t('workflow.copyOutput'))}</button>
            </div>
          </div>
        </div>
        <div class="dice-stage-card">
          <div class="dice-stage-arena" id="diceArena">
            ${isD6 ? `
            <div class="dice-cube-scene">
              <div class="dice-cube" id="diceCube" data-face="1">
                <div class="dice-face dice-face-1">${renderDiceFacePips(1)}</div>
                <div class="dice-face dice-face-2">${renderDiceFacePips(2)}</div>
                <div class="dice-face dice-face-3">${renderDiceFacePips(3)}</div>
                <div class="dice-face dice-face-4">${renderDiceFacePips(4)}</div>
                <div class="dice-face dice-face-5">${renderDiceFacePips(5)}</div>
                <div class="dice-face dice-face-6">${renderDiceFacePips(6)}</div>
              </div>
            </div>` : `
            <div class="dice-poly-scene">
              <div class="dice-poly-body" id="dicePoly" data-die-kind="${escapeHtml(tool.id)}">
                ${renderDicePolyhedronSvg(tool.id, 1, 6)}
              </div>
            </div>`}
            <div class="dice-ground-shadow" aria-hidden="true"></div>
          </div>
        </div>
      </div>
      ${renderConfigControls(tool.id)}
    </div>`;

    const workspaceEl = byId("toolWorkbenchBody")?.querySelector("[data-workspace-kind='random-dice']");
    const rollBtn = byId("runRandomToolBtn");
    const resultEl = byId("randomResult");
    const arenaEl = byId("diceArena");
    const cubeEl = byId("diceCube");
    const polyEl = byId("dicePoly");
    const sidesInput = byId("randomSides");

    sidesInput?.addEventListener("input", () => {
      const kindNode = byId("customDiceKind");
      if (kindNode) {
        const s = Math.max(2, Math.min(1_000_000, Number(sidesInput.value) || 6));
        kindNode.textContent = `D${s}`;
      }
    });

    rollBtn?.addEventListener("click", () => {
      if (rolling) return;
      try {
        const maxSides = isCustom ? Math.max(2, Math.min(1_000_000, Number(sidesInput?.value || 6))) : Number(tool.id.slice(6));
        const result = randomToolResult(tool.id, { sides: sidesInput?.value });
        const faceNum = Number(result);
        rolling = true;
        rollBtn.disabled = true;
        setRandomState(workspaceEl, "running", resultEl);
        setMessage(t('toolsUI.rolling'));
        const reduced = isReducedMotion();
        const durationMs = reduced ? 60 : 1150;
        arenaEl?.classList.remove("is-tossing");
        void arenaEl?.offsetWidth;
        if (!reduced) arenaEl?.classList.add("is-tossing");

        const targetElement = isD6 ? cubeEl : polyEl;
        if (isD6 && cubeEl) {
          const next = computeDiceTargetTransform(faceNum, rx, ry, 2, 3);
          rx = next.rx;
          ry = next.ry;
          cubeEl.style.transition = reduced ? "none" : `transform ${durationMs}ms cubic-bezier(0.2, 0.85, 0.25, 1)`;
          cubeEl.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
          cubeEl.dataset.face = String(faceNum);
        } else if (polyEl) {
          rx += 360;
          ry += 720;
          rz += 360;
          polyEl.style.transition = reduced ? "none" : `transform ${durationMs}ms cubic-bezier(0.2, 0.85, 0.25, 1)`;
          polyEl.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg)`;
          if (!reduced) {
            activeRandomInterval = window.setInterval(() => {
              const polyValEl = byId("dicePolyValue");
              if (polyValEl) polyValEl.textContent = String(1 + Math.floor(Math.random() * maxSides));
            }, 95);
          }
        }

        scheduleAnimatedSettlement(targetElement, durationMs, () => {
          rolling = false;
          rollBtn.disabled = false;
          arenaEl?.classList.remove("is-tossing");
          const polyValEl = byId("dicePolyValue");
          if (polyValEl) polyValEl.textContent = result;
          if (polyEl) polyEl.dataset.dieResult = result;
          if (resultEl) {
            resultEl.textContent = result;
            resultEl.classList.remove("is-fresh");
            void resultEl.offsetWidth;
            resultEl.classList.add("is-fresh");
          }
          setRandomState(workspaceEl, "settled", resultEl);
          setMessage(t('toolRun.rolled',{a:result}));
        });
      } catch (error) {
        rolling = false;
        rollBtn.disabled = false;
        setRandomState(workspaceEl, "idle", resultEl);
        setMessage(error.message, true);
      }
    });
    byId("copyRandomResultBtn")?.addEventListener("click", (event) => copyText(resultEl?.textContent || "", event.currentTarget));
    bindConfigControls();
  }

  function renderCoinRandomTool(tool) {
    let angleY = 0;
    let flipping = false;
    const edgeLayers = Array.from({ length: 6 }, (_, i) => `<div class="coin-edge-layer coin-edge-layer-${i + 1}" aria-hidden="true"></div>`).join("");

    byId("toolWorkbenchBody").innerHTML = `<div class="tool-form random-tool-form random-coin-workspace" data-workspace-kind="random-coin" data-coin-currency="CNY" data-random-state="idle">
      <div class="random-stage-grid random-stage-grid-40-60">
        <div class="random-controls-card">
          <div class="coin-meta-bar">
            <span class="coin-currency-tag" data-msg="toolsUI.rmb">${escapeHtml(t('toolsUI.rmb'))}</span>
            <small data-msg="toolsUI.sides">${escapeHtml(t('toolsUI.sides'))}</small>
          </div>
          <div class="coin-stage-footer">
            <output class="random-result" id="randomResult" data-random-state="idle" data-msg="toolsUI.coinHint">${escapeHtml(t('toolsUI.coinHint'))}</output>
            <div class="tool-command-row">
              <button class="primary" id="runRandomToolBtn" type="button" data-msg="toolsUI.coin">${escapeHtml(t('toolsUI.coin'))}</button>
              <button class="button-secondary" id="copyRandomResultBtn" type="button" data-msg="workflow.copyOutput">${escapeHtml(t('workflow.copyOutput'))}</button>
            </div>
          </div>
        </div>
        <div class="coin-stage-card">
          <div class="coin-stage-arena" id="coinArena">
            <div class="coin-3d-scene">
              <div class="coin-3d-body" id="coinBody" data-side="正面">
                <div class="coin-face coin-face-front">${renderRmbOneYuanCoinSvg("正面")}</div>
                ${edgeLayers}
                <div class="coin-face coin-face-back">${renderRmbOneYuanCoinSvg("反面")}</div>
              </div>
            </div>
            <div class="coin-ground-shadow" aria-hidden="true"></div>
          </div>
        </div>
      </div>
      ${renderConfigControls(tool.id)}
    </div>`;

    const workspaceEl = byId("toolWorkbenchBody")?.querySelector("[data-workspace-kind='random-coin']");
    const flipBtn = byId("runRandomToolBtn");
    const resultEl = byId("randomResult");
    const arenaEl = byId("coinArena");
    const coinBodyEl = byId("coinBody");

    flipBtn?.addEventListener("click", () => {
      if (flipping) return;
      try {
        const result = randomToolResult(tool.id, {});
        const target = computeCoinTargetAngle(result, angleY, 6);
        angleY = target.angleY;
        flipping = true;
        flipBtn.disabled = true;
        setRandomState(workspaceEl, "running", resultEl);
        setMessage(t('toolRun.flipping'));
        const reduced = isReducedMotion();
        const durationMs = reduced ? 60 : 1350;
        arenaEl?.classList.remove("is-flipping");
        void arenaEl?.offsetWidth;
        if (!reduced) arenaEl?.classList.add("is-flipping");
        if (coinBodyEl) {
          coinBodyEl.style.transition = reduced ? "none" : `transform ${durationMs}ms cubic-bezier(0.22, 0.88, 0.28, 1)`;
          coinBodyEl.style.transform = `rotateY(${angleY}deg)`;
          coinBodyEl.dataset.side = target.side;
        }
        scheduleAnimatedSettlement(coinBodyEl, durationMs, () => {
          flipping = false;
          flipBtn.disabled = false;
          arenaEl?.classList.remove("is-flipping");
          if (resultEl) {
            resultEl.textContent = target.side==='正面' ? t('toolRun.heads') : t('toolRun.tails');
            resultEl.classList.remove("is-fresh");
            void resultEl.offsetWidth;
            resultEl.classList.add("is-fresh");
          }
          setRandomState(workspaceEl, "settled", resultEl);
          setMessage(t('toolRun.coin',{a:target.side==='正面'?t('toolRun.heads'):t('toolRun.tails'),b:target.side==='正面'?t('toolRun.yuan'):t('toolRun.flower')}));
        });
      } catch (error) {
        flipping = false;
        flipBtn.disabled = false;
        setRandomState(workspaceEl, "idle", resultEl);
        setMessage(error.message, true);
      }
    });
    byId("copyRandomResultBtn")?.addEventListener("click", (event) => copyText(resultEl?.textContent || "", event.currentTarget));
    bindConfigControls();
  }

  function hexLuminance(hex) {
    const clean = String(hex || "").replace(/^#/, "");
    if (clean.length !== 6) return 0;
    const [r, g, b] = [0, 2, 4].map((offset) => {
      const c = parseInt(clean.slice(offset, offset + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  function renderColorSwatches(container, resultText) {
    if (!container) return;
    const colors = String(resultText || "").split(/\r?\n/).map((s) => s.trim()).filter((c) => /^#[0-9a-f]{6}$/i.test(c));
    container.innerHTML = "";
    if (!colors.length) {
      const empty = document.createElement("p");
      empty.className = "color-swatch-empty";
      empty.textContent = t('toolRun.hexHint');
      container.appendChild(empty);
      return;
    }
    colors.forEach((hex) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "color-swatch-card";
      card.style.backgroundColor = hex;
      card.style.color = hexLuminance(hex) > 0.42 ? "#111827" : "#ffffff";
      card.setAttribute("aria-label", t('toolsUI.colorCopy',{hex:hex.toUpperCase()}));
      const label = document.createElement("span");
      label.className = "color-swatch-code";
      label.textContent = hex.toUpperCase();
      card.appendChild(label);
      card.addEventListener("click", () => copyText(hex.toUpperCase(), card));
      container.appendChild(card);
    });
  }

  function renderRandomTool(tool) {
    if (tool.id === "weighted-wheel" || tool.id === "random-wheel") {
      renderWheelRandomTool(tool);
      return;
    }
    if (tool.id.startsWith("dice-") || tool.id === "custom-dice") {
      renderDiceRandomTool(tool);
      return;
    }
    if (tool.id === "coin-flip") {
      renderCoinRandomTool(tool);
      return;
    }
    const needsEntries = ["random-draw", "random-groups", "random-decision"].includes(tool.id);
    const isColorTool = ["random-color", "random-palette"].includes(tool.id);
    const numeric = ["random-integer", "random-decimal"].includes(tool.id);
    const strings = ["random-string", "random-password"].includes(tool.id);

    if (needsEntries) {
      const isGroups = tool.id === "random-groups";
      const prefix = t(isGroups ? 'toolsUI.member' : 'toolsUI.option');
      const defaultItems = [1, 2, 3, 4].map((n) => ({ name: `${prefix} ${n}`, halfUnits: 50 }));
      byId("toolWorkbenchBody").innerHTML = `<div class="tool-form random-tool-form" data-workspace-kind="random-multi-option" data-random-state="idle">
        <div class="random-stage-grid random-stage-grid-40-60">
          <div class="random-controls-card">
            <div class="wheel-controls-head">
              <h3>${isGroups ? t('toolsUI.participants') : t('toolsUI.candidates')}</h3>
              <span class="wheel-weight-summary" id="multiOptionSummary"></span>
            </div>
            ${isGroups ? `<div class="tool-options"><label class="tool-wide"><span data-msg="toolsUI.groups">${escapeHtml(t('toolsUI.groups'))}</span><input data-config="groups" id="randomGroups" type="number" min="1" value="2" /></label></div>` : ""}
            <div class="weight-slider-list" id="multiOptionList" role="list"></div>
            <div class="wheel-controls-actions">
              <button class="button-secondary" id="addMultiOptionBtn" type="button">${escapeHtml(t(isGroups ? 'toolsUI.addMember' : 'toolsUI.addOption'))}</button>
            </div>
            <textarea class="hidden" data-config="entries" id="randomEntries"></textarea>
          </div>
          <div class="tool-random-stage">
            <div class="tool-random-stage-head"><span data-msg="toolsUI.draw">${escapeHtml(t('toolsUI.draw'))}</span><div class="tool-command-row"><button class="primary" id="runRandomToolBtn" type="button">${isGroups ? t('toolsUI.group') : t('toolsUI.startDraw')}</button><button class="button-secondary" id="copyRandomResultBtn" type="button" data-msg="workflow.copyOutput">${escapeHtml(t('workflow.copyOutput'))}</button></div></div>
            <output class="random-result" id="randomResult" data-random-state="idle" data-msg="toolsUI.buttonHint">${escapeHtml(t('toolsUI.buttonHint'))}</output>
          </div>
        </div>
        ${renderConfigControls(tool.id)}
      </div>`;

      const workspaceEl = byId("toolWorkbenchBody")?.querySelector("[data-workspace-kind='random-multi-option']");
      const summaryEl = byId("multiOptionSummary");
      const outEl = byId("randomResult");
      mountMultiOptionList({
        listEl: byId("multiOptionList"),
        addBtn: byId("addMultiOptionBtn"),
        hiddenEntriesEl: byId("randomEntries"),
        itemPlaceholder: t(isGroups ? 'toolsUI.memberName' : 'toolsUI.name'),
        addLabelPrefix: prefix,
        defaultItems,
        onRowsChange: (rows) => {
          const valid = rows.filter((r) => String(r.name || "").trim()).length;
          if (summaryEl) summaryEl.textContent = t('toolsUI.valid',{count:valid,kind:prefix});
        },
      });
      byId("runRandomToolBtn").addEventListener("click", () => {
        try {
          const result = randomToolResult(tool.id, {
            groups: byId("randomGroups")?.value,
            entries: byId("randomEntries")?.value,
          });
          outEl.textContent = result;
          outEl.classList.remove("is-fresh");
          void outEl.offsetWidth;
          outEl.classList.add("is-fresh");
          setRandomState(workspaceEl, "settled", outEl);
          setMessage(t('toolRun.generated'));
        } catch (error) {
          setRandomState(workspaceEl, "idle", outEl);
          setMessage(error.message, true);
        }
      });
      byId("copyRandomResultBtn").addEventListener("click", (event) => copyText(outEl?.textContent || "", event.currentTarget));
      bindConfigControls();
      return;
    }

    if (isColorTool) {
      byId("toolWorkbenchBody").innerHTML = `<div class="tool-form random-tool-form" data-workspace-kind="random-color" data-random-state="idle">
        <div class="random-stage-grid random-stage-grid-40-60">
          <div class="random-controls-card">
            <div class="random-controls-head">
              <h3>${tool.id === "random-palette" ? t('toolsUI.palette') : t('toolsUI.parameters')}</h3>
              <span class="random-mode-pill" data-msg="toolsUI.previewHex">${escapeHtml(t('toolsUI.previewHex'))}</span>
            </div>
            ${tool.id === "random-palette" ? `<div class="tool-options"><label class="tool-wide"><span data-msg="toolsUI.paletteSize">${escapeHtml(t('toolsUI.paletteSize'))}</span><input data-config="count" id="randomCount" type="number" min="2" max="20" value="5" /></label></div>` : ""}
            <div class="tool-command-row"><button class="primary" id="runRandomToolBtn" type="button" data-msg="toolsUI.generate">${escapeHtml(t('toolsUI.generate'))}</button><button class="button-secondary" id="copyRandomResultBtn" type="button" data-msg="workflow.copyOutput">${escapeHtml(t('workflow.copyOutput'))}</button></div>
            <output class="random-result" id="randomResult" data-random-state="idle">${escapeHtml(t('toolRun.color'))}</output>
          </div>
          <div class="color-stage-card">
            <div class="color-swatch-grid" id="colorPreviewGrid" aria-live="polite"></div>
          </div>
        </div>
        ${renderConfigControls(tool.id)}
      </div>`;

      const workspaceEl = byId("toolWorkbenchBody")?.querySelector("[data-workspace-kind='random-color']");
      const outEl = byId("randomResult");
      const previewEl = byId("colorPreviewGrid");
      const generateColors = () => {
        const result = randomToolResult(tool.id, { count: byId("randomCount")?.value });
        outEl.textContent = result;
        renderColorSwatches(previewEl, result);
        setRandomState(workspaceEl, "settled", outEl);
      };
      generateColors();
      byId("runRandomToolBtn").addEventListener("click", () => {
        try {
          generateColors();
          outEl.classList.remove("is-fresh");
          void outEl.offsetWidth;
          outEl.classList.add("is-fresh");
          setMessage(t('toolRun.generated'));
        } catch (error) { setMessage(error.message, true); }
      });
      byId("copyRandomResultBtn").addEventListener("click", (event) => copyText(outEl?.textContent || "", event.currentTarget));
      bindConfigControls();
      return;
    }

    byId("toolWorkbenchBody").innerHTML = `<div class="tool-form random-tool-form" data-workspace-kind="compact-generator" data-random-state="idle">
      <div class="tool-random-stage">
        <div class="tool-random-stage-head"><span data-msg="toolsUI.generated">${escapeHtml(t('toolsUI.generated'))}</span><div class="tool-command-row"><button class="primary" id="runRandomToolBtn" type="button" data-msg="toolsUI.generate">${escapeHtml(t('toolsUI.generate'))}</button><button class="button-secondary" id="copyRandomResultBtn" type="button" data-msg="workflow.copyOutput">${escapeHtml(t('workflow.copyOutput'))}</button></div></div>
        <output class="random-result" id="randomResult" data-random-state="idle" data-msg="toolsUI.click">${escapeHtml(t('toolsUI.click'))}</output>
      </div>
      <div class="tool-options">
        ${numeric ? `<label><span data-msg="toolsUI.minimum">${escapeHtml(t('toolsUI.minimum'))}</span><input data-config="minimum" id="randomMinimum" type="number" value="0" /></label><label><span data-msg="toolsUI.maximum">${escapeHtml(t('toolsUI.maximum'))}</span><input data-config="maximum" id="randomMaximum" type="number" value="100" /></label>` : ""}
        ${tool.id === "random-decimal" ? `<label><span data-msg="toolsUI.decimals">${escapeHtml(t('toolsUI.decimals'))}</span><input data-config="precision" id="randomPrecision" type="number" min="0" max="12" value="2" /></label>` : ""}
        ${numeric || tool.id === "random-uuid" ? `<label><span data-msg="toolsUI.quantity">${escapeHtml(t('toolsUI.quantity'))}</span><input data-config="count" id="randomCount" type="number" min="1" max="1000" value="1" /></label>` : ""}
        ${strings ? `<label><span data-msg="toolsUI.length">${escapeHtml(t('toolsUI.length'))}</span><input data-config="length" id="randomLength" type="number" min="1" max="4096" value="${tool.id === "random-password" ? 20 : 16}" /></label>` : ""}
        ${tool.id === "random-string" ? `<label class="tool-wide"><span data-msg="toolsUI.charset">${escapeHtml(t('toolsUI.charset'))}</span><input data-config="alphabet" id="randomAlphabet" value="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789" /></label>` : ""}
        ${tool.id === "random-password" ? `<label class="admin-checkbox"><input data-config="passwordUpper" id="passwordUpper" type="checkbox" checked /> ${escapeHtml(t('toolsUI.upperLetters'))}</label><label class="admin-checkbox"><input data-config="passwordLower" id="passwordLower" type="checkbox" checked /> ${escapeHtml(t('toolsUI.lowerLetters'))}</label><label class="admin-checkbox"><input data-config="passwordDigits" id="passwordDigits" type="checkbox" checked /> ${escapeHtml(t('toolsUI.digits'))}</label><label class="admin-checkbox"><input data-config="passwordSymbols" id="passwordSymbols" type="checkbox" checked /> ${escapeHtml(t('toolsUI.symbols'))}</label>` : ""}
        ${tool.id === "random-date" ? `<label><span data-msg="userAdmin.start">${escapeHtml(t('userAdmin.start'))}</span><input data-config="startDate" id="randomStartDate" type="date" value="2000-01-01" /></label><label><span data-msg="global.endDate">${escapeHtml(t('global.endDate'))}</span><input data-config="endDate" id="randomEndDate" type="date" /></label>` : ""}
      </div>
      ${renderConfigControls(tool.id)}
    </div>`;
    if (byId("randomEndDate")) byId("randomEndDate").value = new Date().toISOString().slice(0, 10);
    const workspaceEl = byId("toolWorkbenchBody")?.querySelector("[data-workspace-kind='compact-generator']");
    byId("runRandomToolBtn").addEventListener("click", () => {
      try {
        const values = {
          minimum: byId("randomMinimum")?.value, maximum: byId("randomMaximum")?.value,
          precision: byId("randomPrecision")?.value, count: byId("randomCount")?.value,
          length: byId("randomLength")?.value, alphabet: byId("randomAlphabet")?.value,
          startDate: byId("randomStartDate")?.value, endDate: byId("randomEndDate")?.value,
          passwordUpper: byId("passwordUpper")?.checked, passwordLower: byId("passwordLower")?.checked,
          passwordDigits: byId("passwordDigits")?.checked, passwordSymbols: byId("passwordSymbols")?.checked,
        };
        const result = randomToolResult(tool.id, values);
        const outEl = byId("randomResult");
        outEl.textContent = result;
        outEl.classList.remove("is-fresh");
        void outEl.offsetWidth;
        outEl.classList.add("is-fresh");
        setRandomState(workspaceEl, "settled", outEl);
        setMessage(tool.id === "random-password" ? t('toolRun.password') : t('toolRun.generated'));
      } catch (error) {
        setRandomState(workspaceEl, "idle", byId("randomResult"));
        setMessage(error.message, true);
      }
    });
    byId("copyRandomResultBtn").addEventListener("click", (event) => copyText(byId("randomResult").textContent, event.currentTarget));
    bindConfigControls();
  }

  return {
    stopRandomAnimation, renderRandomTool,
  };
}
